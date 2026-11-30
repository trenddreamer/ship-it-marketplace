# A Customer sees their Charges

After a Vendor hands over a Delivery, the Customer finds the Charge on their Charges page, and a Notification of it in their Inbox. Source: the second step of `e2e/journey/4-deliveries-and-prices.ts`; `app/routes/charges.tsx`, `app/components/charge-list.tsx`.

## Starting state

A fresh seed, on which the seeded Customer's espresso Subscription is still active (not cancelled, as [customer-change-subscription.md](./customer-change-subscription.md) does). Signed in as the Customer `customer@ship-it.test` / `customer-password` in session `$SESSION_PREFIX-customer` (Sign in, in SKILL.md). Before anything is shipped, their Charges page reads "No Charges yet.":

```bash
source $RUN/env; sign_in customer customer@ship-it.test customer-password
$B open $URL/charges
$B wait --text "No Charges yet."
$B screenshot --full /tmp/evidence/customer-charges-before.png
```

Then follow [vendor-mark-handed-over.md](./vendor-mark-handed-over.md) to its Expected result: run the daily job for tomorrow, sign in as `coffee@ship-it.test` in session `$SESSION_PREFIX-vendor`, and mark "House espresso blend (500 g)" for `customer@ship-it.test` handed over. That Charge is the one this feature shows.

## Route

`/` (the header link "Charges"), `/charges`, then `/inbox`.

## Actions and selectors

```bash
source $RUN/env; sign_in customer customer@ship-it.test customer-password
$B open $URL/
$B click @$(ref 'link "Charges"')
$B wait --text "Your Charges"; $B get url                         # .../charges
$B wait --text "From Cape Town Coffee Roasters"
$B get text main
$B screenshot --full /tmp/evidence/customer-charges.png
$B click @$(ref 'link "Inbox')                                     # "Inbox", or "Inbox (1 unread)"
$B wait --text "handed over your House espresso blend (500 g)"; $B get text main
```

The header links of a Customer are "Subscriptions", "Charges" and the Inbox, whose accessible name is "Inbox" or "Inbox (<n> unread)"; match on `link "Inbox` without the closing quote.

## Expected result

URL ends `/charges`. Heading "Your Charges", "You're charged for each Delivery when its Vendor hands it over, newest first.", and one item: "House espresso blend (500 g)", "From Cape Town Coffee Roasters", "Charged <today, e.g. 28 November 2026>" and "210,00". The Inbox's first Notification reads "Cape Town Coffee Roasters handed over your House espresso blend (500 g), due <tomorrow>. You were charged R 210,00."

Screenshots: `customer-charges-before.png` ("No Charges yet."), `customer-charges.png`.

## How it fails

- "No Charges yet." after the Vendor's step: nothing was handed over. Check vendor-mark-handed-over.md's Expected result (the job answered `{"ok":true,...}` and the "Mark ... handed over" button went away), and that it marked this Customer's Delivery.
- No "Mark House espresso blend (500 g) for customer@ship-it.test handed over" button for the Vendor: the job wasn't run for tomorrow, or the espresso Subscription was cancelled on this database. Launch again with a new `$RUN`.
- More than one Charge, or other Products: the database isn't fresh. The list is newest first, so the espresso is still the first item.
- Not signed in: `/charges` redirects to `/sign-in`. Signed in as a Vendor or the Admin: it answers 403 (Customers only).
- `find role link --name` reports "Element not found": use the snapshot ref, as above.
- No seed data: signing in as `customer@ship-it.test` fails. Run Doctor.
- Server down: `open` fails with a connection error.
