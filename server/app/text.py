"""Splitting text into sentences for translation, and putting it back together.

Line breaks are kept (OCR text from signs and labels is line-based). Each line is split into
sentences at . ! ? । and very long sentences are cut at word boundaries so they fit the model
(IndicTrans2 is used with max_length=256 tokens).
"""

import re

SENTENCE_END = re.compile(r"(?<=[.!?।|])\s+")
MAX_SENTENCE_CHARS = 400


def _chunk_long(sentence: str, limit: int = MAX_SENTENCE_CHARS) -> list[str]:
    if len(sentence) <= limit:
        return [sentence]
    chunks, current = [], ""
    for word in sentence.split():
        if current and len(current) + 1 + len(word) > limit:
            chunks.append(current)
            current = word
        else:
            current = f"{current} {word}" if current else word
    if current:
        chunks.append(current)
    return chunks


def split_for_translation(text: str) -> tuple[list[str], list[int]]:
    """Return (sentences, counts): every sentence to translate, and how many belong to each line.

    A count of 0 marks a blank line, which is kept as a blank line in the output.
    """
    sentences: list[str] = []
    counts: list[int] = []
    for line in text.strip().split("\n"):
        parts = [p.strip() for p in SENTENCE_END.split(line.strip()) if p.strip()]
        pieces = [chunk for part in parts for chunk in _chunk_long(part)]
        sentences.extend(pieces)
        counts.append(len(pieces))
    return sentences, counts


def join_translation(translated: list[str], counts: list[int]) -> str:
    """Rebuild the text: sentences of the same line joined by spaces, lines by newlines."""
    lines, i = [], 0
    for n in counts:
        lines.append(" ".join(translated[i : i + n]))
        i += n
    return "\n".join(lines)
