import type { SavedDeliveryAddress } from "./delivery-address";

/**
 * A Delivery Address on one line, every part in order: "street, suburb,
 * Town, postal code", for the Vendor who delivers there. An address saved
 * before Towns shows its city where the Town would go, so its Deliveries can
 * still be made.
 */
export function deliveryAddressLine(address: SavedDeliveryAddress): string {
  return [address.street, address.suburb, address.town ?? address.city, address.postalCode].join(
    ", ",
  );
}

/**
 * A Delivery Address on one line as its own Customer sees it: "street,
 * suburb, Town, postal code". The free-text city of an address saved before
 * Towns is no longer shown to the Customer, so such a line has no Town until
 * they choose one.
 */
export function customerDeliveryAddressLine(address: SavedDeliveryAddress): string {
  return [address.street, address.suburb, address.town, address.postalCode]
    .filter((part) => part !== null)
    .join(", ");
}
