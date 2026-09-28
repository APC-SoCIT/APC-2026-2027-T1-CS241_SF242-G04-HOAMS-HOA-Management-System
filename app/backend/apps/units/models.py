from django.db import models


class OccupancyStatus(models.TextChoices):
    OCCUPIED = "occupied", "Occupied"
    VACANT = "vacant", "Vacant"


class Unit(models.Model):
    unit_number = models.CharField(max_length=20)
    address = models.TextField()
    owner_id = models.ForeignKey(
        "residents.Resident",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="units",
    )
    occupancy_status = models.CharField(max_length=20, choices=OccupancyStatus.choices, default=OccupancyStatus.VACANT)
    is_for_rent = models.BooleanField(default=False)
    rent_listed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "units"

    def __str__(self):
        return self.unit_number