# Signing up

A visitor signs up as a Customer, or as a Vendor who stays pending until an Admin approves them. Source: `e2e/journey/1-visitors-and-accounts.ts` and `3-subscribing.ts`; `app/routes/sign-up.tsx`, `app/routes/sign-up-vendor.tsx`.

## Starting state

A fresh seed. Not signed in. An email no Account has yet (the journey's: `naledi@example.test` for a Customer, `lindiwe@rooibos.test` for a Vendor).

## Route

`/sign-up` (Customer) and `/sign-up/vendor` (Vendor).

## Actions and selectors

Vendor:

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-signup"
$B set viewport 1280 1600
$B open $URL/sign-up/vendor
$B find label Email fill lindiwe@rooibos.test
$B find label Password fill rooibos-password
$B find label "Business name" fill "Cederberg Rooibos"
$B find label Description fill "Organic rooibos from Clanwilliam."
$B find role button click --name "Sign up" --exact
$B wait --text "Pending"; $B get url
$B screenshot --full /tmp/evidence/sign-up-vendor.png
```

Customer: `open $URL/sign-up`, fill labels "Email" and "Password", click button "Sign up".

## Expected result

- Vendor: URL ends `/vendor`; heading level 1 "Cederberg Rooibos"; text "Pending: an Admin hasn't approved your business yet, so Customers can't see it." `/admin` answers 403. The Admin's Inbox gains "Cederberg Rooibos signed up as a Vendor and is awaiting approval."
- Customer: URL ends `/`; heading level 1 "Marketplace"; the Inbox says "No Notifications yet."

Screenshot: `sign-up-vendor.png` (or `sign-up-customer.png`).

## How it fails

- The email already has an Account (signing up twice on one database): the page stays on the form with "That email already has an Account." Use a new email, or a new `$RUN`.
- A password under 8 characters: "Use at least 8 characters." under the field, and the page stays. An empty business name or description: "Enter your business name." or "Describe your business."
- Server down: `open` fails with a connection error. Check `$RUN/server.log`.
