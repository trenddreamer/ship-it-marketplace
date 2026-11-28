import { eq } from "drizzle-orm";
import { accounts } from "~/db/schema";
import type { MarketplaceDatabase } from "~/db/database";
import { accountRowByEmail } from "./account";
import { hashPassword, passwordMatches } from "./password";

/** The first Admin's email and password, from configuration. */
export interface FirstAdmin {
  email: string;
  password: string;
}

/**
 * Nobody signs up as an Admin. When no Admin exists, this creates one from
 * configuration; once any Admin exists it does nothing. Throws when the
 * configured email already belongs to a Customer or Vendor.
 */
export async function ensureFirstAdmin(
  database: MarketplaceDatabase,
  admin: FirstAdmin,
): Promise<"created" | "exists"> {
  const existing = await database
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.kind, "admin"))
    .get();
  if (existing) return "exists";
  if (await accountRowByEmail(database, admin.email)) {
    throw new Error(
      `Can't create the first Admin: ${admin.email} already has an Account. Configure another email.`,
    );
  }
  await database
    .insert(accounts)
    .values({
      email: admin.email,
      passwordHash: await hashPassword(admin.password),
      kind: "admin",
    })
    .run();
  return "created";
}

/**
 * Whether any Admin's stored password is `password`. Checks the hash in the
 * database, not configuration: the first Admin's password is hashed once,
 * when it is created, and configuring another one later changes nothing.
 */
export async function adminPasswordIs(
  database: MarketplaceDatabase,
  password: string,
): Promise<boolean> {
  const admins = await database
    .select({ passwordHash: accounts.passwordHash })
    .from(accounts)
    .where(eq(accounts.kind, "admin"));
  for (const { passwordHash } of admins) {
    if (await passwordMatches(password, passwordHash)) return true;
  }
  return false;
}
