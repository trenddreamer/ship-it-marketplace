# The Admin approves a Vendor

The Admin approves a pending Vendor, who then shows to Customers and is told in their Inbox. Source: `e2e/journey/2-vendors-and-products.ts`; `app/routes/admin.tsx`.

## Starting state

A fresh seed: one Vendor awaiting approval, "Joburg Craft Bakery" (`bakery@ship-it.test`, with the Product "Sourdough loaf"). Signed in as the Admin `admin@ship-it.test` / `admin-password`. (If [sign-up.md](./sign-up.md) ran first, "Cederberg Rooibos" is pending too.)

## Route

`/admin`.

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-admin"
$B open $URL/admin
$B snapshot -i -c        # region "Vendors awaiting approval": heading "Joburg Craft Bakery", buttons "Approve ..." and "Reject ..."
$B screenshot --full /tmp/evidence/admin-approve-vendor-before.png
$B find role button click --name "Approve Joburg Craft Bakery" --exact
# Wait for the button to go: "No Vendors are awaiting approval." shows only when it was the last one.
$B wait --fn "!document.querySelector('[aria-label=\"Approve Joburg Craft Bakery\"]')"
$B get text main | grep -A2 'Vendors awaiting approval'   # "No Vendors are awaiting approval." (a snapshot leaves that text out)
$B screenshot --full /tmp/evidence/admin-approve-vendor.png
$B open $URL/
$B wait --text "Sourdough loaf"
$B screenshot --full /tmp/evidence/admin-approve-vendor-home.png
```

The buttons are named "Approve <Vendor name>" and "Reject <Vendor name>" (their `aria-label`, in `app/routes/admin.tsx`).

## Expected result

On `/admin`, "Joburg Craft Bakery" leaves "Vendors awaiting approval", which reads "No Vendors are awaiting approval." (when it was the only one). The home page now has a "Joburg Craft Bakery" card with "Sourdough loaf"; before, neither appeared. Signed in as `bakery@ship-it.test`, `/vendor` reads "Approved: Customers can see your business and its Products." and the Inbox has "An Admin approved Joburg Craft Bakery."

Screenshots: `admin-approve-vendor-before.png`, `admin-approve-vendor.png`, `admin-approve-vendor-home.png`.

## How it fails

- Already approved on this database: no "Approve Joburg Craft Bakery" button, and `find` reports "Element not found". Launch again with a new `$RUN`.
- Not signed in as the Admin: `/admin` redirects to `/sign-in`, or answers 403 for a Vendor or Customer.
- No seed data: the region reads "No Vendors are awaiting approval." from the start. Run Doctor.
- Server down: `open` fails with a connection error.
