# A Vendor stops selling a Product

A Vendor stops selling a Product, for good: it leaves their Vendor page and the home page, every active Subscription to it is cancelled and each Customer is told why, and Deliveries already due still stand. Source: `app/routes/vendor-products-stop.tsx`, `app/components/stop-links.tsx`, `stopSelling` in `app/modules/catalogue/lib/stop.ts`, `cancelForVendorStop` in `app/modules/subscriptions/lib/vendor-stop.ts`, `"product-stopped"` in `app/modules/notifications/lib/kinds.ts`. The journey has no step for it.

## Starting state

A fresh seed. Signed in as the Vendor `coffee@ship-it.test` / `vendor-password` (Cape Town Coffee Roasters). Its "House espresso blend (500 g)" has one active Subscription, `customer@ship-it.test`'s, every two weeks. To show that a Delivery already due still stands, run the daily job as if tomorrow were today first, so the espresso's first Delivery is due (as in `vendor-mark-shipped.md`):

```bash
source $RUN/env
TOMORROW=$(TZ=Africa/Johannesburg date -d tomorrow +%F)
curl -s -w '\n%{http_code}\n' -H "Authorization: Bearer ship-it-local-cron-secret" "$URL/jobs/create-due-deliveries?today=$TOMORROW"
# {"ok":true,"today":"<TOMORROW>"} and 200
```

## Route

`/vendor`, then `/vendor/products/<id>/stop` to confirm, then back to `/vendor`. The Customer's `/subscriptions` and `/inbox`.

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-vendor"
$B open $URL/vendor
$B click @$(ref 'link "Stop selling House espresso blend (500 g)"')   # visible text: "Stop selling"
$B wait --text "Stop selling House espresso blend (500 g)?"; $B get url   # .../vendor/products/<id>/stop
$B get text main
$B screenshot --full /tmp/evidence/vendor-stop-selling-confirm.png
$B find role button click --name "Stop selling" --exact
# The espresso's "Stop selling" link goes with it.
$B wait --fn "!document.querySelector('[aria-label=\"Stop selling House espresso blend (500 g)\"]')"
$B get url; $B get text main
$B screenshot --full /tmp/evidence/vendor-stop-selling.png
```

The Customer's side (a second session, signed in as `customer@ship-it.test` / `customer-password` as in SKILL.md's Sign in):

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-customer"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill customer@ship-it.test
$B find label Password fill customer-password
$B find role button click --name "Sign in" --exact
$B wait 1000; $B open $URL/inbox
$B wait --text "it stopped selling it."; $B get text main | head -4
$B open $URL/subscriptions
$B wait --text "Cancelled on"; $B get text main
$B screenshot --full /tmp/evidence/vendor-stop-selling-customer.png
$B open "$URL/?q=espresso"; $B wait --text "No Vendors match your search."
```

## Expected result

- The confirm page: heading "Stop selling House espresso blend (500 g)?", and the alert "This will cancel 1 active Subscription, and tell each Customer why. Deliveries already due still stand. You can't undo it: to sell it again, add it again." A "Stop selling" button, and a "Keep it" link back to `/vendor` that changes nothing.
- After "Stop selling": URL `/vendor`. "Your Products" lists only "Single-origin filter (250 g)". "Deliveries due" still lists "House espresso blend (500 g)", "Due <tomorrow>", "To customer@ship-it.test, ...", "R 210,00" with "Mark shipped": it can still be shipped and charged.
- The Customer's Inbox, first item: "Cape Town Coffee Roasters cancelled your Subscription to House espresso blend (500 g): it stopped selling it."
- The Customer's `/subscriptions`: the espresso comes last, "From Cape Town Coffee Roasters, delivered Every two weeks", "Cancelled on <today>", with no "Cancel Subscription" or "Switch schedule". No more Deliveries fall due under it.
- The home page no longer shows it: `/?q=espresso` reads "No Vendors match your search.", and its `/products/<id>/subscribe` page answers 404.

Screenshots: `vendor-stop-selling-confirm.png`, `vendor-stop-selling.png`, `vendor-stop-selling-customer.png`.

## How it fails

- The alert says "0 active Subscriptions": the seeded Subscription is already cancelled (a used database). Launch again with a new `$RUN`.
- No "Stop selling House espresso blend (500 g)" link: it was already stopped. Stopping is for good, so `/vendor/products/<id>/stop` now answers 404 (the page reads "404" and "The requested page could not be found.").
- The job wasn't run: "Deliveries due" reads "No Deliveries are due." before and after; the stop itself still works.
- `find role link --name` reports "Element not found": use the snapshot ref, as above. Without `--exact`, the "Stop selling" button click may match more than the button.
- Signed in as a rejected Vendor (`honey@ship-it.test`): no Products or links, and the stop page answers 403 (`requireActingVendor` in `app/accounts.server.ts`).
- No seed data: signing in fails with "Wrong email or password." Run Doctor.
- Server down: `open` and `curl` fail with "connection refused".
- `wait` never sees the expected result and fails after 30 s: read `$B get text main` and `$RUN/server.log`.
