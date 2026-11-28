# A Vendor offers Collection Points, delivery, or both

The seeded Vendor Karoo Free-Range Farm is refused when it tries to stop delivering with no Collection Point, adds one, stops delivering, and is refused when it tries to remove its last Collection Point; a visitor then sees how it hands over on its card. Source: `e2e/journey/7-collection-points.ts`; `app/routes/vendor.tsx`, `app/components/vendor-handover.tsx`, `app/components/handover-summary.tsx`, `app/modules/vendors/lib/handover.ts`.

## Starting state

A fresh seed. Every seeded Vendor delivers and has no Collection Points: every card on `/` reads "Delivers", and none reads "Collect at".

## Route

`/vendor` as `karoo@ship-it.test`, section "How you hand over"; then `/` as a visitor.

## Actions and selectors

The day is a plain `<select id="day">`; the text fields are labelled "Collection Point name" and "Where Customers go".

```bash
source $RUN/env; sign_in karoo karoo@ship-it.test vendor-password
$B screenshot --full /tmp/evidence/vendor-collection-points-before.png
$B find role button click --name "Stop delivering" --exact
$B wait --text "You can't stop delivering"
$B find label "Collection Point name" fill "Howick farm gate"
$B find label "Where Customers go" fill "Karoo farm stall, 12 Main Road, Howick"
$B select "#day" "saturday"
$B find role button click --name "Add Collection Point" --exact
$B wait --text "Saturdays"
$B find role button click --name "Stop delivering" --exact
$B wait --text "You don't deliver."
$B find role button click --name "Remove Howick farm gate" --exact
$B wait --text "You can't remove your last"
$B screenshot --full /tmp/evidence/vendor-collection-points.png

V="agent-browser --session $SESSION_PREFIX-visitor"; $V set viewport 1280 1600; $V open $URL/
$V wait --text "Collect at"
$V screenshot --full /tmp/evidence/vendor-collection-points-customer.png
```

## Expected result

- The first "Stop delivering" shows the alert "You can't stop delivering while you have no Collection Point. …", and the page still reads "You deliver to Customers' doors."
- After adding: "Howick farm gate", "Karoo farm stall, 12 Main Road, Howick", "Saturdays" under "Collection Points", and the add form is empty again.
- After "Stop delivering": "You don't deliver." and a "Start delivering" button.
- "Remove Howick farm gate" shows the alert "You can't remove your last Collection Point while you don't deliver. …", and the Collection Point stays.
- On `/`, Karoo Free-Range Farm's card reads "Collect at 1 Collection Point" and "Howick farm gate, Karoo farm stall, 12 Main Road, Howick: Saturdays", and no longer "Delivers". The other cards still read "Delivers".

Screenshots: `vendor-collection-points-before.png`, `vendor-collection-points.png`, `vendor-collection-points-customer.png`.

## How it fails

- No "How you hand over" section: the build is older than this feature, or the Vendor is rejected (`honey@ship-it.test` sees only that it was rejected).
- "Stop delivering" goes through at once: the database isn't fresh, and the Vendor already has a Collection Point. Launch again with a new `$RUN`.
- A field error "Give the Collection Point a name." or "Say where Customers go to collect.": a field was blank or only spaces.
