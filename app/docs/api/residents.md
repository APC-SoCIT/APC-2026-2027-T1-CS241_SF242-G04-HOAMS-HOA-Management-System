# Residents

[← API overview](README.md)

Prefix: `/api/residents/`

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`.

Resident profiles are created when a [registration](registrations.md#post-apiregistrationsidapprove) is approved.

---

## Shared objects

### Resident

```json
{
  "id": 4,
  "first_name": "Maria",
  "middle_initial": "L.",
  "last_name": "Santos",
  "email": "maria@example.com",
  "phone": "09171234567",
  "unit": { "id": 3, "block_and_lot": "B5 L12", "address": "12 Sampaguita St." },
  "roles": ["resident"],
  "created_at": "2026-10-19T02:00:00.000000Z",
  "updated_at": "2026-10-19T02:00:00.000000Z"
}
```

`unit` is `null` if the resident has no unit. Note that the Resident `id` is **not** the [User](users.md#user) `id`.

---

## Endpoints

### `GET /api/residents/`

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth |

**200 OK:** array of [Resident](#resident). Not paginated, no defined ordering.

---

### `GET /api/residents/{id}/`

| | |
|---|---|
| **Access** | The resident themselves (their own record), or Staff |
| **Path** | `id` (integer): **Resident** id (not User id) |

**200 OK:** a [Resident](#resident). **Errors:** 401, 403, 404.
