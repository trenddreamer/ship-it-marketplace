// Demo mode (DEMO_MODE=true, see app/config.server.ts), worked out once as
// the app starts (on Vercel, once per cold start). `demo` holds what the
// layout, sign-in and sign-up pages show; with demo mode off, all of it is
// null.
//
// With demo mode on and the Admin password still the default, it logs why
// once, and the root route's middleware answers every request with a 503.
// It never throws: a server that crashed at start would hide the reason.
//
// It waits for app/accounts.server.ts to create the first Admin, so the
// Admin exists before its password is checked.
import { db } from "~/db/client.server";
import { startDemo } from "~/modules/demo";
import { firstAdminReady } from "./accounts.server";
import { config } from "./config.server";

await firstAdminReady;

export const demo = await startDemo(db, config.demoMode, (message) => console.error(message));
