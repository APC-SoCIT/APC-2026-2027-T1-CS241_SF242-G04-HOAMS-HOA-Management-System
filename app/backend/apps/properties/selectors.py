from django.db.models import QuerySet

from .models import Property


def list_properties() -> QuerySet[Property]:
    """Every property, with the owner and the owner's user loaded for the serializer.

    Ordered so pagination is stable (block_and_lot is not unique in the schema,
    so id breaks ties).
    """
    return Property.objects.select_related("owner__user").order_by("block_and_lot", "id")


def list_properties_owned_by(*, user_id: int) -> QuerySet[Property]:
    """Only the properties whose owner is the given user."""
    return list_properties().filter(owner__user_id=user_id)
