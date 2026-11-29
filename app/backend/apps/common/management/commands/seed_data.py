"""
Seed the database with realistic mock data.

Usage:
    python manage.py seed_data
    python manage.py seed_data --id-image /path/to/sample_id.jpg
    python manage.py seed_data --seed 42            # reproducible output
    python manage.py seed_data --share-image        # upload the ID image once, reuse the key
    python manage.py seed_data --alias-emails       # every address is a +alias of USER_ADMIN_EMAIL
    python manage.py seed_data --clear              # wipe the seeded tables first (asks to confirm)
    python manage.py seed_data --clear --no-input   # ...without the prompt

What it creates
---------------
* 25 streets and 200 properties ("<house number> <street>"), vacant to begin with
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

--alias-emails (for testing real email delivery, e.g. announcement notifications)
----------------------------------------------------------------------------------
Instead of the fake domains above, every seeded address becomes a plus-address of
USER_ADMIN_EMAIL (read from .env), so all mail lands in that one inbox:

    <admin local>+<first>.<last>_<role>@<admin domain>
    e.g. admin+juan.delacruz_staff@gmail.com

where <role> is staff, board, resident or pending. Any +tag already on
USER_ADMIN_EMAIL is dropped first. The mail provider must support plus
addressing (Gmail, Outlook and most others do).

--clear
-------
Before seeding, deletes every row in the tables this command fills.
User Administrators and superusers are kept so you can still log in. The clear and
the new seed run in one transaction, so a failed seed leaves the old data in place.
Old ID image files are removed from storage only after the whole run succeeds.
"""

import re
import random
import unicodedata
import uuid
from datetime import timedelta
from pathlib import Path

from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.db.models import Q
from django.utils import timezone
from decouple import config
from faker import Faker

from apps.common.storage import get_file_storage, id_document_upload_to
from apps.common.validators import validate_email_address, validate_person_name
from apps.properties.models import OccupancyStatus, Property, Street
from apps.registrations.models import ApplicationStatus, RegistrationApplication
from apps.residents.models import Resident
from apps.users.models import User, UserRole, UserRoleAssignment

# --- Configuration -----------------------------------------------------------

# >>> Path to the ID image used for every registration application. <<<
# Must be .jpg / .jpeg / .png and at most 5 MB. Override with --id-image.
# Lives next to this file: apps/common/management/commands/seed_assets/sample_id.jpg
DEFAULT_ID_IMAGE_PATH = Path(__file__).resolve().parent / "seed_assets" / "sample_id.jpg"

DEFAULT_PASSWORD = "Password123!"

PROPERTY_COUNT = 200

STAFF_COUNT = 20
BOARD_MEMBER_COUNT = 20
RESIDENT_COUNT = 60
PENDING_COUNT = 20

REDUCED_STAFF_COUNT = 5
REDUCED_BOARD_MEMBER_COUNT = 5
REDUCED_RESIDENT_COUNT = 10

STAFF_DOMAIN = "staff.mva.com"
RESIDENT_DOMAIN = "resident.com"
PENDING_DOMAIN = "pending.com"

# Role tags used in --alias-emails addresses: <admin local>+<name>_<role>@<admin domain>
ROLE_TAG_STAFF = "staff"
ROLE_TAG_BOARD = "board"
ROLE_TAG_RESIDENT = "resident"
ROLE_TAG_PENDING = "pending"

# Chance that an optional field is filled in (a clear majority).
PROB_MIDDLE_INITIAL = 0.90
PROB_PHONE = 0.90

# Flip to False to leave owned units "vacant", exactly as approve_application does.
MARK_OWNED_UNITS_OCCUPIED = True

