# Announcements

[← API overview](README.md)

Prefix: `/api/announcements/`

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`. A `user_administrator` is **not** an announcement manager and has no write access.

Reading is open to everyone, but what a person can read depends on who they are (see [Visibility](#visibility)). Creating, editing, and deleting are for Staff only. Endpoints without a dedicated rate limit fall under the general limits in the [README](README.md#rate-limits).

- [Announcement objects](#shared-objects) · [Enumerations](#enumerations) · [Visibility](#visibility) · [Images](#images)
- [`GET /api/announcements/`](#get-apiannouncements) · [`POST /api/announcements/`](#post-apiannouncements)
- [`GET /api/announcements/{id}/`](#get-apiannouncementsid) · [`PATCH /api/announcements/{id}/`](#patch-apiannouncementsid) · [`DELETE /api/announcements/{id}/`](#delete-apiannouncementsid)
- [Examples](#examples)

---

## Shared objects

### Announcement (detail)

Returned by `GET /api/announcements/{id}/` and by successful create and edit requests.

```json
{
  "id": 5,
  "title": "Water interruption on Saturday",
  "content": "Water will be shut off from 8:00 AM to 12:00 NN for pipe repairs.",
  "category": "reminder",
  "category_display": "Reminder",
  "priority": "high",
  "priority_display": "High",
  "image_urls": [
    "https://<storage-host>/announcement_images/3f2a9c1e.jpg?<signature>"
  ],
  "access_level": "community",
  "created_by_name": "Juan Dela Cruz",
  "created_at": "2026-11-14T03:10:00.000000Z",
  "updated_at": "2026-11-14T03:10:00.000000Z"
}
```

| Field | Type | Notes |
|---|---|---|
| `category`, `priority` | string | Raw values; see [Enumerations](#enumerations) |
| `category_display`, `priority_display` | string | Human-readable labels (e.g. `Reminder`, `High`) |
| `image_urls` | string[] | Short-lived signed URLs, `[]` when there are no images. See [Images](#images) |
| `access_level` | string | **Only returned to Staff.** Omitted for everyone else |
| `created_by_name` | string | `"<first_name> <last_name>"` of the author, or `"Deleted User"` if the author's account no longer exists |

### Announcement (list item)

A trimmed version of the detail object, returned by `GET /api/announcements/`. It has no `content`, `category`, `priority`, or `created_at`.

```json
{
  "id": 5,
  "title": "Water interruption on Saturday",
  "category_display": "Reminder",
  "priority_display": "High",
  "image_urls": [
    "https://<storage-host>/announcement_images/3f2a9c1e.jpg?<signature>"
  ],
  "access_level": "community",
  "created_by_name": "Juan Dela Cruz",
  "updated_at": "2026-11-14T03:10:00.000000Z"
}
```

`access_level` is returned to Staff only, as in the detail object.

### Enumerations

| Field | Values | Default |
|---|---|---|
| `category` | `info`, `reminder` | `info` |
| `priority` | `low`, `medium`, `high` | `medium` |
| `access_level` | `internal` (Staff & Board), `community`, `public` | `community` |

### Visibility

Each announcement has an `access_level`. What a viewer can read:

| Viewer | Can read |
|---|---|
| Not signed in | `public` |
| Signed in as `resident` | `community`, `public` |
| Signed in as `administrative_staff` or `board_member` | `internal`, `community`, `public` |
| Signed in without any of the roles above (e.g. only `user_administrator`) | `public` |

An announcement above the viewer's level behaves exactly like a missing one: the list leaves it out and `GET /api/announcements/{id}/` returns `404 not_found`, never `403`.

Authentication is optional for reading. A credential that is sent but invalid or expired still returns `401 authentication_failed` (see [Authentication](README.md#authentication)) rather than falling back to the public view.

### Images

- An announcement holds at most **5** images.
- Each image must be JPG, JPEG, or PNG, a valid image file (a renamed non-image is rejected), and **5 MB or smaller**.
- Images are uploaded with `multipart/form-data`, repeating the `images` field once per file. Text-only requests can use JSON.
- Uploads are all-or-nothing: if any file fails to store, none are kept.
- `image_urls` in responses are signed URLs that expire shortly after they are issued. Don't store them; fetch the announcement again to get fresh ones.

---

## Endpoints

### `GET /api/announcements/`

List the announcements the viewer is allowed to see (see [Visibility](#visibility)).

| | |
|---|---|
| **Access** | Public (what is returned depends on the viewer's role) |
| **Required headers** | None. Send the auth cookie or `Authorization: Token` to see more than public announcements. |

**Query parameters** (both optional)

| Param | Values | Notes |
|---|---|---|
| `page` | integer ≥ 1 | Page number. An out-of-range page returns `404 not_found` |
| `page_size` | integer | Default `50`, maximum `200` (larger values are capped) |

**200 OK:** a paginated response. `next` and `previous` are URLs to the adjacent pages, or `null`.

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [ { "...": "Announcement (list item)" } ]
}
```

