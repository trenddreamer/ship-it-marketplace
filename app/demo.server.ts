// Demo mode (DEMO_MODE=true, see app/config.server.ts), worked out once as
// the app starts. `demo.on` says whether it's a demo; `demo.problem`, when
// set, is why every page refuses with a 503 (app/root.tsx). It is logged
// once per start, so once per cold start on Vercel.
//
// It waits for app/accounts.server.ts to create the first Admin, so the
// Admin exists before its password is checked.
import { db } from "~/db/client.server";
import { demoSetupProblem } from "~/modules/demo";
import { firstAdminReady } from "./accounts.server";
import { config } from "./config.server";

await firstAdminReady;

const problem = await demoSetupProblem(db, config.demoMode);
if (problem) {
  console.error(
    `${problem} Every page returns a 503 until it's fixed: reset the demo database, set ADMIN_PASSWORD, and seed it again.`,
  );
}

export const demo = { on: config.demoMode, problem };
