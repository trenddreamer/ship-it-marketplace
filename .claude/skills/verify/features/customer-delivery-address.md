# A Customer changes their Delivery Address

A Customer opens their Delivery Address from their Subscriptions, is told off for a short postal code, then saves a new street; all their Subscriptions are delivered there. Source: `fillAddress` in `e2e/helpers.ts`; the first step of `e2e/journey/3-subscribing.ts`; `app/routes/delivery-address.tsx`, `app/routes/subscriptions.tsx`, `app/modules/accounts/lib/delivery-address.ts`.

## Starting state

A fresh seed, or any database where this Customer's address is still the seeded one. Signed in as the Customer `customer@ship-it.test` / `customer-password`, whose Delivery Address is "27 Kloof Street, Gardens, Cape Town, 8001".

## Route

`/subscriptions`, then `/delivery-address`, then back to `/subscriptions`.

## Actions and selectors

```bash
source $RUN/env; sign_in customer customer@ship-it.test customer-password
$B open $URL/subscriptions
$B click @$(ref 'link "Change your Delivery Address"')
$B wait --text "Your Delivery Address"; $B get url                # .../delivery-address
$B get value @$(ref 'textbox "Street address"')                    # 27 Kloof Street: the form starts with the saved address
$B screenshot --full /tmp/evidence/customer-delivery-address-before.png
$B find label "Street address" fill "40 Bree Street"
$B find label "Postal code" fill 80
$B find role button click --name "Save Delivery Address" --exact
$B wait --text "Enter the 4-digit postal code."                    # refused: nothing saved
$B find label "Postal code" fill 8001
$B find role button click --name "Save Delivery Address" --exact
$B wait --text "40 Bree Street, Gardens, Cape Town, 8001"; $B get url
$B screenshot --full /tmp/evidence/customer-delivery-address.png
```

The fields are labelled "Street address", "Suburb", "City or town" and "Postal code"; `fillAddress` fills all four and clicks "Save Delivery Address". The link on `/subscriptions` reads "Change your Delivery Address" when an address is saved, "Set your Delivery Address" when none is.

## Expected result

URL ends `/subscriptions`. Under the heading "Your Subscriptions": "Delivered to 40 Bree Street, Gardens, Cape Town, 8001. Change your Delivery Address", and the three seeded Subscriptions (eggs, espresso, lamb box) are still listed. Opening "Change your Delivery Address" again shows "40 Bree Street" in "Street address".

Screenshots: `customer-delivery-address-before.png` (the form with 27 Kloof Street), `customer-delivery-address.png`.

## How it fails

- A postal code that isn't 4 digits: "Enter the 4-digit postal code." under the field and the page stays on `/delivery-address`. An empty field reads "Enter the street address.", "Enter the suburb." or "Enter the city or town.".
- `wait --text "40 Bree Street, ..."` times out on `/delivery-address`: the save was refused; read the field errors with `$B get text main`.
- A Customer with no Delivery Address (a new sign-up) sees "You haven't set a Delivery Address yet. Set your Delivery Address" on `/subscriptions`, and the form starts empty. Coming from a Product's Subscribe link (`/delivery-address?product=<id>`), it also says "Before you subscribe, tell us where to deliver." and saving goes on to `/products/<id>/subscribe`, not `/subscriptions`.
- Not signed in: `/delivery-address` redirects to `/sign-in`. Signed in as a Vendor or the Admin: it answers 403. It is for Customers only (`requireAccount(request, "customer")`).
- `find role link --name` reports "Element not found": use the snapshot ref, as above.
- No seed data: signing in as `customer@ship-it.test` fails. Run Doctor.
- Server down: `open` fails with a connection error.
