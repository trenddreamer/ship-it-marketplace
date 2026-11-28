# The Admin rejects a Vendor

The Admin rejects a pending Vendor, who stays hidden from Customers; a rejected Vendor who signs in sees only that they were rejected. Source: `e2e/journey/2-vendors-and-products.ts` ("the Admin approves ... and rejects another" and "a rejected Vendor signs in"); `app/routes/admin.tsx`, `app/routes/vendor.tsx`.

## Starting state

A fresh seed: "Joburg Craft Bakery" (`bakery@ship-it.test`, Product "Sourdough loaf") awaits approval, and "Garden Route Honey" (`honey@ship-it.test`, Product "Fynbos honey (500 g)") is rejected already. New sessions, one per Account (`$SESSION_PREFIX-reject-admin`, `-reject-bakery`, `-reject-honey`); the commands sign each in: the Admin `admin@ship-it.test` / `admin-password`, the Vendors with `vendor-password`. Don't run it after [admin-approve-vendor.md](./admin-approve-vendor.md) on the same database: that approves the Bakery, and a decided Vendor can't be rejected.

## Route

`/admin`, then `/vendor` and `/inbox` as the rejected Vendor.

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-reject-admin"
mkdir -p /tmp/evidence
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill admin@ship-it.test
$B find label Password fill admin-password
$B find role button click --name "Sign in" --exact
$B wait --fn "location.pathname === '/admin'"
$B snapshot -i -c | grep -E "Joburg|Reject|Approve"   # heading "Joburg Craft Bakery", buttons "Approve ..." and "Reject ..."
$B screenshot --full /tmp/evidence/admin-reject-vendor-before.png
$B find role button click --name "Reject Joburg Craft Bakery" --exact
$B wait --text "No Vendors are awaiting approval."
$B screenshot --full /tmp/evidence/admin-reject-vendor.png

# The Vendor just rejected:
B="agent-browser --session $SESSION_PREFIX-reject-bakery"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill bakery@ship-it.test
$B find label Password fill vendor-password
$B find role button click --name "Sign in" --exact
$B wait --text "Rejected: an Admin turned your business down"
$B get url; $B get text main; $B snapshot -i -c
$B screenshot --full /tmp/evidence/admin-reject-vendor-rejected.png
$B open $URL/vendor/products/new; $B get text body    # refused (403)
$B open $URL/inbox; $B get text main

# The Vendor the seed rejected:
B="agent-browser --session $SESSION_PREFIX-reject-honey"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill honey@ship-it.test
$B find label Password fill vendor-password
$B find role button click --name "Sign in" --exact
$B wait --text "Rejected: an Admin turned your business down"
$B get text main
$B screenshot --full /tmp/evidence/admin-reject-vendor-honey.png
$B open $URL/; $B get text main | grep -cE "Joburg Craft Bakery|Sourdough loaf|Garden Route Honey|Fynbos honey"   # 0
```

The buttons are named "Approve <Vendor name>" and "Reject <Vendor name>" (their `aria-label`, in `app/routes/admin.tsx`).

## Expected result

- `/admin`: "Joburg Craft Bakery" leaves "Vendors awaiting approval", which reads "No Vendors are awaiting approval." (when it was the only one).
- Signed in as `bakery@ship-it.test`: the URL ends `/vendor`; heading level 1 "Joburg Craft Bakery" and only the text "Rejected: an Admin turned your business down, so Customers can't see it, and it can't apply again." No description, no "Sourdough loaf", no link "Add a Product". The header reads "Inbox (1 unread)".
- `/vendor/products/new` answers 403 and shows "An Admin rejected your business, so it can't sell on the Marketplace." (from `requireActingVendor`, `app/modules/accounts/lib/sessions.ts`).
- `/inbox`: the first item reads "An Admin rejected Joburg Craft Bakery. Customers can't see it, and it can't apply again."
- Signed in as `honey@ship-it.test`: heading level 1 "Garden Route Honey" and the same "Rejected: ..." text, nothing else.
- The home page shows none of "Joburg Craft Bakery", "Sourdough loaf", "Garden Route Honey", "Fynbos honey (500 g)" (the `grep -c` prints `0`).

Screenshots: `admin-reject-vendor-before.png`, `admin-reject-vendor.png`, `admin-reject-vendor-rejected.png`, `admin-reject-vendor-honey.png`.

## How it fails

- Already decided on this database: no "Reject Joburg Craft Bakery" button, and `find` reports "Element not found". Launch again with a new `$RUN`.
- The session was already signed in: `/sign-in` redirects to that Account's landing page, and `find label Email` reports "Element not found". Use a new session name, or sign out first ([sign-out.md](./sign-out.md)).
- No seed data: the region reads "No Vendors are awaiting approval." from the start, and `bakery@` / `honey@` get "Wrong email or password.". Run Doctor.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`.
- `wait --text "Rejected: ..."` times out as the Bakery: the reject didn't land (the page reads "Pending: an Admin hasn't approved your business yet ..."). Check the Admin step's screenshot.
- The rejected Vendor sees "Your Products" or "Add a Product": the Vendor page isn't hiding a rejected Vendor's business (a bug in `app/routes/vendor.tsx` or `vendorMayAct`).
