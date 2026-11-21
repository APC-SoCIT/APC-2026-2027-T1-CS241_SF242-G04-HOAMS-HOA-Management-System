"""Convert a text PDF handbook to reviewable markdown.

    python manage.py extract_handbook "path/to/handbook.pdf" --output knowledge/handbook.md

Nothing is written to the database. Read the output file, fix anything wrong by hand, and
only then index it. See apps/documents/extraction.py for what the converter does and why.
"""

from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from apps.documents.extraction import pdf_to_markdown

SHOWN_REPEATED_LINES = 10


class Command(BaseCommand):
    help = "Convert a text PDF handbook to markdown (Articles as '#', Sections as '##') for review."

    def add_arguments(self, parser):
        parser.add_argument("pdf", type=Path, help="Path to the handbook PDF.")
        parser.add_argument("--output", type=Path, required=True, help="Markdown file to write.")
        parser.add_argument("--force", action="store_true", help="Overwrite the output file if it exists.")

    def handle(self, *args, **options):
        pdf: Path = options["pdf"]
        output: Path = options["output"]

        if not pdf.is_file():
            raise CommandError(f"PDF not found: {pdf}")
        if output.exists() and not options["force"]:
            raise CommandError(f"{output} already exists. It may hold hand corrections; pass --force to overwrite it.")

        try:
            markdown, report = pdf_to_markdown(pdf)
        except ImportError as exc:
            raise CommandError("pdfplumber is not installed. Run: pip install pdfplumber") from exc

        if not markdown.strip():
            raise CommandError("No text was extracted. The PDF may be scanned images rather than text.")

        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(markdown, encoding="utf-8")

        self.stdout.write(self.style.SUCCESS(f"Wrote {output} ({report.characters:,} characters, {report.pages} pages)."))
        self.stdout.write(f"  Articles found:  {report.articles}")
        self.stdout.write(f"  Sections found:  {report.sections}")
        self.stdout.write(f"  Dropped: {report.toc_lines_dropped} table-of-contents lines, "
                          f"{report.page_number_lines_dropped} page-number lines")
        if report.repeated_lines_dropped:
            self.stdout.write("  Dropped as running headers/footers (check none of these is real text):")
            for line in report.repeated_lines_dropped[:SHOWN_REPEATED_LINES]:
                self.stdout.write(f"    - {line}")

        if report.articles == 0:
            self.stdout.write(self.style.WARNING(
                "No 'ARTICLE ...' headings were recognised, so the heading patterns probably do not match this "
                "document. Share a few lines of the output so they can be adjusted."
            ))
        self.stdout.write("Next: read the file, correct it by hand if needed, then it is ready to be chunked and indexed.")
