# Reading the Inbox

An Account opens its Inbox from the header; its Notifications show, and are read once opened, so the unread count goes. Source: `e2e/journey/1-visitors-and-accounts.ts` ("the Admin finds the Vendor sign-up in their Inbox, and it is read once opened"); `app/routes/inbox.tsx`; the Inbox link in `app/routes/layout.tsx` and `app/modules/navigation`.

## Starting state

A fresh seed: the Admin's Inbox holds one unread Notification, "Joburg Craft Bakery signed up as a Vendor and is awaiting approval."; the Customer's is empty. Opening the Inbox marks it read for good: on a used database the Admin's header may already read plain "Inbox".

## Route

`/inbox` (the header link "Inbox", or "Inbox (<n> unread)").

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-inbox-admin"
mkdir -p /tmp/evidence
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill admin@ship-it.test
$B find label Password fill admin-password
$B find role button click --name "Sign in" --exact
$B wait --fn "location.pathname === '/admin'"
$B snapshot -i -c | grep Inbox            # link "Inbox (1 unread)"
$B click @$(ref 'link "Inbox')
$B wait --text "awaiting approval"
$B get url; $B get text main
$B snapshot -i -c | grep Inbox            # link "Inbox"
$B screenshot --full /tmp/evidence/inbox.png
$B click @$(ref 'link "Marketplace"')
$B wait --fn "location.pathname === '/'"
$B snapshot -i -c | grep Inbox            # still "Inbox"
$B open $URL/inbox; $B get text main      # the same Notification, no "New"
$B screenshot --full /tmp/evidence/inbox-read.png

# An Account with no Notifications:
B="agent-browser --session $SESSION_PREFIX-inbox-customer"
$B set viewport 1280 1600
$B open $URL/sign-in
$B find label Email fill customer@ship-it.test
$B find label Password fill customer-password
$B find role button click --name "Sign in" --exact
$B wait --fn "location.pathname === '/'"
$B click @$(ref 'link "Inbox')
$B wait --text "No Notifications yet."
$B screenshot --full /tmp/evidence/inbox-customer.png
```

The Inbox link is icon-only: its accessible name (`aria-label`) is "Inbox", or "Inbox (<n> unread)" with a badge showing the count.

## Expected result

- Before: the Admin's header link is "Inbox (1 unread)" with a badge "1".
- First open: the URL ends `/inbox`; heading level 1 "Inbox"; one item, "Joburg Craft Bakery signed up as a Vendor and is awaiting approval.", in bold, marked "New", with its time in Johannesburg (e.g. `28 Nov 2026, 18:31`). The header link is now plain "Inbox", no badge.
- Back on the Marketplace, the link stays "Inbox"; opening the Inbox again shows the item without "New" or bold.
- The Customer's Inbox reads "No Notifications yet."

Screenshots: `inbox.png`, `inbox-read.png`, `inbox-customer.png`.

## How it fails

- No seed data: the Admin's Inbox reads "No Notifications yet." (the Marketplace makes the Admin, but nothing has signed up), and the Customer can't sign in. Run Doctor.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`.
- `wait --text "awaiting approval"` times out: the click missed (the `ref` matched nothing, so the URL isn't `/inbox`), or the Notification isn't there. `$B get url`, then `$B get text main`.
- The header still reads "Inbox (1 unread)" on `/inbox` or after it: opening the Inbox didn't mark it read (a bug in `openInbox` or the layout's count).
- Already opened on this database: the header reads "Inbox" from the start and nothing is "New". Launch again with a new `$RUN`.
