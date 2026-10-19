# API layer

Components never see the API's wire format. Everything under `src/api/` translates it.

| File | Job |
|---|---|
| `apiClient.js` | `fetch` wrapper: URL + trailing slash, cookie credentials, JSON / multipart / blob, `204`, network failures. Always rejects with `ApiError`. |
| `errors.js` | `ApiError`, parsing of the `{ error: { code, message, details } }` envelope, `getErrorMessage()` for user-facing text. |
| `mappers.js` | **The only place that knows field names.** Wire to app models, app values to request payloads, wire field names to form field names. |
| `users.js`, `residents.js`, `registrations.js` | One function per endpoint: call `apiClient`, run the mapper, return an app model. |

## App models

```
User         { id, email, firstName, middleInitial, lastName, phone, status, roles }
Resident     { id, firstName, middleInitial, lastName, email, phone, unit, roles, createdAt }
Application  { id, firstName, middleInitial, lastName, email, phone, unit, status,
               submittedAt, rejectionReason, referenceNo }
Receipt      { id, status, submittedAt, referenceNo, rejectionReason }
Unit         { id, blockAndLot, address }
```

Text is always a string (`""`, never `null`), lists are always arrays, `unit` is `null` when absent.

## When the API changes

- **Field renamed or added in a response**: edit the matching `map*` function in `mappers.js`. No component changes unless a component needs the new field.
- **Field renamed in a request**: edit the matching `to*Payload` function.
- **A validation error uses a new field name**: add it to `FIELD_NAMES` in `mappers.js` if the form's field is named differently.
- **New error code with its own wording**: add it to `MESSAGE_OVERRIDES` in `errors.js`.
- **Pagination added**: `unwrapList()` already accepts `{ results: [...] }`. Add paging parameters to the `list*` functions.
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
