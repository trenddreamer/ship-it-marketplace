import type { SavedDeliveryAddress } from "./delivery-address";

/**
 * A Delivery Address on one line, every part in order: "street, suburb,
 * Town, postal code". An address saved before Towns shows its city where the
 * Town would go.
 */
export function deliveryAddressLine(address: SavedDeliveryAddress): string {
  return [address.street, address.suburb, address.town ?? address.city, address.postalCode].join(
    ", ",
  );
}
