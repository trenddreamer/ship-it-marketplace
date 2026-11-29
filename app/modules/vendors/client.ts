// Entry point: what the browser may use from Vendors. Components import from
// here, never from `./index`, which reads and writes the database.
export { collectionDayOptions, collectionDaysLabel } from "./lib/collection-days";
