from django.db import models
from pgvector.django import VectorField, HnswIndex


class Category(models.TextChoices):
    RULES_AND_REGULATIONS = "rules_and_regulations", "Rules and Regulations"
    HANDBOOK = "handbook", "Handbook"
    PROCESS = "process", "Process"


class Document(models.Model):
    title = models.TextField(null=False, blank=False)
    description = models.TextField()
    # 32, not 16: "rules_and_regulations" is 21 characters and would not fit in 16.
    category = models.CharField(max_length=32, choices=Category.choices, null=False, blank=False)
    file_url = models.TextField(null=False, blank=False)
    uploaded_by = models.ForeignKey(
        "users.User",
        null=True,
        blank=False,
        on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "documents"


class DocumentChunk(models.Model):
    """One searchable passage (a section, or part of one) of an HOA document.

    Any document can be indexed, not only bylaws: the handbook mixes bylaws with other rules
    and procedures, and all of it is searched together. Rows are rebuilt from the source
    document by the ingestion step: re-ingesting a document replaces all of its chunks, so
    nothing here is edited by hand.
    """

    section_title = models.TextField(null=False, blank=False)
    # How the passage is cited to staff, e.g. "Article IV, Section 2".
    section_ref = models.CharField(max_length=200, blank=True, default="")
    content = models.TextField(null=False, blank=False)
    # Position within the source document, so passages can be shown in reading order.
    chunk_index = models.PositiveIntegerField()
    # SHA-256 of the text that was embedded, to tell whether a passage changed.
    content_hash = models.CharField(max_length=64)
    # Vectors from different embedding models cannot be compared: this records which one made it.
    embedding_model = models.CharField(max_length=100)
    # Dimensions must match settings.EMBEDDING_DIMENSIONS.
    embedding = VectorField(dimensions=768)
    source_document = models.ForeignKey(
        "documents.Document",
        null=False,
        blank=False,
        on_delete=models.CASCADE,
        related_name="chunks"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "document_chunks"
        indexes = [
            HnswIndex(
                fields=["embedding"],
                name="chunk_embedding_hnsw_idx",
                m=16,
                ef_construction=64,
                opclasses=["vector_cosine_ops"],
            )
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["source_document", "chunk_index"],
                name="chunk_unique_index_per_document",
            )
        ]

    def __str__(self):
        return self.section_ref or self.section_title[:60]
