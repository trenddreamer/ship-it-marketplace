# A Customer switches a Delivery Schedule and cancels a Subscription

The seeded Customer switches their eggs from Weekly to Every two weeks, and cancels their espresso; the espresso's Vendor is told of the cancellation. Source: the steps "the seeded Customer switches one Subscription's schedule and cancels another" and "the Vendor is notified of the cancellation" in `e2e/journey/3-subscribing.ts`; `app/routes/subscriptions.tsx`, `app/modules/notifications/lib/kinds.ts`.

## Starting state

A fresh seed. Signed in as the Customer `customer@ship-it.test` / `customer-password` in session `$SESSION_PREFIX-customer` (Sign in, in SKILL.md), with three active Subscriptions on `/subscriptions`, in this order:

| Product                      | Vendor                    | Delivery Schedule | "Switch to" offers |
| ---------------------------- | ------------------------- | ----------------- | ------------------ |
| Free-range eggs (30)         | Karoo Free-Range Farm     | Weekly            | Every two weeks    |
| House espresso blend (500 g) | Cape Town Coffee Roasters | Every two weeks   | Weekly, Monthly    |
| Karoo lamb box               | Karoo Free-Range Farm     | Monthly           | nothing: no select |

## Route

`/subscriptions` as the Customer, then `/inbox` as the Vendor `coffee@ship-it.test`.

## Actions and selectors

Every Subscription has its own "Switch schedule" and "Cancel Subscription" buttons, with the same names, so `find role button --name` would pick the first on the page. Take the ref from the snapshot lines under the Product's heading, up to the next heading, with `in_item`. Cancelled Subscriptions move to the end of the list, so don't rely on the order:

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-customer"
# in_item "<Product name>" '<snapshot text>': the ref of the first match between that Product's heading and the next heading.
in_item() { $B snapshot -i | awk -v h="heading \"$1\"" 'index($0, h) { f = 1; next } /heading "/ { f = 0 } f' | grep -F "$2" | head -1 | grep -o 'ref=e[0-9]*' | cut -d= -f2; }
$B open $URL/subscriptions
$B wait --text "Your Subscriptions"
$B snapshot -i | grep -A5 'heading "Free-range eggs (30)"'      # combobox "Switch to": Every two weeks
$B screenshot --full /tmp/evidence/customer-change-subscription-before.png
$B click @$(in_item "Free-range eggs (30)" 'button "Switch schedule"')
$B wait --text "delivered Every two weeks"
$B click @$(in_item "House espresso blend (500 g)" 'button "Cancel Subscription"')
$B wait --text "Cancelled on"
$B get text main
$B screenshot --full /tmp/evidence/customer-change-subscription.png
```

The select is labelled "Switch to" and lists only the schedules the Product offers other than the current one; its first option is selected, so switching the eggs needs no `select`. To pick another, `$B select @$(in_item "<Product name>" 'combobox "Switch to"') "<label>"` first.

Then the Vendor's Inbox:

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-vendor"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill coffee@ship-it.test
$B find label Password fill vendor-password
$B find role button click --name "Sign in" --exact
$B wait 1000; $B get url                                           # .../vendor
$B click @$(ref 'link "Inbox')                                     # "Inbox", or "Inbox (1 unread)"
$B wait --text "cancelled their Subscription"
$B screenshot --full /tmp/evidence/customer-change-subscription-vendor.png
```

## Expected result

On `/subscriptions`:

- "Free-range eggs (30)": "From Karoo Free-Range Farm, delivered Every two weeks", "Next Delivery due <tomorrow, e.g. 29 November 2026>", and its "Switch to" now offers "Weekly".
- "House espresso blend (500 g)": "Cancelled on <today, e.g. 28 November 2026>", no "Next Delivery due", and no buttons.
- "Karoo lamb box": unchanged, with "Cancel Subscription" but no "Switch to" (it offers only Monthly).

The Vendor `coffee@ship-it.test`'s Inbox has, first, "customer@ship-it.test cancelled their Subscription to House espresso blend (500 g)." Switching a schedule sends no Notification.

Screenshots: `customer-change-subscription-before.png`, `customer-change-subscription.png`, `customer-change-subscription-vendor.png`.

## How it fails

- `in_item` prints nothing and `click @` fails with "Element not found": the Product's heading isn't on the page (wrong name, or not signed in as the Customer), or that Subscription has no such control (a cancelled one has none; the lamb box has no "Switch to" or "Switch schedule").
- `find role button click --name "Cancel Subscription"` cancels the eggs, the first on the page: use `in_item`, as above.
- An alert "That Subscription isn't active any more.": it was already cancelled on this database. "That Subscription is already on that Delivery Schedule." or "Pick one of the Delivery Schedules this Product offers.": the form was sent with a stale or wrong schedule. Reload `/subscriptions`, or launch again with a new `$RUN`.
- The espresso already reads "Cancelled on" before the click: the database isn't fresh, and `wait --text "Cancelled on"` passes without proving anything. Check the starting state first.
- No Notification in the Vendor's Inbox ("No Notifications yet."): the cancel didn't go through; check the espresso reads "Cancelled on" for the Customer.
- No seed data: signing in as `customer@ship-it.test` fails, or `/subscriptions` reads "No Subscriptions yet.". Run Doctor.
- Server down: `open` fails with a connection error.
