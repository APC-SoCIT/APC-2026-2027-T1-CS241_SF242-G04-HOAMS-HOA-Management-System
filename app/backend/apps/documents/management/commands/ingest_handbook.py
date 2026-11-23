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

import json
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
        parser.add_argument(
            "--exclude", action="append", default=[], metavar="TEXT",
            help="Skip sections whose heading contains TEXT (case-insensitive). Repeatable.",
        )
        parser.add_argument(
            "--no-caps-headings", action="store_true",
            help="Do not treat short ALL-CAPS lines as headings.",
        )
        parser.add_argument("--dry-run", action="store_true", help="Write a preview only; no API calls, no database changes.")
        parser.add_argument("--preview", type=Path, help="Where --dry-run writes the preview (default: next to the markdown).")
        parser.add_argument(
            "--dump", metavar="A-B",
            help="With --dry-run, also write the full text of chunks A to B (or one chunk, A) to <markdown>.dump.txt.",
        )
        parser.add_argument(
            "--corrections", type=Path,
            help="JSON file of fixes applied at index time, leaving the markdown untouched "
                 "(default: <markdown>.corrections.json if it exists).",
        )

    def handle(self, *args, **options):
        path: Path = options["markdown"]
        if not path.is_file():
            raise CommandError(f"File not found: {path}")

        max_chars = options["max_chars"]
        corrections = self._load_corrections(options["corrections"], path)
        markdown = path.read_text(encoding="utf-8")
        for snippet in corrections["remove"]:
            if snippet in markdown:
                markdown = markdown.replace(snippet, "")
            else:
                self.stdout.write(self.style.WARNING(f"Correction not applied, text not found: {snippet[:60]!r}"))

        chunks = chunk_markdown(
            markdown,
            preamble_title=options["preamble_title"],
            min_chars=min(DEFAULT_MIN_CHARS, max_chars // 2),
            max_chars=max_chars,
            caps_headings=not options["no_caps_headings"],
            exclude=[*options["exclude"], *corrections["exclude"]],
            section_starts=corrections["section_starts"],
        )
        for title in corrections["section_starts"].values():
            if not any(chunk.section_ref.startswith(title) for chunk in chunks):
                self.stdout.write(self.style.WARNING(
                    f"Heading {title!r} never appeared: no paragraph starts with the text given for it."
                ))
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
            outline = path.with_suffix(".outline.txt")
            preview.write_text(_preview(chunks), encoding="utf-8")
            outline.write_text(_outline(chunks), encoding="utf-8")
            message = f"Dry run: nothing embedded or saved. Wrote {preview} (with text) and {outline} (one line per chunk)."
            if options["dump"]:
                dump = path.with_suffix(".dump.txt")
                dump.write_text(_dump(chunks, options["dump"]), encoding="utf-8")
                message += f" Wrote {dump} (full text of chunks {options['dump']})."
            self.stdout.write(self.style.SUCCESS(message))
            return

        document = self._get_or_create_document(options, path)
        try:
            result = ingest_chunks(document, chunks)
        except AIError as exc:
            raise CommandError(f"[{exc.code}] {exc}") from exc
        self.stdout.write(self.style.SUCCESS(
            f"Indexed {result.chunks} chunks of '{document.title}' using {result.embedding_model}."
        ))

    def _load_corrections(self, given: Path | None, markdown_path: Path) -> dict:
        none = {"remove": [], "section_starts": {}, "exclude": []}
        path = given or markdown_path.with_suffix(".corrections.json")
        if not path.is_file():
            if given:
                raise CommandError(f"Corrections file not found: {path}")
            return none
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            raise CommandError(f"{path} is not valid JSON: {exc}") from exc
        self.stdout.write(f"Applying corrections from {path}")
        return {
            "remove": list(data.get("remove", [])),
            "section_starts": dict(data.get("section_starts", {})),
            "exclude": list(data.get("exclude", [])),
        }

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


def _dump(chunks, spec: str) -> str:
    first, _, last = spec.partition("-")
    try:
        start, end = int(first), int(last or first)
    except ValueError:
        raise CommandError("--dump expects a chunk number or a range such as 91-97.") from None
    selected = [chunk for chunk in chunks if start <= chunk.index <= end]
    return "\n\n".join(f"=== [{chunk.index:03d}] {chunk.section_ref} ===\n{chunk.content}" for chunk in selected) + "\n"


def _outline(chunks) -> str:
    return "\n".join(f"{chunk.index:03d}  {len(chunk.content):5,}  {chunk.section_ref}" for chunk in chunks) + "\n"


def _preview(chunks) -> str:
    lines = []
    for chunk in chunks:
        lines.append(f"[{chunk.index:03d}] {chunk.section_ref}  ({len(chunk.content):,} chars)")
        text = chunk.content.replace("\n", " ")
        lines.append("      " + text[:PREVIEW_CHARS] + ("..." if len(text) > PREVIEW_CHARS else ""))
        lines.append("")
    return "\n".join(lines)
