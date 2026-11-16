import { apiClient } from "../../../services/apiClient.js";
import { unwrapList } from "../../../services/mappers.js";
import { mapResident } from "./mappers.js";

export const listResidents = async () =>
  unwrapList(await apiClient("/residents/")).map(mapResident);

// `id` is the Resident id, not the User id.
export const getResident = async (id) =>
  mapResident(await apiClient(`/residents/${encodeURIComponent(id)}/`));
