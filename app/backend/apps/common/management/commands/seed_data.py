"""
Seed the database with realistic mock data.

Usage:
    python manage.py seed_data
    python manage.py seed_data --id-image /path/to/sample_id.jpg
    python manage.py seed_data --seed 42            # reproducible output
    python manage.py seed_data --share-image        # upload the ID image once, reuse the key

What it creates
---------------
* 200 properties ("Block x Lot y"), not for rent, vacant to begin with
* 20 staff accounts           (@staff.mva.com, administrative_staff role)
* 80 resident accounts        (@resident.com), each with an APPROVED application
      - 20 board members      (resident + board_member roles)
      - 60 plain residents    (resident role)
* 20 PENDING applications     (@pending.com)

Resident units are picked from the vacant properties. Like the real approval
flow, the unit's `owner` is set to the new Resident; because somebody now lives
there, the unit is also flipped to "occupied" (see MARK_OWNED_UNITS_OCCUPIED).
Pending applicants get distinct, still-unowned units.

All seeded accounts share one password (printed at the end; --password to change
it). It is hashed once, so seeding 100 users doesn't spend minutes in PBKDF2.
"""

import re
import random
import unicodedata
import uuid
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from faker import Faker

from apps.common.storage import get_resident_id_storage, id_document_upload_to
from apps.common.validators import validate_person_name
from apps.properties.models import OccupancyStatus, Property
from apps.registrations.models import ApplicationStatus, RegistrationApplication
from apps.residents.models import Resident
from apps.users.models import User, UserRole, UserRoleAssignment

# --- Configuration -----------------------------------------------------------

# >>> Path to the ID image used for every registration application. <<<
# Must be .jpg / .jpeg / .png and at most 5 MB. Override with --id-image.
DEFAULT_ID_IMAGE_PATH = Path(settings.BASE_DIR) / "seed_assets" / "sample_id.jpg"

DEFAULT_PASSWORD = "Password123!"

PROPERTY_COUNT = 200
STAFF_COUNT = 20
BOARD_MEMBER_COUNT = 20
REGULAR_RESIDENT_COUNT = 60
PENDING_COUNT = 20

STAFF_DOMAIN = "staff.mva.com"
RESIDENT_DOMAIN = "resident.com"
PENDING_DOMAIN = "pending.com"

# Chance that an optional field is filled in (a clear majority).
PROB_MIDDLE_INITIAL = 0.90
PROB_PHONE = 0.90

# Flip to False to leave owned units "vacant", exactly as approve_application does.
MARK_OWNED_UNITS_OCCUPIED = True

ADDRESS_AREA = "Metro Manila, Philippines"
BLOCK_RANGE = range(1, 26)  # Blocks 1-25
LOT_RANGE = range(1, 13)    # Lots 1-12 (300 combinations; 200 are picked)

STREETS = [
    "Narra St.", "Mahogany St.", "Acacia St.", "Molave St.", "Yakal St.",
    "Ipil St.", "Kamagong St.", "Tindalo St.", "Apitong St.", "Lauan St.",
    "Dao St.", "Banaba St.", "Balete St.", "Bayabas St.", "Kamuning St.",
    "Santol St.", "Mabolo St.", "Atis St.", "Sampaguita St.", "Jasmine St.",
    "Orchid St.", "Rosal St.", "Gumamela St.", "Ilang-Ilang St.", "Waling-Waling St.",
]

# Globe / Smart / DITO style mobile prefixes, all of the form 09XX.
PHONE_PREFIXES = [
    "0905", "0906", "0915", "0916", "0917", "0926", "0927", "0935",
    "0936", "0945", "0953", "0956", "0961", "0965", "0966", "0975",
    "0977", "0995", "0997",
]

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024


