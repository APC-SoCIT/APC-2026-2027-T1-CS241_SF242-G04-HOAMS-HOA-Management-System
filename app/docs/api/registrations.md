# Registrations

[← API overview](README.md)

Prefix: `/api/registrations/`

Flow: a prospective resident submits an application (public) → staff review it → approval creates the [user](users.md#user), [resident profile](residents.md#resident), and property ownership.

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`.

- [Application receipt](#application-receipt-public) · [Application (staff view)](#application-staff-view)
- Public: [`GET claimable-units/`](#get-apiregistrationsclaimable-units) · [`POST apply/`](#post-apiregistrationsapply) · [`GET {reference_no}/`](#get-apiregistrationsreference_no)
- Staff: [`GET /`](#get-apiregistrations) · [`GET {id}/`](#get-apiregistrationsid) · [`GET {id}/id-document/`](#get-apiregistrationsidid-document) · [`POST {id}/approve/`](#post-apiregistrationsidapprove) · [`POST {id}/reject/`](#post-apiregistrationsidreject)
- [Examples](#examples)

---

## Shared objects

### Application receipt (public)

```json
{
  "id": 7,
  "status": "pending",
  "submitted_at": "2026-10-18T07:21:05.123456Z",
  "reference_no": "MVA-2026-A1B2C3D4",
  "rejection_reason": ""
}
```

`status` is `pending`, `approved`, or `rejected`. `rejection_reason` is `""` unless rejected.

### Application (staff view)

```json
{
  "id": 7,
  "first_name": "Maria",
  "last_name": "Santos",
  "middle_initial": "L.",
  "email": "maria@example.com",
  "phone": "09171234567",
  "unit": { "id": 3, "address": "12 Sampaguita St." },
  "status": "approved",
  "submitted_at": "2026-10-18T07:21:05.123456Z",
  "reviewed_by": "staff@example.com",
  "reviewed_at": "2026-10-19T02:00:00.000000Z",
  "rejection_reason": "",
  "reference_no": "MVA-2026-A1B2C3D4"
}
```

`unit` and `reviewed_by` (the reviewer's email) are `null` when not set; `reviewed_at` is `null` until reviewed. The password and file path are never exposed.

---

## Endpoints

### `GET /api/registrations/claimable-units/`

Properties that have no owner and can be chosen on an application.

| | |
|---|---|
| **Access** | Public (no authentication) |

**200 OK:** array ordered by street name, then house number (sorted as text). `address` is the house number and street as one string.

```json
[ { "id": 3, "address": "12 Sampaguita St." } ]
```

---

### `POST /api/registrations/apply/`

Submit a registration application.

| | |
|---|---|
| **Access** | Public (no authentication) |
| **Required headers** | `Content-Type: multipart/form-data` |
| **Rate limit** | 5/hour per IP |

**Body (form fields)**

| Field | Type | Required | Rules |
|---|---|---|---|
| `first_name` | string | yes | See [validation](README.md#validation-rules) |
| `last_name` | string | yes | |
| `middle_initial` | string | no | |
| `email` | string | yes | Must not belong to an existing account or a pending application |
| `phone` | string | no | |
| `password` | string | yes | Stored as a hash; becomes the account password on approval |
| `unit` | integer | yes | Id of an unowned property (from `claimable-units`) |
| `id_document` | file | yes | JPG, JPEG, or PNG; must be a valid image; max 5 MB |

**201 Created:** an [Application receipt](#application-receipt-public). Keep `reference_no` to check status later.

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Any field invalid, including "An account with this email already exists." and "An application for this email is already pending review." |
| 409 `application_conflict` | A concurrent application for the same email won the race |
| 429 | Rate limit exceeded |

---

### `GET /api/registrations/{reference_no}/`

Applicant status lookup.

| | |
|---|---|
| **Access** | Public (no authentication) |
| **Path** | `reference_no` (string): format `MVA-YYYY-XXXXXXXX` |
| **Rate limit** | 30/min per IP |

**200 OK:** an [Application receipt](#application-receipt-public).

**Errors:** 404 `not_found` ("Application not found."), 429.

> Purely numeric segments match [`GET /api/registrations/{id}/`](#get-apiregistrationsid) (staff detail) instead.

---

### `GET /api/registrations/`

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth |

**Query parameters**

| Param | Values |
|---|---|
| `status` | `pending`, `approved`, `rejected` (optional) |

**200 OK:** array of [Application](#application-staff-view), newest first.

---

### `GET /api/registrations/{id}/`

| | |
|---|---|
| **Access** | Staff |
| **Path** | `id` (integer): application id |

**200 OK:** an [Application](#application-staff-view). **Errors:** 401, 403, 404.

---

### `GET /api/registrations/{id}/id-document/`

Download the applicant's ID image.

| | |
|---|---|
| **Access** | Staff |
| **Path** | `id` (integer): application id |

**200 OK:** the image bytes (not JSON), with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`. Each access is audit-logged.

**Errors:** 404 `not_found` ("No ID document on file." or unknown application), 401, 403.

---

### `POST /api/registrations/{id}/approve/`

Approve a pending application. In one transaction this creates the user (with the `resident` role and the applicant's chosen password), creates the resident profile, and assigns the property's owner.

| | |
|---|---|
| **Access** | Staff |
| **Path** | `id` (integer): application id |
| **Body** | None |

**200 OK:** the updated [Application](#application-staff-view).

**Errors**

| Status | Cause |
|---|---|
| 404 | Unknown application |
| 409 `application_conflict` | Already reviewed; an account with the email exists; the property no longer exists; or the property already has an owner |

---

### `POST /api/registrations/{id}/reject/`

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth, `Content-Type: application/json` |
| **Path** | `id` (integer): application id |

**Body**

```json
{ "reason": "ID photo is unreadable." }
```

| Field | Type | Rules |
|---|---|---|
| `reason` | string | Required, non-blank, max 2000 |

**200 OK:** the updated [Application](#application-staff-view). **Errors:** 400, 404, 409 (already reviewed).

---

## Examples

**Submit an application**

```bash
curl -X POST https://<host>/api/registrations/apply/ \
  -F first_name=Maria -F last_name=Santos -F middle_initial=L. \
  -F email=maria@example.com -F phone=09171234567 \
  -F password=Str0ngPass -F unit=3 -F id_document=@id.jpg
```
