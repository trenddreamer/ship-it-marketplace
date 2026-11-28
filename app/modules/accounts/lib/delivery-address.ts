import { eq } from "drizzle-orm";
import { z } from "zod";
import { deliveryAddresses, towns, type Town } from "~/db/schema";
import type { MarketplaceDatabase } from "~/db/database";

function line(missing: string) {
  return z
    .string()
    .trim()
    .min(1, { error: missing })
    .max(120, { error: "Keep it to 120 characters." });
}

/**
 * The Delivery Address form: every line is needed, the Town is one the
 * Marketplace serves, and the postal code is 4 digits.
 */
export const deliveryAddressSchema = z.object({
  street: line("Enter the street address."),
  suburb: line("Enter the suburb."),
  town: z.enum(towns, { error: "Choose your Town." }),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{4}$/, { error: "Enter the 4-digit postal code." }),
});

/** Where a Customer's Deliveries are sent, as the Customer gives it. */
export type DeliveryAddress = z.infer<typeof deliveryAddressSchema>;

/**
 * A Delivery Address as it is saved. One saved before Towns has no Town
 * (`town` is null) and keeps the city the Customer typed then; since Towns,
 * `city` is the chosen Town.
 */
export interface SavedDeliveryAddress {
  street: string;
  suburb: string;
  town: Town | null;
  city: string;
  postalCode: string;
}

/**
 * Sets a Customer's Delivery Address, replacing the one they had: each
 * Customer has one, used for all their Subscriptions.
 */
export async function setDeliveryAddress(
  database: MarketplaceDatabase,
  customerId: number,
  address: DeliveryAddress,
): Promise<void> {
  // `city` is NOT NULL and no longer asked for: it holds the Town.
  const saved = { ...address, city: address.town };
  await database
    .insert(deliveryAddresses)
    .values({ accountId: customerId, ...saved })
    .onConflictDoUpdate({ target: deliveryAddresses.accountId, set: saved })
    .run();
}

/** A Customer's Delivery Address, or null when they haven't set one. */
export async function findDeliveryAddress(
  database: MarketplaceDatabase,
  customerId: number,
): Promise<SavedDeliveryAddress | null> {
  const row = await database
    .select({
      street: deliveryAddresses.street,
      suburb: deliveryAddresses.suburb,
      town: deliveryAddresses.town,
      city: deliveryAddresses.city,
      postalCode: deliveryAddresses.postalCode,
    })
    .from(deliveryAddresses)
    .where(eq(deliveryAddresses.accountId, customerId))
    .get();
  return row ?? null;
}
