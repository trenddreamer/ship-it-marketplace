import { data, Link, redirect } from "react-router";
import { z } from "zod";
import { requireAccount, requireActingVendor } from "~/accounts.server";
import { ChargeList } from "~/components/charge-list";
import { DueDeliveries } from "~/components/due-deliveries";
import { ProductSubscriptions } from "~/components/product-subscriptions";
import { OfferScheduleForm } from "~/components/offer-schedule-form";
import { StopLinks } from "~/components/stop-links";
import { VendorHandover, type HandoverFeedback } from "~/components/vendor-handover";
import { WeekAhead } from "~/components/week-ahead";
import { db } from "~/db/client.server";
import { formatCalendarDate, formatShortCalendarDate } from "~/modules/calendar";
import { listVendorProducts } from "~/modules/catalogue";
import { listVendorCharges } from "~/modules/charges";
import {
  listVendorDueDeliveries,
  listVendorWeekAhead,
  markHandedOver,
  markHandedOverSchema,
  type MarkHandedOverRefusal,
} from "~/modules/deliveries";
import { deliveryScheduleLabel } from "~/modules/deliveries/client";
import { listVendorSubscriptions } from "~/modules/subscriptions";
import {
  changeHandover,
  findVendor,
  handoverChangeSchema,
  handoverIntents,
  listCollectionPoints,
  vendorMayAct,
  type HandoverRefusal,
} from "~/modules/vendors";
import { today } from "~/today.server";
import type { Route } from "./+types/vendor";
import { Price } from "~/components/price";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Your Vendor page · Marketplace" }];
}

const approvalMessages = {
  pending: "Pending: an Admin hasn't approved your business yet, so Customers can't see it.",
  approved: "Approved: Customers can see your business and its Products.",
  rejected:
    "Rejected: an Admin turned your business down, so Customers can't see it, and it can't apply again.",
} as const;

export async function loader({ request }: Route.LoaderArgs) {
  const account = await requireAccount(request, "vendor");
  const vendor = await findVendor(db, account.vendorId);
  if (!vendor) throw new Response("Your Vendor wasn't found.", { status: 404 });
  // A rejected Vendor may not act, so it sees only that it was rejected.
  if (!(await vendorMayAct(db, vendor.id))) {
    return {
      vendor,
      products: null,
      collectionPoints: [],
      subscriptions: {},
      dueDeliveries: [],
      weekAhead: [],
      charges: [],
    };
  }
  const byProduct = await listVendorSubscriptions(db, account.vendorId);
  const due = await listVendorDueDeliveries(db, account.vendorId);
  const charges = await listVendorCharges(db, account.vendorId);
  const weekAhead = await listVendorWeekAhead(db, account.vendorId, today());
  return {
    vendor,
    collectionPoints: await listCollectionPoints(db, account.vendorId),
    charges: charges.map((charge) => ({
      id: charge.id,
      productName: charge.productName,
      party: charge.customerEmail,
      amount: charge.amount,
      chargedOn: formatCalendarDate(charge.chargedOn),
    })),
    dueDeliveries: due.map((delivery) => ({
      ...delivery,
      dueOn: formatCalendarDate(delivery.dueOn),
    })),
    weekAhead: weekAhead.map((day) => ({ ...day, label: formatShortCalendarDate(day.date) })),
    products: await listVendorProducts(db, account.vendorId),
    subscriptions: Object.fromEntries(
      byProduct.map((product) => [
        product.productId,
        product.subscriptions.map((subscription) => ({
          id: subscription.id,
          customerEmail: subscription.customerEmail,
          schedule: deliveryScheduleLabel(subscription.deliverySchedule),
          nextDue: formatCalendarDate(subscription.nextDueOn),
        })),
      ]),
    ),
  };
}

const markHandedOverRefusals: Record<MarkHandedOverRefusal, string> = {
  "delivery-not-found": "That Delivery isn't one of yours.",
  "already-handed-over": "That Delivery was already marked handed over.",
};

