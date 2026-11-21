"""Smoke test for the Gemini setup. Makes three small API calls.

    python manage.py ai_check

It checks, in order: the key works, the embedding model returns vectors of the size the
`bylaws` table expects, and structured JSON output works with the generation model. It also
prints how similar a relevant and an unrelated passage are to a sample complaint, which is
the first data point for choosing RAG_MIN_SIMILARITY.
"""

import json

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.ai.client import DocumentText, get_client
from apps.ai.exceptions import AIError

SAMPLE_COMPLAINT = "My neighbor's dog barks all night and I can't sleep."
RELEVANT_PASSAGE = DocumentText(
    "Quiet hours",
    "Residents shall keep noise, including animal noise, to a minimum between 10:00 pm and 6:00 am.",
)
UNRELATED_PASSAGE = DocumentText(
    "Swimming pool",
    "The community swimming pool is open daily from 8:00 am to 8:00 pm. Guests must be accompanied by a resident.",
)

SCHEMA = {
    "type": "object",
    "properties": {
        "category": {"type": "string", "enum": ["noise", "parking", "other"]},
        "summary": {"type": "string"},
    },
    "required": ["category", "summary"],
}


class Command(BaseCommand):
    help = "Smoke-test the Gemini setup (embedding size, similarity, structured output)."

    def handle(self, *args, **options):
        try:
            client = get_client()
            self.stdout.write(f"Embedding model:  {client.embedding_model}")
            self.stdout.write(f"Generation model: {client.generation_model}")

            query = client.embed_query(SAMPLE_COMPLAINT)
            relevant, unrelated = client.embed_documents([RELEVANT_PASSAGE, UNRELATED_PASSAGE])
            self.stdout.write(self.style.SUCCESS(f"Embeddings OK: {len(query)} dimensions (table expects {settings.EMBEDDING_DIMENSIONS})."))
            self.stdout.write(f"  similarity to relevant passage:  {_cosine(query, relevant):.3f}")
            self.stdout.write(f"  similarity to unrelated passage: {_cosine(query, unrelated):.3f}")

            result = client.generate(
                system="You classify homeowners-association concerns. Answer only with JSON.",
                prompt=f"Concern: {SAMPLE_COMPLAINT}",
                response_schema=SCHEMA,
            )
            parsed = json.loads(result.text)
            self.stdout.write(self.style.SUCCESS(f"Generation OK: {parsed}"))
            self.stdout.write(f"  tokens: prompt={result.prompt_tokens} completion={result.completion_tokens}")
        except AIError as exc:
            raise CommandError(f"[{exc.code}] {exc}") from exc
        except json.JSONDecodeError as exc:
            raise CommandError(f"Gemini did not return valid JSON: {exc}") from exc


def _cosine(a, b) -> float:
    # Both vectors are unit length, so the dot product is the cosine similarity.
    return sum(x * y for x, y in zip(a, b))
