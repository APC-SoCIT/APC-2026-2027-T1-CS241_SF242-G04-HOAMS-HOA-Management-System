/* ---------------- Dashboard mappers ----------------
 * Wire format of /dashboards/.
 *
 * App models
 *   ResidentDashboard     { assignedUnit, announcements, activity, concerns }
 *   AssignedUnit          { id, address, occupancyLabel }   (the shared Unit, plus the label)
 *   DashboardAnnouncement { id, title, categoryLabel, contentSummary, imageUrls, createdAt }
 *   DashboardActivity     { id, ticketId, ticketCode, label, status, statusLabel, createdAt }
 *   DashboardConcern      { id, ticketCode, descriptionPreview, priority, priorityLabel,
 *                           status, statusLabel, createdAt }
 *
 *   assignedUnit   The unit assigned to the resident, or null if none has been assigned yet.
 *   announcements  The 3 newest announcements the resident has not opened yet.
 *   activity       The 10 newest updates on the resident's own tickets, newest first.
 *   concerns       Every unfinished ("new" or "pending") ticket the resident submitted, newest first.
 *   label          The line the activity card shows, e.g. "Concern resolved: Leaking pipe by the gate".
 *   status         The ticket's status once that update was applied.
 *   priority       "" until staff triage the ticket.
 *   imageUrls      Short-lived signed URLs: render them, don't store them.
 */

import { mapList, mapUnit, text, uniqueList } from "../../../services/mappers.js";

/* ---------- Response mappers (wire -> app) ---------- */

// The wire unit carries one display string (`address`); house_number and street are
// write-only on the API. null when the resident has no unit yet.
export const mapAssignedUnit = (unit) =>
  unit
    ? { ...mapUnit(unit), occupancyLabel: text(unit.occupancy_status_display) }
    : null;

export const mapDashboardAnnouncement = (announcement) => ({
  id: announcement.id,
  title: text(announcement.title),
  categoryLabel: text(announcement.category_display),
  contentSummary: text(announcement.content_summary),
  imageUrls: uniqueList(announcement.image_urls),
  createdAt: text(announcement.created_at),
});

const ACTIVITY_PREFIX = {
  resolved: "Concern resolved",
  closed: "Concern closed",
  pending: "Concern updated",
};

const activityLabel = (status, preview) => {
  const prefix = ACTIVITY_PREFIX[status] ?? "Concern updated";
  return preview ? `${prefix}: ${preview}` : prefix;
};

export const mapDashboardActivity = (update) => {
  const status = text(update.status).toLowerCase();
  return {
    id: update.id,
    ticketId: update.ticket_id,
    ticketCode: text(update.ticket_code),
    label: activityLabel(status, text(update.ticket_description_preview)),
    status,
    statusLabel: text(update.status_display),
    createdAt: text(update.created_at),
  };
};

export const mapDashboardConcern = (ticket) => ({
  id: ticket.id,
  ticketCode: text(ticket.ticket_code), // the Report ID shown to residents
  descriptionPreview: text(ticket.description_preview),
  priority: text(ticket.priority).toLowerCase(),
  priorityLabel: text(ticket.priority_display),
  status: text(ticket.status).toLowerCase(),
  statusLabel: text(ticket.status_display),
  createdAt: text(ticket.created_at),
});

export const mapResidentDashboard = (dashboard) => ({
  assignedUnit: mapAssignedUnit(dashboard?.assigned_unit),
  announcements: mapList(dashboard?.recent_announcements, mapDashboardAnnouncement),
  activity: mapList(dashboard?.recent_activity, mapDashboardActivity),
  concerns: mapList(dashboard?.concerns, mapDashboardConcern),
});