> This is the only paginated endpoint so far; other list endpoints return a plain array. The code defines no explicit ordering for this list, so don't rely on one.

---

### `POST /api/announcements/`

Create an announcement. The caller becomes its author.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth, `Content-Type: application/json` (text only) or `multipart/form-data` (with images) |

**Body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `title` | string | yes | Non-blank, max 100 |
| `content` | string | yes | Non-blank |
| `category` | string | no | `info` or `reminder`. Default `info` |
| `priority` | string | no | `low`, `medium`, or `high`. Default `medium` |
| `access_level` | string | no | `internal`, `community`, or `public`. Default `community` |
| `images` | file[] | no | Up to 5 files; see [Images](#images). Multipart only |
| `clear_images` | boolean | no | Accepted but has no effect on create |

**201 Created:** the new [Announcement (detail)](#announcement-detail).

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Any field invalid, more than 5 images, an image over 5 MB, or a file that is not a JPG/JPEG/PNG image |
| 401 | No or invalid credentials |
| 403 | Not Staff, or missing/untrusted `Origin` |
| 415 | Body is not JSON, multipart, or form-encoded |

The creation is audit-logged.

---

### `GET /api/announcements/{id}/`

| | |
|---|---|
| **Access** | Public (subject to [Visibility](#visibility)) |
| **Path** | `id` (integer): announcement id |

**200 OK:** an [Announcement (detail)](#announcement-detail). **Errors:** 404 (unknown id, or the announcement is above the viewer's access level).

---

### `PATCH /api/announcements/{id}/`

Edit an announcement. Edits are partial: omitted fields are unchanged. There is no `PUT`.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth, `Content-Type: application/json` (text only) or `multipart/form-data` (with images) |
| **Path** | `id` (integer): announcement id |

**Body**: all fields optional.

| Field | Type | Rules |
|---|---|---|
| `title` | string | Non-blank, max 100 |
| `content` | string | Non-blank |
| `category` | string | `info` or `reminder` |
| `priority` | string | `low`, `medium`, or `high` |
| `access_level` | string | `internal`, `community`, or `public` |
| `images` | file[] | New files, **added to** the existing images. The total after the edit must not exceed 5 |
| `clear_images` | boolean | `true` removes every existing image first. Send it together with `images` to replace the images |

Behavior:

- **Version history:** when `title`, `content`, `category`, `priority`, or the images change, the previous values are saved as a version in the same transaction as the edit, recording who edited and when. A change to `access_level` alone does not create a version (it is only audit-logged). Versions are stored but not yet exposed by any endpoint.
- **No-op edits:** if nothing actually changes, nothing is written and the current announcement is returned with `200`.
- **Concurrent edits:** simultaneous edits to the same announcement are applied one after another, so each saved version is the true predecessor of the data that replaced it.
- Edits are audit-logged with the names of the changed fields.

**200 OK:** the updated [Announcement (detail)](#announcement-detail).

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Invalid field, an image over 5 MB or not a JPG/JPEG/PNG image, or the edit would leave more than 5 images ("An announcement can have at most 5 images." on `images`) |
| 401, 403 | Not authenticated, not Staff, or missing/untrusted `Origin` |
| 404 | Unknown id |
| 405 | `PUT` is not supported |
| 415 | Body is not JSON, multipart, or form-encoded |

---

### `DELETE /api/announcements/{id}/`

Permanently delete an announcement. This also deletes its version history and view records, and removes every image file used by the announcement or any of its versions from storage. Image cleanup runs after the deletion is committed and is best-effort.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth |
| **Path** | `id` (integer): announcement id |
| **Body** | None |

**204 No Content.** **Errors:** 401, 403, 404.

The deletion is audit-logged with the announcement id and title.

---

## Examples

**Create (JSON, no images)**

```bash
curl -X POST https://<host>/api/announcements/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Water interruption on Saturday","content":"Water will be shut off from 8:00 AM to 12:00 NN.","category":"reminder","priority":"high","access_level":"community"}'
```

**Create with images (multipart)**

```bash
curl -X POST https://<host>/api/announcements/ \
  -H "Authorization: Token <key>" \
  -F title="Clubhouse repainting" -F content="Repainting starts Monday." \
  -F priority=low -F access_level=public \
  -F images=@front.jpg -F images=@side.png
```

**Edit text only**

```bash
curl -X PATCH https://<host>/api/announcements/5/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"priority":"medium"}'
```

**Replace all images**

```bash
curl -X PATCH https://<host>/api/announcements/5/ \
  -H "Authorization: Token <key>" \
  -F clear_images=true -F images=@new.jpg
```

**List the second page, 20 per page (public view)**

```bash
curl "https://<host>/api/announcements/?page=2&page_size=20"
```
