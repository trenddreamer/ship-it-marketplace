// Entry point: what the browser may use from Vendors. Components import from
// here, never from `./index`, which reads and writes the database.
export { collectionDayLabel, collectionDayOptions } from "./lib/collection-days";
