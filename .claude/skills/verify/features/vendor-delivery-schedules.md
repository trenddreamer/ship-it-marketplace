# A Vendor offers or stops a Delivery Schedule

A Vendor offers a Product on another Delivery Schedule, and stops delivering one; stopping a schedule cancels the Subscriptions on it. Source: `e2e/journey/4-deliveries-and-prices.ts` ("the Vendor offers the chai on another Delivery Schedule"); `app/routes/vendor-products-schedules.ts`, `app/routes/vendor-products-stop.tsx`, `app/components/offer-schedule-form.tsx`, `app/components/stop-links.tsx`.

## Starting state

A fresh seed. Signed in as the Vendor `coffee@ship-it.test` / `vendor-password` (Cape Town Coffee Roasters). "Single-origin filter (250 g)" is delivered Every two weeks and Monthly, so it can still offer Weekly. "House espresso blend (500 g)" is delivered Weekly, Every two weeks and Monthly; its one active Subscription, `customer@ship-it.test`'s, is Every two weeks, so stopping Weekly cancels none.

## Route

`/vendor`. "Offer it" posts to `/vendor/products/<id>/schedules` and comes back. "Stop delivering ..." goes to `/vendor/products/<id>/stop?schedule=weekly` to confirm, then back to `/vendor`.

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-vendor"
$B open $URL/vendor
$B screenshot --full /tmp/evidence/vendor-delivery-schedules-before.png
# Offer the filter Weekly too: a select and an "Offer it" button, named by their aria-labels.
$B select @$(ref 'combobox "Delivery Schedule to offer for Single-origin filter (250 g)"') Weekly
$B find role button click --name "Offer another Delivery Schedule for Single-origin filter (250 g)" --exact
# It offers every schedule now, so the select goes, as in the journey.
$B wait --fn "!document.querySelector('[aria-label=\"Delivery Schedule to offer for Single-origin filter (250 g)\"]')"
$B get url; $B get text main | sed -n '/Single-origin/,/Deliveries due/p'
# Stop delivering the espresso weekly: a link to a page that says what it cancels.
$B click @$(ref 'link "Stop delivering House espresso blend (500 g) weekly"')   # visible text: "Stop delivering weekly"
$B wait --text "Stop delivering House espresso blend (500 g) weekly?"; $B get url   # .../stop?schedule=weekly
$B get text main
$B find role button click --name "Stop delivering weekly" --exact
# Weekly is no longer offered, so the espresso gets a select to offer it again.
$B wait --fn "!!document.querySelector('[aria-label=\"Delivery Schedule to offer for House espresso blend (500 g)\"]')"
$B get url; $B get text main | sed -n '/House espresso/,/Single-origin/p'
$B screenshot --full /tmp/evidence/vendor-delivery-schedules.png
```

The select is named "Delivery Schedule to offer for <Product name>" and lists only the schedules the Product doesn't offer; a Product that offers all three has none. Each "Stop delivering" link is named "Stop delivering <Product name> <schedule, lower case>" and shows only on a Product with more than one schedule: stopping the last one is stopping the Product (`vendor-stop-selling.md`).

## Expected result

- After "Offer it": URL `/vendor`; "Single-origin filter (250 g)" reads "Delivered: Weekly, Every two weeks, Monthly", with no select, and a "Stop delivering weekly" link of its own.
- The confirm page: heading "Stop delivering House espresso blend (500 g) weekly?", and the alert "This will cancel 0 active Subscriptions, and tell each Customer why. Deliveries already due still stand. You can't undo it: to sell it again, add it again." Buttons: "Stop delivering weekly", and the link "Keep it" back to `/vendor`.
- After confirming: URL `/vendor`; "House espresso blend (500 g)" reads "Delivered: Every two weeks, Monthly", still "1 active Subscription" (customer@ship-it.test: Every two weeks), a select offering "Weekly" with "Offer it", and only "Stop delivering every two weeks" and "Stop delivering monthly" links.
- Stopping a schedule someone subscribes on (the espresso's "every two weeks") warns "This will cancel 1 active Subscription, ...", then cancels it: the Customer's `/subscriptions` shows the espresso "Cancelled on <today>", and their Inbox reads "Cape Town Coffee Roasters cancelled your Subscription to House espresso blend (500 g): it stopped delivering it every two weeks."

Screenshots: `vendor-delivery-schedules-before.png`, `vendor-delivery-schedules.png`.

## How it fails

- `wait --text "Delivered: Weekly, Every two weeks, Monthly"` passes at once: the espresso already reads that. Wait on the select going, as above.
- The select isn't there: the Product already offers every schedule (on a used database, say). `ref` returns nothing and `select` fails.
- Posting a schedule the Product already offers answers 409 "That Product already offers that Delivery Schedule."; none picked, 400 "Pick a Delivery Schedule to offer." (`app/routes/vendor-products-schedules.ts`). A Product that isn't this Vendor's, or was stopped, answers 404, and the page reads "404" and "The requested page could not be found." (`app/root.tsx`).
- `/vendor/products/<id>/stop?schedule=<schedule>` for a schedule it doesn't offer answers 404 ("The requested page could not be found.").
- No "Stop delivering ..." links on a Product: it offers only one schedule.
- No seed data: signing in fails with "Wrong email or password." Run Doctor.
- Server down: `open` fails with "connection refused".
- `wait` never sees the expected result and fails after 30 s: read `$B get text main` and `$RUN/server.log`.
