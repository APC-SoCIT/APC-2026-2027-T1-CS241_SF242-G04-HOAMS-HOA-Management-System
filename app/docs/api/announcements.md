# Announcements

[← API overview](README.md)

Prefix: `/api/announcements/`

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`. A `user_administrator` is **not** an announcement manager and has no write access.

Reading is open to everyone, but what a person can read depends on who they are (see [Visibility](#visibility)). Creating, editing, and deleting are for Staff only. Reacting is for any signed-in user who can read the announcement. Endpoints without a dedicated rate limit fall under the general limits in the [README](README.md#rate-limits).

- [Announcement objects](#shared-objects) · [Enumerations](#enumerations) · [Visibility](#visibility) · [Views and reactions](#views-and-reactions) · [Email notifications](#email-notifications) · [Images](#images)
- [`GET /api/announcements/`](#get-apiannouncements) · [`POST /api/announcements/`](#post-apiannouncements)
- [`GET /api/announcements/{id}/`](#get-apiannouncementsid) · [`PATCH /api/announcements/{id}/`](#patch-apiannouncementsid) · [`DELETE /api/announcements/{id}/`](#delete-apiannouncementsid)
- [`GET /api/announcements/{id}/versions/`](#get-apiannouncementsidversions)
- [`POST /api/announcements/{id}/toggle_react/`](#post-apiannouncementsidtoggle_react)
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
  "view_count": 12,
  "react": "like",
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
| `view_count` | integer | How many distinct signed-in users have opened the announcement. See [Views and reactions](#views-and-reactions) |
| `react` | string | The **requesting user's own** reaction (`like` or `love`). **Omitted** (not `null`) when the user has not reacted or is not signed in |

### Announcement (list item)

A trimmed version of the detail object, returned by `GET /api/announcements/`. It has no `content`, `category`, `priority`, or `created_at`. Instead of `content` it has `content_summary`: the first **300 characters** of `content`, with `...` appended only if the content was longer (content of 300 characters or fewer is returned unchanged). It also includes `view_count` and `react`, with the same meaning as in the detail object.

```json
{
  "id": 5,
  "title": "Water interruption on Saturday",
  "content_summary": "Water will be shut off from 8:00 AM to 12:00 NN for pipe repairs.",
  "category_display": "Reminder",
  "priority_display": "High",
  "image_urls": [
    "https://<storage-host>/announcement_images/3f2a9c1e.jpg?<signature>"
  ],
  "access_level": "community",
  "created_by_name": "Juan Dela Cruz",
  "view_count": 12,
  "react": "like",
  "updated_at": "2026-11-14T03:10:00.000000Z"
}
```

`access_level` is returned to Staff only, as in the detail object.

### Announcement version

Returned by `GET /api/announcements/{id}/versions/`. A version is what the announcement looked like **before** an edit replaced it. `edited_at` and `edited_by` describe that edit, not when or by whom the old text was written.

```json
{
  "id": 2,
  "title": "Water interruption on Sunday",
  "content": "Water will be shut off from 8:00 AM to 12:00 NN for pipe repairs.",
  "category": "info",
  "category_display": "Info",
  "priority": "medium",
  "priority_display": "Medium",
  "image_urls": [],
  "edited_by": 4,
  "edited_by_name": "Juan Dela Cruz",
  "edited_at": "2026-11-14T05:42:10.000000Z"
}
```

| Field | Type | Notes |
|---|---|---|
| `title`, `content`, `category`, `priority`, `image_urls` | | The values before the edit, in the same format as the [detail object](#announcement-detail). `image_urls` are short-lived signed URLs |
| `category_display`, `priority_display` | string | Human-readable labels |
| `edited_by` | integer \| null | Id of the user who made the edit. `null` if that account no longer exists |
| `edited_by_name` | string | `"<first_name> <last_name>"`, or `"Deleted User"` if the account no longer exists |
| `edited_at` | string | When the edit happened |

A version has no `access_level`, `view_count` or `react`: those are not versioned.

### Enumerations

| Field | Values | Default |
|---|---|---|
| `category` | `info`, `reminder` | `info` |
| `priority` | `low`, `medium`, `high` | `medium` |
| `access_level` | `internal` (Staff & Board), `community`, `public` | `community` |
| `react` | `like`, `love` | none (a user has no reaction until they react) |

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

### Views and reactions

Each signed-in user has at most one **view record** per announcement. It holds both that they opened it and their current reaction, if any.

- **Logging a view:** the first time a signed-in user successfully calls `GET /api/announcements/{id}/` (any role, including Staff and the author), a view record is created. Opening it again changes nothing. Signed-out visitors are never logged, and neither are `HEAD` requests or the list endpoint.
- **`view_count`** is the number of view records, so it counts distinct signed-in viewers, not page loads. Reacting also creates the view record if the user had not opened the announcement yet.
- **One reaction per user:** `like` or `love`, set and removed with [`toggle_react`](#post-apiannouncementsidtoggle_react). Signed-out visitors cannot react.
- Neither value is exposed per user: responses only carry the total `view_count` and the requester's own `react`.

### Email notifications

Creating an announcement with `priority` **`medium` or `high`** also emails it to everyone who can read it. `low` priority announcements are not emailed.

| `access_level` | Emailed to (active accounts only) |
|---|---|
| `internal` | `administrative_staff`, `board_member` |
| `community` | `administrative_staff`, `board_member`, `resident` |
| `public` | Every active account, including ones with no role (e.g. a `user_administrator`) |

This follows the same rule as [Visibility](#visibility): a person is emailed exactly when they could read the announcement. Images are not included in the email.

- **Asynchronous.** The request only queues the job and does not wait for any email. `201 Created` means the announcement is published, not that anything has been delivered. If the job cannot be queued (for example the background service is unreachable) the announcement is still created and the failure is logged on the server.
- **Create only.** Editing an announcement, including changing its priority to `medium` or `high`, does not send emails.
- **Switchable.** The server setting `ANNOUNCEMENT_EMAILS_ENABLED` turns it on or off. When it is off no emails are sent and responses are otherwise identical.
- **Pacing.** Emails go out in batches, paced to stay under the email provider's rate limit, so a large audience takes a little while to be fully delivered.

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

**Ordering:** newest first, by creation time (`created_at`, with `id` as the tie-breaker). Editing an announcement does not move it.

**200 OK:** a paginated response. `next` and `previous` are URLs to the adjacent pages, or `null`.

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [ { "...": "Announcement (list item)" } ]
}
```

