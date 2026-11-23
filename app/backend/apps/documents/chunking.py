"""
Split reviewed handbook markdown into passages for semantic search.

The rules, in order of importance:

1. A heading starts a new passage, and the heading path, for example
   "ARTICLE IV - NOISE > Section 2. Quiet Hours", labels everything under it. A heading is a
   markdown heading line ("#", "##", ...), a short all-capitals line such as
   "V. PET RULES AND REGULATIONS", or an all-capitals title at the start of a numbered
   paragraph ("19. GENERATOR SETS In order to reduce noise..."). Switch the last two off
   with caps_headings=False.
2. Paragraphs are never cut in the middle, unless one alone is longer than the limit, in which
   case it is split between sentences.
3. Inside a section, passages are filled up to `max_chars`, but a numbered clause
   ("2. Use and occupancy of lots ...") starts a new passage once the current one is big
   enough, so one rule is not blurred into its neighbour.
4. A passage is labelled with the clause numbers it holds ("item 2", "items 3-4"), so staff
   can find it in the handbook. If numbering restarts inside a passage there is no reliable
   number to show, and it is labelled "(part k of n)" instead.
5. Sections whose heading path contains any `exclude` text are skipped (for content that is
   not a rule, such as a list of past officers).
6. `section_starts` supplies headings the markdown lacks: a paragraph beginning with one of
   its keys is preceded by a top-level heading with the matching value.

The handbook mixes narrative, a deed of restrictions, bylaws, regulations and tables, and not
every part has a heading. Adding a "# Heading" line to the markdown for each major part that
lacks one is the cheapest way to improve both retrieval and the citations shown to staff.

This module only splits text. It does not call the AI service or touch the database.
"""

from __future__ import annotations

import re
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from .blocks import Block

DEFAULT_MIN_CHARS = 700  # a passage this big may be closed early at a numbered clause
DEFAULT_MAX_CHARS = 1800  # about 450 tokens: specific enough to retrieve well, whole enough to read
REF_MAX_LENGTH = 200  # DocumentChunk.section_ref is a 200-character column

HEADING_RE = re.compile(r"^(#{1,6})\s+(\S.*?)\s*$")
ITEM_RE = re.compile(r"^(\d{1,2})\.\s+\S")
SENTENCE_BREAK_RE = re.compile(r"(?<=[.;:!?])\s+(?=[A-Z(\"\u201c])")
ROMAN_PREFIX_RE = re.compile(r"^[IVX]{1,4}\.\s")  # "V. PET RULES": a top-level part
LETTER_PREFIX_RE = re.compile(r"^[A-Z]\.\s")  # "A. IMPLEMENTING GUIDELINES": a sub-part
RUN_IN_PREFIX_RE = re.compile(r"^((?:\d{1,2}|[IVX]{1,4}|[A-Z])\.)\s+(\S.*)$", re.DOTALL)
SUB_NUMBER_RE = re.compile(r"\d+(?:\.\d+)+\.?")  # "8.1", "6.2.5": starts the text, not the title
MAX_TITLE_CHARS = 120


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
    caps_headings: bool = True,
    exclude: Sequence[str] = (),
    section_starts: Mapping[str, str] | None = None,
) -> list[Chunk]:
    return _emit_chunks(
        _sections(markdown, preamble_title, caps_headings, section_starts or {}), min_chars, max_chars, exclude
    )


def chunk_blocks(
    blocks: Sequence[Block],
    *,
    preamble_title: str = "Introduction",
    min_chars: int = DEFAULT_MIN_CHARS,
    max_chars: int = DEFAULT_MAX_CHARS,
    exclude: Sequence[str] = (),
) -> list[Chunk]:
    """Split headings and paragraphs into passages, with the same packing rules as chunk_markdown.

    The headings and their levels come from the blocks (typography and AI structure detection)
    instead of being guessed from the text, so this is the path for documents of unknown layout.
    """
    return _emit_chunks(_sections_from_blocks(blocks, preamble_title), min_chars, max_chars, exclude)


def _sections_from_blocks(blocks: Sequence[Block], preamble_title: str) -> list[tuple[list[str], list[str]]]:
    sections: list[tuple[list[str], list[str]]] = []
    stack: list[tuple[int, str]] = []
    path = [preamble_title]
    paragraphs: list[str] = []
    for block in blocks:
        if block.is_heading:
            if paragraphs:
                sections.append((list(path), list(paragraphs)))
                paragraphs.clear()
            while stack and stack[-1][0] >= block.level:
                stack.pop()
            stack.append((block.level, block.text))
            path = [text for _, text in stack]
        else:
            paragraphs.append(block.text)
    if paragraphs:
        sections.append((list(path), list(paragraphs)))
    return sections


