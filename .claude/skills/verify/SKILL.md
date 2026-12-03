---
name: verify
description: Run the Marketplace on a fresh, seeded database, use a feature in a real browser with agent-browser, and save screenshots as evidence that it works. Use when a change shows in the UI, when asked to verify or screenshot a feature, or before writing a PR's Evidence section.
---

# Verify a Marketplace feature in a real browser

Five steps: **Launch** and **Doctor** once; then, for each feature you verify, **Drive** and **Evidence** by its file in [features/](./features/), which holds the steps and the screenshots to take; **Cleanup** last.

Every command and selector here comes from the repo: `package.json`, `e2e/run.ts`, `playwright.config.ts`, `app/db/demo-seed.ts`, `e2e/helpers.ts` and the journey (`e2e/journey.test.ts`, steps in `e2e/journey/`). When they disagree with this skill, they win: fix the skill.

Each Bash call starts a fresh shell, so Launch writes everything later steps need to `$RUN/env`. Start every later command with `source <the RUN path Launch printed>/env`.

## Launch

From the repo root. The server is the production build, as in the journey: no dev-mode reload, and the job route still takes `?today=` because of `ACCEPT_JOB_TODAY=true` (`app/config.server.ts`). No other environment variable is needed: every setting has a local default.

```bash
npm ci                                   # skip if node_modules is already installed from this lockfile
RUN=$(mktemp -d /tmp/verify-XXXXXX)      # this run's database, logs and state
mkdir -p /tmp/evidence                   # the screenshots (Evidence)
PORT=$(node -e 'const s=require("net").createServer();s.listen(0,()=>{console.log(s.address().port);s.close()})')
# As e2e/run.ts does: never Turso, and Feedback only logged (all three FEEDBACK_APP_* set opens real GitHub issues).
unset TURSO_DATABASE_URL TURSO_AUTH_TOKEN FEEDBACK_APP_ID FEEDBACK_APP_PRIVATE_KEY FEEDBACK_APP_INSTALLATION_ID
export DATABASE_PATH=$RUN/marketplace.db
npm run db:migrate && npm run db:seed    # prints "Seeded $RUN/marketplace.db."
npm run build                            # relaunching on this same commit: skip, the build doesn't depend on the database
# setsid: the server gets its own process group, whose id its shell writes to $RUN/server.pgid.
PORT=$PORT HOST=127.0.0.1 ACCEPT_JOB_TODAY=true \
  setsid sh -c 'echo $$ > "$0"; exec npm run start' $RUN/server.pgid > $RUN/server.log 2>&1 < /dev/null &
# Ready is our server's own log line, not just a 200: another process can take the port between the pick and the bind.
for i in $(seq 60); do grep -qF "[react-router-serve] http://localhost:$PORT " $RUN/server.log && break; grep -q EADDRINUSE $RUN/server.log && break; sleep 1; done
cat > $RUN/env <<EOF
RUN=$RUN
PORT=$PORT
URL=http://127.0.0.1:$PORT
DATABASE_PATH=$DATABASE_PATH
SERVER_PGID=$(cat $RUN/server.pgid)
SESSION_PREFIX=$(basename $RUN)          # verify-XXXXXX: every agent-browser session this run opens starts with it
EOF
cat >> $RUN/env <<'EOF'
# ref 'link "Add a Product"': the snapshot ref of the first element whose line has that text, in session $B.
ref() { $B snapshot -i | grep -F "$1" | head -1 | grep -o 'ref=e[0-9]*' | cut -d= -f2; }
# in_item "<heading>" '<snapshot text>': the same, but only between that heading and the next one,
# for controls that repeat under every item (each Subscription's "Cancel Subscription").
in_item() { $B snapshot -i | awk -v h="heading \"$1\"" 'index($0, h) { f = 1; next } /heading "/ { f = 0 } f' | grep -F "$2" | head -1 | grep -o 'ref=e[0-9]*' | cut -d= -f2; }
# sign_in <who> <email> <password>: sets B to this run's session "<who>", signs it in as signIn in
# e2e/helpers.ts does, and prints the URL it lands on. A session already signed in is left as it is:
# /sign-in sends it straight on.
sign_in() {
  B="agent-browser --session $SESSION_PREFIX-$1"
  $B set viewport 1280 1600 > /dev/null
  $B open "$URL/sign-in" > /dev/null
  if [ "$($B get url)" = "$URL/sign-in" ]; then
    $B find label Email fill "$2" > /dev/null
    $B find label Password fill "$3" > /dev/null
    $B find role button click --name "Sign in" --exact > /dev/null
    $B wait --fn "location.pathname !== '/sign-in'" > /dev/null || echo "still on /sign-in: wrong email or password?" >&2
  fi
  $B get url
}
EOF
echo "RUN=$RUN"; grep -E 'react-router-serve|EADDRINUSE' $RUN/server.log; curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:$PORT/
```

