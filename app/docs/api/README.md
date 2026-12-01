# HOAMS API Reference

Documents the **current** version of the Django REST API (Django 6.1 / DRF 3.18). All endpoints live under `/api/` and are JSON unless noted.

This file holds the conventions shared by every endpoint. Endpoint details live in one file per feature:

| Feature | File | Prefix |
|---|---|---|
| Users (login, profiles, roles, staff accounts) | [users.md](users.md) | `/api/users/` |
| Properties (units, owners, streets) | [properties.md](properties.md) | `/api/properties/` |
| Registrations (applications and review) | [registrations.md](registrations.md) | `/api/registrations/` |
| Residents | [residents.md](residents.md) | `/api/residents/` |
| Announcements (community notices with images and access levels) | [announcements.md](announcements.md) | `/api/announcements/` |
| Concern tickets (resident-reported issues, staff updates, attachments) | [tickets.md](tickets.md) | `/api/tickets/` |

On this page: [Conventions](#conventions) · [Validation rules](#validation-rules) · [Errors](#errors) · [Rate limits](#rate-limits) · [Examples](#examples)

---

## Conventions

**Base URL:** `https://<your-host>` (set by `ALLOWED_HOSTS`). Every path ends with a trailing slash; always include it, especially on POST/PATCH/DELETE.

**HTTPS:** in production, plain HTTP is redirected to HTTPS (301).

### Authentication

Authenticated endpoints accept either of the following, checked in this order:

| Method | How to send it |
|---|---|
| Cookie | `auth_token` HttpOnly cookie, set by [`POST /api/users/login/`](users.md#post-apiuserslogin) |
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
| `Content-Type: multipart/form-data` | File uploads: [`POST /api/registrations/apply/`](registrations.md#post-apiregistrationsapply) (required), and [announcement](announcements.md#images) and [ticket](tickets.md#attachments) create/edit requests when files are attached (otherwise JSON). |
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

- **Pagination:** none, except [`GET /api/properties/`](properties.md#get-apiproperties), [`GET /api/announcements/`](announcements.md#get-apiannouncements) and [`GET /api/tickets/`](tickets.md#get-apitickets), which are paginated (`page`, `page_size`). All other list endpoints return a plain JSON array.
- **Timestamps:** ISO 8601 in UTC, e.g. `2026-10-18T07:21:05.123456Z`.
- **Empty optional strings** (`middle_initial`, `phone`) are returned as `""`, not `null`.
- **Unknown IDs** return `404 not_found`.

### Roles and rank

Roles: `resident`, `administrative_staff`, `board_member`, `user_administrator`.

Rank is used when one user acts on another (edit, delete): `user_administrator` = 3, `board_member` = 2, `administrative_staff` = 2, `resident` = 1. Superusers outrank everyone. "Strictly higher rank" means equal ranks (including yourself and peers such as staff vs. board member) are denied.

In the endpoint tables, **Staff** means `administrative_staff` or `board_member`.

---

## Validation rules

Shared by registration, staff creation, and profile editing.

| Field | Rule | Error code |
|---|---|---|
| `first_name`, `last_name` | Required, non-blank, max 150. Letters (including accented Latin), with single spaces, hyphens, or apostrophes between words and an optional trailing period per word (`Maria`, `Ma. Theresa`, `O'Brien`, `Anne-Marie`). | `invalid_name` |
| `middle_initial` | Optional (may be omitted or `""`). One letter with an optional period (`M` or `M.`), max 2 chars. | `invalid_middle_initial` |
| `phone` | Optional (may be omitted or `""`). Format `09XXXXXXXXX`, 11 chars. | `invalid_phone` |
| `email` | Required, max 254, valid address. Trimmed and lowercased by the server. | `invalid_email` |
| `password` | Required. 8–64 chars, at least one uppercase letter, one lowercase letter, and one number; must not be too common or entirely numeric. Whitespace is not trimmed. All failing rules are reported together. | `password_too_short`, `password_too_long`, `password_no_uppercase`, `password_no_lowercase`, `password_no_digit`, `password_too_common`, `password_entirely_numeric` |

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
| 409 | `property_conflict` | Deleting a property that still has an owner, residents, or a pending application |
| 415 | `unsupported_media_type` | Wrong `Content-Type` |
| 429 | `throttled` | Rate limit exceeded |
| 500 | `server_error` | Unexpected failure (details are logged, not returned) |
| 503 | `ai_triage_disabled` | Asking for an AI analysis while it is turned off on the server |

---

## Rate limits

Exceeding a limit returns `429` with `Retry-After` and `details.retry_after`.

| Scope | Limit | Keyed by |
|---|---|---|
| Login | 20/min | IP |
| Login | 5/min | Email (hashed), falling back to IP |
| Registration submit | 5/hour | IP |
| Reference lookup | 30/min | IP |
| AI re-run of a ticket ([details](tickets.md#post-apiticketsidai-analysis)) | 30/hour | User |
| All other endpoints, anonymous | 60/min | IP |
| All other endpoints, authenticated | 300/min | User |

---

## Examples

**Authenticated request with a token header**

```bash
curl https://<host>/api/users/me/ -H "Authorization: Token <key>"
```

More examples: [login](users.md#examples) and [submitting an application](registrations.md#examples).
