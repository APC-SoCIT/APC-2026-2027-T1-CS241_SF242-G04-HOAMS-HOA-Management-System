"""
Turn a text PDF (the HOA handbook) into markdown that a person can read and correct.

This is a one-off conversion, not something that runs on every upload. The reviewed
markdown file, not the PDF, is what gets chunked and indexed, so a bad extraction is fixed
by editing a text file instead of fighting the PDF.

The output convention is deliberately small:

    # ARTICLE IV - NOISE AND NUISANCES      an Article
    ## Section 2. Quiet Hours               a Section (title optional)
    Paragraph text...

Extraction is rule-based, not an LLM, so it cannot reword or drop governing text. The rules
are heuristics, though. They are tuned by reading the output for a real document, which is
why the command prints a report of what it removed and what it found.
"""

from __future__ import annotations

import re
import statistics
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

DASHES = "\u2013\u2014-"
ARTICLE_RE = re.compile(rf"^ARTICLE\s+([IVXLCDM]+|\d+)\b[\s.:{DASHES}]*(.*)$", re.IGNORECASE)
SECTION_RE = re.compile(rf"^SECTION\s+(\d+(?:\.\d+)*)\b[\s.:{DASHES}]*(.*)$", re.IGNORECASE)
# Table-of-contents entries use dotted leaders ("Article I ........ 3"): not headings.
TOC_LINE_RE = re.compile(r"(?:\.\s?){4,}\s*\d+\s*$")
PAGE_NUMBER_RE = re.compile(r"^(?:page\s+)?\d{1,4}(?:\s*(?:of|/)\s*\d{1,4})?$", re.IGNORECASE)
LIST_ITEM_RE = re.compile(r"^(?:\(?[a-z0-9]{1,3}\)|\d{1,2}[.)]|[a-z][.)]|[\u2022\u25cf\u25aa*-])\s+", re.IGNORECASE)
SENTENCE_END = (".", "!", "?", ":", ";", '"', "\u201d")
RUN_IN_TITLE_RE = re.compile(r"^(.{3,70}?)[.:]\s+(\S.*)$")


@dataclass
class ExtractionReport:
    pages: int = 0
    characters: int = 0
    articles: int = 0
    sections: int = 0
    toc_lines_dropped: int = 0
    page_number_lines_dropped: int = 0
    repeated_lines_dropped: list[str] = field(default_factory=list)


def pdf_to_markdown(path: Path) -> tuple[str, ExtractionReport]:
    pages = _read_pages(path)
    report = ExtractionReport(pages=len(pages))
    repeated = _repeated_lines(pages)

    lines: list[str] = []
    seen_repeated: set[str] = set()
    for text in pages:
        for raw in text.splitlines():
            line = " ".join(raw.split())  # collapse runs of spaces and stray tabs
            if not line:
                lines.append("")
                continue
            key = _repeat_key(line)
            if key in repeated:
                if key not in seen_repeated:
                    seen_repeated.add(key)
                    report.repeated_lines_dropped.append(line)
                continue
            if PAGE_NUMBER_RE.match(line):
                report.page_number_lines_dropped += 1
                continue
            if TOC_LINE_RE.search(line):
                report.toc_lines_dropped += 1
                continue
            lines.append(line)

    blocks = _to_blocks(lines)
    report.articles = sum(1 for block in blocks if block[0] == "article")
    report.sections = sum(1 for block in blocks if block[0] == "section")

    rendered: list[str] = []
    for block in blocks:
        kind = block[0]
        if kind == "article":
            _, number, title = block
            rendered.append(f"# ARTICLE {number}" + (f" - {title}" if title else ""))
        elif kind == "section":
            _, number, title = block
            rendered.append(f"## Section {number}" + (f". {title}" if title else ""))
        else:
            rendered.append(block[1])

    markdown = "\n\n".join(rendered) + "\n"
    report.characters = len(markdown)
    return markdown, report


def _read_pages(path: Path) -> list[str]:
    import pdfplumber  # ImportError is turned into a clear message by the command

    with pdfplumber.open(path) as pdf:
        return [page.extract_text() or "" for page in pdf.pages]


# ------------------------------------------------------- headers and footers


