# Users

[← API overview](README.md)

Prefix: `/api/users/`

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`.

- [User object](#user)
- [`POST /api/users/login/`](#post-apiuserslogin) · [`POST /api/users/logout/`](#post-apiuserslogout)
- [`GET /api/users/me/`](#get-apiusersme) · [`GET /api/users/`](#get-apiusers) · [`GET /api/users/{id}/`](#get-apiusersid)
- [`PATCH /api/users/{id}/edit/`](#patch-apiusersidedit) · [`PATCH /api/users/{id}/role/`](#patch-apiusersidrole) · [`DELETE /api/users/{id}/delete/`](#delete-apiusersiddelete)
- [`POST /api/users/staff/`](#post-apiusersstaff)
- [Examples](#examples)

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
  "phone": "09171234567",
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

---

## Endpoints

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
| `first_name` | string | Not blank; see [validation](README.md#validation-rules) |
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
- `resident` and `board_member` require the user to have a [resident profile](residents.md#resident): "Cannot assign a resident role to a user without a profile in the residents table."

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

**Body** (field rules: [validation](README.md#validation-rules))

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

## Examples

**Login (curl)**

```bash
curl -i -X POST https://<host>/api/users/login/ \
  -H "Content-Type: application/json" \
  -H "Origin: https://<frontend>" \
  -d '{"email":"maria@example.com","password":"Str0ngPass"}'
```
