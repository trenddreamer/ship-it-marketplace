# A Vendor marks a Delivery handed over

A Vendor marks a due Delivery handed over, which charges the Customer and notifies them. Source: `markHandedOver` and `runDueDeliveriesJob` in `e2e/helpers.ts`; `e2e/journey/4-deliveries-and-prices.ts`; `app/components/due-deliveries.tsx`, `app/routes/jobs.create-due-deliveries.ts`.

## Starting state

A fresh seed. Signed in as the Vendor `coffee@ship-it.test` / `vendor-password`. The seeded Customer's espresso Subscription has its first Delivery due tomorrow, but nothing is due at seed time: run the daily job as if tomorrow were today. The production build accepts `?today=` only because Launch set `ACCEPT_JOB_TODAY=true`. The secret is the local default `CRON_SECRET`.

```bash
source $RUN/env
TOMORROW=$(TZ=Africa/Johannesburg date -d tomorrow +%F)
curl -s -w '\n%{http_code}\n' -H "Authorization: Bearer ship-it-local-cron-secret" "$URL/jobs/create-due-deliveries?today=$TOMORROW"
# {"ok":true,"today":"<TOMORROW>"} and 200
```

## Route

`/vendor`, region "Deliveries due".

## Actions and selectors

```bash
source $RUN/env; sign_in vendor coffee@ship-it.test vendor-password
$B open $URL/vendor
$B snapshot -i -c | grep -A2 'Deliveries due'   # button "Mark House espresso blend (500 g) for customer@ship-it.test handed over"
$B screenshot --full /tmp/evidence/vendor-mark-handed-over-before.png
$B find role button click --name "Mark House espresso blend (500 g) for customer@ship-it.test handed over" --exact
# Wait for the button to go, as markHandedOver in e2e/helpers.ts does.
$B wait --fn "!document.querySelector('[aria-label=\"Mark House espresso blend (500 g) for customer@ship-it.test handed over\"]')"
$B screenshot --full /tmp/evidence/vendor-mark-handed-over.png
```

The button is named "Mark <Product name> for <Customer email> handed over"; its visible text is just "Mark handed over". The name is its `aria-label`, in `app/components/due-deliveries.tsx`.

## Expected result

"Deliveries due" reads "No Deliveries are due." (the espresso was the coffee Vendor's only one). Region "Charges" lists "House espresso blend (500 g)", "customer@ship-it.test", "Charged <today>" and "R 210,00". The Customer's `/charges` page shows the same Charge, and their Inbox has "Cape Town Coffee Roasters handed over your House espresso blend (500 g), due <tomorrow>. You were charged R 210,00."

Screenshots: `vendor-mark-handed-over-before.png`, `vendor-mark-handed-over.png`.

## How it fails

- The job wasn't run: "Deliveries due" reads "No Deliveries are due." from the start, and there's no "Mark ... handed over" button.
- The job answers 401: wrong or missing `Authorization` header. It must be `Bearer ship-it-local-cron-secret` unless `CRON_SECRET` was set when the server started.
- The job ignores `?today=` (no Delivery falls due): the server wasn't started with `ACCEPT_JOB_TODAY=true` under `npm run start`.
- Already handed over on this database: the button is gone; marking again says "That Delivery was already marked handed over."
- The button is below the fold and the click does nothing: keep the 1280x1600 viewport, or `scrollintoview` first.
- Server down: `curl` and `open` fail with "connection refused".
