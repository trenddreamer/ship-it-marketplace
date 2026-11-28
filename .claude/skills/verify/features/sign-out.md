# Signing out

A signed-in Account signs out from the account menu at the end of the header, and is a visitor again. Source: `signOut` in `e2e/helpers.ts`; `e2e/journey/1-visitors-and-accounts.ts` ("the seeded Admin signs in, reaches the Admin page and signs out"); `app/components/account-menu.tsx`, `app/routes/sign-out.tsx`.

## Starting state

A fresh seed (any seeded Account works; this uses the Customer). Signed in as `customer@ship-it.test` / `customer-password` in session `$SESSION_PREFIX-signout`; the first commands sign in.

## Route

`/`; the menu's "Sign out" posts to `/sign-out`, which ends the session and redirects to `/`.

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-signout"
mkdir -p /tmp/evidence
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill customer@ship-it.test
$B find label Password fill customer-password
$B find role button click --name "Sign in" --exact
$B wait --fn "location.pathname === '/'"
$B find role button click --name "Account menu" --exact
$B wait --text "customer@ship-it.test"     # the open menu: email, "Customer", button "Sign out"
$B screenshot --full /tmp/evidence/sign-out-before.png
$B find role button click --name "Sign out" --exact
$B wait --fn "!document.querySelector('[aria-label=\"Account menu\"]')"
$B get url; $B snapshot -i -c
$B screenshot --full /tmp/evidence/sign-out.png
$B open $URL/subscriptions; $B get url     # a signed-in page now sends you to /sign-in
```

The menu button's accessible name is "Account menu" (its `aria-label`); "Sign out" is hidden until it is open.

## Expected result

Before: the header has links "Subscriptions", "Charges", "Inbox" and the button "Account menu"; the open menu shows `customer@ship-it.test`, "Customer" and the button "Sign out". After: the URL is `/`, the header has links "Sign in" and "Sign up" and no "Account menu", and the "Feedback" button is gone. Opening `/subscriptions` then lands on `/sign-in`.

Screenshots: `sign-out-before.png`, `sign-out.png`.

## How it fails

- Not signed in to start with: `find role button ... "Account menu"` reports "Element not found". Check the sign-in commands (`$B get url` still `/sign-in` means a wrong password).
- No seed data: sign-in stays on `/sign-in` with "Wrong email or password.". Run Doctor.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`.
- "Sign out" reports "Element not found": the menu is closed (a second click on "Account menu" toggles it shut). Click "Account menu" once and check `wait --text` saw the email.
- The `wait --fn` times out with "Account menu" still there: signing out didn't end the session. Read `$RUN/server.log` for `POST /sign-out`.
