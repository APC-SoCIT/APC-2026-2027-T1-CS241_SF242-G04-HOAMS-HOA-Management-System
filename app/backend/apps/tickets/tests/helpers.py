import json

from apps.documents.models import DocumentChunk
from apps.residents.models import Resident
from apps.tickets.models import ConcernTicket
from apps.tickets.services import generate_ticket_code
from apps.users.models import User

CONCERN = "The dog next door barks all night."


def reply(**overrides) -> str:
    """A valid model reply as JSON text. Pass fields to change them."""
    data = {
        "summary": "A neighbour's dog barks every night.",
        "cited_passages": [1],
        "no_relevant_section": False,
        "category": "noise",
        "priority": "medium",
        "confidence": "high",
    }
    return json.dumps({**data, **overrides})


def make_ticket(description=CONCERN, **fields) -> ConcernTicket:
    return ConcernTicket.objects.create(ticket_code=generate_ticket_code(), description=description, **fields)


def make_resident(email="rita@example.com") -> Resident:
    user = User.objects.create_user(email, first_name="Rita", last_name="Resident")
    return Resident.objects.create(user=user)


def index_passage(document, client, *, index=0, text=CONCERN, ref="Quiet hours") -> DocumentChunk:
    """A passage whose vector is the fake client's vector for `text`, so a query for `text` finds it."""
    return DocumentChunk.objects.create(
        source_document=document,
        chunk_index=index,
        section_ref=ref,
        section_title=ref,
        content=f"Content for {ref}",
        content_hash="0" * 64,
        embedding_model=client.embedding_model,
        embedding=client.embed_query(text),
    )