HOUSE_NUMBER_RANGE = range(1, 41)  # House numbers 1-40 on each street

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
        parser.add_argument(
            "--alias-emails",
            action="store_true",
            help="Use plus-aliases of USER_ADMIN_EMAIL for every seeded address "
                 "(<admin local>+<first>.<last>_<role>@<admin domain>) so real emails "
                 "all reach the admin's inbox.",
        )
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Delete all rows in the seeded tables (applications, residents, properties, "
                 "streets, users except User Administrators/superusers) before seeding.",
        )
        parser.add_argument(
            "--no-input", "--noinput",
            action="store_false",
            dest="interactive",
            help="Don't ask for confirmation before --clear.",
        )

    # ------------------------------------------------------------------ entry

    def handle(self, *args, **options):
        global STAFF_COUNT, BOARD_MEMBER_COUNT, RESIDENT_COUNT

        if options["alias_emails"]:
            STAFF_COUNT = REDUCED_STAFF_COUNT
            BOARD_MEMBER_COUNT = REDUCED_BOARD_MEMBER_COUNT
            RESIDENT_COUNT = REDUCED_RESIDENT_COUNT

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

        # (local, domain) of USER_ADMIN_EMAIL, or None if it's unset/invalid.
        admin_email_parts = self._admin_email_parts()
        if options["alias_emails"] and admin_email_parts is None:
            raise CommandError(
                "--alias-emails needs a valid USER_ADMIN_EMAIL in your .env "
                "(see .env.example)."
            )
        self.alias_base = admin_email_parts if options["alias_emails"] else None

        self.image_filename, self.image_bytes = self._load_image(Path(options["id_image"]).expanduser())

        password = options["password"]
        try:
            validate_password(password)
        except ValidationError as exc:
            raise CommandError("--password does not satisfy the password policy: " + " ".join(exc.messages))
        self.password_hash = make_password(password)  # hashed once, reused everywhere

        clear = options["clear"]
        if clear:
            if options["interactive"] and not self._confirm_clear():
                raise CommandError("Cancelled; nothing was changed.")
        else:
            self._refuse_if_already_seeded(admin_email_parts)
        self.storage = get_file_storage()

        cleared, old_image_keys = {}, set()
        try:
            with transaction.atomic():
                if clear:
                    cleared, old_image_keys = self._clear()
                summary = self._seed()
        except Exception:
            self._discard_uploads()
            raise

        if cleared:
            self.stdout.write(self.style.WARNING("Cleared existing data:"))
            for label, count in cleared.items():
                self.stdout.write(f"  {label}: {count}")
            # Only now that the new data is committed: drop the old rows' ID images.
            self._delete_files(old_image_keys - set(self.uploaded))

        self.stdout.write(self.style.SUCCESS("Seeding complete."))
        for label, count in summary.items():
            self.stdout.write(f"  {label}: {count}")
        self.stdout.write(f"  ID image objects uploaded: {len(self.uploaded)}")
        if self.alias_base:
            local, domain = self.alias_base
            self.stdout.write(
                f"Emails are aliases of {local}@{domain}: "
                f"{local}+<first>.<last>_<role>@{domain}"
            )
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

    @staticmethod
    def _admin_email_parts():
        """Split USER_ADMIN_EMAIL into (local, domain), dropping any existing +tag."""
        email = (config("USER_ADMIN_EMAIL", default="") or "").strip()
        if not email:
            return None
        try:
            validate_email_address(email)
        except ValidationError:
            return None
        local, domain = email.rsplit("@", 1)
        return local.split("+", 1)[0], domain.lower()

    def _confirm_clear(self):
        db = connection.settings_dict
        self.stdout.write(self.style.WARNING(
            f"--clear will DELETE all registration applications, residents, properties, streets "
            f"and users (except User Administrators/superusers) in database "
            f"'{db.get('NAME')}' on {db.get('HOST') or 'localhost'}."
        ))
        return input("Type 'yes' to continue: ").strip().lower() == "yes"

    def _refuse_if_already_seeded(self, admin_email_parts):
        # Checks both address styles, whichever this run uses, so a plain run after
        # an aliased one (or the reverse) still doesn't duplicate everything.
        q = Q()
        for domain in (STAFF_DOMAIN, RESIDENT_DOMAIN, PENDING_DOMAIN):
            q |= Q(email__iendswith=f"@{domain}")
        if admin_email_parts:
            local, domain = admin_email_parts
            q |= Q(email__istartswith=f"{local}+", email__iendswith=f"@{domain}")
        if User.objects.filter(q).exists() or RegistrationApplication.objects.filter(q).exists():
            raise CommandError(
                "Seed data already exists (accounts or applications on the seed email domains, "
                "or +aliases of USER_ADMIN_EMAIL). "
                "Remove it first so the run doesn't create duplicates."
            )

    # ---------------------------------------------------------------- clear

    def _clear(self):
        """Delete the seeded tables' rows (keeping admins). Returns (counts, ID image keys to delete later)."""
        image_keys = set()
        for model in (RegistrationApplication, Resident):
            image_keys.update(k for k in model.objects.values_list("id_document", flat=True) if k)

        kept_users = Q(role_assignments__role=UserRole.USER_ADMINISTRATOR) | Q(is_superuser=True)
        users = User.objects.exclude(pk__in=User.objects.filter(kept_users).values("pk"))

        # Order matters: Property -> Street is PROTECT, so properties go before streets.
        counts = {
            "Registration applications": RegistrationApplication.objects.all().delete()[0],
            "Residents": Resident.objects.all().delete()[0],
            "Properties": Property.objects.all().delete()[0],
            "Streets": Street.objects.all().delete()[0],
        }
        user_count = users.count()
        users.delete()  # cascades to role assignments, auth tokens, announcement views
        counts["Users (admins kept)"] = user_count

        # Admins' unique emails are still taken; make sure the new seed can't collide with them.
        self.used_emails.update(e.lower() for e in User.objects.values_list("email", flat=True))
        return counts, image_keys

    # ----------------------------------------------------------------- main

    def _seed(self):
        properties = self._create_properties()
        staff = self._create_staff()

        # Distinct vacant units: first 80 go to residents, last 20 to pending applicants.
        total_residents = BOARD_MEMBER_COUNT + RESIDENT_COUNT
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
        streets = [Street.objects.get_or_create(name=name)[0] for name in STREETS]

        # Spread the properties evenly over the streets; the first few streets take the remainder.
        per_street = [PROPERTY_COUNT // len(streets)] * len(streets)
        for i in range(PROPERTY_COUNT % len(streets)):
            per_street[i] += 1

        objs, stamps = [], []
        for street, count in zip(streets, per_street):
            for number in sorted(self.rng.sample(HOUSE_NUMBER_RANGE, count)):
                objs.append(Property(
                    house_number=str(number),
                    street=street,
                    owner=None,
                    occupancy_status=OccupancyStatus.VACANT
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
                email=self._email(STAFF_DOMAIN, person, ROLE_TAG_STAFF),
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
        for index, unit in enumerate(units):
            person = self._person()
            role_tag = ROLE_TAG_BOARD if index in board_indexes else ROLE_TAG_RESIDENT
            submitted_at = self._days_ago(30, 360)
            reviewed_at = submitted_at + timedelta(hours=self.rng.uniform(2, 96))
            image_key = self._store_id_image()

            persons.append(person)
            submitted.append(submitted_at)
            reviewed.append(reviewed_at)
            image_keys.append(image_key)
            applications.append(RegistrationApplication(
                reference_no=self._reference_no(submitted_at),
                email=self._email(RESIDENT_DOMAIN, person, role_tag),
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
                email=self._email(PENDING_DOMAIN, person, ROLE_TAG_PENDING),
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
            phone = f"{self.rng.choice(PHONE_PREFIXES)}{self.rng.randint(0, 9999999):07d}"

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

    def _email(self, domain, person, role_tag):
        first, last = self._slug(person["first_name"]), self._slug(person["last_name"])
        if self.alias_base:
            return self._alias_email(first, last, role_tag)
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

    def _alias_email(self, first, last, role_tag):
        """<admin local>+<first>.<last>_<role>@<admin domain>; a number is added to the name on a clash."""
        local, domain = self.alias_base
        name = ".".join(part for part in (first, last) if part) or "user"
        email = f"{local}+{name}_{role_tag}@{domain}"
        n = 2
        while email.lower() in self.used_emails:
            email = f"{local}+{name}{n}_{role_tag}@{domain}"
            n += 1
        self.used_emails.add(email.lower())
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
        self._delete_files(self.uploaded)

    def _delete_files(self, keys):
        for key in keys:
            try:
                self.storage.delete(key)
            except Exception as exc:  # best effort
                self.stderr.write(f"Could not delete stored file {key}: {exc}")
