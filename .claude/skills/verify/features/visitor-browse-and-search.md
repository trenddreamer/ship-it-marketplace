# A visitor browses and searches

A visitor sees the approved Vendors, their Products and Prices on the home page, and searches for a Product. Source: `e2e/journey/1-visitors-and-accounts.ts` (the first two steps); `app/routes/home.tsx`.

## Starting state

A fresh seed. Not signed in (a new `agent-browser` session). Changes nothing, so it can run in any order. (After [admin-approve-vendor.md](./admin-approve-vendor.md), "Joburg Craft Bakery" shows too.)

## Route

`/`, then `/?q=BOEREWORS` and `/?q=honey` (the search form is a GET to `/` with `q`).

## Actions and selectors

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-visitor"
mkdir -p /tmp/evidence
$B set viewport 1280 1600
$B open $URL/
$B wait --text "Karoo Free-Range Farm"
$B get text main            # the three Vendors, their Products and Prices
$B screenshot --full /tmp/evidence/visitor-browse-and-search.png
# The search box is a searchbox named "Search" (its aria-label): use its snapshot ref.
$B fill @$(ref 'searchbox "Search"') BOEREWORS
$B press Enter
$B wait --fn "location.search.includes('q=BOEREWORS')"
$B get url; $B get text main
$B screenshot --full /tmp/evidence/visitor-browse-and-search-results.png
$B fill @$(ref 'searchbox "Search"') honey
$B press Enter
$B wait --text "No Vendors match your search."
$B screenshot --full /tmp/evidence/visitor-browse-and-search-none.png
```

## Expected result

- `/`: heading level 1 "Marketplace"; level 2 Vendor headings, in order, "Cape Town Coffee Roasters", "Durban Spice Co.", "Karoo Free-Range Farm". Coffee lists "House espresso blend (500 g)" at `210,00` and "Single-origin filter (250 g)" at `145,00`; Durban Spice Co. reads "No products yet"; Karoo lists "Beef boerewors" (`189,00`), "Free-range eggs (30)" (`150,00`) and "Karoo lamb box" (`525,00`). Each Product has a link "Subscribe to <Product name>". Nothing from the pending or rejected Vendors: no "Joburg Craft Bakery", "Sourdough loaf", "Garden Route Honey" or "Fynbos honey (500 g)".
- Searching `BOEREWORS`: the URL ends `/?q=BOEREWORS`, the box keeps `BOEREWORS`, and only "Karoo Free-Range Farm" shows, with all its Products ("Beef boerewors" at `189,00`). The search ignores case.
- Searching `honey`: "No Vendors match your search." (Garden Route Honey is rejected, so it is never found).

Screenshots: `visitor-browse-and-search.png`, `visitor-browse-and-search-results.png`, `visitor-browse-and-search-none.png`.

## How it fails

- No seed data: the home page reads "No Vendors yet." and `wait --text "Karoo Free-Range Farm"` times out. Run Doctor.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`.
- `ref` finds nothing (the `fill` reports a bad selector `@`): the snapshot was taken before the page loaded, or the page isn't the home page. `$B get url`, then try again.
- The search never runs (the `wait --fn` times out, the URL has no `?q=`): the Enter went elsewhere. Open `$URL/?q=BOEREWORS` directly, as the journey's other steps do.
- "Joburg Craft Bakery" or "Garden Route Honey" on the home page: the Admin approved it on this database, or the search shows unapproved Vendors (a bug).
