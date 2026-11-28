import { describe, expect, it } from "vitest";
import * as schema from "~/db/schema";
import type { MarketplaceDatabase } from "~/db/database";
import { changeHandover, findVendor, listApprovedVendors, listCollectionPoints } from "../index";
import { addVendor, freshDatabase } from "./database";

const today = "2026-11-28";

const farmGate = {
  intent: "add-collection-point",
  name: "Howick farm gate",
  place: "12 Main Road, Howick",
  day: "saturday",
} as const;

async function addPoint(
  database: MarketplaceDatabase,
  vendorId: number,
  name: string = farmGate.name,
) {
  expect(await changeHandover(database, vendorId, { ...farmGate, name }, today)).toEqual({
    ok: true,
  });
  const points = await listCollectionPoints(database, vendorId);
  return points.at(-1)!.id;
}

async function setDelivers(database: MarketplaceDatabase, vendorId: number, delivers: boolean) {
  return changeHandover(database, vendorId, { intent: "set-delivers", delivers }, today);
}

async function remove(database: MarketplaceDatabase, vendorId: number, id: number) {
  return changeHandover(
    database,
    vendorId,
    { intent: "remove-collection-point", collectionPointId: id },
    today,
  );
}

describe("changeHandover", () => {
  it("leaves an existing Vendor delivering, with no Collection Points", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");

    expect((await findVendor(database, vendorId))?.delivers).toBe(true);
    expect(await listCollectionPoints(database, vendorId)).toEqual([]);
  });

  it("adds Collection Points, listed in the order they were added", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "pending");

    const gate = await addPoint(database, vendorId);
    await changeHandover(
      database,
      vendorId,
      { ...farmGate, name: "Hilton market", place: "Hilton College field", day: "sunday" },
      today,
    );

    expect(await listCollectionPoints(database, vendorId)).toEqual([
      { id: gate, name: "Howick farm gate", place: "12 Main Road, Howick", day: "saturday" },
      expect.objectContaining({
        name: "Hilton market",
        place: "Hilton College field",
        day: "sunday",
      }),
    ]);
  });

  it("removes a Collection Point by stopping it: the row stays, stopped today", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");
    const gate = await addPoint(database, vendorId);
    const market = await addPoint(database, vendorId, "Hilton market");

    expect(await remove(database, vendorId, gate)).toEqual({ ok: true });

    expect((await listCollectionPoints(database, vendorId)).map((p) => p.id)).toEqual([market]);
    const rows = await database.select().from(schema.collectionPoints).all();
    expect(rows.map((row) => [row.id, row.stoppedOn])).toEqual([
      [gate, today],
      [market, null],
    ]);
  });

  it("removes the last Collection Point of a Vendor that delivers", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");
    const gate = await addPoint(database, vendorId);

    expect(await remove(database, vendorId, gate)).toEqual({ ok: true });
    expect(await listCollectionPoints(database, vendorId)).toEqual([]);
  });

  it("turns delivery off while the Vendor has a Collection Point, and back on", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");
    await addPoint(database, vendorId);

    expect(await setDelivers(database, vendorId, false)).toEqual({ ok: true });
    expect((await findVendor(database, vendorId))?.delivers).toBe(false);

    expect(await setDelivers(database, vendorId, true)).toEqual({ ok: true });
    expect((await findVendor(database, vendorId))?.delivers).toBe(true);
  });

  it("refuses to turn delivery off when the Vendor has no Collection Point", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");
    const gate = await addPoint(database, vendorId);
    await remove(database, vendorId, gate);

    expect(await setDelivers(database, vendorId, false)).toEqual({
      ok: false,
      error: "no-collection-point",
    });
    expect((await findVendor(database, vendorId))?.delivers).toBe(true);
  });

  it("refuses to remove the last Collection Point of a Vendor that doesn't deliver", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");
    const gate = await addPoint(database, vendorId);
    const market = await addPoint(database, vendorId, "Hilton market");
    await setDelivers(database, vendorId, false);

    expect(await remove(database, vendorId, gate)).toEqual({ ok: true });
    expect(await remove(database, vendorId, market)).toEqual({
      ok: false,
      error: "last-collection-point",
    });
    expect((await listCollectionPoints(database, vendorId)).map((p) => p.id)).toEqual([market]);
  });

  it("won't let one Vendor remove another Vendor's Collection Point", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm", "approved");
    const coffee = await addVendor(database, "Cape Roasters", "approved");
    const gate = await addPoint(database, karoo);
    await addPoint(database, coffee, "Roastery door");

    expect(await remove(database, coffee, gate)).toEqual({
      ok: false,
      error: "collection-point-not-found",
    });
    expect((await listCollectionPoints(database, karoo)).map((p) => p.id)).toEqual([gate]);
    expect((await listCollectionPoints(database, coffee)).map((p) => p.name)).toEqual([
      "Roastery door",
    ]);
  });

  it("refuses to remove a Collection Point already removed", async () => {
    const database = await freshDatabase();
    const vendorId = await addVendor(database, "Karoo Farm", "approved");
    const gate = await addPoint(database, vendorId);
    await remove(database, vendorId, gate);

    expect(await remove(database, vendorId, gate)).toEqual({
      ok: false,
      error: "collection-point-not-found",
    });
  });
});

describe("listApprovedVendors, on how a Vendor hands over", () => {
  it("shows whether each Vendor delivers and only its own offered Collection Points", async () => {
    const database = await freshDatabase();
    const karoo = await addVendor(database, "Karoo Farm", "approved");
    await addVendor(database, "Cape Roasters", "approved");
    const gate = await addPoint(database, karoo);
    const old = await addPoint(database, karoo, "Old stall");
    await remove(database, karoo, old);
    await setDelivers(database, karoo, false);

    const shown = await listApprovedVendors(database);

    expect(
      shown.map(({ name, delivers, collectionPoints }) => ({ name, delivers, collectionPoints })),
    ).toEqual([
      { name: "Cape Roasters", delivers: true, collectionPoints: [] },
      {
        name: "Karoo Farm",
        delivers: false,
        collectionPoints: [
          { id: gate, name: "Howick farm gate", place: "12 Main Road, Howick", day: "saturday" },
        ],
      },
    ]);
  });
});
