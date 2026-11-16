/* ---------------- Tickets mappers ----------------
 * Wire format of /tickets/.
 *
 * App models
 *   Ticket        { id, ticketCode, description, aiAnalysisSummary, category, categoryLabel,
 *                   priority, priorityLabel, status, statusLabel, resident, assignedStaffId,
 *                   assignedStaffName, attachments, updates, createdAt, updatedAt, resolvedAt }
 *   TicketSummary { id, ticketCode, descriptionPreview, category, categoryLabel, priority,
 *                   priorityLabel, status, statusLabel, resident, assignedStaffName,
 *                   createdAt, updatedAt, resolvedAt }   (list items: no description, timeline or files)
 *   TicketUpdate  { id, authorName, remarks, status, statusLabel, attachments, createdAt }
 *   TicketAttachment { id, url, uploadedAt }
 */

import {
  definedOnly,
  mapList,
  optionalChoice,
  optionalTrimmed,
  text,
  toJsonOrMultipart,
  trimmed,
} from "../../../services/mappers.js";

/* ---------- Response mappers (wire -> app) ---------- */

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

/* ---------- Request mappers (app -> wire) ---------- */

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
