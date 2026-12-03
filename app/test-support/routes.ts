// For route tests: drives a route's `loader` or `action` with a real Request,
// signed in as one of the demo's seeded Accounts, or signed out. The route
// runs against the test file's own database, which the file swaps in with
// one line before its imports (see app/test-support/client.server.ts):
//
//   vi.mock("~/db/client.server", () => import("~/test-support/client.server"));
//
// The first call seeds that database with the demo's data (app/db/demo-seed.ts),
// so tests sign in as the same Accounts as the demo, e.g. "karoo@ship-it.test".
//
// It calls the loader or action directly, as React Router would for that
// route, so the root middleware (demo mode's refusal) doesn't run.
import { RouterContextProvider } from "react-router";
import { startSession } from "~/accounts.server";
import { config } from "~/config.server";
import { databaseLocation, db } from "~/db/client.server";
import { seed } from "~/db/demo-seed";
import { signIn } from "~/modules/accounts";
import { defaultAdmin, demoCustomer, demoVendorPassword } from "~/modules/demo/accounts";

export { thrownBy } from "./thrown-by";

const origin = "http://marketplace.test";

let seeded: Promise<void> | undefined;

/** Seeds the test file's database with the demo's data, once. Every call below does it first. */
export function seededDatabase(): Promise<void> {
  seeded ??= seed(db, databaseLocation);
  return seeded;
}

/** A seeded Account's password: the Admin's and the Customer's own, and the Vendors' shared one. */
function demoPassword(email: string): string {
  if (email === config.firstAdmin.email) return config.firstAdmin.password;
  if (email === defaultAdmin.email) return defaultAdmin.password;
  if (email === demoCustomer.email) return demoCustomer.password;
  return demoVendorPassword;
}

/** The session cookie for a seeded Account, as the browser sends it after signing in. */
async function sessionCookie(email: string): Promise<string> {
  const result = await signIn(db, { email, password: demoPassword(email) });
  if (!result.ok) throw new Error(`Can't sign in as ${email}: is it a seeded Account?`);
  const response = await startSession(result.account);
  return (response.headers.get("Set-Cookie") ?? "").split(";")[0]!;
}

export interface RouteCall {
  /** The URL path the request goes to, e.g. "/vendor/products/4/stop". */
  path: string;
  /** The email of the seeded Account to sign in as, or null for a signed-out visitor. */
  as: string | null;
  /** The route's params, as React Router would match them from `path`. */
  params?: Record<string, string>;
  /** Form fields to post. With them the request is a POST, without them a GET. */
  form?: Record<string, string>;
}

/**
 * Calls a route's `loader` or `action` the way React Router does, with a
 * real Request from `call`, and returns what it returns. What it throws (a
 * redirect, a 403, a 404) is thrown on: catch it with `thrownBy`.
 */
export async function callRoute<Args, Result>(
  handler: (args: Args) => Result,
  call: RouteCall,
): Promise<Awaited<Result>> {
  await seededDatabase();
  const headers = new Headers();
  if (call.as !== null) headers.set("Cookie", await sessionCookie(call.as));
  const request = new Request(`${origin}${call.path}`, {
    method: call.form ? "POST" : "GET",
    headers,
    body: call.form ? new URLSearchParams(call.form) : undefined,
  });
  // A route's generated Args type also names fields it doesn't read (its
  // pattern, its matches), so the args are cast to it.
  const args = { request, params: call.params ?? {}, context: new RouterContextProvider() };
  return await handler(args as Args);
}
