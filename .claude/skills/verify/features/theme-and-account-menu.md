# The theme and the account menu

A visitor pins Light or Dark from the header's theme icon, whatever the OS says, and it stays after a reload; the account menu closes on Esc and when focus leaves it. Source: `e2e/journey/6-theme.ts`; `app/components/theme-toggle.tsx`, `app/components/account-menu.tsx`.

## Starting state

A fresh seed (only the menu part needs it). A new `agent-browser` session, `$SESSION_PREFIX-theme`, so no theme cookie yet: the icon starts at "Match my device". The menu part signs in as `customer@ship-it.test` / `customer-password`.

## Route

`/` (the theme icon posts to `/theme`, which saves the choice in a cookie).

## Actions and selectors

`agent-browser set media light|dark` plays the OS setting; the page background (`app/modules/theme/theme.css`) is `rgb(255, 255, 255)` light and `rgb(17, 24, 39)` dark.

```bash
source $RUN/env; B="agent-browser --session $SESSION_PREFIX-theme"
mkdir -p /tmp/evidence
BG='getComputedStyle(document.body).backgroundColor'
$B set viewport 1280 1600
$B set media light
$B open $URL/
$B eval "$BG"                                    # rgb(255, 255, 255)
$B find role button click --name "Theme: Match my device. Switch to Light." --exact
$B wait --fn "!!document.querySelector('[aria-label^=\"Theme: Light.\"]')"
$B set media dark
$B eval "$BG"                                    # rgb(255, 255, 255): Light wins over the OS
$B find role button click --name "Theme: Light. Switch to Dark." --exact
$B wait --fn "!!document.querySelector('[aria-label^=\"Theme: Dark.\"]')"
$B set media light
$B eval "$BG"                                    # rgb(17, 24, 39): Dark wins over the OS
$B reload
$B wait --fn "!!document.querySelector('[aria-label^=\"Theme: Dark.\"]')"
$B eval "document.querySelector('meta[name=color-scheme]').content + ' ' + $BG"   # dark rgb(17, 24, 39)
$B screenshot --full /tmp/evidence/theme-and-account-menu.png
$B find role button click --name "Theme: Dark. Switch to Match my device." --exact
$B wait --fn "!!document.querySelector('[aria-label^=\"Theme: Match my device.\"]')"
$B eval "$BG"                                    # rgb(255, 255, 255): the OS again

# The account menu, from the keyboard:
$B open $URL/sign-in
$B find label Email fill customer@ship-it.test
$B find label Password fill customer-password
$B find role button click --name "Sign in" --exact
$B wait --fn "location.pathname === '/'"
$B find role button click --name "Account menu" --exact
$B wait --text "customer@ship-it.test"
$B screenshot --full /tmp/evidence/theme-and-account-menu-open.png
$B press Escape
$B wait --fn "document.querySelector('[aria-label=\"Account menu\"]').getAttribute('aria-expanded') === 'false'"
$B eval 'document.activeElement.getAttribute("aria-label")'   # "Account menu": focus went back to it
$B screenshot --full /tmp/evidence/theme-and-account-menu-closed.png
$B find role button click --name "Account menu" --exact
$B press Tab
$B eval 'document.activeElement.textContent.trim()'           # "Sign out"
$B press Tab
$B wait --fn "document.querySelector('[aria-label=\"Account menu\"]').getAttribute('aria-expanded') === 'false'"
$B snapshot -i -c | grep -c 'button "Sign out"'               # 0: hidden again
```

The theme button's accessible name is "Theme: <picked>. Switch to <next>." (its `aria-label`), cycling Match my device, Light, Dark.

## Expected result

- Light pinned: the page stays white (`rgb(255, 255, 255)`) with the OS on dark. Dark pinned: the page stays `rgb(17, 24, 39)` with the OS on light.
- After a reload, the server renders Dark from the cookie: `<meta name="color-scheme" content="dark">`, the background is `rgb(17, 24, 39)`, and the button reads "Theme: Dark. Switch to Match my device." (a moon icon). Back on Match my device, the page follows the OS again.
- The account menu opens showing `customer@ship-it.test`; Esc closes it (`aria-expanded="false"`) and focus returns to "Account menu". Opened again, Tab moves to "Sign out", and the next Tab closes it and hides "Sign out".

Screenshots: `theme-and-account-menu.png` (the page dark after the reload), `theme-and-account-menu-open.png`, `theme-and-account-menu-closed.png`.

## How it fails

- No seed data: the theme part still works, but sign-in stays on `/sign-in` with "Wrong email or password.". Run Doctor.
- Server down: `open` fails with a connection error (`ERR_CONNECTION_REFUSED`). Check `$RUN/server.log`.
- "Theme: Match my device. Switch to Light." reports "Element not found": the session already has a theme cookie from an earlier run. Use a new session name, or click until the name matches.
- A `wait --fn` for the next theme times out: the click didn't reach `/theme`. Read `$RUN/server.log` for `POST /theme`.
- The icon says Dark but the page stays light (`rgb(255, 255, 255)`): the scheme isn't pinned by a rule in `theme.css`, which the production build needs (`docs/adr/0001-theme-colours-follow-the-os.md`). Check you are on the production build Launch starts, not `npm run dev`.
- After the reload `meta[name=color-scheme]` isn't `dark`: the server didn't render the saved choice from the cookie, so a dark page would flash light.
- After Esc, `aria-expanded` stays `true` or focus is elsewhere: a bug in `app/components/account-menu.tsx`.
