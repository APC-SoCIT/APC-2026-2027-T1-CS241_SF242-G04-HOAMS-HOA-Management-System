import { apiClient } from "../../../services/apiClient.js";
import { unwrapPage } from "../../../services/mappers.js";
import { mapProperty, toPropertyPayload } from "./mappers.js";

const propertyPath = (id) => `/properties/${encodeURIComponent(id)}/`;

// The API caps page_size at 200.
const MAX_PAGE_SIZE = 200;

/* ---------------- Staff (administrative staff, board members) ---------------- */

// -> Page of Property ({ items, count, hasNext, hasPrevious }), ordered by block and lot.
// The server defaults to 50 per page. For tables.
export const listProperties = async ({ page, pageSize } = {}) =>
  unwrapPage(
    await apiClient("/properties/", { query: { page, page_size: pageSize } }),
    mapProperty
  );

// -> Property[], every page fetched. For pickers and client-side search.
export const listAllProperties = async () => {
  const properties = [];
  for (let page = 1; ; page += 1) {
    const result = await listProperties({ page, pageSize: MAX_PAGE_SIZE });
    properties.push(...result.items);
    if (!result.hasNext) return properties;
  }
};

// values: { blockAndLot, address, ownerId?, occupancyStatus?, isForRent? }
// `ownerId` is a Resident id. Block and lot must be unique (case-insensitive).
export const createProperty = async (values) =>
  mapProperty(
    await apiClient("/properties/", {
      method: "POST",
      json: toPropertyPayload(values),
    })
  );

// changes: any subset of the create values. `ownerId: null` removes the owner.
export const updateProperty = async (id, changes) =>
  mapProperty(
    await apiClient(propertyPath(id), {
      method: "PATCH",
      json: toPropertyPayload(changes),
    })
  );

// Rejects with property_conflict (409) while the property has an owner, residents
// or a pending application. Remove the owner first with updateProperty(id, { ownerId: null }).
export const deleteProperty = async (id) => {
  await apiClient(propertyPath(id), { method: "DELETE" });
};

/* ---------------- Staff, or the resident who owns it ---------------- */

// Anyone else gets not_found (404), the same as for a missing id.
export const getProperty = async (id) => mapProperty(await apiClient(propertyPath(id)));
