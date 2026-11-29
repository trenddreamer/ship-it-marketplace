// Journey steps (see e2e/journey.test.ts, which runs them in order):
// a Vendor offers Collection Points as well as, or instead of, delivery, and
// Customers see how each Vendor hands over on its card.
import { expect, test, type Page } from "@playwright/test";
import { rooibosVendor, signIn, signOut, vendorCard } from "../helpers";

async function addCollectionPoint(page: Page, point: { name: string; place: string; day: string }) {
  await page.getByLabel("Collection Point name").fill(point.name);
  await page.getByLabel("Where Customers go").fill(point.place);
  await page.getByLabel("Day it's open for collection").selectOption({ label: point.day });
  await page.getByRole("button", { name: "Add Collection Point" }).click();
}

/**
 * Adds a Collection Point and waits until the Vendor sees it listed. The add
 * form empties once the list changes, so typing the next one before then
 * would be wiped.
 */
async function addListedCollectionPoint(
  page: Page,
  point: { name: string; place: string; day: string },
) {
  await addCollectionPoint(page, point);
  await expect(
    page
      .getByRole("region", { name: "How you hand over" })
      .getByRole("heading", { level: 4, name: point.name }),
  ).toBeVisible();
}

export function collectionPointSteps() {
  test("an existing Vendor delivers, with no Collection Points", async ({ page }) => {
    await page.goto("/");
    const karoo = vendorCard(page, "Karoo Free-Range Farm");
    await expect(karoo).toContainText("Delivers");
    await expect(karoo).not.toContainText("Collect at");
  });

  test("a Vendor adds Collection Points, stops delivering, and keeps a way to hand over", async ({
    page,
  }) => {
    await signIn(page, rooibosVendor);
    const handover = page.getByRole("region", { name: "How you hand over" });
    await expect(handover).toContainText("You deliver to Customers' doors.");

    await handover.getByRole("button", { name: "Stop delivering" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "You can't stop delivering while you have no Collection Point.",
    );

    await addCollectionPoint(page, { name: "   ", place: "Clanwilliam", day: "Saturday" });
    await expect(page.getByText("Give the Collection Point a name.")).toBeVisible();

    await addListedCollectionPoint(page, {
      name: "Howick farmers' market",
      place: "Howick Falls car park, stall 12",
      day: "Saturday",
    });
    await addListedCollectionPoint(page, {
      name: "Hilton shop",
      place: "3 Main Road",
      day: "Tuesday",
    });
    const points = handover.getByRole("listitem");
    await expect(points.getByRole("heading", { level: 4 })).toHaveText([
      "Howick farmers' market",
      "Hilton shop",
    ]);
    await expect(points.first()).toContainText("Howick Falls car park, stall 12");
    await expect(points.first()).toContainText("Saturdays");

    await handover.getByRole("button", { name: "Stop delivering" }).click();
    await expect(handover).toContainText("You don't deliver.");

    await handover.getByRole("button", { name: "Remove Hilton shop" }).click();
    await expect(points.getByRole("heading", { level: 4 })).toHaveText(["Howick farmers' market"]);
    await handover.getByRole("button", { name: "Remove Howick farmers' market" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "You can't remove your last Collection Point while you don't deliver.",
    );
    await expect(points.getByRole("heading", { level: 4 })).toHaveText(["Howick farmers' market"]);
    await signOut(page);

    await page.goto("/");
    const rooibos = vendorCard(page, "Cederberg Rooibos");
    await expect(rooibos).toContainText("Collect at 1 Collection Point");
    await expect(rooibos).not.toContainText("Delivers");
    await expect(
      rooibos.getByRole("list", { name: "Collection Points of Cederberg Rooibos" }),
    ).toContainText("Howick farmers' market, Howick Falls car park, stall 12: Saturdays");
  });

  test("the Vendor delivers again, and Customers see both ways", async ({ page }) => {
    await signIn(page, rooibosVendor);
    const handover = page.getByRole("region", { name: "How you hand over" });
    await handover.getByRole("button", { name: "Start delivering" }).click();
    await expect(handover).toContainText("You deliver to Customers' doors.");
    await signOut(page);

    await page.goto("/");
    await expect(vendorCard(page, "Cederberg Rooibos")).toContainText(
      "Delivers · Collect at 1 Collection Point",
    );
  });
}