**Ready** when `$RUN/server.log` has the line `[react-router-serve] http://localhost:<PORT> (http://127.0.0.1:<PORT>)` and `curl http://127.0.0.1:$PORT/` answers `200`. A 200 alone proves nothing: it may be another process on the port. The `... is not set: using the local default` warnings in the log are expected.

`setsid` puts the server (npm, its shell and node) in its own process group, so Cleanup can stop exactly that group. Don't use `$!` for it: `setsid` may fork, and then `$!` is a process that has already exited. For the same reason the shell may print `[1]+ Done ... setsid sh -c ...` straight away: that is the fork exiting, not the server. Trust the Ready check.

## Doctor

Check the server answering on `$PORT` is this run's, on this run's database, before trusting any screenshot:

```bash
source $RUN/env
LISTENER=$(ss -ltnpH "sport = :$PORT" | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2)
echo "$(ps -o pgid= -p $LISTENER | tr -d ' ') $SERVER_PGID"   # the same number twice: our process group
tr '\0' '\n' < /proc/$LISTENER/environ | grep -E '^(DATABASE_PATH|PORT)='   # this run's path and port
sqlite3 $DATABASE_PATH "select email from accounts order by id"   # the seeded Accounts
```

Healthy: the two numbers match, `DATABASE_PATH` is `$RUN/marketplace.db`, and the query lists seven Accounts: `customer@ship-it.test`, four `@ship-it.test` Vendors, `admin@ship-it.test`, then `bakery@ship-it.test` (the seed creates the Admin before the pending Vendor). Without `sqlite3`, signing in as `customer@ship-it.test` (Drive) checks the seed instead.

An unusable environment looks like:

- `npm run db:seed` throws `... already has rows in ...`: the database isn't fresh. Make a new `$RUN`; never `db:reset` a path you didn't create.
- The server log has `EADDRINUSE`, or the listener's process group isn't ours: something else owns the port. Pick another port and start again.
- No `[react-router-serve]` line within a minute: read `$RUN/server.log`. A missing `build/` means `npm run build` didn't run or failed.
- The home page has no Vendor headings (`Cape Town Coffee Roasters`, `Durban Spice Co.`, `Karoo Free-Range Farm`): the seed didn't run against this `DATABASE_PATH`.
- `agent-browser` fails to launch Chrome: run `agent-browser doctor`, or `agent-browser install`.

## Drive

Use one `agent-browser` session per Account, named `$SESSION_PREFIX-<who>` (`-admin`, `-vendor`, `-customer`, or one per feature and Account, like `-reject-honey`), so cookies never mix and Cleanup closes only yours. Never sign a session in as a second Account: `/sign-in` sends a signed-in session straight on, so it stays the first.

**Sign in** with `sign_in`, from `$RUN/env`. It sets `$B` to the session, with a tall 1280x1600 viewport, and prints the landing URL:

```bash
source $RUN/env; sign_in admin admin@ship-it.test admin-password    # http://127.0.0.1:<PORT>/admin
```

[sign-in.md](./features/sign-in.md) spells out the same steps, as the feature it verifies.

