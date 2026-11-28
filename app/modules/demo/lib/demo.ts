import type { MarketplaceDatabase } from "~/db/database";
import { adminPasswordIs } from "~/modules/accounts";
import { defaultAdmin, demoCustomer, demoVendorPassword, demoVendors } from "../accounts";

/** The banner every page in the main layout shows in demo mode. */
export const demoBanner =
  "Demo: seeded sample data. Nothing here is real, and nothing is charged or delivered. Other visitors use it too, so things may change.";

/** What the sign-up pages say, and their actions answer, in demo mode. */
export const signUpsOffMessage =
  "Sign-ups are off in this demo. Sign in with one of the demo Accounts instead.";

/** Why every page refuses in demo mode, when the Admin password is still the default. */
export const demoNotSetUpMessage =
  "This demo isn't set up yet: the Admin password is still the default.";

/** A demo Account the sign-in page lists, with its published password. */
export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

/**
 * The Accounts a demo visitor may sign in with: the seeded Customer and each
 * Vendor an Admin approved in the seed. Never the Admin, and never a pending
 * or rejected Vendor, so a visitor always lands on a working page.
 */
export function demoSignInAccounts(): DemoAccount[] {
  const vendors = Object.values(demoVendors)
    .filter((vendor) => vendor.approvalStatus === "approved")
    .map(({ email }) => ({ label: "Vendor", email, password: demoVendorPassword }));
  return [{ label: "Customer", ...demoCustomer }, ...vendors];
}

/**
 * Why the app can't serve a demo, or null when it can. With demo mode on, an
 * Admin whose stored password is still the seed's default would let anyone
 * sign in as the Admin, so the demo refuses until the database is reset and
 * seeded again with another ADMIN_PASSWORD. With demo mode off, always null.
 */
export async function demoSetupProblem(
  database: MarketplaceDatabase,
  demoMode: boolean,
): Promise<string | null> {
  if (!demoMode) return null;
  if (await adminPasswordIs(database, defaultAdmin.password)) return demoNotSetUpMessage;
  return null;
}
