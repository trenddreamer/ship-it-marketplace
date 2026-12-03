# A Vendor sees the week ahead

A Vendor sees, for each of the seven days from today, how many of each Product are due. Source: `listVendorWeekAhead` in `app/modules/deliveries/lib/vendor-week-ahead.ts`; `app/components/week-ahead.tsx`; `app/routes/vendor.tsx`.

## Starting state

A fresh seed. Signed in as the Vendor `karoo@ship-it.test` / `vendor-password`. The seeded Customer subscribed today to the eggs (weekly) and the lamb box (monthly), so both are first due tomorrow. No job needs to run: the week ahead works later days out without creating Deliveries. The page always shows the real week: the job route's `?today=` doesn't reach it.

## Route

`/vendor`, region "The week ahead".

## Actions and selectors

```bash
source $RUN/env; sign_in vendor karoo@ship-it.test vendor-password
$B open $URL/vendor
$B wait --text "The week ahead"
$B get text 'section[aria-labelledby="week-ahead-heading"]'
$B scrollintoview '#week-ahead-heading'
$B screenshot --full /tmp/evidence/vendor-week-ahead.png
```

## Expected result

Seven days, each headed by its short date ("Thu 3 Dec"), today first with a "Today" chip. Tomorrow lists "Free-range eggs (30): 1" and "Karoo lamb box: 1"; every other day reads "Nothing due.". Signed in as `coffee@ship-it.test`, tomorrow lists only "House espresso blend (500 g): 1". As the rejected `honey@ship-it.test`, there is no "The week ahead" section.

Screenshot: `vendor-week-ahead.png`.

## How it fails

- Tomorrow reads "Nothing due.": the database wasn't seeded today (an old `$RUN`), so the first Deliveries fell due before today.
- No section at all for an approved Vendor: the build is from before this feature; run `npm run build` again.
