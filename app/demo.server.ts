// Demo mode (DEMO_MODE=true, see app/config.server.ts), worked out once as
// the app starts. `demo` holds what the layout, sign-in and sign-up pages
// show; with demo mode off, all of it is null.
//
// With demo mode on and the Admin password still the default, loading this
// file throws, so the server fails to start and logs why. The server build
// loads every route module at start-up, and the layout imports this file.
//
// It waits for app/accounts.server.ts to create the first Admin, so the
// Admin exists before its password is checked.
import { db } from "~/db/client.server";
import { startDemo } from "~/modules/demo";
import { firstAdminReady } from "./accounts.server";
import { config } from "./config.server";

await firstAdminReady;

export const demo = await startDemo(db, config.demoMode);