> This is the only paginated endpoint so far; other list endpoints return a plain array.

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

The creation is audit-logged. A `medium` or `high` priority announcement is also queued for [email delivery](#email-notifications).

---

### `GET /api/announcements/{id}/`

| | |
|---|---|
| **Access** | Public (subject to [Visibility](#visibility)) |
| **Path** | `id` (integer): announcement id |

**200 OK:** an [Announcement (detail)](#announcement-detail). **Errors:** 404 (unknown id, or the announcement is above the viewer's access level).

**Side effect:** for a signed-in viewer, a successful `GET` logs a [view](#views-and-reactions) the first time they open the announcement, and the returned `view_count` already includes it. Signed-out requests and `HEAD` requests log nothing. A 404 logs nothing.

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

- **Version history:** when `title`, `content`, `category`, `priority`, or the images change, the previous values are saved as a version in the same transaction as the edit, recording who edited and when. A change to `access_level` alone does not create a version (it is only audit-logged). Versions are listed by [`GET /api/announcements/{id}/versions/`](#get-apiannouncementsidversions).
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

### `GET /api/announcements/{id}/versions/`

The edit history of an announcement: every [version](#announcement-version) that an edit replaced, **newest edit first**. The last item is therefore the original, as first published. The current text is not included: it is the announcement itself (`GET /api/announcements/{id}/`).

| | |
|---|---|
| **Access** | Staff. Residents and signed-out visitors cannot read old versions |
| **Required headers** | Auth |
| **Path** | `id` (integer): announcement id |
| **Pagination** | None. A plain array |

**Ordering:** `edited_at` descending, with `id` descending as the tie-breaker.

**200 OK:** an array of [Announcement version](#announcement-version) objects. It is `[]` for an announcement that was never edited, or only had its `access_level` changed (that creates no version).

```json
[
  { "id": 7, "title": "Water interruption on Saturday (draft)", "edited_at": "2026-11-14T09:00:00.000000Z", "...": "..." },
  { "id": 2, "title": "Water interruption on Sunday", "edited_at": "2026-11-14T05:42:10.000000Z", "...": "..." }
]
```

**Errors**

| Status | Cause |
|---|---|
| 401 | No or invalid credentials |
| 403 | Not Staff (including a `user_administrator`) |
| 404 | Unknown id |

---

### `POST /api/announcements/{id}/toggle_react/`

Set, switch, or remove the requesting user's reaction to an announcement.

| | |
|---|---|
| **Access** | Any signed-in user who can read the announcement (see [Visibility](#visibility)) |
| **Required headers** | Auth, `Content-Type: application/json` |
| **Path** | `id` (integer): announcement id |

**Body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `react` | string | yes | `like` or `love` |

Behavior:

- The user has no reaction: `react` is set.
- The user already has **that same** reaction: it is removed (this is the toggle).
- The user has the **other** reaction: it is switched to `react`.
- If the user had not opened the announcement yet, their [view record](#views-and-reactions) is created, so `view_count` can go up by one.
- Concurrent requests from the same user are applied one after another.

**200 OK:** the new state.

```json
{ "view_count": 13, "react": "love" }
```

| Field | Type | Notes |
|---|---|---|
| `view_count` | integer | Current total, as in the announcement objects |
| `react` | string | The user's reaction after the request. **Omitted** when it was just removed |

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | `react` missing or not `like` / `love` |
| 401 | Not signed in, or invalid credentials |
| 403 | Missing/untrusted `Origin` |
| 404 | Unknown id, or the announcement is above the user's access level |
| 415 | Body is not JSON |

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

**Like an announcement (a second identical call removes the like)**

```bash
curl -X POST https://<host>/api/announcements/5/toggle_react/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"react":"like"}'
```