The seeded Accounts (`app/db/demo-seed.ts`, `e2e/helpers.ts`):

| Account  | Email                   | Password            | Lands on  | State in the seed                                              |
| -------- | ----------------------- | ------------------- | --------- | -------------------------------------------------------------- |
| Admin    | `admin@ship-it.test`    | `admin-password`    | `/admin`  | One Vendor awaiting approval: Joburg Craft Bakery              |
| Customer | `customer@ship-it.test` | `customer-password` | `/`       | Delivery Address; Subscriptions to eggs, lamb box and espresso |
| Vendor   | `coffee@ship-it.test`   | `vendor-password`   | `/vendor` | Approved, Cape Town Coffee Roasters: espresso and filter       |
| Vendor   | `karoo@ship-it.test`    | `vendor-password`   | `/vendor` | Approved, Karoo Free-Range Farm: eggs, lamb box, boerewors     |
| Vendor   | `spice@ship-it.test`    | `vendor-password`   | `/vendor` | Approved, Durban Spice Co.: no Products                        |
| Vendor   | `bakery@ship-it.test`   | `vendor-password`   | `/vendor` | Pending, Joburg Craft Bakery                                   |
| Vendor   | `honey@ship-it.test`    | `vendor-password`   | `/vendor` | Rejected, Garden Route Honey                                   |

What works with `agent-browser` 0.27, and what doesn't:

- **Buttons**: `find role button click --name "<accessible name>" --exact`. Without `--exact`, "Subscribe" also matches "Subscribe to ...".
- **Text fields, checkboxes and radios**: `find label "<label>" fill <text>` / `find label "<label>" check --exact`. `find role checkbox ... --name` reports "Element not found".
- **Links and the search box**: `find role link --name ...` and `find role searchbox --name ...` report "Element not found". Use a snapshot ref instead, with the `ref` function `$RUN/env` defines:

  ```bash
  $B click @$(ref 'link "Subscribe to Beef boerewors"')
  ```

  Refs change after every navigation: take a new snapshot each time. Or `open` the URL directly, as the journey does (`/?q=chai`). To type in the search box: `$B fill @$(ref 'searchbox "Search"') chai; $B press Enter`. Match a name that changes with state by its start: `ref 'link "Inbox'` finds "Inbox" and "Inbox (1 unread)".

