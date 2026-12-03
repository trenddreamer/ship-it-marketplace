# A Customer subscribes

A Customer finds a Product, picks a Delivery Schedule and subscribes; the first Delivery is due tomorrow. Source: `e2e/journey/3-subscribing.ts`; `app/routes/home.tsx`, `app/routes/subscribe.tsx`, `app/routes/subscriptions.tsx`.

## Starting state

A fresh seed. Signed in as the Customer `customer@ship-it.test` / `customer-password`, who has a Delivery Address (27 Dennis Shepstone Drive, Hilton) and Subscriptions to eggs, the lamb box and espresso, but not to "Beef boerewors" (Karoo Free-Range Farm, R189, Weekly / Every two weeks / Monthly).

## Route

`/?q=boerewors`, then `/products/<id>/subscribe`, then `/subscriptions`.

## Actions and selectors

```bash
source $RUN/env; sign_in customer customer@ship-it.test customer-password
$B open $URL/
$B fill @$(ref 'searchbox "Search"') boerewors; $B press Enter   # or: $B open "$URL/?q=boerewors"
$B wait 1000; $B get url                                          # ...?q=boerewors
$B click @$(ref 'link "Subscribe to Beef boerewors"')
$B wait --text "Subscribe to Beef boerewors"
$B find label Monthly check --exact
$B find role button click --name Subscribe --exact
$B wait --text "Your Subscriptions"; $B get url
$B wait --text "Delivered to 27 Dennis Shepstone Drive, Hilton Gardens, Hilton, 3245"
$B screenshot --full /tmp/evidence/customer-subscribe.png
```

Each Product's link is named "Subscribe to <Product name>". The radios are the Product's Delivery Schedules.

## Expected result

URL ends `/subscriptions`. Heading "Your Subscriptions", "Delivered to 27 Dennis Shepstone Drive, Hilton Gardens, Hilton, 3245", and a "Beef boerewors" item reading "From Karoo Free-Range Farm, delivered Monthly", "Next Delivery due <tomorrow, e.g. 29 November 2026>" and "R189". The Vendor `karoo@ship-it.test` gets "customer@ship-it.test subscribed to Beef boerewors, delivered monthly." in their Inbox.

Screenshot: `customer-subscribe.png`.

## How it fails

- Already subscribed to that Product: an alert reads "You already have a Subscription to this Product." Pick another Product, or a new `$RUN`.
- A Customer with no Delivery Address (a new sign-up) lands on "Your Delivery Address" first, at `/delivery-address?product=<id>`: fill "Street address" and "Suburb", pick a Town (`$B select @$(ref 'combobox "Town"') Howick`), fill "Postal code" (4 digits) and click "Save Delivery Address", as `fillAddress` in `e2e/helpers.ts`. Saving goes on to `/products/<id>/subscribe`.
- `find role link --name` and `find role searchbox --name` report "Element not found": use the snapshot ref, as above.
- No seed data: the search reads "No Vendors match your search." Run Doctor.
- Server down: `open` fails with a connection error.
