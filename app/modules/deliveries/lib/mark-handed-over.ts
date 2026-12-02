import { writeTransaction } from "~/modules/write-transaction";
import { and, eq, isNull } from "drizzle-orm";
import { deliveries, products, subscriptions, vendors } from "~/db/schema";
import { formatCalendarDate, type CalendarDate } from "~/modules/calendar";
import { chargeDelivery } from "~/modules/charges";
import { sendNotification } from "~/modules/notifications";
import { formatPrice } from "~/modules/price";
import type { MarketplaceDatabase } from "~/db/database";

export type MarkHandedOverResult = { ok: true } | { ok: false; error: MarkHandedOverRefusal };

/**
 * Why marking handed over was refused: the Delivery isn't one of the Vendor's, or
 * it was marked handed over already (a Delivery is handed over, and charged, once).
 */
export type MarkHandedOverRefusal = "delivery-not-found" | "already-handed-over";

/**
 * A Vendor marks one of their due Deliveries handed over on `today`. In the same
 * transaction the Customer is charged the Price the Delivery recorded, and
 * notified. A Delivery that fell due before its Subscription was cancelled is
 * still handed over.
 */
export async function markHandedOver(
  database: MarketplaceDatabase,
  vendorId: number,
  deliveryId: number,
  today: CalendarDate,
): Promise<MarkHandedOverResult> {
  return writeTransaction(database, async (tx): Promise<MarkHandedOverResult> => {
    const [delivery] = await tx
      .select({
        customerId: subscriptions.accountId,
        dueOn: deliveries.dueOn,
        priceCents: deliveries.priceCents,
        productName: products.name,
        vendorName: vendors.name,
      })
      .from(deliveries)
      .innerJoin(subscriptions, eq(subscriptions.id, deliveries.subscriptionId))
      .innerJoin(products, eq(products.id, subscriptions.productId))
      .innerJoin(vendors, eq(vendors.id, products.vendorId))
      .where(and(eq(deliveries.id, deliveryId), eq(products.vendorId, vendorId)))
      .all();
    if (!delivery) return { ok: false, error: "delivery-not-found" };
    // Conditional, so two attempts at once can't both mark it.
    const handedOver = await tx
      .update(deliveries)
      .set({ shippedOn: today })
      .where(and(eq(deliveries.id, deliveryId), isNull(deliveries.shippedOn)))
      .run();
    if (handedOver.rowsAffected === 0) return { ok: false, error: "already-handed-over" };
    const charge = await chargeDelivery(tx, deliveryId, today);
    await sendNotification(tx, delivery.customerId, {
      kind: "delivery-shipped",
      vendorName: delivery.vendorName,
      productName: delivery.productName,
      dueOn: formatCalendarDate(delivery.dueOn),
      amount: formatPrice(charge.amountCents),
    });
    return { ok: true };
  });
}
