import type { SavedDeliveryAddress } from "./delivery-address";

/**
 * Whether Deliveries can be subscribed to at a Customer's Delivery Address:
 * `"missing"` when they have none, `"needs-town"` when it was saved before
 * Towns and has none yet, and `"ready"` once it is in a Town. A Customer is
 * asked to set it, or to choose their Town, before subscribing.
 */
export type DeliveryAddressStatus = "missing" | "needs-town" | "ready";

export function deliveryAddressStatus(address: SavedDeliveryAddress | null): DeliveryAddressStatus {
  if (!address) return "missing";
  return address.town === null ? "needs-town" : "ready";
}
