// The demo's seed data, and `seed()`, which fills a freshly migrated, empty
// database with it. Importing this runs nothing: `npm run db:seed` runs it on
// the app's database (app/db/seed.ts), and route tests run it on a test's
// (app/test-support/routes.ts). The data is realistic. Every agent run
// starts from a new database, migrated and then seeded with this, so keep it
// deterministic and quick.
//
// It refuses to touch a database that already has rows, so it can never
// wipe real data; only the first Admin may be there already, created by
// starting the app before seeding, and it becomes the demo Admin. To start
// again, run `npm run db:reset`.
//
// Add seed data here as tables are added to schema.ts.
//
// Demo Accounts, one of every kind (the journey test signs in with these, and
// the sign-in page lists some in demo mode). Their emails and passwords are
// in app/modules/demo/accounts.ts, the one place they're written down:
//
// - Admin: the first Admin from configuration, by default `defaultAdmin`
//   (see app/config.server.ts).
// - Customer: `demoCustomer`, with a Delivery Address and three
//   Subscriptions (`demoSubscriptions`).
// - Vendors: each of `demoVendors`, with `demoVendorPassword`.
import { eq, sql } from "drizzle-orm";
import { config } from "~/config.server";
import {
  ensureFirstAdmin,
  setDeliveryAddress,
  signUpCustomer,
  signUpVendor,
  type Account,
  type DeliveryAddress,
  type SignUpResult,
} from "~/modules/accounts";
import { addProduct, type NewProduct } from "~/modules/catalogue";
import { subscribe } from "~/modules/subscriptions";
import { today } from "~/today.server";
import type { MarketplaceDatabase as DB } from "./database";
import { decideVendor } from "~/modules/vendors";
import { demoCustomer, demoVendorPassword, demoVendors } from "~/modules/demo/accounts";
import {
  accounts,
  notifications,
  type DeliverySchedule,
  type VendorApprovalStatus,
} from "./schema";

const demoCustomerAddress: DeliveryAddress = {
  street: "27 Dennis Shepstone Drive",
  suburb: "Hilton Gardens",
  town: "Hilton",
  postalCode: "3245",
};
/** The demo Customer's Subscriptions, to seeded Products of approved Vendors. */
const demoSubscriptions: { productName: string; deliverySchedule: DeliverySchedule }[] = [
  { productName: "Free-range eggs (30)", deliverySchedule: "weekly" },
  { productName: "Karoo lamb box", deliverySchedule: "monthly" },
  { productName: "House espresso blend (500 g)", deliverySchedule: "every-two-weeks" },
];

interface SeedVendor {
  /** The email of the Vendor's demo Account; it and `approvalStatus` come from `demoVendors`. */
  email: string;
  name: string;
  description: string;
  approvalStatus: VendorApprovalStatus;
  /** Each with its Price per Delivery in whole cents, and the Delivery Schedules it offers. */
  products: NewProduct[];
}

const seedVendors: SeedVendor[] = [
  {
    ...demoVendors.karoo,
    name: "Karoo Free-Range Farm",
    description: "Pasture-raised eggs and meat from a family farm outside Graaff-Reinet.",
    products: [
      {
        name: "Free-range eggs (30)",
        description: "A tray of 30 large free-range eggs, collected the day before.",
        priceCents: 15000,
        deliverySchedules: ["weekly", "every-two-weeks"],
      },
      {
        name: "Karoo lamb box",
        description: "2 kg of mixed lamb cuts: chops, shoulder and mince.",
        priceCents: 52500,
        deliverySchedules: ["monthly"],
      },
      {
        name: "Beef boerewors",
        description: "1 kg of traditional coiled boerewors, made in small batches.",
        priceCents: 18900,
        deliverySchedules: ["weekly", "every-two-weeks", "monthly"],
      },
    ],
  },
  {
    ...demoVendors.coffee,
    name: "Cape Town Coffee Roasters",
    description: "Speciality coffee roasted weekly in Woodstock.",
    products: [
      {
        name: "House espresso blend (500 g)",
        description: "Chocolatey Brazilian and Ethiopian blend, whole bean.",
        priceCents: 21000,
        deliverySchedules: ["weekly", "every-two-weeks", "monthly"],
      },
      {
        name: "Single-origin filter (250 g)",
        description: "A rotating single origin, roasted light for pour-over.",
        priceCents: 14500,
        deliverySchedules: ["every-two-weeks", "monthly"],
      },
    ],
  },
  {
    ...demoVendors.spice,
    name: "Durban Spice Co.",
    description: "Hand-blended masalas and spices from Durban's Grey Street.",
    products: [],
  },
  {
    ...demoVendors.bakery,
    name: "Joburg Craft Bakery",
    description: "Sourdough and pastries from Maboneng, baked overnight.",
    products: [
      {
        name: "Sourdough loaf",
        description: "A 900 g country sourdough.",
        priceCents: 6500,
        deliverySchedules: ["weekly"],
      },
    ],
  },
  {
    ...demoVendors.honey,
    name: "Garden Route Honey",
    description: "Raw fynbos honey from hives near Knysna.",
    products: [
      {
        name: "Fynbos honey (500 g)",
        description: "Raw, unfiltered fynbos honey.",
        priceCents: 12000,
        deliverySchedules: ["monthly"],
      },
    ],
  },
];

