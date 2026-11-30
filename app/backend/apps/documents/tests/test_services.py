from unittest import mock

from django.test import TestCase, override_settings

from apps.documents.events import request_index
from apps.documents.models import DocumentIndexRun
from apps.documents.services import _queue_indexing

from .helpers import make_document


class QueueIndexingTests(TestCase):
    @override_settings(DOCUMENT_INDEXING_ENABLED=True)
    def test_the_event_is_sent_only_after_the_commit(self):
        document = make_document()
        with mock.patch("apps.documents.services.request_index") as send:
            with self.captureOnCommitCallbacks(execute=True):
                _queue_indexing(document, None)
                run = DocumentIndexRun.objects.get(document=document)
                send.assert_not_called()
        send.assert_called_once_with(run.pk)

    @override_settings(DOCUMENT_INDEXING_ENABLED=True)
    def test_nothing_is_rolled_into_a_second_run(self):
        document = make_document()
        with mock.patch("apps.documents.services.request_index"):
            with self.captureOnCommitCallbacks(execute=True):
                _queue_indexing(document, None)
                _queue_indexing(document, None)
        self.assertEqual(DocumentIndexRun.objects.filter(document=document).count(), 1)

    @override_settings(DOCUMENT_INDEXING_ENABLED=False)
    def test_nothing_happens_when_indexing_is_switched_off(self):
        document = make_document()
        with mock.patch("apps.documents.services.request_index") as send:
            with self.captureOnCommitCallbacks(execute=True):
                _queue_indexing(document, None)
        self.assertEqual(DocumentIndexRun.objects.count(), 0)
        send.assert_not_called()


class RequestIndexTests(TestCase):
    @override_settings(DOCUMENT_INDEXING_ENABLED=False)
    def test_sends_nothing_when_switched_off(self):
        self.assertFalse(request_index(1))
