/* ---------------- Announcements mappers ----------------
 * Wire format of /announcements/.
 *
 * App models
 *   Announcement         { id, title, content, category, categoryLabel, priority, priorityLabel,
 *                          imageUrls, accessLevel, createdByName, createdAt, updatedAt }
 *   AnnouncementSummary  { id, title, categoryLabel, priorityLabel, imageUrls, accessLevel,
 *                          createdByName, updatedAt }   (list items: no content, category, priority)
 */

import {
  definedOnly,
  optionalTrimmed,
  registerFieldNames,
  text,
  toJsonOrMultipart,
  uniqueList,
} from "../../../services/mappers.js";

// The announcement form's inputs are named differently from the API's fields.
registerFieldNames({
  access_level: "accessLevel",
  clear_images: "clearImages",
});

/* ---------- Response mappers (wire -> app) ---------- */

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

/* ---------- Request mappers (app -> wire) ---------- */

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

// `images` (File[]) are added to the announcement's existing images.
export const toAnnouncementRequest = ({ images, ...fields }) =>
  toJsonOrMultipart(toAnnouncementPayload(fields), "images", images);
