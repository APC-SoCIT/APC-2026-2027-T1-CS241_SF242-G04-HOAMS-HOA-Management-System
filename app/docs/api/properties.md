# Properties

[← API overview](README.md)

Prefix: `/api/properties/`

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`. A `user_administrator` is **not** a property manager and has no access to the list or to write operations. Endpoints without a dedicated rate limit fall under the general limits in the [README](README.md#rate-limits).

A property is a single unit (house and lot) in the community. Staff manage every property. A resident can read only the properties they own (see [Access](#access)).

- [Property object](#shared-objects) · [Enumerations](#enumerations) · [Access](#access)
- [`GET /api/properties/`](#get-apiproperties) · [`POST /api/properties/`](#post-apiproperties)
- [`GET /api/properties/{id}/`](#get-apipropertiesid) · [`PATCH /api/properties/{id}/`](#patch-apipropertiesid) · [`DELETE /api/properties/{id}/`](#delete-apipropertiesid)
- [Examples](#examples)

---

## Shared objects

### Property

Returned by every endpoint that returns a property (list items use the same shape).

```json
{
  "id": 3,
  "block_and_lot": "B5 L12",
  "street_address": "12 Sampaguita St.",
  "owner": 4,
  "owner_name": "Maria Santos",
  "owner_email": "maria@example.com",
  "occupancy_status": "occupied",
  "occupancy_status_display": "Occupied",
  "created_at": "2026-10-18T07:21:05.123456Z",
  "updated_at": "2026-10-19T02:00:00.000000Z"
}
```

| Field | Type | Writable | Notes |
|---|---|---|---|
| `id` | integer | no | |
| `block_and_lot` | string | yes | Max 20 characters. Unique, compared case-insensitively. See [Validation](#validation) |
| `street_address` | string | yes | Free text, no length limit |
| `owner` | integer or `null` | yes | **Resident** id (not User id), or `null` for no owner. See the [Resident](residents.md#resident) object |
| `owner_name` | string or `null` | no | `"<first_name> <last_name>"` of the owner's account. `null` when there is no owner |
| `owner_email` | string or `null` | no | The owner's account email. `null` when there is no owner |
| `occupancy_status` | string | yes | See [Enumerations](#enumerations). Defaults to `vacant` on create |
| `occupancy_status_display` | string | no | Human-readable label (`Occupied`, `Vacant`) |
| `created_at`, `updated_at` | string | no | ISO 8601, UTC |

`owner` is a separate link from the residents assigned to a unit (the `unit` shown on a [Resident](residents.md#resident)). Setting or clearing `owner` does not add or remove any resident from the unit.

### Enumerations

| Field | Values | Default |
|---|---|---|
| `occupancy_status` | `occupied`, `vacant` | `vacant` |

---

## Access

| Endpoint | Who |
|---|---|
| `GET /api/properties/` | Staff |
| `POST /api/properties/` | Staff |
| `GET /api/properties/{id}/` | Staff, or the resident who owns that property |
| `PATCH /api/properties/{id}/` | Staff |
| `DELETE /api/properties/{id}/` | Staff |

- Any signed-in user who is not Staff can only ever load the properties they own. Asking for anyone else's property returns `404 not_found`, the same as an id that does not exist, never `403`. A property with no owner is not readable by non-Staff.
- A property's owner can read it but cannot edit or delete it (`403 permission_denied`).

---

## Validation

| Field | Rule | Error code |
|---|---|---|
| `block_and_lot` | Required on create. Non-blank, max 20 characters. Leading and trailing spaces are removed before saving. Must not match another property's block and lot, ignoring case (`b5 l12` clashes with `B5 L12`). On edit, a property is not compared with itself | `required`, `blank`, `max_length`, `unique` |
| `street_address` | Required on create. Non-blank | `required`, `blank` |
| `owner` | Optional. An existing Resident id, or `null` | `does_not_exist`, `incorrect_type` |
| `occupancy_status` | Optional. `occupied` or `vacant` | `invalid_choice` |

The duplicate check is a message on the `block_and_lot` field: "A property with this block and lot already exists." Errors use the [standard envelope](README.md#errors).

---

## Endpoints

### `GET /api/properties/`

List all properties.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth |

**Query parameters** (both optional)

| Param | Values | Notes |
|---|---|---|
| `page` | integer ≥ 1 | Page number. An out-of-range page returns `404 not_found` |
| `page_size` | integer | Default `50`, maximum `200` (larger values are capped) |

**Ordering:** by `block_and_lot` (ascending), then `id`. The order is stable across pages. It is a plain text sort, so `B10 L1` comes before `B2 L1`.

**200 OK:** a paginated response. `next` and `previous` are URLs to the adjacent pages, or `null`.

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [ { "...": "Property" } ]
}
```

