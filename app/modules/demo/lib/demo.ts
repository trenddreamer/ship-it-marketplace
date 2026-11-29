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
  /**
   * Why the demo isn't set up, when it isn't: every request is refused with
   * this, as a 503 (see `demoRefusal`).
   */
  notSetUp: string | null;
}

const off: Demo = { banner: null, signUpsOff: null, signInAccounts: null, notSetUp: null };

const banner =
  "Demo: seeded sample data. Nothing here is real, and nothing is charged or delivered. " +
  "Other visitors use it too, so things may change.";

const signUpsOff = "Sign-ups are off in this demo. Sign in with one of the demo Accounts instead.";

const notSetUp = "The demo isn't set up yet: the Admin password is still the default.";

/**
 * The seeded Customer and the Vendors an Admin approved in the seed, with
 * their published passwords: the Accounts a visitor can actually use. A
 * pending or rejected Vendor would land on a holding page. Never the Admin.
 */
function signInAccounts(): DemoAccount[] {
  const vendors = Object.values(demoVendors)
    .filter(({ approvalStatus }) => approvalStatus === "approved")
    .map(({ email }) => ({ label: "Vendor", email, password: demoVendorPassword }));
  return [{ label: "Customer", ...demoCustomer }, ...vendors];
}

/**
 * Works out demo mode as the app starts. When demo mode is on and an Admin's
 * stored password is still the seed's default, which would let anyone sign
 * in as the Admin, the demo is not set up: it logs why with `log`, once, and
 * every request is refused (`demoRefusal`). It never throws, so a server
 * that starts this way keeps running and says what's wrong. The stored hash
 * is checked, not configuration, because the first Admin's password is
 * hashed once, when it is created.
 */
export async function startDemo(
  database: MarketplaceDatabase,
  on: boolean,
  log: (message: string) => void,
): Promise<Demo> {
  if (!on) return off;
  if (await adminPasswordIs(database, defaultAdmin.password)) {
    log(
      `DEMO_MODE is on, but the stored Admin password is still the default ("${defaultAdmin.password}"), ` +
        "so every page answers 503. Reset the demo database, set ADMIN_PASSWORD, and seed it again.",
    );
    return { ...off, notSetUp };
  }
  return { banner, signUpsOff, signInAccounts: signInAccounts(), notSetUp: null };
}

/**
 * The root route's middleware: while the demo isn't set up, every request,
 * page or not, gets the 503 from `demoRefusal` and goes no further.
 * Otherwise it goes on.
 */
export function refuseUntilSetUp(demo: Demo) {
  return async (_: unknown, next: () => Promise<Response>): Promise<Response> =>
    demoRefusal(demo) ?? next();
}

/** The 503 every request gets while the demo isn't set up, or null when it may go on. */
export function demoRefusal(demo: Demo): Response | null {
  if (!demo.notSetUp) return null;
  return new Response(demo.notSetUp, {
    status: 503,
    statusText: "Service Unavailable",
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
