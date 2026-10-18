# HOAMS API Reference

Documents the **current** version of the Django REST API (Django 6.1 / DRF 3.18). All endpoints live under `/api/` and are JSON unless noted.

- [Conventions](#conventions)
- [Shared objects](#shared-objects)
- [Validation rules](#validation-rules)
- [Users](#users) · [Registrations](#registrations) · [Residents](#residents)
- [Errors](#errors) · [Rate limits](#rate-limits)

---

## Conventions

**Base URL:** `https://<your-host>` (set by `ALLOWED_HOSTS`). Every path ends with a trailing slash; always include it, especially on POST/PATCH/DELETE.

**HTTPS:** in production, plain HTTP is redirected to HTTPS (301).

### Authentication

Authenticated endpoints accept either of the following, checked in this order:

| Method | How to send it |
|---|---|
| Cookie | `auth_token` HttpOnly cookie, set by `POST /api/users/login/` |
| Header | `Authorization: Token <key>` |

- Tokens expire after `AUTH_TOKEN_TTL_SECONDS` (default 7 days). Each login issues a new token, so several devices can be logged in at once.
- The raw token is only available in the login response body when the server sets `AUTH_RETURN_TOKEN_IN_BODY=True` (off by default).
- A missing credential returns `401 not_authenticated`. An invalid, expired, or inactive-user token returns `401 authentication_failed`.
- 401 responses carry `WWW-Authenticate: Token`.

### Origin requirement (CSRF defence)

For cookie-authenticated **unsafe** requests (POST, PATCH, PUT, DELETE), and always for `POST /api/users/login/` and `POST /api/users/logout/`, the request must carry an `Origin` header (or `Referer` as a fallback) that is in the server's CORS/CSRF allow-list or matches the API host.

| Situation | Response |
|---|---|
| No `Origin`/`Referer`, or `Origin: null` | `403 permission_denied` "Origin header required." |
| Origin not allowed | `403 permission_denied` "Cross-site request blocked." |

Requests authenticated with `Authorization: Token` are exempt (except login/logout). Browsers add `Origin` automatically; Postman, curl, and mobile clients must add it themselves.

### Request headers

| Header | When |
|---|---|
| `Content-Type: application/json` | Any request with a JSON body. **Required** on login (other types return 415). |
| `Content-Type: multipart/form-data` | `POST /api/registrations/apply/` only (file upload). |
| `Origin` | See [Origin requirement](#origin-requirement-csrf-defence). |
| `Authorization: Token <key>` | Alternative to the auth cookie. |
| `Accept: application/json` | Recommended. Production serves JSON only. |

### Response headers

| Header | Where |
|---|---|
| `Set-Cookie: auth_token=…` | Login (set) and logout (expire). HttpOnly, `Path=/`, `Secure` and `SameSite` per server config (default `Lax`). |
| `Retry-After: <seconds>` | Any `429`. |
| `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` | ID document download. |
| `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy: same-origin` | All responses in production. |

### Other conventions

- **Pagination:** none. List endpoints return a plain JSON array.
- **Timestamps:** ISO 8601 in UTC, e.g. `2026-10-18T07:21:05.123456Z`.
- **Empty optional strings** (`middle_initial`, `phone`) are returned as `""`, not `null`.
- **Unknown IDs** return `404 not_found`.

### Roles and rank

Roles: `resident`, `administrative_staff`, `board_member`, `user_administrator`.

Rank is used when one user acts on another (edit, delete): `user_administrator` = 3, `board_member` = 2, `administrative_staff` = 2, `resident` = 1. Superusers outrank everyone. "Strictly higher rank" means equal ranks (including yourself and peers such as staff vs. board member) are denied.

In the tables below, **Staff** means `administrative_staff` or `board_member`.

---

## Shared objects

### User

```json
{
  "id": 12,
  "email": "maria@example.com",
  "first_name": "Maria",
  "last_name": "Santos",
  "middle_initial": "L.",
  "phone": "0917-123-4567",
  "status": "active",
  "is_active": true,
  "roles": ["resident"]
}
```

| Field | Type | Notes |
|---|---|---|
| `status` | string | `active`, `inactive`, or `suspended` |
| `is_active` | boolean | `true` only when `status` is `active` |
| `roles` | string[] | Role names |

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
  "phone": "0917-123-4567",
  "unit": { "id": 3, "block_and_lot": "B5 L12", "address": "12 Sampaguita St." },
  "status": "approved",
  "submitted_at": "2026-10-18T07:21:05.123456Z",
  "reviewed_by": "staff@example.com",
  "reviewed_at": "2026-10-19T02:00:00.000000Z",
  "rejection_reason": "",
  "reference_no": "MVA-2026-A1B2C3D4"
}
```

`unit` and `reviewed_by` (the reviewer's email) are `null` when not set; `reviewed_at` is `null` until reviewed. The password and file path are never exposed.

### Resident

```json
{
  "id": 4,
  "first_name": "Maria",
  "middle_initial": "L.",
  "last_name": "Santos",
  "email": "maria@example.com",
  "phone": "0917-123-4567",
  "unit": { "id": 3, "block_and_lot": "B5 L12", "address": "12 Sampaguita St." },
  "roles": ["resident"],
  "created_at": "2026-10-19T02:00:00.000000Z",
  "updated_at": "2026-10-19T02:00:00.000000Z"
}
```

`unit` is `null` if the resident has no unit. Note that the Resident `id` is **not** the User `id`.

---

## Validation rules

Shared by registration, staff creation, and profile editing.

| Field | Rule | Error code |
|---|---|---|
| `first_name`, `last_name` | Required, non-blank, max 150. Letters (including accented Latin), with single spaces, hyphens, or apostrophes between words and an optional trailing period per word (`Maria`, `Ma. Theresa`, `O'Brien`, `Anne-Marie`). | `invalid_name` |
| `middle_initial` | Optional (may be omitted or `""`). One letter with an optional period (`M` or `M.`), max 2 chars. | `invalid_middle_initial` |
| `phone` | Optional (may be omitted or `""`). Format `09XX-XXX-YYYY`, 13 chars. | `invalid_phone` |
| `email` | Required, max 254, valid address. Trimmed and lowercased by the server. | `invalid_email` |
| `password` | Required. 8–64 chars, at least one uppercase letter, one lowercase letter, and one number; must not be too common or entirely numeric. Whitespace is not trimmed. All failing rules are reported together. | `password_too_short`, `password_too_long`, `password_no_uppercase`, `password_no_lowercase`, `password_no_digit`, `password_too_common`, `password_entirely_numeric` |

---

## Users

Prefix: `/api/users/`

### `POST /api/users/login/`

Log in and receive the auth cookie.

| | |
|---|---|
| **Access** | Public |
| **Required headers** | `Content-Type: application/json`, trusted `Origin` (or `Referer`) |
| **Rate limit** | 20/min per IP and 5/min per email |

**Body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string | yes | Case-insensitive |
| `password` | string | yes | Whitespace is not trimmed |

**200 OK**

```json
{
  "user": { "...": "User object" },
  "message": "Login successful",
  "token": "…only present if AUTH_RETURN_TOKEN_IN_BODY=True…"
}
```

Also sets the `auth_token` cookie.

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | "Invalid email or password." (returned as `error.message`), or "This account is not active." (only shown when the password is correct) |
| 403 | Missing or untrusted origin |
| 415 | Body is not JSON |
| 429 | Rate limit exceeded |

---

### `POST /api/users/logout/`

End the current session and clear the cookie.

| | |
|---|---|
| **Access** | Public (no authentication needed, so a stale cookie never blocks logout) |
| **Required headers** | Trusted `Origin` (or `Referer`). Send the auth cookie or `Authorization: Token` to identify the session to revoke. |
| **Body** | None |

**200 OK** (always, even if the token is missing or already invalid)

```json
{ "message": "Logout successful" }
```

Revokes only the token that was presented (one device) and expires the `auth_token` cookie.

---

### `GET /api/users/me/`

Current user's profile.

| | |
|---|---|
| **Access** | Any authenticated user |
| **Required headers** | Auth cookie or `Authorization: Token` |

**200 OK:** a [User](#user).

---

### `GET /api/users/`

List users. Users holding the `user_administrator` role are never included.

| | |
|---|---|
| **Access** | Staff or `user_administrator` |
| **Required headers** | Auth cookie or `Authorization: Token` |

**Query parameters** (both optional)

| Param | Values | Notes |
|---|---|---|
| `role` | `resident`, `administrative_staff`, `board_member` | Unrecognised values return an empty list |
| `status` | `active`, `inactive`, `suspended` | Unrecognised values return an empty list |

**200 OK:** array of [User](#user), ordered by email.

---

### `GET /api/users/{id}/`

| | |
|---|---|
| **Access** | The user themselves, Staff, or `user_administrator` |
| **Path** | `id` (integer): User id |

**200 OK:** a [User](#user). **Errors:** 401, 403, 404.

---

### `PATCH /api/users/{id}/edit/`

Update profile fields.

| | |
|---|---|
| **Access** | The user themselves, or a caller with strictly higher rank than the target |
| **Required headers** | Auth, `Content-Type: application/json` |
| **Path** | `id` (integer): User id |

**Body**: all fields optional (partial update). Omitted fields are unchanged; other fields (such as `email` or `status`) are ignored.

| Field | Type | Rules |
|---|---|---|
| `first_name` | string | Not blank; see [validation](#validation-rules) |
| `last_name` | string | Not blank |
| `middle_initial` | string | `""` clears it |
| `phone` | string | `""` clears it |

**200 OK:** the updated [User](#user). **Errors:** 400, 401, 403, 404.

---

### `PATCH /api/users/{id}/role/`

Replace a user's roles.

| | |
|---|---|
| **Access** | `user_administrator` only |
| **Required headers** | Auth, `Content-Type: application/json` |
| **Path** | `id` (integer): User id |

**Body**

```json
{ "roles": ["resident"] }
```

| Field | Type | Rules |
|---|---|---|
| `roles` | string[] | Required, non-empty. Allowed: `resident`, `administrative_staff`, `board_member`. |

Business rules (each returns 400 on `roles`):

- `user_administrator` cannot be assigned: "Assigning the User Administrator role is not allowed."
- `board_member` and `administrative_staff` cannot be combined.
- `resident` and `board_member` require the user to have a resident profile: "Cannot assign a resident role to a user without a profile in the residents table."

Existing `user_administrator` assignments are preserved; all other roles are replaced by the list sent.

**200 OK:** the updated [User](#user). **Errors:** 400, 401, 403, 404.

---

### `DELETE /api/users/{id}/delete/`

Soft-delete: sets `status` to `inactive` and revokes all of the user's tokens. The row is kept.

| | |
|---|---|
| **Access** | Caller must have strictly higher rank than the target (self and equal rank are denied) |
| **Path** | `id` (integer): User id |
| **Body** | None |

**204 No Content.** **Errors:** 401, 403, 404.

---

### `POST /api/users/staff/`

Create an `administrative_staff` account.

| | |
|---|---|
| **Access** | `user_administrator` only |
| **Required headers** | Auth, `Content-Type: application/json` |

**Body**

| Field | Type | Required |
|---|---|---|
| `email` | string | yes (must be unused, case-insensitive: "An account with this email already exists.") |
| `password` | string | yes |
| `first_name` | string | yes |
| `last_name` | string | yes |
| `middle_initial` | string | no |
| `phone` | string | no |

**201 Created:** the new [User](#user) with `roles: ["administrative_staff"]`. No token is issued. **Errors:** 400, 401, 403.

---

## Registrations

Prefix: `/api/registrations/`

Flow: a prospective resident submits an application (public) → staff review it → approval creates the user, resident profile, and property ownership.

### `GET /api/registrations/claimable-units/`

Properties that have no owner and can be chosen on an application.

| | |
|---|---|
| **Access** | Public (no authentication) |

**200 OK:** array ordered by `block_and_lot`.

```json
[ { "id": 3, "block_and_lot": "B5 L12" } ]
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
| `first_name` | string | yes | See [validation](#validation-rules) |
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

> Purely numeric segments match `GET /api/registrations/{id}/` (staff detail) instead.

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

## Residents

Prefix: `/api/residents/`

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

---

## Errors

Every error uses one envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Some fields are invalid. Please review and try again.",
    "details": {
      "fields": {
        "password": [
          { "code": "password_no_digit", "message": "Password must contain at least one number." }
        ],
        "non_field_errors": []
      }
    }
  }
}
```

- `code` is stable and safe to branch on; `message` is human-readable.
- `details.fields` appears only on validation errors. Keys are field names; nested errors use dotted paths (`roles.0`); errors not tied to a field are under `non_field_errors`.
- If the only error is a non-field one, `message` carries that text directly (e.g. "Invalid email or password.").
- For other errors `details` is `{}`, except `429`, which adds `retry_after` (seconds).

| Status | `code` | Typical cause |
|---|---|---|
| 400 | `validation_error` | Invalid body or business-rule failure |
| 400 | `parse_error` | Malformed request body |
| 401 | `not_authenticated` | No credentials supplied |
| 401 | `authentication_failed` | Invalid or expired token, inactive user |
| 403 | `permission_denied` | Wrong role or rank, or missing/untrusted `Origin` |
| 404 | `not_found` | Unknown id or reference number |
| 405 | `method_not_allowed` | Wrong HTTP method |
| 406 | `not_acceptable` | `Accept` header excludes JSON (production) |
| 409 | `application_conflict` | State conflict on an application |
| 415 | `unsupported_media_type` | Wrong `Content-Type` |
| 429 | `throttled` | Rate limit exceeded |
| 500 | `server_error` | Unexpected failure (details are logged, not returned) |

---

## Rate limits

Exceeding a limit returns `429` with `Retry-After` and `details.retry_after`.

| Scope | Limit | Keyed by |
|---|---|---|
| Login | 20/min | IP |
| Login | 5/min | Email (hashed), falling back to IP |
| Registration submit | 5/hour | IP |
| Reference lookup | 30/min | IP |
| All other endpoints, anonymous | 60/min | IP |
| All other endpoints, authenticated | 300/min | User |

---

## Examples

**Login (curl)**

```bash
curl -i -X POST https://<host>/api/users/login/ \
  -H "Content-Type: application/json" \
  -H "Origin: https://<frontend>" \
  -d '{"email":"maria@example.com","password":"Str0ngPass"}'
```

**Authenticated request with a token header**

```bash
curl https://<host>/api/users/me/ -H "Authorization: Token <key>"
```

**Submit an application**

```bash
curl -X POST https://<host>/api/registrations/apply/ \
  -F first_name=Maria -F last_name=Santos -F middle_initial=L. \
  -F email=maria@example.com -F phone=0917-123-4567 \
  -F password=Str0ngPass -F unit=3 -F id_document=@id.jpg
```
