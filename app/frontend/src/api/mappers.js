/* ---------------- API mappers ----------------
 * The only module that knows the API's wire format. Components, hooks and
 * contexts work with the app models below; when the backend changes, this is
 * the file to edit.
 *
 * App models
 *   User         { id, email, firstName, middleInitial, lastName, phone, status, roles }
 *   Resident     { id, firstName, middleInitial, lastName, email, phone, unit, roles, createdAt }
 *   Application  { id, firstName, middleInitial, lastName, email, phone, unit, status,
 *                  submittedAt, rejectionReason, referenceNo }
 *   Receipt      { id, status, submittedAt, referenceNo, rejectionReason }
 *   Unit         { id, blockAndLot, address }   (address is "" on claimable units)
 *
 * Every mapper follows the same rules:
 *   - camelCase keys
 *   - text fields are always strings ("" instead of null / undefined)
 *   - list fields are always arrays
 *   - phone is spaced ("09XX XXX XXXX") in the app and sent as digits ("09XXXXXXXXX")
 *   - nested objects that may be absent (unit) are null
 *   - fields no component reads are left out; add them here when one needs them
 */

import { formatPhone, toPhoneDigits } from "../utils/phone.js";

/* ---------- Field names (used to key validation errors) ---------- */

// Wire name -> the name the app's forms use. Fields not listed keep their name.
const FIELD_NAMES = {
  first_name: "firstName",
  middle_initial: "middleInitial",
  last_name: "lastName",
  unit: "unitId",
  id_document: "idFile",
};

// Accepts dotted paths from nested errors ("roles.0" -> "roles").
export const toAppFieldName = (wireName) => {
  const root = String(wireName).split(".")[0];
  return FIELD_NAMES[root] ?? root;
};

/* ---------- Helpers ---------- */

const text = (value) => (value == null ? "" : String(value));
const trimmed = (value) => text(value).trim();
const optionalTrimmed = (value) => (value === undefined ? undefined : trimmed(value));
const optionalPhone = (value) => (value === undefined ? undefined : toPhoneDigits(value));
const uniqueList = (value) => (Array.isArray(value) ? [...new Set(value)] : []);
const definedOnly = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

// List endpoints return a plain array today. `results` is tolerated so that
// switching the backend to pagination only needs a change here.
export const unwrapList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error("Expected the API to return a list.");
};

/* ---------- Response mappers (wire -> app) ---------- */

export const mapUnit = (unit) =>
  unit
    ? { id: unit.id, blockAndLot: text(unit.block_and_lot), address: text(unit.address) }
    : null;

export const mapUser = (user) => ({
  id: user.id,
  email: text(user.email),
  firstName: text(user.first_name),
  middleInitial: text(user.middle_initial),
  lastName: text(user.last_name),
  phone: formatPhone(user.phone),
  status: text(user.status),
  roles: uniqueList(user.roles),
});

export const mapResident = (resident) => ({
  id: resident.id, // Resident id, not the User id
  firstName: text(resident.first_name),
  middleInitial: text(resident.middle_initial),
  lastName: text(resident.last_name),
  email: text(resident.email),
  phone: formatPhone(resident.phone),
  unit: mapUnit(resident.unit),
  roles: uniqueList(resident.roles),
  createdAt: text(resident.created_at),
});

export const mapApplication = (application) => ({
  id: application.id,
  firstName: text(application.first_name),
  middleInitial: text(application.middle_initial),
  lastName: text(application.last_name),
  email: text(application.email),
  phone: formatPhone(application.phone),
  unit: mapUnit(application.unit),
  status: text(application.status).toLowerCase(),
  submittedAt: text(application.submitted_at),
  rejectionReason: text(application.rejection_reason),
  referenceNo: text(application.reference_no),
});

// Public receipt returned on submit and on reference-number lookup.
export const mapReceipt = (receipt) => ({
  id: receipt.id,
  status: text(receipt.status).toLowerCase(),
  submittedAt: text(receipt.submitted_at),
  referenceNo: text(receipt.reference_no),
  rejectionReason: text(receipt.rejection_reason),
});

// The login response may carry a raw token (AUTH_RETURN_TOKEN_IN_BODY).
// Auth is cookie-based, so it is deliberately not passed on to the app.
export const mapLogin = (data) => ({
  user: mapUser(data.user),
  message: text(data.message),
});

/* ---------- Request mappers (app -> wire) ---------- */

export const toLoginPayload = ({ email, password }) => ({
  email: trimmed(email),
  password, // never trimmed
});

// Partial update: keys that are undefined are left out so the server keeps
// the stored value. "" is sent as-is and clears middle_initial / phone.
export const toProfilePayload = ({ firstName, middleInitial, lastName, phone }) =>
  definedOnly({
    first_name: optionalTrimmed(firstName),
    middle_initial: optionalTrimmed(middleInitial),
    last_name: optionalTrimmed(lastName),
    phone: optionalPhone(phone),
  });

export const toStaffPayload = ({ email, password, firstName, middleInitial, lastName, phone }) => ({
  email: trimmed(email),
  password, // never trimmed
  first_name: trimmed(firstName),
  middle_initial: trimmed(middleInitial),
  last_name: trimmed(lastName),
  phone: toPhoneDigits(phone),
});

export const toRolesPayload = (roles) => ({ roles });

export const toRejectPayload = (reason) => ({ reason: trimmed(reason) });

// multipart/form-data, as required by POST /registrations/apply/.
export const toApplicationFormData = ({
  firstName,
  middleInitial,
  lastName,
  email,
  phone,
  password,
  unitId,
  idFile,
}) => {
  const form = new FormData();
  form.append("first_name", trimmed(firstName));
  form.append("middle_initial", trimmed(middleInitial));
  form.append("last_name", trimmed(lastName));
  form.append("email", trimmed(email));
  form.append("phone", toPhoneDigits(phone));
  form.append("password", password ?? ""); // never trimmed
  if (unitId != null) form.append("unit", String(unitId));
  if (idFile) form.append("id_document", idFile);
  return form;
};
