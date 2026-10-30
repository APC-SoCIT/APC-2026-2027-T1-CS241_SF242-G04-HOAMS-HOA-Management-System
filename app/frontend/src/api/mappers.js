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
 *   Property     { id, blockAndLot, address, ownerId, ownerName, ownerEmail, occupancyStatus,
 *                  occupancyStatusLabel, isForRent, rentListedAt, createdAt, updatedAt }
 *   Page         { items, count, hasNext, hasPrevious }   (paginated lists; items are app models)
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
  // Property
  block_and_lot: "blockAndLot",
  street_address: "address",
  owner: "ownerId",
  occupancy_status: "occupancyStatus",
  is_for_rent: "isForRent",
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
// undefined = leave unchanged, null or "" = clear the relation, anything else = that id.
const optionalId = (value) =>
  value === undefined ? undefined : value === null || value === "" ? null : value;
const uniqueList = (value) => (Array.isArray(value) ? [...new Set(value)] : []);
const definedOnly = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

// For endpoints that are not paginated, which return a plain array. `results` is
// tolerated, but only the first page of it: paginated endpoints (properties)
// must go through unwrapPage() or everything after page 1 is silently dropped.
export const unwrapList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error("Expected the API to return a list.");
};

// For paginated endpoints: { count, next, previous, results }. A plain array is
// treated as one complete page. `mapItem` runs on every item.
export const unwrapPage = (data, mapItem) => {
  if (Array.isArray(data)) {
    return { items: data.map(mapItem), count: data.length, hasNext: false, hasPrevious: false };
  }
  if (Array.isArray(data?.results)) {
    return {
      items: data.results.map(mapItem),
      count: Number.isFinite(data.count) ? data.count : data.results.length,
      hasNext: Boolean(data.next),
      hasPrevious: Boolean(data.previous),
    };
  }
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

export const mapProperty = (property) => ({
  id: property.id,
  blockAndLot: text(property.block_and_lot),
  address: text(property.street_address),
  ownerId: property.owner ?? null, // Resident id, not the User id
  ownerName: text(property.owner_name),
  ownerEmail: text(property.owner_email),
  occupancyStatus: text(property.occupancy_status).toLowerCase(),
  occupancyStatusLabel: text(property.occupancy_status_display),
  isForRent: Boolean(property.is_for_rent),
  rentListedAt: text(property.rent_listed_at), // "" when not listed; set by the server
  createdAt: text(property.created_at),
  updatedAt: text(property.updated_at),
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

// Create and partial update. Keys that are undefined are left out so the server
// keeps the stored value; `ownerId: null` removes the owner. rentListedAt is never
// sent: the server sets it when isForRent is switched on.
export const toPropertyPayload = ({ blockAndLot, address, ownerId, occupancyStatus, isForRent }) =>
  definedOnly({
    block_and_lot: optionalTrimmed(blockAndLot),
    street_address: optionalTrimmed(address),
    owner: optionalId(ownerId),
    occupancy_status: occupancyStatus,
    is_for_rent: isForRent === undefined ? undefined : Boolean(isForRent),
  });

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