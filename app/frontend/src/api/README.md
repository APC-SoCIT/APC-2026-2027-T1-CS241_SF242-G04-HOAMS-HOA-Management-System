# API layer

Components never see the API's wire format. Everything under `src/api/` translates it.

| File | Job |
|---|---|
| `apiClient.js` | `fetch` wrapper: URL + trailing slash, cookie credentials, JSON / multipart / blob, `204`, network failures. Always rejects with `ApiError`. |
| `errors.js` | `ApiError`, parsing of the `{ error: { code, message, details } }` envelope, `getErrorMessage()` for user-facing text. |
| `mappers.js` | **The only place that knows field names.** Wire to app models, app values to request payloads, wire field names to form field names. |
| `users.js`, `residents.js`, `registrations.js`, `properties.js`, `announcements.js` | One function per endpoint: call `apiClient`, run the mapper, return an app model. |

## App models

```
User         { id, email, firstName, middleInitial, lastName, phone, status, roles }
Resident     { id, firstName, middleInitial, lastName, email, phone, unit, roles, createdAt }
Application  { id, firstName, middleInitial, lastName, email, phone, unit, status,
               submittedAt, rejectionReason, referenceNo }
Receipt      { id, status, submittedAt, referenceNo, rejectionReason }
Unit         { id, blockAndLot, address }
Property     { id, blockAndLot, address, ownerId, ownerName, ownerEmail, occupancyStatus,
               occupancyStatusLabel, isForRent, rentListedAt, createdAt, updatedAt }
Announcement { id, title, content, category, categoryLabel, priority, priorityLabel,
               imageUrls, accessLevel, createdByName, createdAt, updatedAt }
AnnouncementSummary  { id, title, categoryLabel, priorityLabel, imageUrls, accessLevel,
               createdByName, updatedAt }   (list items: no content, category, priority)
Page         { items, count, hasNext, hasPrevious }
```

Text is always a string (`""`, never `null`), lists are always arrays, `unit` is `null` when absent.

`accessLevel` is `""` unless the signed-in user manages announcements (administrative staff, board members): the API only sends it to them. `imageUrls` are short-lived signed URLs: render them, don't store them.

## When the API changes

- **Field renamed or added in a response**: edit the matching `map*` function in `mappers.js`. No component changes unless a component needs the new field.
- **Field renamed in a request**: edit the matching `to*Payload` function.
- **A validation error uses a new field name**: add it to `FIELD_NAMES` in `mappers.js` if the form's field is named differently.
- **New error code with its own wording**: add it to `MESSAGE_OVERRIDES` in `errors.js`.
- **Pagination**: `GET /properties/` is paginated (50 per page, max 200). `listProperties({ page, pageSize })` returns a `Page`; `listAllProperties()` walks every page. `GET /announcements/` is paginated the same way: `listAnnouncements({ page, pageSize })` returns a `Page` of `AnnouncementSummary`. Paginated endpoints must use `unwrapPage()`: `unwrapList()` accepts `{ results: [...] }` but returns only that first page.
- **Images on announcements**: pass `images` (`File[]`) to `createAnnouncement` / `updateAnnouncement` and the request is sent as multipart automatically; without files it is JSON. New images are added to the existing ones (5 max); `clearImages: true` removes the existing ones first, so `images` + `clearImages` replaces them.
- **New endpoint**: add a function to the matching file and a mapper if it returns a new shape.

## Errors in the UI

```js
try {
  await createStaffAccount(values);
} catch (err) {
  handleError(err);            // from useFormErrors(FIELDS)
}
```

- `useFormErrors(fields)` puts validation errors under the matching `<Field error={errors.x} />` and sends everything else (network, 403, 409, 429, 5xx, non-field errors) to a toast.
- Outside forms: `toast.error(err, { fallback: "Couldn't load users." })`.
- Branch on `err.code` (`ERROR_CODES`), never on the message text.