**Errors:** 401, 403.

---

### `POST /api/properties/`

Create a property.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth, `Content-Type: application/json` |

**Body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `block_and_lot` | string | yes | See [Validation](#validation) |
| `street_address` | string | yes | Non-blank |
| `owner` | integer or `null` | no | Resident id. Default `null` |
| `occupancy_status` | string | no | `occupied` or `vacant`. Default `vacant` |

**201 Created:** the new [Property](#property).

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Any field invalid, including a duplicate `block_and_lot` or an unknown `owner` |
| 401 | No or invalid credentials |
| 403 | Not Staff, or missing/untrusted `Origin` |

The creation is audit-logged with the staff user id and the new property id.

---

### `GET /api/properties/{id}/`

| | |
|---|---|
| **Access** | Staff, or the resident who owns the property |
| **Required headers** | Auth |
| **Path** | `id` (integer): property id |

**200 OK:** a [Property](#property).

**Errors**

| Status | Cause |
|---|---|
| 401 | No or invalid credentials |
| 404 | Unknown id, or (for non-Staff) a property the caller does not own |

---

### `PATCH /api/properties/{id}/`

Edit a property. Edits are partial: omitted fields are unchanged. There is no `PUT`.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth, `Content-Type: application/json` |
| **Path** | `id` (integer): property id |

**Body**: all fields optional, with the same rules as [create](#post-apiproperties). Send `"owner": null` to remove the owner.

**200 OK:** the updated [Property](#property).

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Invalid field, including a `block_and_lot` already used by another property |
| 401, 403 | Not authenticated, not Staff (this includes the property's owner), or missing/untrusted `Origin` |
| 404 | Unknown id |
| 405 | `PUT` is not supported |

The edit is audit-logged with the names of the fields in the request.

---

### `DELETE /api/properties/{id}/`

Permanently delete a property that nobody is attached to. A property cannot be deleted while any of the following is true; the first one found is reported:

| Check | Message |
|---|---|
| It has an owner | "This property has an owner. Remove the owner before deleting it." |
| Residents are assigned to it | "Residents are still assigned to this property." |
| It has a pending [registration application](registrations.md) | "This property has a pending registration application." |

Registration applications that are no longer pending do not block the deletion; their link to the property is cleared rather than the application being deleted.

The checks and the delete run in one transaction with the property row locked, so an application cannot be approved onto the unit between the checks and the delete.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth |
| **Path** | `id` (integer): property id |
| **Body** | None |

**204 No Content.**

**Errors**

| Status | Code | Cause |
|---|---|---|
| 401, 403 | | Not authenticated, not Staff, or missing/untrusted `Origin` |
| 404 | `not_found` | Unknown id |
| 409 | `property_conflict` | One of the checks above failed. `message` carries the text from the table |

```json
{
  "error": {
    "code": "property_conflict",
    "message": "This property has an owner. Remove the owner before deleting it.",
    "details": {}
  }
}
```

To free a property for deletion, clear the owner with [`PATCH`](#patch-apipropertiesid) (`{"owner": null}`) and reassign or remove its residents.

The deletion is audit-logged with the property id and block and lot.

---

## Examples

**Create a vacant property**

```bash
curl -X POST https://<host>/api/properties/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"block_and_lot":"B5 L12","street_address":"12 Sampaguita St."}'
```

**Assign an owner and mark it occupied**

```bash
curl -X PATCH https://<host>/api/properties/3/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"owner":4,"occupancy_status":"occupied"}'
```

**Remove the owner**

```bash
curl -X PATCH https://<host>/api/properties/3/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"owner":null}'
```

**List the second page, 20 per page**

```bash
curl "https://<host>/api/properties/?page=2&page_size=20" \
  -H "Authorization: Token <key>"
```

**Delete a property**

```bash
curl -X DELETE https://<host>/api/properties/3/ \
  -H "Authorization: Token <key>"
```
