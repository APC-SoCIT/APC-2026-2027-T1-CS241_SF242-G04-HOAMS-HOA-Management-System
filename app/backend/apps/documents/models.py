from django.db import models
from pgvector.django import VectorField, HnswIndex


class Category(models.TextChoices):
    RULES_AND_REGULATIONS = "rules_and_regulations", "Rules and Regulations"
    HANDBOOK = "handbook", "Handbook"
    PROCESS = "process", "Process"


class Document(models.Model):
    title = models.TextField(null=False, blank=False)
    description = models.TextField()
    category = models.CharField(max_length=16, choices=Category.choices, null=False, blank=False)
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


class Bylaw(models.Model):
    section_title = models.TextField(null=False, blank=False)
    content = models.TextField(null=False, blank=False)
    embedding = VectorField(dimensions=768)
    source_document = models.ForeignKey(
        "documents.Document",
        null=False,
        blank=False,
        on_delete=models.CASCADE
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bylaws"
        indexes = [
            HnswIndex(
                fields=["embedding"],
                name="bylaw_embedding_hnsw_idx",
                m=16,
                ef_construction=64,
                opclass="vector_cosine_ops",
            )
        ]