const handoverRefusals: Record<HandoverRefusal, string> = {
  "no-collection-point":
    "You can't stop delivering while you have no Collection Point. Add one first, so Customers can still get their Deliveries.",
  "last-collection-point":
    "You can't remove your last Collection Point while you don't deliver. Start delivering or add another Collection Point first.",
  "collection-point-not-found": "That Collection Point isn't one of yours.",
};

/**
 * Changes how the Vendor hands over Deliveries, when the form says so (its
 * `intent`). Otherwise marks one of the Vendor's due Deliveries handed over,
 * today, which charges the Customer.
 */
export async function action({ request }: Route.ActionArgs) {
  const account = await requireActingVendor(request);
  const form = Object.fromEntries(await request.formData());
  if (typeof form.intent === "string" && handoverIntents.includes(form.intent)) {
    const change = handoverChangeSchema.safeParse(form);
    if (!change.success) {
      const fieldErrors = z.flattenError(change.error)
        .fieldErrors as HandoverFeedback["fieldErrors"];
      return data({ handover: { fieldErrors } satisfies HandoverFeedback }, 400);
    }
    const result = await changeHandover(db, account.vendorId, change.data, today());
    if (result.ok) return redirect("/vendor");
    const handoverError = handoverRefusals[result.error];
    return data({ handover: { handoverError } satisfies HandoverFeedback }, 409);
  }
  const parsed = markHandedOverSchema.safeParse(form);
  if (!parsed.success) return data({ formError: "Pick a Delivery to mark handed over." }, 400);
  const result = await markHandedOver(db, account.vendorId, parsed.data.deliveryId, today());
  if (result.ok) return redirect("/vendor");
  return data({ formError: markHandedOverRefusals[result.error] }, 409);
}

export default function VendorPage({ loaderData, actionData }: Route.ComponentProps) {
  const { vendor, products, collectionPoints, subscriptions, dueDeliveries, weekAhead, charges } =
    loaderData;
  if (!products) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="text-3xl font-semibold">{vendor.name}</h1>
        <p className="mt-6 rounded border border-line p-4">{approvalMessages.rejected}</p>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-semibold">{vendor.name}</h1>
      <p className="mt-2 text-muted">{vendor.description}</p>
      <p className="mt-6 rounded border border-line p-4">
        {approvalMessages[vendor.approvalStatus]}
      </p>

      <section aria-labelledby="products-heading" className="mt-8">
        <div className="flex items-center justify-between">
          <h2 id="products-heading" className="text-xl font-semibold">
            Your Products
          </h2>
          <Link to="/vendor/products/new" className="rounded bg-primary px-4 py-2 text-on-primary">
            Add a Product
          </Link>
        </div>
        {products.length === 0 ? (
          <p className="mt-4 text-muted">No products yet</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {products.map((product) => (
              <li key={product.id} className="flex justify-between gap-6 py-3">
                <div>
                  <h3 className="font-medium">{product.name}</h3>
                  <p className="text-sm text-muted">{product.description}</p>
                  <p className="mt-1 text-sm">
                    Delivered:{" "}
                    {product.deliverySchedules.map((s) => deliveryScheduleLabel(s)).join(", ")}
                  </p>
                  <ProductSubscriptions subscriptions={subscriptions[product.id] ?? []} />
                  <OfferScheduleForm product={product} />
                  <StopLinks product={product} />
                </div>
                <p className="shrink-0 text-right">
                  <Price>{product.price}</Price>
                  <span className="block text-xs text-muted">per Delivery</span>
                  <Link
                    to={`/vendor/products/${product.id}/price`}
                    aria-label={`Change the Price of ${product.name}`}
                    className="text-sm underline"
                  >
                    Change Price
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <VendorHandover
        delivers={vendor.delivers}
        collectionPoints={collectionPoints}
        feedback={actionData && "handover" in actionData ? actionData.handover : undefined}
      />

      <WeekAhead days={weekAhead} />

      <DueDeliveries
        deliveries={dueDeliveries}
        formError={actionData && "formError" in actionData ? actionData.formError : undefined}
      />

      <section aria-labelledby="charges-heading" className="mt-8">
        <h2 id="charges-heading" className="text-xl font-semibold">
          Charges
        </h2>
        <ChargeList charges={charges} empty="No Charges yet." />
      </section>
    </main>
  );
}