class Command(BaseCommand):
    help = "Seed properties, staff, residents and registration applications with Faker data."

    def add_arguments(self, parser):
        parser.add_argument(
            "--id-image",
            default=str(DEFAULT_ID_IMAGE_PATH),
            help=f"ID image used for every application (default: {DEFAULT_ID_IMAGE_PATH}).",
        )
        parser.add_argument(
            "--password",
            default=DEFAULT_PASSWORD,
            help="Password shared by all seeded accounts (must satisfy the password policy).",
        )
        parser.add_argument("--seed", type=int, default=None, help="RNG seed for reproducible data.")
        parser.add_argument("--locale", default="en_PH", help="Faker locale (default: en_PH).")
        parser.add_argument(
            "--share-image",
            action="store_true",
            help="Upload the ID image once and point every row at that one object "
                 "(faster, less storage) instead of uploading one copy per application.",
        )

    # ------------------------------------------------------------------ entry

    def handle(self, *args, **options):
        seed = options["seed"]
        self.rng = random.Random(seed)
        if seed is not None:
            Faker.seed(seed)
        self.fake = Faker(options["locale"])
        self.now = timezone.now()
        self.used_emails = set()
        self.uploaded = []              # storage keys written by this run (for cleanup)
        self.shared_image_key = None
        self.share_image = options["share_image"]

        self.image_filename, self.image_bytes = self._load_image(Path(options["id_image"]).expanduser())

        password = options["password"]
        try:
            validate_password(password)
        except ValidationError as exc:
            raise CommandError("--password does not satisfy the password policy: " + " ".join(exc.messages))
        self.password_hash = make_password(password)  # hashed once, reused everywhere

        self._refuse_if_already_seeded()
        self.storage = get_resident_id_storage()

        try:
            with transaction.atomic():
                summary = self._seed()
        except Exception:
            self._discard_uploads()
            raise

        self.stdout.write(self.style.SUCCESS("Seeding complete."))
        for label, count in summary.items():
            self.stdout.write(f"  {label}: {count}")
        self.stdout.write(f"  ID image objects uploaded: {len(self.uploaded)}")
        self.stdout.write(f"All seeded accounts use the password: {password}")

    # --------------------------------------------------------------- guards

    def _load_image(self, path: Path):
        if not path.is_file():
            raise CommandError(
                f"ID image not found: {path}\n"
                "Set DEFAULT_ID_IMAGE_PATH in this file or pass --id-image /path/to/image.jpg"
            )
        if path.suffix.lower() not in ALLOWED_IMAGE_EXTENSIONS:
            raise CommandError("The ID image must be a .jpg, .jpeg or .png file.")
        data = path.read_bytes()
        if len(data) > MAX_IMAGE_BYTES:
            raise CommandError("The ID image must be 5 MB or smaller.")
        return path.name, data

    def _refuse_if_already_seeded(self):
        q = Q()
        for domain in (STAFF_DOMAIN, RESIDENT_DOMAIN, PENDING_DOMAIN):
            q |= Q(email__iendswith=f"@{domain}")
        if User.objects.filter(q).exists() or RegistrationApplication.objects.filter(q).exists():
            raise CommandError(
                "Seed data already exists (accounts or applications on the seed email domains). "
                "Remove it first so the run doesn't create duplicates."
            )

    # ----------------------------------------------------------------- main

    def _seed(self):
        properties = self._create_properties()
        staff = self._create_staff()

        # Distinct vacant units: first 80 go to residents, last 20 to pending applicants.
        total_residents = BOARD_MEMBER_COUNT + REGULAR_RESIDENT_COUNT
        units = self.rng.sample(properties, total_residents + PENDING_COUNT)
        resident_units, pending_units = units[:total_residents], units[total_residents:]

        residents = self._create_residents(staff, resident_units)
        self._create_pending_applications(pending_units)

        return {
            "Properties": len(properties),
            "Staff accounts": len(staff),
            "Resident accounts": len(residents),
            "  of which board members": BOARD_MEMBER_COUNT,
            "Approved applications": len(residents),
            "Pending applications": PENDING_COUNT,
        }

    # ------------------------------------------------------------ properties

    def _create_properties(self):
        existing = set(Property.objects.values_list("block_and_lot", flat=True))
        combos = [(b, l) for b in BLOCK_RANGE for l in LOT_RANGE if f"Block {b} Lot {l}" not in existing]
        if len(combos) < PROPERTY_COUNT:
            raise CommandError("Not enough free Block/Lot combinations; widen BLOCK_RANGE / LOT_RANGE.")
        chosen = sorted(self.rng.sample(combos, PROPERTY_COUNT))

        street_by_block = dict(zip(BLOCK_RANGE, self.rng.sample(STREETS, len(BLOCK_RANGE))))
        objs, stamps = [], []
        for block, lot in chosen:
            objs.append(Property(
                block_and_lot=f"Block {block} Lot {lot}",
                street_address=f"Blk {block} Lot {lot}, {street_by_block[block]}, {ADDRESS_AREA}",
                owner=None,
                occupancy_status=OccupancyStatus.VACANT,
                is_for_rent=False,
                rent_listed_at=None,
            ))
            stamps.append(self._days_ago(540, 1000))

        Property.objects.bulk_create(objs)
        self._backdate(Property, objs, stamps)
        return objs

    # ----------------------------------------------------------------- staff

    def _create_staff(self):
        users, stamps = [], []
        for _ in range(STAFF_COUNT):
            person = self._person()
            users.append(User(
                email=self._email(STAFF_DOMAIN, person),
                password=self.password_hash,
                **person,
            ))
            stamps.append(self._days_ago(400, 900))  # before any application was reviewed

        User.objects.bulk_create(users)
        self._backdate(User, users, stamps)
        UserRoleAssignment.objects.bulk_create(
            [UserRoleAssignment(user=u, role=UserRole.ADMINISTRATIVE_STAFF) for u in users]
        )
        return users

    # ------------------------------------------------------------- residents

    def _create_residents(self, staff, units):
        total = len(units)
        board_indexes = set(self.rng.sample(range(total), BOARD_MEMBER_COUNT))

        persons, applications, submitted, reviewed, image_keys = [], [], [], [], []
        for unit in units:
            person = self._person()
            submitted_at = self._days_ago(30, 360)
            reviewed_at = submitted_at + timedelta(hours=self.rng.uniform(2, 96))
            image_key = self._store_id_image()

            persons.append(person)
            submitted.append(submitted_at)
            reviewed.append(reviewed_at)
            image_keys.append(image_key)
            applications.append(RegistrationApplication(
                reference_no=self._reference_no(submitted_at),
                email=self._email(RESIDENT_DOMAIN, person),
                # Same as approve_application: the hash moves to the user, the
                # application keeps an unusable password.
                password=make_password(None),
                unit=unit,
                id_document=image_key,
                status=ApplicationStatus.APPROVED,
                reviewed_by=self.rng.choice(staff),
                reviewed_at=reviewed_at,
                rejection_reason="",
                **person,
            ))

        RegistrationApplication.objects.bulk_create(applications)
        for app, ts in zip(applications, submitted):
            app.submitted_at = ts
        RegistrationApplication.objects.bulk_update(applications, ["submitted_at"])

        users = [
            User(email=app.email, password=self.password_hash, **person)
            for app, person in zip(applications, persons)
        ]
        User.objects.bulk_create(users)
        self._backdate(User, users, reviewed)  # account exists from approval time

        roles = []
        for index, user in enumerate(users):
            roles.append(UserRoleAssignment(user=user, role=UserRole.RESIDENT))
            if index in board_indexes:
                roles.append(UserRoleAssignment(user=user, role=UserRole.BOARD_MEMBER))
        UserRoleAssignment.objects.bulk_create(roles)

        residents = [
            Resident(
                user=user,
                unit=unit,
                id_document=image_key,
                registration_application=app,
            )
            for user, unit, image_key, app in zip(users, units, image_keys, applications)
        ]
        Resident.objects.bulk_create(residents)
        self._backdate(Resident, residents, reviewed)

        # Hand the units over to their new owners.
        for unit, resident, reviewed_at in zip(units, residents, reviewed):
            unit.owner = resident
            if MARK_OWNED_UNITS_OCCUPIED:
                unit.occupancy_status = OccupancyStatus.OCCUPIED
            unit.updated_at = reviewed_at
        Property.objects.bulk_update(units, ["owner", "occupancy_status", "updated_at"])
        return residents

    # --------------------------------------------------- pending applications

    def _create_pending_applications(self, units):
        applications, submitted = [], []
        for unit in units:
            person = self._person()
            submitted_at = self._days_ago(0.05, 14)  # recent: they are still waiting
            submitted.append(submitted_at)
            applications.append(RegistrationApplication(
                reference_no=self._reference_no(submitted_at),
                email=self._email(PENDING_DOMAIN, person),
                password=self.password_hash,  # the password the applicant chose
                unit=unit,
                id_document=self._store_id_image(),
                status=ApplicationStatus.PENDING,
                **person,
            ))

        RegistrationApplication.objects.bulk_create(applications)
        for app, ts in zip(applications, submitted):
            app.submitted_at = ts
        RegistrationApplication.objects.bulk_update(applications, ["submitted_at"])

    # --------------------------------------------------------------- helpers

    def _days_ago(self, min_days, max_days):
        return self.now - timedelta(days=self.rng.uniform(min_days, max_days))

    @staticmethod
    def _backdate(model, objs, stamps):
        """auto_now(_add) ignores supplied values on insert, so rewrite them afterwards."""
        for obj, ts in zip(objs, stamps):
            obj.created_at = ts
            obj.updated_at = ts
        model.objects.bulk_update(objs, ["created_at", "updated_at"])

    def _clean_name(self, producer):
        """Faker occasionally returns suffixes/titles; keep only what the DB constraint accepts."""
        for _ in range(25):
            value = producer().strip()
            try:
                validate_person_name(value)
                return value
            except ValidationError:
                continue
        raise CommandError("Faker could not produce a valid name; try another --locale.")

    def _person(self):
        first = self._clean_name(self.fake.first_name)
        last = self._clean_name(self.fake.last_name)

        middle_initial = ""
        if self.rng.random() < PROB_MIDDLE_INITIAL:
            letter = self.rng.choice("ABCDEFGHIJKLMNOPRSTUVY")
            middle_initial = f"{letter}." if self.rng.random() < 0.7 else letter

        phone = ""
        if self.rng.random() < PROB_PHONE:
            phone = (
                f"{self.rng.choice(PHONE_PREFIXES)}-"
                f"{self.rng.randint(0, 999):03d}-{self.rng.randint(0, 9999):04d}"
            )

        return {
            "first_name": first,
            "last_name": last,
            "middle_initial": middle_initial,
            "phone": phone,
        }

    @staticmethod
    def _slug(text):
        ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
        return re.sub(r"[^a-z0-9]", "", ascii_text.lower())

    def _email(self, domain, person):
        first, last = self._slug(person["first_name"]), self._slug(person["last_name"])
        patterns = [
            lambda: f"{first}.{last}",
            lambda: f"{first}{last}",
            lambda: f"{first[:1]}{last}",
            lambda: f"{last}.{first}",
            lambda: f"{first}_{last}",
        ]
        local = self.rng.choice(patterns)()
        if self.rng.random() < 0.35:
            local += str(self.rng.randint(1, 99))
        email = f"{local}@{domain}"
        while email in self.used_emails:
            email = f"{local}{self.rng.randint(1, 9999)}@{domain}"
        self.used_emails.add(email)
        return email

    def _reference_no(self, submitted_at):
        """Same shape as generate_reference_no (MVA-{year}-{8 chars}) but using the submission year."""
        return f"MVA-{submitted_at.year}-{uuid.uuid4().hex[:8].upper()}"

    # --------------------------------------------------------------- storage

    def _store_id_image(self):
        """Upload the ID image and return its storage key (a fresh key per call unless --share-image)."""
        if self.share_image and self.shared_image_key:
            return self.shared_image_key
        key = self.storage.save(
            id_document_upload_to(None, self.image_filename),
            ContentFile(self.image_bytes),
        )
        self.uploaded.append(key)
        if self.share_image:
            self.shared_image_key = key
        return key

    def _discard_uploads(self):
        """The DB transaction rolled back, so don't leave orphaned files in the bucket."""
        for key in self.uploaded:
            try:
                self.storage.delete(key)
            except Exception as exc:  # best effort
                self.stderr.write(f"Could not delete uploaded file {key}: {exc}")
