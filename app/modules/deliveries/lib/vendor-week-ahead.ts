import { and, asc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { deliveries, products, subscriptions } from "~/db/schema";
import { addDays, type CalendarDate } from "~/modules/calendar";
import type { MarketplaceDatabase } from "~/db/database";
import { dueDateAfter } from "./due-dates";

/** How many days the week ahead covers, today first. */
const daysAhead = 7;

/** One of a Vendor's Products with Deliveries due on a day, and how many. */
export interface ProductDueCount {
  productId: number;
  productName: string;
  count: number;
}

/** One day of a Vendor's week ahead. */
export interface WeekAheadDay {
  date: CalendarDate;
  isToday: boolean;
  /** The Products with a Delivery due that day, by name; none when nothing is due. */
  products: ProductDueCount[];
}

/**
 * How many of each of a Vendor's Products are due on each of the seven days
 * from `today`. Today counts every Delivery due today, handed over or not.
 * Later days are worked out from each Subscription's next due date and
 * Delivery Schedule, without creating any Delivery, and a cancelled
 * Subscription counts on no day after it was cancelled. Deliveries overdue
 * from before today aren't counted. Read-only.
 */
export async function listVendorWeekAhead(
  database: MarketplaceDatabase,
  vendorId: number,
  today: CalendarDate,
): Promise<WeekAheadDay[]> {
  const lastDay = addDays(today, daysAhead - 1);
  // One entry per Delivery: a Subscription has at most one per due date, so
  // a Delivery already made and the same one projected count once.
  const due = new Map<string, { productId: number; dueOn: CalendarDate }>();

  const madeToday = await database
    .select({
      subscriptionId: deliveries.subscriptionId,
      productId: products.id,
    })
    .from(deliveries)
    .innerJoin(subscriptions, eq(subscriptions.id, deliveries.subscriptionId))
    .innerJoin(products, eq(products.id, subscriptions.productId))
    .where(and(eq(products.vendorId, vendorId), eq(deliveries.dueOn, today)))
    .all();
  for (const { subscriptionId, productId } of madeToday) {
    due.set(`${subscriptionId} ${today}`, { productId, dueOn: today });
  }

  const running = await database
    .select({
      id: subscriptions.id,
      productId: products.id,
      deliverySchedule: subscriptions.deliverySchedule,
      scheduleStartsOn: subscriptions.scheduleStartsOn,
      nextDueOn: subscriptions.nextDueOn,
      cancelledOn: subscriptions.cancelledOn,
    })
    .from(subscriptions)
    .innerJoin(products, eq(products.id, subscriptions.productId))
    .where(
      and(
        eq(products.vendorId, vendorId),
        lte(subscriptions.nextDueOn, lastDay),
        or(isNull(subscriptions.cancelledOn), gte(subscriptions.cancelledOn, today)),
      ),
    )
    .all();
  for (const subscription of running) {
    const { cancelledOn } = subscription;
    const until = cancelledOn !== null && cancelledOn < lastDay ? cancelledOn : lastDay;
    // Stepped from the first due date, as the daily job does, so monthly dates keep their day.
    const firstDueOn = addDays(subscription.scheduleStartsOn, 1);
    for (
      let dueOn = subscription.nextDueOn;
      dueOn <= until;
      dueOn = dueDateAfter(subscription.deliverySchedule, firstDueOn, dueOn)
    ) {
      if (dueOn < today) continue;
      due.set(`${subscription.id} ${dueOn}`, { productId: subscription.productId, dueOn });
    }
  }

  const vendorProducts = await database
    .select({ productId: products.id, productName: products.name })
    .from(products)
    .where(eq(products.vendorId, vendorId))
    .orderBy(asc(products.name), asc(products.id))
    .all();
  const all = [...due.values()];
  return Array.from({ length: daysAhead }, (_, offset) => {
    const date = addDays(today, offset);
    const counted: ProductDueCount[] = vendorProducts.map((product) => ({
      ...product,
      count: all.filter((d) => d.dueOn === date && d.productId === product.productId).length,
    }));
    return { date, isToday: offset === 0, products: counted.filter((p) => p.count > 0) };
  });
}
