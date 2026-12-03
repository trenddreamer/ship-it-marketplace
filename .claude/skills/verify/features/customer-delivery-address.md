# A Customer changes their Delivery Address

A Customer opens their Delivery Address from their Subscriptions, is told off for a short postal code, then saves a new street, suburb and Town; all their Subscriptions are delivered there. Source: `fillAddress` in `e2e/helpers.ts`; the first step of `e2e/journey/3-subscribing.ts`; `app/routes/delivery-address.tsx`, `app/routes/subscriptions.tsx`, `app/modules/accounts/lib/delivery-address.ts`.

## Starting state

A fresh seed, or any database where this Customer's address is still the seeded one. Signed in as the Customer `customer@ship-it.test` / `customer-password`, whose Delivery Address is "27 Dennis Shepstone Drive, Hilton Gardens, Hilton, 3245" (`app/db/demo-seed.ts`).

## Route

`/subscriptions`, then `/delivery-address`, then back to `/subscriptions`.

## Actions and selectors

```bash
source $RUN/env; sign_in customer customer@ship-it.test customer-password
$B open $URL/subscriptions
$B wait --text "Change your Delivery Address"
$B open $URL/delivery-address                                      # the link wraps onto two lines: see "How it fails"
$B wait --text "Your Delivery Address"; $B get url                # .../delivery-address
$B get value @$(ref 'textbox "Street address"')                    # 27 Dennis Shepstone Drive: the form starts with the saved address
$B get value @$(ref 'combobox "Town"')                             # Hilton
$B screenshot --full /tmp/evidence/customer-delivery-address-before.png
$B find label "Street address" fill "40 Main Street"
$B find label "Suburb" fill "Howick West"
$B select @$(ref 'combobox "Town"') Howick
$B find label "Postal code" fill 32
$B find role button click --name "Save Delivery Address" --exact
$B wait --text "Enter the 4-digit postal code."                    # refused: nothing saved
$B find label "Postal code" fill 3290
$B find role button click --name "Save Delivery Address" --exact
$B wait --text "40 Main Street, Howick West, Howick, 3290"; $B get url
$B screenshot --full /tmp/evidence/customer-delivery-address.png
```

The fields are labelled "Street address", "Suburb", "Town" and "Postal code"; `fillAddress` fills all four and clicks "Save Delivery Address". "Town" is a `<select>` (`combobox "Town"` in a snapshot): its first option, "Choose your Town", can't be picked, and the Towns follow in the glossary's order (`towns` in `app/db/schema.ts`). Pick one with `$B select @<ref> <Town>`; `find label "Town" fill` doesn't choose an option. The link on `/subscriptions` reads "Change your Delivery Address" when an address is saved, "Set your Delivery Address" when none is.

## Expected result

URL ends `/subscriptions`. Under the heading "Your Subscriptions": "Delivered to 40 Main Street, Howick West, Howick, 3290. Change your Delivery Address", and the three seeded Subscriptions (eggs, espresso, lamb box) are still listed. Opening `/delivery-address` again shows "40 Main Street" in "Street address" and "Howick" in "Town".

Screenshots: `customer-delivery-address-before.png` (the form with 27 Dennis Shepstone Drive, Hilton), `customer-delivery-address.png`.

## How it fails

- A postal code that isn't 4 digits: "Enter the 4-digit postal code." under the field and the page stays on `/delivery-address`. Every field is `required`, so the browser stops an empty one before it is sent, with no message on the page; a request that reaches the server without one reads "Enter the street address.", "Enter the suburb." or "Choose your Town.".
- `wait --text "40 Main Street, ..."` times out on `/delivery-address`: the save was refused; read the field errors with `$B get text main`.
- A Customer with no Delivery Address (a new sign-up) sees "You haven't set a Delivery Address yet. Set your Delivery Address" on `/subscriptions`, and the form starts empty. Coming from a Product's Subscribe link (`/delivery-address?product=<id>`), it also says "Before you subscribe, tell us where to deliver." and saving goes on to `/products/<id>/subscribe`, not `/subscriptions`.
- Not signed in: `/delivery-address` redirects to `/sign-in`. Signed in as a Vendor or the Admin: it answers 403. It is for Customers only (`requireAccount(request, "customer")`).
- `click @$(ref 'link "Change your Delivery Address"')` reports "Done" but stays on `/subscriptions`: the seeded address is long enough that the link wraps onto two lines, and the centre of its box lands on the paragraph around it. `open $URL/delivery-address` instead, as above.
- `find role link --name` reports "Element not found": use the snapshot ref, or open the URL.
- No seed data: signing in as `customer@ship-it.test` fails. Run Doctor.
- Server down: `open` fails with a connection error.
