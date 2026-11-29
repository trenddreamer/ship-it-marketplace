# Giving Feedback

A signed-in Customer gives Feedback about the page they're on and is thanked, without leaving it; a visitor has no Feedback button. Source: `e2e/journey/5-feedback.ts`; the `Feedback` dialog in `app/routes/layout.tsx`; `app/routes/feedback.ts`.

## Starting state

A fresh seed. Signed in as `customer@ship-it.test` / `customer-password` in session `$SESSION_PREFIX-feedback`; the first commands sign in. (The journey uses the Customer it signed up; any signed-in Account has the button.) Launch unsets `FEEDBACK_APP_*`, so Feedback is only logged to `$RUN/server.log`: no GitHub issue opens.

## Route

`/subscriptions`; the dialog posts to `/feedback` with a fetcher, so the URL doesn't change.

## Actions and selectors

```bash
source $RUN/env; sign_in feedback customer@ship-it.test customer-password
$B click @$(ref 'link "Subscriptions"')
$B wait --fn "location.pathname === '/subscriptions'"
$B find role button click --name "Feedback" --exact
$B find label "What's wrong, or what could be better?" fill "The Subscriptions page could show the next Delivery's date."
$B screenshot --full /tmp/evidence/feedback-before.png
$B find role button click --name "Send Feedback" --exact
$B wait --text "Thanks, we're looking at it."
$B get url                                  # still /subscriptions
$B screenshot --full /tmp/evidence/feedback.png
$B press Escape
$B wait --fn "!document.querySelector('dialog').open"
grep -A10 "Feedback (not sent" $RUN/server.log

# Signed out, there is no Feedback button:
$B find role button click --name "Account menu" --exact
$B find role button click --name "Sign out" --exact
$B wait --fn "!document.querySelector('[aria-label=\"Account menu\"]')"
$B snapshot -i -c | grep -c 'button "Feedback"'   # 0
$B screenshot --full /tmp/evidence/feedback-visitor.png
```

## Expected result

- The "Feedback" button sits in the bottom-right corner; it opens a dialog headed "Feedback" with a "Close" button, a text box labelled "What's wrong, or what could be better?" and the button "Send Feedback".
- After sending, the dialog's status reads "Thanks, we're looking at it." (no "See the issue" link: nothing was filed), and the URL still ends `/subscriptions`. Esc closes the dialog.
- `$RUN/server.log` has the logged issue instead of a real one, then the post:

  ```
  Feedback (not sent, no tracker configured)
  Title: Feedback: The Subscriptions page could show the next Delivery's date.
  Labels: agent:explore, feedback, repo:marketplace

  The Subscriptions page could show the next Delivery's date.

  ---
  Page: /subscriptions
  Sent by: a Customer
  Commit: <short sha> ...
  POST /feedback.data 200 - - ...
  ```

  The issue never names the Account: only "a Customer". The `feedback` table gets one row (`sqlite3 $DATABASE_PATH "select count(*) from feedback"`).

- Signed out, the page has no "Feedback" button (the `grep -c` prints `0`).

Screenshots: `feedback-before.png`, `feedback.png`, `feedback-visitor.png`.

## How it fails

- No seed data: sign-in stays on `/sign-in` with "Wrong email or password.". Run Doctor.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`.
- `wait --text "Thanks, we're looking at it."` times out: read the dialog. "Write your Feedback in the box." means the text didn't reach the form (the `fill` missed); "Couldn't send your feedback. Try again in a moment." means the Tracker threw: check `$RUN/server.log`.
- The log has no "Feedback (not sent ..." but a GitHub issue URL shows ("See the issue"): the `FEEDBACK_APP_*` variables were set when the server started, and a real issue opened in the Home repo. Launch again from a shell where Launch's `unset` ran, and tell whoever asked.
- "Feedback" reports "Element not found": not signed in (visitors have no button), or the server runs in demo mode (below).

## In demo mode

With `DEMO_MODE=true` the demo takes no Feedback (`feedbackOff` in `app/modules/demo`). Launch with `DEMO_MODE=true` and an `ADMIN_PASSWORD` other than the default, both for `db:seed` and the server (otherwise every page answers 503). Then no Account, Customer, Vendor or Admin, sees a "Feedback" button, and a post is refused:

```bash
source $RUN/env; sign_in customer customer@ship-it.test customer-password
$B snapshot -i -c | grep -c 'button "Feedback"'   # 0
C=$($B cookies | grep -o '__session=[^ ]*' | head -1)
curl -s -i -X POST -H "Cookie: $C" -d "text=Ten or more characters." -d "page=/" $URL/feedback
sqlite3 $DATABASE_PATH "select count(*) from feedback"   # 0
```

The post answers `HTTP/1.1 403 Forbidden` with the plain-text body `Feedback is off in this demo.`, the `feedback` table stays empty, and `$RUN/server.log` has no "Feedback (not sent".
