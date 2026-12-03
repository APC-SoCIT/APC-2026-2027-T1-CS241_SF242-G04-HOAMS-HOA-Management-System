import { apiClient } from "#services/api-client";
import { mapResidentDashboard } from "./mappers.js";

/* ---------------- Residents ---------------- */
// Staff and board members are rejected with a 403 unless they also hold the resident role.

// Everything the resident dashboard shows, in one request. Everything is scoped to the
// signed-in resident.
// -> ResidentDashboard { announcements, activity, concerns }
//   announcements  the 3 newest announcements they have not opened yet
//   activity       their 10 newest ticket updates, newest first
//   concerns       all of their new or pending tickets, newest first (not paginated)
// Pass an AbortSignal as `signal` to cancel the request when the page unmounts.
export const getResidentDashboard = async ({ signal } = {}) =>
  mapResidentDashboard(await apiClient("/dashboards/resident/", { signal }));
