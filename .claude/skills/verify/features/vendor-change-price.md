# A Vendor changes a Price

A Vendor changes a Product's Price; Customers already subscribed are told when it takes effect, and a Delivery due inside the Notice Period is charged the old Price, one due after it the new. Source: `e2e/journey/4-deliveries-and-prices.ts` ("the Vendor changes the chai's Price ...", "a Delivery due inside the Notice Period ..."); `app/routes/vendor-products-price.tsx`, `app/modules/catalogue/lib/change-price.ts`; Notice Period in `GLOSSARY.md`.

## Starting state

A fresh seed. Signed in as the Vendor `coffee@ship-it.test` / `vendor-password` (Cape Town Coffee Roasters), whose "House espresso blend (500 g)" costs R 210,00. The seeded Customer `customer@ship-it.test` subscribes to it every two weeks, subscribed today, so their Deliveries fall due tomorrow and 15 days from today. Nothing is due yet: no job has run.

## Route

`/vendor`, then `/vendor/products/<id>/price`, then back to `/vendor`. The Customer's `/inbox`. The daily job `/jobs/create-due-deliveries?today=<date>` (needs `ACCEPT_JOB_TODAY=true`, which Launch set).

## Actions and selectors

Change the Price, trying the current one first:

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-vendor"
$B open $URL/vendor
$B click @$(ref 'link "Change the Price of House espresso blend (500 g)"')   # visible text: "Change Price"
$B wait --text "New Price per Delivery (R)"; $B get url                        # .../vendor/products/<id>/price
$B find label "New Price per Delivery (R)" fill "210,00"
$B find role button click --name "Change Price" --exact
$B wait --text "That is already the Price. Enter a different one."
$B find label "New Price per Delivery (R)" fill "230"
$B find role button click --name "Change Price" --exact
$B wait --text "230,00"; $B get url                                            # .../vendor
$B screenshot --full /tmp/evidence/vendor-change-price.png
```

The Customer is told (a second session, signed in as `customer@ship-it.test` / `customer-password` as in SKILL.md's Sign in):

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-customer"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill customer@ship-it.test
$B find label Password fill customer-password
$B find role button click --name "Sign in" --exact
$B wait 1000; $B open $URL/inbox
$B wait --text "changed the Price of House espresso blend (500 g)"; $B get text main
$B screenshot --full /tmp/evidence/vendor-change-price-inbox.png
```

The Delivery due tomorrow (inside the Notice Period) and the one due in 15 days (after it):

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-vendor"
TOMORROW=$(TZ=Africa/Johannesburg date -d tomorrow +%F)
LATER=$(TZ=Africa/Johannesburg date -d '+15 days' +%F)
curl -s -w '\n%{http_code}\n' -H "Authorization: Bearer ship-it-local-cron-secret" "$URL/jobs/create-due-deliveries?today=$TOMORROW"
curl -s -w '\n%{http_code}\n' -H "Authorization: Bearer ship-it-local-cron-secret" "$URL/jobs/create-due-deliveries?today=$LATER"
# each: {"ok":true,"today":"<date>"} and 200
$B open $URL/vendor
$B wait --text "Mark shipped"; $B get text main | sed -n '/Deliveries due/,$p'
$B screenshot --full /tmp/evidence/vendor-change-price-deliveries.png
```

## Expected result

- The Price page reads "The Price is R 210,00 per Delivery now. ... Customers already subscribed are told, and keep the current Price for Deliveries due in the next 7 days." Entering the current Price shows the alert "That is already the Price. Enter a different one." and the form stays.
- After "230": URL back at `/vendor`, and "House espresso blend (500 g)" under "Your Products" reads "R 230,00". Signed out, the home page's "Cape Town Coffee Roasters" card shows "R 230,00" at once: new Subscriptions pay it straight away.
- The Customer's Inbox, first item: "Cape Town Coffee Roasters changed the Price of House espresso blend (500 g) from R 210,00 to R 230,00. The new Price takes effect on <today + 7 days, e.g. 5 December 2026>."
- "Deliveries due" lists two espresso Deliveries to `customer@ship-it.test`: "Due <tomorrow>" at "R 210,00" (inside the Notice Period: the old Price), and "Due <today + 15 days>" at "R 230,00" (after it). Marking the first shipped charges R 210,00 (see `vendor-mark-shipped.md`).

Screenshots: `vendor-change-price.png`, `vendor-change-price-inbox.png`, `vendor-change-price-deliveries.png`.

## How it fails

- A negative or non-numeric Price (`-72`): "Enter the Price in rand ..." and the form stays.
- The same Price: the alert "That is already the Price. Enter a different one." (409); nothing changes and no one is told.
- A stopped Product, or one that isn't this Vendor's: `/vendor/products/<id>/price` answers 404; the page reads "404" and "The requested page could not be found." (the root error boundary, `app/root.tsx`, shows that for any 404).
- The Price was already changed on this database: the Price page shows the new Price as current, and the Inbox has more than one "changed the Price" message. Launch again with a new `$RUN`.
- The job wasn't run, or answers 401: "Deliveries due" reads "No Deliveries are due." Use `Bearer ship-it-local-cron-secret`, unless `CRON_SECRET` was set when the server started.
- The job ignores `?today=` (nothing falls due): the server wasn't started with `ACCEPT_JOB_TODAY=true`.
- The tomorrow Delivery shows "R 230,00": the Notice Period isn't applied (`app/modules/deliveries/lib/recorded-price.ts`), a real bug.
- No seed data: signing in fails with "Wrong email or password." Run Doctor.
- Server down: `open` and `curl` fail with "connection refused".
- `wait --text` never sees the expected text and fails after 30 s: read `$B get text main` and `$RUN/server.log`.
