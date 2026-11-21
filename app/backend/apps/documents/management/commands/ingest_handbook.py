"""Index a reviewed handbook markdown file for search.

    python manage.py ingest_handbook knowledge/handbook.md --title "MVA Handbook" --dry-run
    python manage.py ingest_handbook knowledge/handbook.md --title "MVA Handbook"

--dry-run splits the file and writes a preview of every chunk. It makes no API calls and no
database changes, so it is the way to check the splitting before paying for embeddings.
Without it, the chunks are embedded and stored, replacing any earlier index of the same
document (matched by --title and --category).

The PDF itself is not uploaded to storage here: that belongs to the Document upload feature.
The document record created by this command therefore has an empty file_url.
"""

import statistics
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from apps.ai.exceptions import AIError
from apps.documents.chunking import DEFAULT_MAX_CHARS, DEFAULT_MIN_CHARS, chunk_markdown
from apps.documents.ingestion import ingest_chunks
from apps.documents.models import Category, Document

PREVIEW_CHARS = 150


class Command(BaseCommand):
    help = "Chunk a reviewed handbook markdown file and index it for search (use --dry-run first)."

    def add_arguments(self, parser):
        parser.add_argument("markdown", type=Path, help="The reviewed markdown file.")
        parser.add_argument("--title", required=True, help="Title of the document record, e.g. 'MVA Handbook'.")
        parser.add_argument("--category", default=Category.HANDBOOK.value, choices=Category.values)
        parser.add_argument("--description", default="", help="Description for the document record.")
        parser.add_argument("--preamble-title", default="Introduction", help="Label for any text before the first heading.")
        parser.add_argument("--max-chars", type=int, default=DEFAULT_MAX_CHARS, help="Largest chunk, in characters.")
        parser.add_argument("--dry-run", action="store_true", help="Write a preview only; no API calls, no database changes.")
        parser.add_argument("--preview", type=Path, help="Where --dry-run writes the preview (default: next to the markdown).")

    def handle(self, *args, **options):
        path: Path = options["markdown"]
        if not path.is_file():
            raise CommandError(f"File not found: {path}")

        max_chars = options["max_chars"]
        chunks = chunk_markdown(
            path.read_text(encoding="utf-8"),
            preamble_title=options["preamble_title"],
            min_chars=min(DEFAULT_MIN_CHARS, max_chars // 2),
            max_chars=max_chars,
        )
        if not chunks:
            raise CommandError("No text found in the markdown file.")

        sizes = [len(chunk.content) for chunk in chunks]
        self.stdout.write(
            f"{len(chunks)} chunks. Characters per chunk: min {min(sizes)}, "
            f"median {int(statistics.median(sizes))}, max {max(sizes)}."
        )
        small = sum(1 for size in sizes if size < 200)
        if small:
            self.stdout.write(f"  {small} chunks are under 200 characters (usually short sections or headings with little text).")

        if options["dry_run"]:
            preview = options["preview"] or path.with_suffix(".chunks.txt")
            preview.write_text(_preview(chunks), encoding="utf-8")
            self.stdout.write(self.style.SUCCESS(f"Dry run: nothing embedded or saved. Preview written to {preview}"))
            return

        document = self._get_or_create_document(options, path)
        try:
            result = ingest_chunks(document, chunks)
        except AIError as exc:
            raise CommandError(f"[{exc.code}] {exc}") from exc
        self.stdout.write(self.style.SUCCESS(
            f"Indexed {result.chunks} chunks of '{document.title}' using {result.embedding_model}."
        ))

    def _get_or_create_document(self, options, path: Path) -> Document:
        title, category, description = options["title"], options["category"], options["description"]
        document = Document.objects.filter(title=title, category=category).first()
        if document is None:
            return Document.objects.create(
                title=title,
                category=category,
                description=description or f"Indexed from {path.name}",
                file_url="",
            )
        if description:
            document.description = description
            document.save(update_fields=["description", "updated_at"])
        return document


def _preview(chunks) -> str:
    lines = []
    for chunk in chunks:
        lines.append(f"[{chunk.index:03d}] {chunk.section_ref}  ({len(chunk.content):,} chars)")
        text = chunk.content.replace("\n", " ")
        lines.append("      " + text[:PREVIEW_CHARS] + ("..." if len(text) > PREVIEW_CHARS else ""))
        lines.append("")
    return "\n".join(lines)
