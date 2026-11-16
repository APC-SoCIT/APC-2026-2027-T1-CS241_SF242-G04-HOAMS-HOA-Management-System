/* ---------------- Properties mappers ----------------
 * Wire format of /properties/.
 *
 * App models
 *   Property  { id, blockAndLot, address, ownerId, ownerName, ownerEmail, occupancyStatus,
 *               occupancyStatusLabel, isForRent, rentListedAt, createdAt, updatedAt }
 */

import {
  definedOnly,
  optionalId,
  optionalTrimmed,
  registerFieldNames,
  text,
} from "../../../services/mappers.js";

// The property form's inputs are named differently from the API's fields.
registerFieldNames({
  block_and_lot: "blockAndLot",
  street_address: "address",
  owner: "ownerId",
  occupancy_status: "occupancyStatus",
  is_for_rent: "isForRent",
});

/* ---------- Response mappers (wire -> app) ---------- */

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

/* ---------- Request mappers (app -> wire) ---------- */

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
