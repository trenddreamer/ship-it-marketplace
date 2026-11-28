# A Vendor adds a Product

An approved Vendor adds a Product with a Price and Delivery Schedules; it shows on their Vendor page and to Customers. Source: `addProduct` in `e2e/helpers.ts`; `e2e/journey/2-vendors-and-products.ts`; `app/routes/vendor-products-new.tsx`.

## Starting state

A fresh seed. Signed in as the approved Vendor `coffee@ship-it.test` / `vendor-password` (Cape Town Coffee Roasters, selling espresso and filter). A pending Vendor can add Products too, which Customers don't see until an Admin approves the Vendor (as the journey's pending Vendor does); a rejected Vendor can't.

## Route

`/vendor`, then `/vendor/products/new`.

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $S-vendor"
ref() { $B snapshot -i | grep -F "$1" | head -1 | grep -o 'ref=e[0-9]*' | cut -d= -f2; }
$B open $URL/vendor
$B click @$(ref 'link "Add a Product"')            # or: $B open $URL/vendor/products/new
$B wait --text "Price per Delivery (R)"
$B find label Name fill "Cold brew concentrate (1 l)" --exact
$B find label Description fill "Steeped for 18 hours, ready to dilute." --exact
$B find label "Price per Delivery (R)" fill "95,50"
$B find label Weekly check --exact
$B find label Monthly check --exact
$B find role button click --name "Add Product" --exact
$B wait --text "Cold brew concentrate (1 l)"; $B get url
$B screenshot --full /tmp/evidence/vendor-add-product.png
```

Checkboxes: "Weekly", "Every two weeks", "Monthly". The Price accepts `95,50` or `95.50`.

## Expected result

URL back at `/vendor`. Under "Your Products", "Cold brew concentrate (1 l)" with "R 95,50", "Delivered: Weekly, Monthly" and "No active Subscriptions". Signed out, the home page's "Cape Town Coffee Roasters" card lists it too.

Screenshot: `vendor-add-product.png`.

## How it fails

- No Delivery Schedule ticked: the form stays, with "Pick at least one Delivery Schedule." (`find role checkbox --name` doesn't work in agent-browser; use `find label ... check --exact`.)
- A negative or non-numeric Price: "Enter the Price in rand ..." and the form stays.
- `find label Name` without `--exact` can match more than the Name field; keep `--exact`.
- Signed in as a rejected Vendor (`honey@ship-it.test`): no "Add a Product" link, and `/vendor/products/new` answers 403 (`requireActingVendor` in `app/accounts.server.ts`). A pending Vendor gets the form, but the new Product stays off the home page.
- No seed data: signing in fails with "Wrong email or password." Run Doctor.
- Server down: `open` fails with a connection error.
