# Signing in

Each kind of Account signs in with its seeded credentials and lands on its own page. Source: `signIn` in `e2e/helpers.ts`; `e2e/journey/1-visitors-and-accounts.ts`.

## Starting state

A fresh seed. Not signed in (a new `agent-browser` session).

## Route

`/sign-in` (`app/routes/sign-in.tsx`).

## Actions and selectors

For each Account, in its own session (`$SESSION_PREFIX-admin`, `$SESSION_PREFIX-vendor`, `$SESSION_PREFIX-customer`):

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-admin"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill admin@ship-it.test
$B find label Password fill admin-password
$B find role button click --name "Sign in" --exact
$B wait 1000; $B get url; $B snapshot -i -c
$B screenshot --full /tmp/evidence/sign-in-admin.png
```

| Account  | Email                   | Password            |
| -------- | ----------------------- | ------------------- |
| Admin    | `admin@ship-it.test`    | `admin-password`    |
| Vendor   | `coffee@ship-it.test`   | `vendor-password`   |
| Customer | `customer@ship-it.test` | `customer-password` |

## Expected result

- Admin: URL ends `/admin`; heading level 1 "Admin"; header links "Admin" and "Inbox (1 unread)"; region "Vendors awaiting approval" lists "Joburg Craft Bakery".
- Vendor (`coffee@`): URL ends `/vendor`; heading level 1 "Cape Town Coffee Roasters"; text starting "Approved: Customers can see your business"; link "Add a Product".
- Customer: URL ends `/`; heading level 1 "Marketplace"; header links "Subscriptions", "Charges" and "Inbox".
- Signed in, every header has the button "Account menu" and no "Sign in" link.

Screenshots: `sign-in-admin.png`, `sign-in-vendor.png`, `sign-in-customer.png`.

## How it fails

- A wrong password: the URL stays `/sign-in` and an alert reads "Wrong email or password." (it never says which was wrong). Check the table above.
- No seed data: the same "Wrong email or password." for every Account except the Admin, which the Marketplace creates from configuration when it starts (`ensureFirstAdmin`). Run Doctor.
- Clicked the header link "Sign in" instead of the form's button: the page reloads, still on `/sign-in`, with the fields empty. Use `find role button ... --exact`.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`, then Launch again.
