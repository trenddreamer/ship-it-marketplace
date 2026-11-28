import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { collectionPoints, vendors, type CollectionDay } from "~/db/schema";
import type { ResultSet } from "@libsql/client";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type * as schema from "~/db/schema";
import type { MarketplaceDatabase } from "~/db/database";
import type { HandoverChange } from "./handover-schema";

/** The Marketplace database, or a transaction open on it. */
type DatabaseOrTransaction = BaseSQLiteDatabase<"async", ResultSet, typeof schema>;

/** A Collection Point a Vendor offers. */
export interface CollectionPoint {
  id: number;
  name: string;
  place: string;
  day: CollectionDay;
}

/**
 * Why a change to how a Vendor hands over was refused. A Vendor offers
 * delivery, at least one Collection Point, or both, so:
 *
 * - `no-collection-point`: it can't stop delivering while it offers no Collection Point;
 * - `last-collection-point`: it can't remove its last Collection Point while it doesn't deliver;
 * - `collection-point-not-found`: it has no such Collection Point (another Vendor's, or removed).
 */
export type HandoverRefusal =
  "no-collection-point" | "last-collection-point" | "collection-point-not-found";

export type ChangeHandoverResult = { ok: true } | { ok: false; error: HandoverRefusal };

const shown = {
  id: collectionPoints.id,
  name: collectionPoints.name,
  place: collectionPoints.place,
  day: collectionPoints.dayOfWeek,
};

/** The Collection Points each of these Vendors offers, in the order they were added. */
export async function listCollectionPointsByVendor(
  database: DatabaseOrTransaction,
  vendorIds: number[],
): Promise<Map<number, CollectionPoint[]>> {
  const rows = await database
    .select({ ...shown, vendorId: collectionPoints.vendorId })
    .from(collectionPoints)
    .where(and(inArray(collectionPoints.vendorId, vendorIds), isNull(collectionPoints.stoppedOn)))
    .orderBy(asc(collectionPoints.id))
    .all();
  const byVendor = new Map<number, CollectionPoint[]>(vendorIds.map((id) => [id, []]));
  for (const { vendorId, ...point } of rows) byVendor.get(vendorId)?.push(point);
  return byVendor;
}

/** The Collection Points one Vendor offers, in the order it added them. Removed ones are left out. */
export async function listCollectionPoints(
  database: DatabaseOrTransaction,
  vendorId: number,
): Promise<CollectionPoint[]> {
  return (await listCollectionPointsByVendor(database, [vendorId])).get(vendorId) ?? [];
}

/**
 * Makes one change to how a Vendor hands over Deliveries: adds a Collection
 * Point, removes one (it stays in the database, stopped `today`, a
 * "YYYY-MM-DD"), or says whether the Vendor delivers. Only the Vendor's own
 * Collection Points can be removed. A change that would leave the Vendor with
 * neither delivery nor a Collection Point is refused, and nothing changes.
 */
export async function changeHandover(
  database: MarketplaceDatabase,
  vendorId: number,
  change: HandoverChange,
  today: string,
): Promise<ChangeHandoverResult> {
  return database.transaction(async (tx): Promise<ChangeHandoverResult> => {
    if (change.intent === "add-collection-point") {
      await tx
        .insert(collectionPoints)
        .values({ vendorId, name: change.name, place: change.place, dayOfWeek: change.day })
        .run();
      return { ok: true };
    }

    const offered = await listCollectionPoints(tx, vendorId);
    if (change.intent === "set-delivers") {
      if (!change.delivers && offered.length === 0) {
        return { ok: false, error: "no-collection-point" };
      }
      await tx
        .update(vendors)
        .set({ delivers: change.delivers })
        .where(eq(vendors.id, vendorId))
        .run();
      return { ok: true };
    }

    if (!offered.some((point) => point.id === change.collectionPointId)) {
      return { ok: false, error: "collection-point-not-found" };
    }
    // The Vendor exists: it has this Collection Point.
    const vendor = await tx
      .select({ delivers: vendors.delivers })
      .from(vendors)
      .where(eq(vendors.id, vendorId))
      .get();
    if (offered.length === 1 && !vendor?.delivers) {
      return { ok: false, error: "last-collection-point" };
    }
    await tx
      .update(collectionPoints)
      .set({ stoppedOn: today })
      .where(eq(collectionPoints.id, change.collectionPointId))
      .run();
    return { ok: true };
  });
}