def _emit_chunks(
    sections: list[tuple[list[str], list[str]]], min_chars: int, max_chars: int, exclude: Sequence[str]
) -> list[Chunk]:
    excluded = [text.lower() for text in exclude]
    chunks: list[Chunk] = []
    for path, paragraphs in sections:
        joined_path = " > ".join(path)
        if any(text in joined_path.lower() for text in excluded):
            continue
        groups = _pack(paragraphs, min_chars, max_chars)
        last_item: str | None = None
        for number, group in enumerate(groups, start=1):
            label, last_item = _item_label(group, last_item)
            ref = joined_path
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


def _sections(
    markdown: str, preamble_title: str, caps_headings: bool, section_starts: Mapping[str, str]
) -> list[tuple[list[str], list[str]]]:
    """Walk the markdown and return (heading path, paragraphs) for each stretch under one heading."""
    sections: list[tuple[list[str], list[str]]] = []
    stack: list[tuple[int, str]] = []  # (heading level, heading text) of the headings above here
    path = [preamble_title]
    paragraphs: list[str] = []
    lines: list[str] = []

    def end_section():
        end_paragraph()
        if paragraphs:
            sections.append((list(path), list(paragraphs)))
            paragraphs.clear()

    def start_heading(level: int, text: str):
        nonlocal path
        end_section()  # closes the section under the previous path
        while stack and stack[-1][0] >= level:
            stack.pop()
        stack.append((level, text))
        path = [heading_text for _, heading_text in stack]

    def end_paragraph():
        if not lines:
            return
        text = " ".join(lines)
        lines.clear()
        for prefix, title in section_starts.items():
            if text.startswith(prefix):
                start_heading(1, title)  # a heading the markdown lacks, supplied from outside
                paragraphs.append(text)
                return
        caps = _caps_heading(text) if caps_headings else None
        run_in = _run_in_heading(text) if caps_headings and not caps else None
        if caps:
            start_heading(*caps)
        elif run_in:
            level, title, remainder = run_in
            start_heading(level, title)
            paragraphs.append(remainder)
        else:
            paragraphs.append(text)

    for raw in markdown.splitlines():
        line = raw.strip()
        heading = HEADING_RE.match(line)
        if heading:
            end_paragraph()
            start_heading(len(heading.group(1)), heading.group(2))
        elif not line:
            end_paragraph()
        else:
            lines.append(line)
    end_section()
    return sections


def _caps_heading(text: str) -> tuple[int, str] | None:
    """Recognise a short all-capitals line, e.g. "V. PET RULES AND REGULATIONS", as a heading."""
    if not 6 <= len(text) <= 80:
        return None
    letters = [char for char in text if char.isalpha()]
    if len(letters) < 5 or len(text.split()) < 2:
        return None
    if sum(char.isupper() for char in letters) / len(letters) < 0.9:
        return None
    if sum(char.isdigit() for char in text) > 4 or text.endswith((",", ";")):
        return None  # table rows and list fragments, not headings
    level = 2 if LETTER_PREFIX_RE.match(text) and not ROMAN_PREFIX_RE.match(text) else 1
    return level, text.rstrip(":. ").strip()


def _run_in_heading(text: str) -> tuple[int, str, str] | None:
    """Split "19. GENERATOR SETS In order to reduce noise..." into a heading and the paragraph text.

    A title counts when it is two or more all-capitals words right after a number or letter
    prefix and is followed by ordinary sentence text. Prefix "3." or "IV." gives a top-level
    heading, "A." a sub-heading. Items such as "1. PIC determines ..." are left alone: one
    capitalised word is an acronym, not a title.
    """
    match = RUN_IN_PREFIX_RE.match(text)
    if not match:
        return None
    prefix, rest = match.groups()
    tokens = rest.split()
    title_tokens: list[str] = []
    for token in tokens:
        if any(char.islower() for char in token):
            break
        title_tokens.append(token)
    while title_tokens and SUB_NUMBER_RE.fullmatch(title_tokens[-1]):
        title_tokens.pop()  # "VEHICLE PARKING 8.1 In case...": 8.1 belongs to the text
    words = [token for token in title_tokens if any(char.isalpha() for char in token)]
    remainder = " ".join(tokens[len(title_tokens):])
    if len(words) < 2 or not remainder:
        return None
    title = f"{prefix} {' '.join(title_tokens)}".rstrip(",:;. ")
    if len(title) > MAX_TITLE_CHARS:
        return None
    spaced = f"{prefix} "
    level = 2 if LETTER_PREFIX_RE.match(spaced) and not ROMAN_PREFIX_RE.match(spaced) else 1
    if level == 2 and len(title_tokens) > 9:
        return None  # a sentence set in capitals ("S. A VIOLATION OF THE CONTRACTOR IS ..."), not a title
    return level, title, remainder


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
        values = [int(number) for number in numbers]
        if any(a >= b for a, b in zip(values, values[1:])):
            return "", numbers[-1]  # numbering restarted inside the passage: no reliable label
        label = f"item {numbers[0]}" if len(numbers) == 1 else f"items {numbers[0]}-{numbers[-1]}"
        return label, numbers[-1]
    if last_item:
        return f"item {last_item} (cont.)", last_item
    return "", last_item