/** The tables that already hold rows, ignoring Drizzle's own bookkeeping. */
async function tablesWithRows(database: DB): Promise<string[]> {
  const tables = await database.all<{ name: string }>(
    sql`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name != '__drizzle_migrations'`,
  );
  const filled: string[] = [];
  for (const { name } of tables) {
    // `all`, not `get`: Drizzle's libSQL `get` throws on a raw query with no rows.
    const rows = await database.all(sql`select 1 from ${sql.identifier(name)} limit 1`);
    if (rows.length > 0) filled.push(name);
  }
  return filled;
}

/**
 * Checks the database is empty, but for the first Admin: starting the app
 * creates it (app/accounts.server.ts), so it may be there already if the app
 * started between `db:migrate` and `db:seed`. Returns that Admin's Account
 * id, or null when there is none. Throws on any other row.
 */
async function loneFirstAdmin(database: DB, location: string): Promise<number | null> {
  const filled = await tablesWithRows(database);
  if (filled.length === 0) return null;
  if (filled.length === 1 && filled[0] === "accounts") {
    const rows = await database.select({ id: accounts.id, kind: accounts.kind }).from(accounts);
    if (rows.length === 1 && rows[0]!.kind === "admin") return rows[0]!.id;
  }
  throw new Error(
    `${location} already has rows in ${filled.join(", ")}. The seed only fills an empty database (a lone first Admin is fine). Run \`npm run db:reset\` to start again.`,
  );
}

/** Signs a seed Vendor up, and decides it the way an Admin does unless it is pending. */
async function seedVendor(
  database: DB,
  vendor: SeedVendor,
  productIds: Map<string, number>,
): Promise<void> {
  const account = await signedUp(
    signUpVendor(database, {
      email: vendor.email,
      password: demoVendorPassword,
      businessName: vendor.name,
      description: vendor.description,
    }),
  );
  if (account.kind !== "vendor") throw new Error(`${vendor.email} isn't a Vendor Account`);
  const id = account.vendorId;
  // Decided the way an Admin decides, so the Vendor is told in its Inbox.
  if (vendor.approvalStatus !== "pending") {
    const decided = await decideVendor(database, { vendorId: id, decision: vendor.approvalStatus });
    if (!decided.ok) throw new Error(`Deciding ${vendor.name} failed: ${decided.error}`);
  }
  for (const product of vendor.products) {
    productIds.set(product.name, (await addProduct(database, id, product, today())).id);
  }
}

/**
 * Fills `database` with the demo's data. Throws when it already has rows,
 * other than a lone first Admin. `location` names the database in that
 * error, e.g. its file path.
 */
export async function seed(database: DB, location = "The database"): Promise<void> {
  const existingAdmin = await loneFirstAdmin(database, location);
  // Accounts go through the same sign-up as everyone's, so their passwords
  // are hashed the same way. That isn't one transaction: the modules' entry
  // points take the database, not a transaction. If the seed fails
  // part-way, run `npm run db:reset`.
  const customer = await signedUp(signUpCustomer(database, demoCustomer));
  const productIds = new Map<string, number>();
  // Vendors an Admin has already decided sign up before the demo Admin
  // exists, so its Inbox says "awaiting approval" only for pending ones.
  const decided = seedVendors.filter((vendor) => vendor.approvalStatus !== "pending");
  const pending = seedVendors.filter((vendor) => vendor.approvalStatus === "pending");
  for (const vendor of decided) await seedVendor(database, vendor, productIds);
  if (existingAdmin !== null) {
    // The app made the Admin first, with an empty Inbox, so all it holds
    // now is "awaiting approval" for the Vendors just decided.
    await database.delete(notifications).where(eq(notifications.accountId, existingAdmin));
  }
  await ensureFirstAdmin(database, config.firstAdmin);
  for (const vendor of pending) await seedVendor(database, vendor, productIds);
  await setDeliveryAddress(database, customer.id, demoCustomerAddress);
  // Subscribed today, so each first Delivery is due tomorrow.
  for (const { productName, deliverySchedule } of demoSubscriptions) {
    const productId = productIds.get(productName);
    if (productId === undefined) throw new Error(`No seeded Product is called ${productName}`);
    const result = await subscribe(database, customer.id, { productId, deliverySchedule }, today());
    if (!result.ok) throw new Error(`Subscribing to ${productName} failed: ${result.error}`);
  }
}

async function signedUp(result: Promise<SignUpResult>): Promise<Account> {
  const outcome = await result;
  if (!outcome.ok) throw new Error(`Seeding an Account failed: ${outcome.error}`);
  return outcome.account;
}
