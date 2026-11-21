"""
Split reviewed handbook markdown into passages for semantic search.

The rules, in order of importance:

1. A heading line ("#", "##", ...) always starts a new passage. The heading path, for example
   "ARTICLE IV - NOISE > Section 2. Quiet Hours", labels everything under it.
2. Paragraphs are never cut in the middle, unless one alone is longer than the limit, in which
   case it is split between sentences.
3. Inside a section, passages are filled up to `max_chars`, but a numbered clause
   ("2. Use and occupancy of lots ...") starts a new passage once the current one is big
   enough, so one rule is not blurred into its neighbour.
4. A passage is labelled with the clause numbers it holds ("item 2", "items 3-4"), so staff
   can find it in the handbook.

The handbook mixes narrative, a deed of restrictions, bylaws and regulations, and not every
part has a heading. Adding a "# Heading" line to the markdown for each major part that lacks
one is the cheapest way to improve both retrieval and the citations shown to staff.

This module only splits text. It does not call the AI service or touch the database.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

DEFAULT_MIN_CHARS = 700  # a passage this big may be closed early at a numbered clause
DEFAULT_MAX_CHARS = 1800  # about 450 tokens: specific enough to retrieve well, whole enough to read
REF_MAX_LENGTH = 200  # DocumentChunk.section_ref is a 200-character column

HEADING_RE = re.compile(r"^(#{1,6})\s+(\S.*?)\s*$")
ITEM_RE = re.compile(r"^(\d{1,2})\.\s+\S")
SENTENCE_BREAK_RE = re.compile(r"(?<=[.;:!?])\s+(?=[A-Z(\"\u201c])")


@dataclass(frozen=True)
class Chunk:
    index: int  # reading order within the document
    section_ref: str  # how it is cited, e.g. "DEED OF RESTRICTIONS, item 2"
    section_title: str  # the nearest heading
    content: str


def chunk_markdown(
    markdown: str,
    *,
    preamble_title: str = "Introduction",
    min_chars: int = DEFAULT_MIN_CHARS,
    max_chars: int = DEFAULT_MAX_CHARS,
) -> list[Chunk]:
    chunks: list[Chunk] = []
    for path, paragraphs in _sections(markdown, preamble_title):
        groups = _pack(paragraphs, min_chars, max_chars)
        last_item: str | None = None
        for number, group in enumerate(groups, start=1):
            label, last_item = _item_label(group, last_item)
            ref = " > ".join(path)
            if label:
                ref = f"{ref}, {label}"
            elif len(groups) > 1:
                ref = f"{ref} (part {number} of {len(groups)})"
            chunks.append(
                Chunk(
                    index=len(chunks),
                    section_ref=ref[:REF_MAX_LENGTH],
                    section_title=path[-1],
                    content="\n\n".join(group),
                )
            )
    return chunks


def _sections(markdown: str, preamble_title: str) -> list[tuple[list[str], list[str]]]:
    """Walk the markdown and return (heading path, paragraphs) for each stretch under one heading."""
    sections: list[tuple[list[str], list[str]]] = []
    stack: list[tuple[int, str]] = []  # (heading level, heading text) of the headings above here
    path = [preamble_title]
    paragraphs: list[str] = []
    lines: list[str] = []

    def end_paragraph():
        if lines:
            paragraphs.append(" ".join(lines))
            lines.clear()

    def end_section():
        end_paragraph()
        if paragraphs:
            sections.append((list(path), list(paragraphs)))
            paragraphs.clear()

    for raw in markdown.splitlines():
        line = raw.strip()
        heading = HEADING_RE.match(line)
        if heading:
            end_section()  # closes the section under the previous path
            level = len(heading.group(1))
            while stack and stack[-1][0] >= level:
                stack.pop()
            stack.append((level, heading.group(2)))
            path = [text for _, text in stack]
        elif not line:
            end_paragraph()
        else:
            lines.append(line)
    end_section()
    return sections


def _pack(paragraphs: list[str], min_chars: int, max_chars: int) -> list[list[str]]:
    pieces = [piece for paragraph in paragraphs for piece in _split_long(paragraph, max_chars)]
    groups: list[list[str]] = []
    current: list[str] = []
    size = 0
    for piece in pieces:
        opens_item = bool(ITEM_RE.match(piece))
        if current and (size + len(piece) > max_chars or (opens_item and size >= min_chars)):
            groups.append(current)
            current, size = [], 0
        current.append(piece)
        size += len(piece) + 2
    if current:
        groups.append(current)

    # A very small last passage reads better attached to the one before it, if that is not too big.
    if len(groups) > 1 and _size(groups[-1]) < min_chars // 2 and _size(groups[-2]) + _size(groups[-1]) <= max_chars * 1.25:
        groups[-2].extend(groups.pop())
    return groups


def _size(group: list[str]) -> int:
    return sum(len(paragraph) + 2 for paragraph in group)


def _split_long(paragraph: str, max_chars: int) -> list[str]:
    """Split an over-long paragraph between sentences, and as a last resort at a space."""
    if len(paragraph) <= max_chars:
        return [paragraph]
    pieces: list[str] = []
    current = ""
    for sentence in SENTENCE_BREAK_RE.split(paragraph):
        while len(sentence) > max_chars:  # one enormous sentence
            if current:
                pieces.append(current)
                current = ""
            cut = sentence.rfind(" ", 0, max_chars)
            cut = cut if cut > 0 else max_chars
            pieces.append(sentence[:cut])
            sentence = sentence[cut:].lstrip()
        if current and len(current) + 1 + len(sentence) > max_chars:
            pieces.append(current)
            current = sentence
        else:
            current = f"{current} {sentence}".strip()
    if current:
        pieces.append(current)
    return pieces


def _item_label(group: list[str], last_item: str | None) -> tuple[str, str | None]:
    """Name the numbered clauses a passage starts, or say it continues the previous one."""
    numbers = [match.group(1) for paragraph in group if (match := ITEM_RE.match(paragraph))]
    if numbers:
        label = f"item {numbers[0]}" if len(set(numbers)) == 1 else f"items {numbers[0]}-{numbers[-1]}"
        return label, numbers[-1]
    if last_item:
        return f"item {last_item} (cont.)", last_item
    return "", last_item
