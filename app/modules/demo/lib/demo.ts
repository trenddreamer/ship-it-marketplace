import type { MarketplaceDatabase } from "~/db/database";
import { adminPasswordIs } from "~/modules/accounts";
import { defaultAdmin, demoCustomer, demoVendorPassword, demoVendors } from "../accounts";

/** A demo Account the sign-in page lists, with its published password. */
export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

/**
 * What the app shows for demo mode. With demo mode off, every field is null
 * and the app looks and behaves as it would without it.
 */
export interface Demo {
  /** The banner above every page in the main layout. */
  banner: string | null;
  /** What the sign-up pages say instead of their form, and their actions answer. */
  signUpsOff: string | null;
  /** The Accounts the sign-in page lists, in place of its sign-up link. */
  signInAccounts: DemoAccount[] | null;
}

const banner =
  "Demo: seeded sample data. Nothing here is real, and nothing is charged or delivered.";

const signUpsOff = "Sign-ups are off in this demo. Sign in with one of the demo Accounts instead.";

/**
 * The seeded Customer and every seeded Vendor, with their published
 * passwords. A Vendor an Admin didn't approve in the seed says so in its
 * label, so a visitor knows what they'll see. Never the Admin.
 */
function signInAccounts(): DemoAccount[] {
  const vendors = Object.values(demoVendors).map(({ email, approvalStatus }) => ({
    label: approvalStatus === "approved" ? "Vendor" : `Vendor, ${approvalStatus}`,
    email,
    password: demoVendorPassword,
  }));
  return [{ label: "Customer", ...demoCustomer }, ...vendors];
}

/**
 * Works out demo mode as the app starts. Throws when demo mode is on and an
 * Admin's stored password is still the seed's default, which would let
 * anyone sign in as the Admin: the app must not start until the Admin has
 * another password. The stored hash is checked, not configuration, because
 * the first Admin's password is hashed once, when it is created.
 */
export async function startDemo(database: MarketplaceDatabase, on: boolean): Promise<Demo> {
  if (!on) return { banner: null, signUpsOff: null, signInAccounts: null };
  if (await adminPasswordIs(database, defaultAdmin.password)) {
    throw new Error(
      `DEMO_MODE is on, but the Admin password is still the default ("${defaultAdmin.password}"). ` +
        "Set ADMIN_PASSWORD, then reset the database and seed it again (npm run db:reset), " +
        "so the Admin has another password.",
    );
  }
  return { banner, signUpsOff, signInAccounts: signInAccounts() };
}
