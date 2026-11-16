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
 *   Announcement { id, title, content, category, categoryLabel, priority, priorityLabel,
 *                  imageUrls, accessLevel, createdByName, createdAt, updatedAt }
 *   AnnouncementSummary  { id, title, categoryLabel, priorityLabel, imageUrls, accessLevel,
 *                  createdByName, updatedAt }   (list items: no content, category, priority)
 *   Ticket       { id, ticketCode, description, aiAnalysisSummary, category, categoryLabel,
 *                  priority, priorityLabel, status, statusLabel, resident, assignedStaffId,
 *                  assignedStaffName, attachments, updates, createdAt, updatedAt, resolvedAt }
 *   TicketSummary { id, ticketCode, descriptionPreview, category, categoryLabel, priority,
 *                  priorityLabel, status, statusLabel, resident, assignedStaffName,
 *                  createdAt, updatedAt, resolvedAt }   (list items: no description, timeline or files)
 *   TicketUpdate { id, authorName, remarks, status, statusLabel, attachments, createdAt }
 *   TicketAttachment { id, url, uploadedAt }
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
  // Announcement
  access_level: "accessLevel",
  clear_images: "clearImages",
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
// An unset <select> ("") means "leave unchanged", not "clear it": the API rejects "".
const optionalChoice = (value) => (value ? value : undefined);
const uniqueList = (value) => (Array.isArray(value) ? [...new Set(value)] : []);
const mapList = (value, mapItem) => (Array.isArray(value) ? value.map(mapItem) : []);
const definedOnly = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

// For endpoints that are not paginated, which return a plain array. `results` is
// tolerated, but only the first page of it: paginated endpoints (properties,
// announcements) must go through unwrapPage() or everything after page 1 is silently dropped.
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

// List item. `accessLevel` is "" unless the viewer manages announcements: the API only
// sends it to administrative staff and board members. `imageUrls` are short-lived signed
// URLs, so render them but don't store them.
export const mapAnnouncementSummary = (announcement) => ({
  id: announcement.id,
  title: text(announcement.title),
  categoryLabel: text(announcement.category_display),
  priorityLabel: text(announcement.priority_display),
  imageUrls: uniqueList(announcement.image_urls),
  accessLevel: text(announcement.access_level).toLowerCase(),
  createdByName: text(announcement.created_by_name), // "Deleted User" if the author is gone
  updatedAt: text(announcement.updated_at),
});

// Full announcement, returned by get, create and update.
export const mapAnnouncement = (announcement) => ({
  ...mapAnnouncementSummary(announcement),
  content: text(announcement.content),
  category: text(announcement.category).toLowerCase(),
  priority: text(announcement.priority).toLowerCase(),
  createdAt: text(announcement.created_at),
});

// `id` is the Resident id, not the User id. The API only sends the resident to staff and
// board members, so this is null for residents (who are looking at their own tickets).
const mapTicketResident = (resident) =>
  resident
    ? { id: resident.id, name: text(resident.name), email: text(resident.email) }
    : null;

// A file on a ticket or on one of its updates. `url` is a short-lived signed URL: render
// it, don't store it.
export const mapTicketAttachment = (attachment) => ({
  id: attachment.id,
  url: text(attachment.url),
  uploadedAt: text(attachment.uploaded_at),
});

// One entry in a ticket's timeline: staff remarks and/or a status change, with any files
// (e.g. photos of the fix). `status` is the ticket's status once the entry was applied.
export const mapTicketUpdate = (update) => ({
  id: update.id,
  authorName: text(update.author_name), // "Deleted User" if the author is gone
  remarks: text(update.remarks),
  status: text(update.status).toLowerCase(),
  statusLabel: text(update.status_display),
  attachments: mapList(update.attachments, mapTicketAttachment),
  createdAt: text(update.created_at),
});

// `category` and `priority` are "" until triage sets them. `resolvedAt` is "" until the
// ticket is resolved.
const mapTicketBase = (ticket) => ({
  id: ticket.id,
  ticketCode: text(ticket.ticket_code), // the Report ID shown to residents
  category: text(ticket.category).toLowerCase(),
  categoryLabel: text(ticket.category_display),
  priority: text(ticket.priority).toLowerCase(),
  priorityLabel: text(ticket.priority_display),
  status: text(ticket.status).toLowerCase(),
  statusLabel: text(ticket.status_display),
  resident: mapTicketResident(ticket.resident),
  assignedStaffName: text(ticket.assigned_staff_name), // "" while unassigned
  createdAt: text(ticket.created_at),
  updatedAt: text(ticket.updated_at),
  resolvedAt: text(ticket.resolved_at),
});

// List item.
export const mapTicketSummary = (ticket) => ({
  ...mapTicketBase(ticket),
  descriptionPreview: text(ticket.description_preview),
});

// Full ticket, returned by get, submit and update. `aiAnalysisSummary` and
// `assignedStaffId` are "" / null for residents: the API only sends them to staff and
// board members. `attachments` are the files attached at submission; the files staff
// add are on the matching entry in `updates`.
export const mapTicket = (ticket) => ({
  ...mapTicketBase(ticket),
  description: text(ticket.description),
  aiAnalysisSummary: text(ticket.ai_analysis_summary),
  assignedStaffId: ticket.assigned_staff ?? null,
  attachments: mapList(ticket.attachments, mapTicketAttachment),
  updates: mapList(ticket.updates, mapTicketUpdate),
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

// Text fields of an announcement, for create and partial update. Keys that are undefined
// are left out so the server keeps the stored value. `clearImages: true` removes every
// existing image first (it has no effect on create).
export const toAnnouncementPayload = ({
  title,
  content,
  category,
  priority,
  accessLevel,
  clearImages,
}) =>
  definedOnly({
    title: optionalTrimmed(title),
    content: optionalTrimmed(content),
    category,
    priority,
    access_level: accessLevel,
    clear_images: clearImages === undefined ? undefined : Boolean(clearImages),
  });

// Requests that may carry files: JSON when there are none, otherwise multipart/form-data,
// the only way to upload them (one `fileField` entry per file). Spread the result into
// the apiClient options.
const toJsonOrMultipart = (payload, fileField, files) => {
  const list = Array.isArray(files) ? files.filter(Boolean) : [];
  if (list.length === 0) return { json: payload };

  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) form.append(key, String(value));
  for (const file of list) form.append(fileField, file);
  return { body: form };
};

// `images` (File[]) are added to the announcement's existing images.
export const toAnnouncementRequest = ({ images, ...fields }) =>
  toJsonOrMultipart(toAnnouncementPayload(fields), "images", images);

// A resident's new concern. `attachments` (File[]) are the photos or files they add.
export const toTicketSubmitRequest = ({ description, attachments }) =>
  toJsonOrMultipart({ description: trimmed(description) }, "attachments", attachments);

// Text fields of a staff update. Keys that are undefined are left out so the server keeps
// the stored value; so are empty selects (""). `status` is "pending", "resolved" or
// "closed" ("new" is the state a ticket starts in). Resolving needs `remarks`.
export const toTicketUpdatePayload = ({ remarks, status, category, priority }) =>
  definedOnly({
    remarks: optionalTrimmed(remarks),
    status: optionalChoice(status),
    category: optionalChoice(category),
    priority: optionalChoice(priority),
  });

// `attachments` (File[]) are attached to this update, e.g. photos of the fix.
export const toTicketUpdateRequest = ({ attachments, ...fields }) =>
  toJsonOrMultipart(toTicketUpdatePayload(fields), "attachments", attachments);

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
