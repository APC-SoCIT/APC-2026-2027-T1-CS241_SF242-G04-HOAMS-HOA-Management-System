# Concern tickets

[← API overview](README.md)

Prefix: `/api/tickets/`

A resident reports a concern (a ticket); administrative staff and board members work it through to resolution, leaving remarks and photos of the fix along the way.

Shared conventions (authentication, `Origin` requirement, error format, rate limits, roles and rank) are in the [README](README.md). **Staff** in the tables below means `administrative_staff` or `board_member`. A `user_administrator` has no access to tickets (403). The general limits in the [README](README.md#rate-limits) apply to every endpoint here; [asking for an AI re-run](#post-apiticketsidai-analysis) also has a limit of its own.

- [Ticket objects](#shared-objects) · [Enumerations](#enumerations) · [Visibility](#visibility) · [Attachments](#attachments)
- [`GET /api/tickets/`](#get-apitickets) · [`POST /api/tickets/`](#post-apitickets)
- [`GET /api/tickets/{id}/`](#get-apiticketsid) · [`PATCH /api/tickets/{id}/`](#patch-apiticketsid) · [`POST /api/tickets/{id}/ai-analysis/`](#post-apiticketsidai-analysis)
- [Categories](#categories): [`GET`/`POST /api/tickets/categories/`](#get-apiticketscategories) · [`GET`/`PATCH /api/tickets/categories/{id}/`](#get-apiticketscategoriesid)
- [Examples](#examples)

---

## Shared objects

### Ticket (detail)

Returned by `GET /api/tickets/{id}/` and by successful submit and update requests. This is the Staff view; see [Visibility](#visibility) for what a resident gets.

```json
{
  "id": 12,
  "ticket_code": "TKT-20261115-G4P5PKDYG9FVCKHAP",
  "description": "The streetlight in front of B5 L12 has been out for a week.",
  "ai_analysis_summary": "A streetlight has been out for a week.",
  "ai_suggestion": {
    "status": "succeeded",
    "error_code": "",
    "can_rerun": true,
    "result": {
      "analyzed_at": "2026-11-15T01:03:10.000000Z",
      "category": "maintenance",
      "category_display": "Maintenance",
      "priority": "high",
      "priority_display": "High",
      "summary": "A streetlight has been out for a week, which affects safety on the street.",
      "confidence": "medium",
      "no_relevant_section": false,
      "passages": [
        {
          "section_ref": "ARTICLE VI > Section 3. Street lighting",
          "section_title": "Section 3. Street lighting",
          "document_id": 2,
          "document_title": "MVA Handbook",
          "similarity": 0.712
        }
      ]
    }
  },
  "category": "",
  "category_display": "",
  "priority": "high",
  "priority_display": "High",
  "status": "resolved",
  "status_display": "Resolved",
  "resident": { "id": 4, "name": "Maria Santos", "email": "maria@example.com" },
  "assigned_staff": null,
  "assigned_staff_name": "",
  "attachments": [
    { "id": 1, "url": "https://<storage-host>/ticket_attachments/9c1e….jpg?<signature>", "uploaded_at": "2026-11-15T01:02:03.000000Z" }
  ],
  "updates": [
    {
      "id": 3,
      "author_name": "Juan Dela Cruz",
      "remarks": "Replaced the bulb and tested it.",
      "status": "resolved",
      "status_display": "Resolved",
      "attachments": [
        { "id": 2, "url": "https://<storage-host>/ticket_attachments/4b7a….jpg?<signature>", "uploaded_at": "2026-11-16T03:00:00.000000Z" }
      ],
      "created_at": "2026-11-16T03:00:00.000000Z"
    }
  ],
  "created_at": "2026-11-15T01:02:03.000000Z",
  "updated_at": "2026-11-16T03:00:00.000000Z",
  "resolved_at": "2026-11-16T03:00:00.000000Z"
}
```

| Field | Type | Notes |
|---|---|---|
| `ticket_code` | string | Unique, always 30 characters (`TKT-<date>-<random>`). This is the Report ID to show people; use `id` for API calls |
| `category`, `priority`, `status` | string | Raw values; see [Enumerations](#enumerations). `category` and `priority` are `""` until triage sets them |
| `category_display`, `priority_display`, `status_display` | string | Human-readable labels (`""` while the value is empty) |
| `ai_analysis_summary` | string | The summary of the latest successful AI analysis. `""` until one exists. Staff only. Kept for compatibility: the same text is in `ai_suggestion.result.summary` |
| `ai_suggestion` | object | What the AI suggested, and the state of its analysis. See [AI suggestion](#ai-suggestion). Staff only |
| `resident` | object or `null` | `id` is the **Resident** id (not the User id), plus `name` and `email`. `null` if the resident's record was removed. Staff only |
| `assigned_staff` | integer or `null` | User id of the staff member the ticket is routed to. Staff only |
| `assigned_staff_name` | string | Name of that person, `""` while unassigned |
| `attachments` | object[] | Files the resident attached when submitting. Files added by staff are on their entry in `updates` |
| `updates` | object[] | The timeline, oldest first. See [Ticket update](#ticket-update) |
| `resolved_at` | string or `null` | `null` until the ticket is resolved |

### AI suggestion

The `ai_suggestion` object on a Staff [ticket detail](#ticket-detail). It is advice for Staff and never changes the ticket: the Staff-owned `category` and `priority` are separate fields that only a Staff [update](#patch-apiticketsid) sets.

| Field | Type | Notes |
|---|---|---|
| `status` | string | The state of the **newest** analysis: `none` (never analysed), `pending` (queued, or waiting to retry), `running`, `succeeded`, `failed`, or `skipped` (AI analysis was off when the ticket was submitted) |
| `error_code` | string | A short stable code for why the newest analysis failed or is being retried (for example `http_429` or `blocked`), `""` otherwise. Not for display |
| `can_rerun` | boolean | `true` when [asking for a re-run](#post-apiticketsidai-analysis) is possible: AI analysis is on and none is pending or running |
| `result` | object or `null` | The suggestion from the newest **successful** analysis, or `null` if there has never been one. A re-run that fails or is still working leaves the previous `result` in place |

`result`:

| Field | Type | Notes |
|---|---|---|
| `analyzed_at` | string | When that analysis finished |
| `category`, `category_display` | string | The suggested category's `slug` and current name. `""` when the AI found that none fits |
| `priority`, `priority_display` | string | `low`, `medium` or `high`, and its label |
| `summary` | string | One to three sentences for Staff |
| `confidence` | string | `low`, `medium` or `high`: how sure the AI says it is |
| `no_relevant_section` | boolean | `true` when none of the handbook passages found applied. `passages` is then empty |
| `passages` | object[] | The handbook passages the AI relied on, best match first. Passages it was shown but did not use are not listed |

Each passage:

| Field | Type | Notes |
|---|---|---|
| `section_ref` | string | Where it is in the document, e.g. `ARTICLE VI > Section 3. Street lighting` |
| `section_title` | string | The nearest heading |
| `document_id`, `document_title` | integer or `null`, string | The document it is in. `null` and `""` if the document has been replaced or deleted since the analysis; `section_ref` and `section_title` are always kept |
| `similarity` | number | How close the passage was to the concern, 0 to 1 |

### Ticket (list item)

A trimmed version of the detail object, returned by `GET /api/tickets/`. It has no `description`, `ai_analysis_summary`, `ai_suggestion`, `assigned_staff`, `attachments`, or `updates`, and adds a `description_preview` (the description on one line, cut to 150 characters with `…`).

```json
{
  "id": 12,
  "ticket_code": "TKT-20261115-G4P5PKDYG9FVCKHAP",
  "description_preview": "The streetlight in front of B5 L12 has been out for a week.",
  "category": "",
  "category_display": "",
  "priority": "high",
  "priority_display": "High",
  "status": "new",
  "status_display": "New",
  "resident": { "id": 4, "name": "Maria Santos", "email": "maria@example.com" },
  "assigned_staff_name": "",
  "created_at": "2026-11-15T01:02:03.000000Z",
  "updated_at": "2026-11-15T01:02:03.000000Z",
  "resolved_at": null
}
```

`resident` is returned to Staff only.

### Ticket update

One entry in a ticket's timeline, created by a Staff [update](#patch-apiticketsid).

| Field | Type | Notes |
|---|---|---|
| `id` | integer | |
| `author_name` | string | The staff member, or `"Deleted User"` if their account no longer exists |
| `remarks` | string | May be `""` for a status change or a files-only update |
| `status`, `status_display` | string | The ticket's status once this update was applied |
| `attachments` | object[] | Files attached to this update (`id`, `url`, `uploaded_at`) |
| `created_at` | string | |

### Enumerations

| Field | Values |
|---|---|
| `status` | `new`, `pending`, `resolved`, `closed` |
| `priority` | `low`, `medium`, `high` |
| `category` | Defined by staff, not fixed: use the `slug` values from [Categories](#categories) rather than a hard-coded list |

**Status lifecycle**

| Status | Meaning |
|---|---|
| `new` | Just submitted; no Staff update yet |
| `pending` | Staff are working on it |
| `resolved` | Fixed; `resolved_at` is set and resolution remarks are on the timeline |
| `closed` | Finished with. Keeps the `resolved_at` it had |

Staff can set `pending`, `resolved`, or `closed`, but never `new`. Moving a ticket from `resolved` or `closed` back to `pending` reopens it and clears `resolved_at`.

### Visibility

| Viewer | Can read | Fields returned |
|---|---|---|
| Staff | Every ticket | All |
| `resident` | Only tickets they submitted | All except `resident`, `assigned_staff`, `ai_analysis_summary`, and `ai_suggestion`. Residents never receive any AI output |

A resident asking for someone else's ticket gets `404 not_found`, the same as for a missing id, never `403`. The list simply leaves other people's tickets out. A user who is signed in but holds none of the roles above gets `403`.

### Attachments

- Up to **5** files per request.
- Each file must be JPG, JPEG, or PNG, a valid image (a renamed non-image is rejected), and **5 MB or smaller**.
- Files are uploaded with `multipart/form-data`, repeating the `attachments` field once per file. Requests without files can use JSON.
- Uploads are all-or-nothing: if any file fails to store, none are kept.
- `url` values are signed and expire shortly after they are issued. Don't store them; fetch the ticket again for fresh ones.

---

## Endpoints

### `GET /api/tickets/`

List tickets, newest first.

| | |
|---|---|
| **Access** | Staff (every ticket) or `resident` (their own) |
| **Required headers** | Auth |

**Query parameters** (all optional)

| Param | Values | Notes |
|---|---|---|
| `status` | `new`, `pending`, `resolved`, `closed` | Exact match. A value that matches nothing returns an empty page |
| `priority` | `low`, `medium`, `high` | Exact match |
| `category` | A category `slug` | Exact match, including a category that has since been deactivated |
| `page` | integer ≥ 1 | An out-of-range page returns `404 not_found` |
| `page_size` | integer | Default `50`, maximum `200` (larger values are capped) |

**200 OK:** a paginated response.

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [ { "...": "Ticket (list item)" } ]
}
```

**Errors:** 401, 403 (no ticket role), 404 (page out of range).

---

### `POST /api/tickets/`

Submit a concern. The ticket belongs to the signed-in resident.

| | |
|---|---|
| **Access** | `resident` only. Staff are rejected with 403 unless they also hold the resident role |
| **Required headers** | Auth, `Content-Type: multipart/form-data` (with files) or `application/json` (text only) |

**Body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `description` | string | yes | Non-blank, max 5000 |
| `attachments` | file[] | no | Up to 5 files; see [Attachments](#attachments) |

**201 Created:** the new [Ticket (detail)](#ticket-detail). It starts as `new`, with `category` and `priority` empty. When AI analysis is on it is queued in the background: it never delays or fails the submission, and Staff follow it in `ai_suggestion`.

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Blank or too-long description, more than 5 files, a file over 5 MB, or a file that is not a JPG/JPEG/PNG image |
| 401 | No or invalid credentials |
| 403 | Not a resident, the account has no resident profile, or missing/untrusted `Origin` |
| 415 | Body is not JSON, multipart, or form-encoded |

The submission is audit-logged.

---

### `GET /api/tickets/{id}/`

| | |
|---|---|
| **Access** | Staff (any ticket) or `resident` (their own) |
| **Path** | `id` (integer): ticket id |

**200 OK:** a [Ticket (detail)](#ticket-detail), shaped by [Visibility](#visibility). **Errors:** 401, 403 (no ticket role), 404 (unknown id, or a resident asking for another resident's ticket).

---

### `PATCH /api/tickets/{id}/`

Update a ticket. Every field is optional, but at least one change is required. There is no `PUT`.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth, `Content-Type: multipart/form-data` (with files) or `application/json` (text only) |
| **Path** | `id` (integer): ticket id |

**Body**

| Field | Type | Rules |
|---|---|---|
| `remarks` | string | Max 5000. A note for the timeline. **Required when `status` is `resolved`** |
| `status` | string | `pending`, `resolved`, or `closed` |
| `category` | string | The `slug` of an **active** category (a triage correction). Unknown or deactivated slugs are rejected |
| `priority` | string | `low`, `medium`, or `high` (a triage correction) |
| `attachments` | file[] | Up to 5 files for this update, e.g. photos of the fix; see [Attachments](#attachments) |

Behavior:

- **Save progress:** send `remarks` and/or files without a status. The ticket stays open.
- **Resolve:** send `status: "resolved"` with `remarks` (and, normally, photos). `resolved_at` is set to the time of the update.
- **Resolution email:** when an update moves a ticket to `resolved`, the resident is emailed the ticket code, a preview of the description, and the resolution remarks, with a link to the ticket. It is sent after the update is saved, only on the change to `resolved` (not when an already-resolved ticket is updated again, and not for `closed`), and only when emails are turned on in the server settings. A failure to queue it never fails the update. It is skipped if the resident's record is gone, their account is no longer active, or the ticket was reopened before it went out.
- **First update:** a `new` ticket becomes `pending` on its first update, unless the request sets a status. This applies to any update, including one that only changes `category` or `priority`.
- **Timeline:** remarks, files, and status changes are recorded as one entry in `updates`, in the same transaction as the change to the ticket. A change to `category` or `priority` alone is audit-logged but adds no entry, except on a `new` ticket, where the move to `pending` is a status change and does get one (with empty `remarks`).
- **Reopening:** moving to `pending` clears `resolved_at`; moving to `closed` keeps it.
- **No-op edits:** if nothing actually changes, nothing is written and the current ticket is returned with `200`.
- **Concurrent updates** to the same ticket are applied one after another.
- Updates are audit-logged with the names of the changed fields.

**200 OK:** the updated [Ticket (detail)](#ticket-detail).

**Errors**

| Status | Cause |
|---|---|
| 400 `validation_error` | Nothing to change ("Provide at least one change."); `status` is `resolved` without `remarks`; an invalid `status` (including `new`), `category`, or `priority`; or a file problem as for submit |
| 401, 403 | Not authenticated, not Staff, or missing/untrusted `Origin` |
| 404 | Unknown id |
| 405 | `PUT` is not supported |
| 415 | Body is not JSON, multipart, or form-encoded |

### `POST /api/tickets/{id}/ai-analysis/`

Ask the AI to analyse a ticket again, for example after a category description was improved, or when the earlier analysis failed or was skipped. The analysis runs in the background, so the response only says it was queued: read the outcome from `ai_suggestion` on [`GET /api/tickets/{id}/`](#get-apiticketsid), polling while `status` is `pending` or `running`.

| | |
|---|---|
| **Access** | Staff |
| **Required headers** | Auth |
| **Path** | `id` (integer): ticket id |
| **Body** | None |

Behavior:

- **Idempotent:** if an analysis for the ticket is already `pending` or `running`, nothing new is queued and that one is reported, so a double click does no harm.
- The previous `result` stays visible until the new analysis succeeds, and stays if it fails.
- The ticket's own `category` and `priority` are never changed.
- Limited to **30 requests per hour per user**, on top of the general limit. Every request counts, including ones that queue nothing.
- Audit-logged as `ai_analysis_requested`, with who asked and whether a new analysis was queued.

**202 Accepted:** a new analysis was queued. The body is the [Ticket (detail)](#ticket-detail), with `ai_suggestion.status` `pending`.

**200 OK:** one was already waiting or running. Same body.

**Errors**

| Status | Cause |
|---|---|
| 401, 403 | Not authenticated, not Staff (residents included), or missing/untrusted `Origin` |
| 404 | Unknown id |
| 429 `throttled` | Over the limit; see `Retry-After` |
| 503 `ai_triage_disabled` | AI analysis is turned off on the server |

---

## Categories

Categories are the kinds of concern a ticket can have. Staff define them, and they are also the only values the AI may suggest, reading each description to decide, so a clear description matters. A category is **deactivated, never deleted**: old tickets keep theirs, and it stops being offered for new tickets.

The `slug` is the stable key. It is made from the name when the category is created and never changes, so renaming is safe. If another category already has that slug, a number is added (`noise-2`); a name with no Latin letters or digits gets `category`. A ticket's `category` field is the slug, and `category_display` is the current name.

These endpoints are for **Staff** only. They take JSON, and there is no `DELETE`.

```json
{
  "id": 1,
  "slug": "noise",
  "name": "Noise",
  "description": "Loud or disruptive sound: parties, videoke or karaoke, ...",
  "is_active": true,
  "created_at": "2026-11-30T08:00:00.000000Z",
  "updated_at": "2026-11-30T08:00:00.000000Z"
}
```

### `GET /api/tickets/categories/`

Every category, ordered by name, not paginated. Optional query parameter `active=true` or `active=false` limits the list; any other value is ignored. Use `active=true` for a category dropdown.

**Errors:** 401, 403.

### `POST /api/tickets/categories/`

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | Max 60. Must be unique, ignoring case |
| `description` | string | no | Max 1000. What belongs in this category, for the AI |
| `is_active` | boolean | no | Defaults to `true` |

**201 Created:** the category. **Errors:** 400 `validation_error` (a name that is blank, too long, or already used), 401, 403, 415.

### `GET /api/tickets/categories/{id}/`

**200 OK:** the category. **Errors:** 401, 403, 404.

### `PATCH /api/tickets/categories/{id}/`

Any of `name`, `description` and `is_active`; at least one change is required. The slug cannot be changed. An edit that changes nothing writes nothing and returns the category.

**200 OK:** the category. **Errors:** 400 (nothing to change, or a name already used by another category), 401, 403, 404, 405 (`PUT`, `DELETE`), 415 (body is not JSON).

---

## Current limitations

Parts of the ticket workflow are not built yet, so these fields are still empty or never change on their own:

- **AI triage:** suggestions are advice only. The AI never sets `category` or `priority`; Staff set them through [`PATCH`](#patch-apiticketsid) with the suggestion beside them. While AI analysis is off, tickets are recorded as `skipped` and are not analysed later unless Staff ask for it with a [re-run](#post-apiticketsidai-analysis). Photos are not sent to the AI yet.
- **Routing:** `assigned_staff` is not set by any endpoint.

---

## Examples

**Submit with photos (multipart)**

```bash
curl -X POST https://<host>/api/tickets/ \
  -H "Authorization: Token <key>" \
  -F description="The streetlight in front of B5 L12 has been out for a week." \
  -F attachments=@lamp1.jpg -F attachments=@lamp2.png
```

**Save progress (JSON)**

```bash
curl -X PATCH https://<host>/api/tickets/12/ \
  -H "Authorization: Token <key>" \
  -H "Content-Type: application/json" \
  -d '{"remarks":"Parts ordered, repair scheduled for Monday.","priority":"high"}'
```

**Resolve with a photo of the fix (multipart)**

```bash
curl -X PATCH https://<host>/api/tickets/12/ \
  -H "Authorization: Token <key>" \
  -F status=resolved \
  -F remarks="Replaced the bulb and tested it." \
  -F attachments=@fixed.jpg
```

**Staff: ask the AI to analyse a ticket again**

```bash
curl -X POST https://<host>/api/tickets/12/ai-analysis/ \
  -H "Authorization: Token <key>"
```

**Staff: pending tickets, second page, 20 per page**

```bash
curl "https://<host>/api/tickets/?status=pending&page=2&page_size=20" \
  -H "Authorization: Token <key>"
```
