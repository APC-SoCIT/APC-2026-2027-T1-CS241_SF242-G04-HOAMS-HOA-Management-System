import logging

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404

from .events import request_index
from .files import discard_files, store_file
from .indexing import enqueue_index
from .models import Document

audit_logger = logging.getLogger("audit")


def _queue_indexing(document: Document, user) -> None:
    """Queue an index run for the document's current file. Call inside the transaction that saves it.

    The run is saved with the document, so it can never refer to a file that was rolled back. The
    event that starts it is sent only after the commit, because the worker looks the run up as soon
    as it receives the event.
    """
    if not settings.DOCUMENT_INDEXING_ENABLED:
        return
    run = enqueue_index(document, requested_by=user)
    transaction.on_commit(lambda: request_index(run.pk))


def create_document(*, author, data) -> Document:
    """`data` is the validated DocumentWriteSerializer output (the file is required)."""
    fields = dict(data)
    upload = fields.pop("file")
    fields.setdefault("description", "")

    # Upload before touching the database, so no transaction waits on the network.
    key = store_file(upload)
    try:
        with transaction.atomic():
            document = Document.objects.create(uploaded_by=author, file_url=key, **fields)
            _queue_indexing(document, author)
    except Exception:
        discard_files([key])
        raise

    audit_logger.info(
        "document_created staff_user_id=%s document_id=%s category=%s",
        author.pk,
        document.pk,
        document.category,
    )
    return document


def update_document(*, document_id, editor, data) -> Document:
    """Apply a partial edit. A new file replaces the stored one.

    The new file is uploaded first and the old one is deleted only after the database change
    commits, so a failure at any point leaves the document pointing at a file that exists.
    An edit that changes nothing writes nothing.
    """
    fields = dict(data)
    upload = fields.pop("file", None)

    new_key = store_file(upload) if upload else None
    try:
        with transaction.atomic():
            # The row lock makes two simultaneous edits take turns.
            document = get_object_or_404(Document.objects.select_for_update(), pk=document_id)

            if new_key:
                fields["file_url"] = new_key
            changed = {name: value for name, value in fields.items() if getattr(document, name) != value}
            if not changed:
                return document

            old_key = document.file_url
            for name, value in changed.items():
                setattr(document, name, value)
            document.save(update_fields=[*changed, "updated_at"])

            if new_key:
                _queue_indexing(document, editor)
                transaction.on_commit(lambda: discard_files([old_key]))
    except Exception:
        discard_files([new_key] if new_key else [])
        raise

    audit_logger.info(
        "document_updated staff_user_id=%s document_id=%s fields=%s",
        editor.pk,
        document.pk,
        ",".join(sorted("file" if name == "file_url" else name for name in changed)),
    )
    return document


def delete_document(*, document_id, actor) -> None:
    """Delete the document and its stored file. Its indexed passages and index runs go with it."""
    with transaction.atomic():
        document = get_object_or_404(Document.objects.select_for_update(), pk=document_id)

        key = document.file_url
        title = document.title
        document_pk = document.pk
        document.delete()  # passages and index runs cascade

        # Only after the delete is committed, and outside the transaction.
        transaction.on_commit(lambda: discard_files([key]))

    audit_logger.info(
        "document_deleted staff_user_id=%s document_id=%s title=%r",
        actor.pk,
        document_pk,
        title,
    )