def _repeat_key(line: str) -> str:
    # Digits are masked so "Page 3" and "Page 4" count as the same running footer.
    return re.sub(r"\d+", "#", line.lower()).strip()


def _repeated_lines(pages: list[str]) -> set[str]:
    """Short lines that appear on a large share of pages: running headers and footers."""
    if len(pages) < 4:
        return set()
    counts: Counter[str] = Counter()
    for text in pages:
        on_page = {_repeat_key(" ".join(raw.split())) for raw in text.splitlines() if raw.strip()}
        counts.update(key for key in on_page if len(key) <= 100)
    threshold = max(3, int(len(pages) * 0.4))
    return {key for key, count in counts.items() if count >= threshold}


# ---------------------------------------------------- headings and paragraphs


def _to_blocks(lines: list[str]) -> list[tuple]:
    typical = statistics.median([len(line) for line in lines if line] or [0])
    blocks: list[tuple] = []
    current: list[str] = []

    def flush():
        if current:
            blocks.append(("para", _join_lines(current)))
            current.clear()

    i = 0
    while i < len(lines):
        line = lines[i]
        if not line:
            flush()
            i += 1
            continue

        article = ARTICLE_RE.match(line)
        if article and _is_article_heading(article, line):
            flush()
            number, title = article.group(1).upper(), article.group(2).strip()
            nxt = lines[i + 1] if i + 1 < len(lines) else ""
            if not title and nxt and len(nxt) <= 80 and not SECTION_RE.match(nxt) and (nxt.isupper() or _looks_like_title(nxt)):
                title = nxt  # "ARTICLE IV" with its name on the next line
                i += 1
            blocks.append(("article", number, title))
            i += 1
            continue

        section = SECTION_RE.match(line)
        if section:
            flush()
            number = section.group(1)
            title, body = _split_run_in_title(section.group(2).strip())
            blocks.append(("section", number, title))
            if body:
                current.append(body)
            i += 1
            continue

        if current and _starts_new_paragraph(current[-1], line, typical):
            flush()
        current.append(line)
        i += 1

    flush()
    return blocks


def _is_article_heading(match: re.Match, line: str) -> bool:
    # A body sentence can begin "Article 5 of these bylaws..."; real headings are shouted
    # ("ARTICLE V") or short.
    rest = match.group(2)
    return line[:7].isupper() or (len(rest) <= 60 and not rest[:1].islower())


def _split_run_in_title(rest: str) -> tuple[str, str]:
    """Separate "Quiet Hours. Residents shall..." into a title and the start of the text."""
    if not rest:
        return "", ""
    run_in = RUN_IN_TITLE_RE.match(rest)
    if run_in and _looks_like_title(run_in.group(1)):
        return run_in.group(1).strip(), run_in.group(2).strip()
    bare = rest.rstrip(".:").strip()
    if len(rest) <= 70 and not rest.endswith((",", ";")) and _looks_like_title(bare):
        return bare, ""
    return "", rest


def _looks_like_title(text: str) -> bool:
    words = text.split()
    if not words or len(words) > 12:
        return False
    significant = [word for word in words if len(word) > 3]
    if not significant:
        return text[:1].isupper()
    capitalised = sum(1 for word in significant if word[0].isupper())
    return capitalised / len(significant) >= 0.6


def _starts_new_paragraph(previous: str, line: str, typical: float) -> bool:
    ended_sentence = previous.endswith(SENTENCE_END)
    if LIST_ITEM_RE.match(line):
        # Only after a line that ended a clause. A page can begin mid-sentence with "(2) meters",
        # which looks like a list item but continues the sentence before it.
        return ended_sentence or previous.endswith(",")
    # A sentence that ends early on the line is the last line of a paragraph.
    return ended_sentence and len(previous) < 0.6 * typical


def _join_lines(lines: list[str]) -> str:
    text = lines[0]
    for line in lines[1:]:
        # "regu-" + "lations": a hyphen at a line end between lowercase letters is a wrap.
        if text.endswith("-") and len(text) > 1 and text[-2].islower() and line[:1].islower():
            text = text[:-1] + line
        else:
            text = f"{text} {line}"
    return text
