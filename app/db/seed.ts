// `npm run db:seed`: fills the app's freshly migrated, empty database with
// the demo's data. What it seeds, and the rules it keeps, are in
// app/db/demo-seed.ts, which only defines `seed()` so a test can import it.
import { databaseLocation, db } from "./client.server";
import { seed } from "./demo-seed";

await seed(db, databaseLocation);
console.log(`Seeded ${databaseLocation}.`);
