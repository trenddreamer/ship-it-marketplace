// Entry point: Deliveries. Deliveries fall due by themselves on each
// Subscription's Delivery Schedule, recording the Price they will be charged;
// a Vendor sees their due ones that aren't handed over yet and marks them handed over, which
// charges the Customer (via ~/modules/charges). Every function that depends on the
// date takes "today" as a CalendarDate in Africa/Johannesburg (see
// ~/modules/calendar); none reads the clock.
export { createDueDeliveries } from "./lib/create-due-deliveries";
export { catchUpSubscription } from "./lib/catch-up";
export { recordedPriceCents, type PricedSubscription } from "./lib/recorded-price";
export { listVendorDueDeliveries, type DueDelivery } from "./lib/vendor-due-deliveries";
export {
  listVendorWeekAhead,
  type ProductDueCount,
  type WeekAheadDay,
} from "./lib/vendor-week-ahead";
export {
  markHandedOver,
  type MarkHandedOverRefusal,
  type MarkHandedOverResult,
} from "./lib/mark-handed-over";
export { markHandedOverSchema } from "./lib/mark-handed-over-schema";