- **The same control under every item** (each Subscription's "Switch schedule" and "Cancel Subscription"): `find role button` and `ref` take the first on the page. Use `in_item "<the item's heading>" 'button "Cancel Subscription"'`.

- **Below the fold**: a `click` on an element outside the viewport can report "Done" and do nothing. Keep the 1280x1600 viewport, or `scrollintoview` first, and check the result.
- **A link that wraps onto two lines**: `click @ref` clicks the centre of its box, which can land on the text around it, so it reports "Done" and goes nowhere. Check `get url` after a click; when a link wraps, `open` its URL instead.
- **A choice from a list** (the Delivery Address's "Town"): `$B select @$(ref 'combobox "Town"') Howick`.
- `/sign-in` has a header link and a form button both named "Sign in": click the button, as above.
- Prices read as DESIGN.md §8 says: `R210`, `R65.50`, no space after R and no decimals when whole. Thousands are grouped with a non-breaking space (`R1 500`), so match on the Product name or on a price under R1 000, never a whole string with a thousands group.
- Wait for the expected result, not a fixed time: `$B wait --text "<expected text>"` fails after 30 s if it never appears.
- See what's on the page: `$B snapshot -i -c` (interactive elements with refs; it leaves out plain text), `$B get text main`, `$B get url`.

Approving, subscribing and marking handed over change the database. Each feature file assumes a fresh seed; on a used database, check its starting state first, or run Cleanup and launch again with a new `$RUN`.

## Evidence

- Screenshots go in `/tmp/evidence/` as PNGs: `mkdir -p /tmp/evidence`, then `$B screenshot --full /tmp/evidence/<name>.png`.
- Name them `<feature>.png` after the feature file, for the expected result (e.g. `vendor-mark-handed-over.png`), and `<feature>-before.png` for the state before the action when that shows the change. When whoever asked for the evidence names the files (`after.png`, say), use their names instead.
- Take the screenshot after `wait --text` has seen the expected result, so the picture shows it.
- Look at each screenshot (open the PNG) before citing it: a sign-in page or an empty list is not evidence.
- Keep, in the PR's Evidence section or your report: the Doctor output, the `curl` status and body of any job you ran, and the `get url` / `get text` lines that show the expected result. Reference each screenshot by its absolute path, e.g. `![after](/tmp/evidence/vendor-mark-handed-over.png)`.
- Keep `$RUN/server.log` until you're done; quote from it when something fails.

## Cleanup

Stop only what this run started:

```bash
source $RUN/env
# every session whose name starts with this run's prefix, whatever the feature files named them
for s in $(agent-browser session list | grep -o "$SESSION_PREFIX-[^ ]*"); do agent-browser --session $s close; done
kill -- -$SERVER_PGID                                  # the server's process group, nothing else
sleep 1; ss -ltnH "sport = :$PORT" | wc -l            # 0: nothing listens on the port any more
rm -rf $RUN
```

Never `agent-browser close --all`, `pkill node` or `kill` by port: other runs and worktrees may be using them. Leave `/tmp/evidence/` in place; the workflow uploads it.

## Features

One file per feature, each with its starting state, route, actions, selectors, expected result and how it fails:

Visitors and Accounts:

- [visitor-browse-and-search.md](./features/visitor-browse-and-search.md): a visitor sees the approved Vendors and searches their Products.
- [sign-up.md](./features/sign-up.md): a visitor signs up as a Customer or a Vendor.
- [sign-in.md](./features/sign-in.md): each kind of Account signs in.
- [sign-out.md](./features/sign-out.md): a signed-in Account signs out from the account menu.
- [inbox.md](./features/inbox.md): an Account reads its Inbox, and its Notifications are read once opened.
- [feedback.md](./features/feedback.md): a signed-in Customer gives Feedback; a visitor has no button.
- [theme-and-account-menu.md](./features/theme-and-account-menu.md): pinning Light or Dark, and the account menu from the keyboard.

The Admin:

- [admin-approve-vendor.md](./features/admin-approve-vendor.md): the Admin approves a pending Vendor.
- [admin-reject-vendor.md](./features/admin-reject-vendor.md): the Admin rejects a pending Vendor, who then sees only that.

Vendors:

- [vendor-add-product.md](./features/vendor-add-product.md): an approved Vendor adds a Product.
- [vendor-change-price.md](./features/vendor-change-price.md): a Vendor changes a Price, after the Notice Period.
- [vendor-delivery-schedules.md](./features/vendor-delivery-schedules.md): a Vendor offers a Product on another Delivery Schedule, and stops one.
- [vendor-stop-selling.md](./features/vendor-stop-selling.md): a Vendor stops selling a Product, which cancels its Subscriptions.
- [vendor-mark-handed-over.md](./features/vendor-mark-handed-over.md): a Vendor marks a due Delivery handed over.
- [vendor-week-ahead.md](./features/vendor-week-ahead.md): a Vendor sees how many of each Product are due on each of the next seven days.
- [vendor-collection-points.md](./features/vendor-collection-points.md): a Vendor adds and removes Collection Points and turns delivery off and on; Customers see how it hands over.

Customers:

- [customer-subscribe.md](./features/customer-subscribe.md): a Customer subscribes to a Product.
- [customer-delivery-address.md](./features/customer-delivery-address.md): a Customer sets or changes their Delivery Address.
- [customer-change-subscription.md](./features/customer-change-subscription.md): a Customer switches a Delivery Schedule and cancels a Subscription.
- [customer-charges.md](./features/customer-charges.md): a Customer sees a Charge once a Vendor hands it over.

A feature added after these: find its steps in `e2e/journey/` and write its file, in the same shape, before you rely on it.
