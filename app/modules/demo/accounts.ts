// Entry point: the seed's demo Accounts and their published passwords. The
// seed (app/db/demo-seed.ts) creates them, the sign-in page lists some of them in
// demo mode, and the journey (e2e/helpers.ts) signs in with them. Plain data
// with no imports, so the journey and the browser can load it too.

/** The first Admin's local default, from app/config.server.ts. Never listed in demo mode. */
export const defaultAdmin = { email: "admin@ship-it.test", password: "admin-password" } as const;

/** The seeded Customer. */
export const demoCustomer = {
  email: "customer@ship-it.test",
  password: "customer-password",
} as const;

/** Every seeded Vendor signs in with this password. */
export const demoVendorPassword = "vendor-password";

/**
 * Each seeded Vendor's Account email, and how an Admin decided it in the
 * seed. The seed fills in the rest of each Vendor.
 */
export const demoVendors = {
  karoo: { email: "karoo@ship-it.test", approvalStatus: "approved" },
  coffee: { email: "coffee@ship-it.test", approvalStatus: "approved" },
  spice: { email: "spice@ship-it.test", approvalStatus: "approved" },
  bakery: { email: "bakery@ship-it.test", approvalStatus: "pending" },
  honey: { email: "honey@ship-it.test", approvalStatus: "rejected" },
} as const;
