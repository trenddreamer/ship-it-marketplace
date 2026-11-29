// Entry point: Vendors and their Products. What Customers see of them, one
// Vendor by id, an Admin's approval or rejection of pending Vendors, and how
// a Vendor hands over Deliveries: delivery, Collection Points or both.
export { listApprovedVendors } from "./lib/approved-vendors";
export { findVendor, vendorMayAct, type Vendor } from "./lib/find-vendor";
export {
  decideVendor,
  vendorDecisionSchema,
  type DecideVendorResult,
  type VendorDecision,
} from "./lib/decide-vendor";
export { listPendingVendors, type PendingVendor } from "./lib/pending-vendors";
export {
  changeHandover,
  listCollectionPoints,
  type ChangeHandoverResult,
  type CollectionPoint,
  type HandoverRefusal,
} from "./lib/handover";
export { handoverChangeSchema, handoverIntents, type HandoverChange } from "./lib/handover-schema";
