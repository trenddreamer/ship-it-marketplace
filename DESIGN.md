# Design

How the Marketplace looks and reads. The Factory's agents follow this file whenever they build UI, and Inspector checks changes against it. The terms are in [GLOSSARY.md](./GLOSSARY.md); where it's going is in [DIRECTION.md](./DIRECTION.md).

Changing this file is a One-way door. The Designer proposes changes in a PR, and the Owner approves them.

**Status: approved by the Owner on 28 Nov 2026.** Honey is the accent. The name in the header is **Midlands Marketplace**.

## 1. The feel

The Marketplace is a sibling of [Midlands What's On](https://midlandsevents.co.za). It shares What's On's family (pine, sage and paper, the same two typefaces, the same rounded white cards on a pale page) and it has two things of its own: **an accent colour**, and **photographs of Vendors and their food**.

- **Midlands Meander, not a supermarket.** A Customer is handing over their weekly food, and a Vendor their livelihood. The page should feel like a farm-stall shelf and a handwritten price: calm, green, a little warm. No red sale tags, no countdowns, no "deals", no dense grids of identical product tiles.
- **Photo-led.** A Vendor is a face and a farm before they are a price. Every Vendor card and Vendor page leads with a real photograph.
- **Phone-first.** Designed at 390px, checked at 320px, then allowed to widen. One column, thumb-height controls.
- **Restrained.** Pine does the work, the accent appears once per screen, in the one place a Customer or Vendor acts. If everything is highlighted, nothing is.
- **Trustworthy.** Plain words, clear prices, nothing that moves when you try to tap it, text that is always readable.

What's On and the Marketplace must read as two products from one house. When in doubt, copy What's On.

The wordmark, on every page, is **Midlands Marketplace**: Display 700, 14px, in the pine header band, with the 10px Honey sun-dot to its left. The Owner chose this name on 28 Nov 2026.

![The home page, light and dark](docs/design/mockup-home.jpg)
![A Vendor's page, light and dark](docs/design/mockup-vendor.jpg)

## 2. Colour

The Marketplace names colours for what they are for, in `app/modules/theme/theme.css` (ADR-0001). Each is `light-dark(#rrggbb, #rrggbb)`, follows the phone's own setting, and can be pinned by the header's theme icon. Pages use the names (`bg-surface`, `text-muted`), never Tailwind's palette and never a hex value. Every value is a six-digit hex colour.

### 2.1 The palette (shared with What's On)

These are What's On's tokens (`tailwind.config.ts` in `midlands-whats-on`). The Marketplace uses them as raw material for the named colours below.

<!-- prettier-ignore -->
| What's On token | Hex | Used here for |
| --- | --- | --- |
| `pine-950` | `#0F2A1F` | Ink (text), and the dark-mode header band |
| `pine-900` | `#143628` | Header band, primary button (light) |
| `pine-700` | `#1F4D3A` | Near hills (`hill`, light), Free-style badges |
| `pine-500` | `#3E7A5C` | Far hills (`hill-far`), illustration only |
| `sage-100` | `#EAF3E6` | Sunken areas, chips |
| `sage-200` | `#D3E6CC` | Lines, card edges, primary button (dark) |
| `sage-400` | `#9CC48D` | Decoration only (never text) |
| `paper` | `#FBFAF6` | The page (light) |
| `coral-600` | `#C8372A` | What's On's focus ring and "today". **Not used for the accent** here (see 2.3) |

What's On's six category colours (music, art, food…) are **not** carried over. Product kinds (Bread, Eggs, Vegetables…) are all one sage chip, so the photographs carry the colour.

### 2.2 Named colours

<!-- prettier-ignore -->
| Name | Light | Dark | For |
| --- | --- | --- | --- |
| `surface` | `#FBFAF6` | `#0C1B14` | The page |
| `raised` | `#FFFFFF` | `#142B20` | Cards, dialogs, menus, fields |
| `sunken` *(new)* | `#EAF3E6` | `#0F2A1F` | Bands behind cards, empty states, chips, Information box |
| `ink` | `#0F2A1F` | `#EEF4EA` | Text |
| `muted` | `#4A6657` | `#A9BDAF` | Descriptions, hints, dates, addresses |
| `line` | `#D3E6CC` | `#26402F` | Dividers, card edges |
| `line-strong` | `#5F8070` | `#5F8470` | Field edges (needs 3:1 against its background) |
| `primary` | `#143628` | `#D3E6CC` | The main button, active tab, selected pill |
| `on-primary` | `#FFFFFF` | `#0F2A1F` | Text on `primary` |
| `header` *(new)* | `#143628` | `#0F2A1F` | The pine band at the top of a page |
| `on-header` *(new)* | `#FFFFFF` | `#EEF4EA` | Text and icons on `header`: the wordmark, titles, icon buttons |
| `on-header-muted` *(new)* | `#D3E6CC` | `#A9BDAF` | Secondary text on `header`, such as the home page's one sentence |
| `hill` *(new)* | `#1F4D3A` | `#2A5A43` | The near hill in the hills shape (header band, no-photo panel, empty states). Decoration only, never text |
| `hill-far` *(new)* | `#3E7A5C` | `#3E7A5C` | The far hill, behind `hill`, drawn at 55%. Decoration only, never text |
| `accent` | `#E0A526` | `#E0A526` | The one warm thing: the Subscribe button, unread badge. Honey, §2.3 |
| `on-accent` | `#0F2A1F` | `#0F2A1F` | Text on `accent` |
| `accent-ink` *(new)* | `#7A5200` | `#F2C14E` | Accent-coloured text on `surface` or `raised` |
| `accent-soft` *(new)* | `#FFF1CC` | `#2E2608` | A quiet accent tint behind a tag |
| `danger` | `#B3261E` | `#FFB4A8` | Error text |
| `danger-solid` | `#B3261E` | `#C8372A` | Buttons that destroy something |
| `on-danger` | `#FFFFFF` | `#FFFFFF` | Text on `danger-solid` |
| `danger-soft` | `#FDE6E1` | `#3A1511` | Error box |
| `danger-line` | `#E5533F` | `#8A2C22` | Error box edge |
| `warning-soft` | `#FFF4D6` | `#33270A` | Warning box (text: `ink`) |
| `warning-line` | `#E0B84A` | `#8A6A12` | Warning box edge |
| `focus` *(new)* | `#0F2A1F` | `#D3E6CC` | Focus ring, 2px with a 2px gap |

Why `focus` is not coral: What's On's focus ring is coral, but here coral-family red means "error". The ring is ink-coloured so it never looks like a problem.

Rules:

- Text is always `ink` or `muted`. `accent-ink` is the only coloured text, and only for short tags. On the `header` band, text is `on-header` or `on-header-muted` instead (13.2:1 and 10.1:1 light, 13.7:1 and 7.7:1 dark).
- The page is never pure white (`surface`), cards are (`raised`). In dark mode the page is the darkest thing and cards lift one step.
- Dark mode is the same palette turned over: pine-black pages, sage ink, and a **filled** primary button in sage. It is not grey, and not black. The grey values ADR-0001's agent picked are replaced by these; `app/modules/theme/tests/` keeps checking contrast.
- Contrast (WCAG): every text colour on its background must be at least 4.5:1, every control edge and focus ring 3:1. Measured on the values above: `ink` on `surface` 14.7:1 light and 15.9:1 dark; `muted` on `raised` 6.3:1 light and 7.6:1 dark; `on-primary` on `primary` 13.2:1 light and 11.6:1 dark; `on-accent` on `accent` 7.0:1; `accent-ink` on `surface` 6.6:1 light and 10.6:1 dark; `line-strong` on `raised` 4.4:1 light and 3.6:1 dark.
- `hill` and `hill-far` are decoration, so they have no contrast minimum. In dark mode `hill` is lighter than `pine-700`, because `pine-700` would barely show on the dark `header` and `sunken` (`#0F2A1F`).

### 2.3 The accent: Honey

What's On's accent is coral. The Marketplace has its own, so a Customer can tell the two apart at a glance, and it should say _food_, not _alert_.

**Honey** is golden, warm, unmistakably food (honey, butter, yolk), and far from both What's On's coral and the error red. It is a _light_ fill, so text on it is pine. Marmalade, a burnt orange, was considered and declined by the Owner on 28 Nov 2026.

<!-- prettier-ignore -->
| Name | Light | Dark |
| --- | --- | --- |
| `accent` | `#E0A526` | `#E0A526` |
| `on-accent` | `#0F2A1F` | `#0F2A1F` |
| `accent-ink` | `#7A5200` | `#F2C14E` |
| `accent-soft` | `#FFF1CC` | `#2E2608` |

Contrast: `on-accent` on `accent` 7.0:1; `accent-ink` on `surface` 6.6:1 light, on `surface` 10.6:1 dark; on `accent-soft` 6.2:1 light, 9.0:1 dark.

Where the accent appears, and nowhere else:

1. The one **Subscribe** button on a Product (and **Buy once** for a One-off Delivery) per screen.
2. The unread badge on the Inbox icon.
3. A small tag: `accent-soft` background, `accent-ink` text, 13px/600, 6px radius, for facts such as "Collect or delivered" or "New".
4. The 10px sun-dot beside the wordmark in the header band, the sibling's signature (What's On has a sage sun in its hills).

Never: links, headings, borders, backgrounds of whole sections, icons, the focus ring.

## 3. Type

Same two typefaces as What's On, self-hosted (SIL OFL): What's On's files and their licences are in `app/fonts/`, with their `@font-face` rules in `app/fonts/fonts.css`. Nothing is fetched from Google at build or run time.

- **Display: Bricolage Grotesque**, weights 500, 700, 800. Wordmark, page titles, Vendor and Product names, prices, times.
- **Body: Inter**, variable. Everything else.
- Fallback Arial, metric-matched, `font-display: swap`. Antialiased. Language `en-ZA`.

<!-- prettier-ignore -->
| Role | Size / line | Font and weight | Notes |
| --- | --- | --- | --- |
| Page title (hero) | 30/1.02, 60/1 from `md` | Display 800 | `text-wrap: balance`. One per page |
| Section title | 24/32 | Display 700 | "Products", "Your Subscriptions" |
| Card title | 18/1.3 | Display 700 | Vendor and Product names |
| Price | 16/24 | Display 700 | "R45", with "per Delivery" in 12px muted Inter beside it |
| Body | 16/24 | Inter 400 | Never below 16px for reading text in a form or description |
| Secondary | 14/20 | Inter 400, `muted` | Dates, descriptions on cards, Town |
| Label / button | 14–15/20, 600–700 | Inter | Field labels, buttons, pills |
| Caption | 12/16 | Inter 400–600, `muted` | Photo credits, chips, "per Delivery" |

Nothing under 12px. No italics for emphasis and no all-caps. Titles are sentence case.

## 4. Spacing, shape, depth

- **Grid:** 4px. Use 4, 8, 12, 16, 24, 32, 48. Page gutter 16px, 24px from `sm` (640px).
- **Width:** lists and the home page `max-w-5xl` (1024px); reading text, forms and a Vendor's page `max-w-2xl` (672px), centred.
- **Card grid:** 1 column; 2 from `sm`; 3 from `lg`; gap 16px.
- **Radius:** cards **20px** (What's On's `rounded-card`); photos inside a card 12px; buttons, pills and chips fully round; menus 16px with 12px rows; fields 12px; small tags 6px.
- **Depth:** a card is `raised`, with What's On's shadow `0 1px 2px rgba(15,42,31,.06), 0 4px 14px rgba(15,42,31,.07)` and a 1px ring of `rgba(20,54,40,.06)`. In dark mode, **no shadow**: a 1px `line` ring instead. A raised menu may use `0 8px 24px rgba(15,42,31,.16)`.
- **Tap targets:** at least 44×44px; primary buttons 48px tall. Press feedback in 80ms: `scale(.97)`, only when the person hasn't asked for reduced motion.
- **Motion:** nothing above 200ms, none that is needed to understand the page, all off under `prefers-reduced-motion`.

## 5. Imagery

- **A Vendor's photograph is the first thing on every Vendor card and Vendor page.** Cards: 4:3 with 12px radius, `object-fit: cover`, inside the card's 12px padding. Vendor page: full-bleed hero 4:3 on a phone (never taller than 45% of the screen), with the content sheet overlapping its bottom edge by 24px with 24px top radius.
- **Product photos** are 72px squares, 12px radius, on a Product row. A Product without one shows its Vendor's.
- **Real photographs, by or of the Vendor.** Natural light, the food, the farm or the stall. No stock photography of other places, no filters, no overlays except a soft bottom scrim for text on a hero (never more than 40% black).
- **Credit** the photographer in a 12px `muted` caption under the photo when it isn't the Vendor's own ("Photo: the Vendor").
- **Alt text** says what's in the photo, not "photo of". Photos the Vendor adds without alt text get "{Vendor name}, {Town}".
- **No photo yet (the fallback):** a `sunken` panel at the same ratio and radius, the Vendor's initial in Display 800 at 56px in `primary` colour, and What's On's two-layer hills at the bottom edge. It must look deliberate, never broken. Until Vendors can add photos (DIRECTION priority 6), this is what every card shows.
- **Header hills.** The pine header band carries What's On's two-layer hill shape (`hill` at full strength in front, `hill-far` at 55% behind, 22–24px high). It's the shared signature of both products; keep it on the home page and Vendor lists. The same two layers sit at the bottom edge of the no-photo panel and of empty states. Hills are decoration: `aria-hidden`, never behind text, and drawn only in `hill` and `hill-far`.
- Mockup photos in `docs/design/` are AI-generated placeholders to show the feel only. They must never ship.

## 6. Layout and navigation

- **Home page (Vendors):** pine header band (the **Midlands Marketplace** wordmark with sun-dot, theme and menu icons, one title, one sentence), then a pine filter bar of white pills (Town, Delivery or Collection Point, Product kind), then "Vendors near you" and the cards. What's On's sticky filter bar, 44px pills and `Free`-style toggles are the model.
- **Signed-in pages:** a compact 56px `header` bar: the **Midlands Marketplace** wordmark left, icons right (Inbox with badge, account, theme), 44px round icon buttons on a 12%-white fill. It must fit 320px.
- **Phone bottom bar** (Customer): _Vendors, Subscriptions, Inbox, Account_; Vendor: _Week, Products, Inbox, Account_. 56px, `raised`, a 1px `line` top edge, labels 11px/600, active in `ink`, others `muted`. Fixed; pages leave 80px of room under their content, which the Feedback button already requires.
- **The Subscribe bar:** on a Vendor's or Product's page a fixed bottom bar holds the one accent button. Prefer it to a button buried in the page.
- One column, one primary action per screen.

## 7. Components

Each uses the named colours only.

**Buttons** (all fully round, 48px, 15px/700, label in sentence case)

<!-- prettier-ignore -->
| Kind | Fill | Text | Use |
| --- | --- | --- | --- |
| Accent | `accent` | `on-accent` | The one **Subscribe**/**Buy once** per screen |
| Primary | `primary` | `on-primary` | Everything else that commits: Sign in, Save, Search |
| Secondary | none, 1.5px `primary` border | `ink` | Cancel, Skip, Back |
| Quiet | `sunken` | `ink` | Filters, Copy, small actions |
| Destructive | `danger-solid` | `on-danger` | Cancel Subscription, Stop selling. Always asks first |
| Link | none | `ink`, underlined, `line-strong` underline | In running text |

Pressed: primary and accent go one step darker (pine-950; accent 12% darker) plus a 3px `sage-200` inset ring, as What's On does. Disabled: 45% opacity, no shadow, cursor `not-allowed`, and a reason in text nearby. Loading: label becomes "Saving…", button keeps its width.

**Vendor card.** `raised`, 20px radius, 12px padding, card shadow. Order, top to bottom: photo (4:3); a row with the product-kind chip left and the **Town** right (Town is in `muted` 14px, never hidden); the Vendor's name (card title, one tap target for the whole card); one line of what they make (14px `muted`, two lines max, then ellipsis); a row with "From R45" and "per Delivery" left, and a tag ("Delivers to Hilton" or "Collect at Howick market") right. No Subscribe button on the card: the whole card opens the Vendor.

**Product row** (on a Vendor's page). `raised` 20px radius, 12px padding; 72px photo left; name (16px Display 700), one line of description (13px `muted`), price ("R180" Display 700 + "per Delivery" 12px `muted`). The Subscribe action is the fixed bottom bar for the selected Product, or a 32px accent pill on the row when there are several.

**Chips and tags.** Product kind: `sunken` fill, `ink` text, 12px/600, fully round, a 7px dot of `currentColor`. Accent tag: see 2.3. Status (Subscription: Active, Paused, Cancelled; Delivery: Due, Handed over): the same chip, with text always saying the status (colour is never the only signal).

**Forms.** Label above, 14px/600 `ink`. Field: `raised`, 1.5px `line-strong` border, 12px radius, 48px tall, 16px text (stops iOS zooming), placeholder `muted`. Focus: the `focus` ring. Hint below in 13px `muted`. Error: below the field, `danger` text 14px with a leading "!" icon, and the field's border becomes `danger`. An error box: `danger-soft` fill, `danger-line` edge, `ink` text. One field per row.

**Notices.** A box of text inside a page: 16px radius, 16px padding, a 1px edge, `ink` text, a 20px leading icon (`aria-hidden`, because the words carry the meaning), and a 16px/700 first line when it has a title. Never the accent. There are three kinds, and each means one thing:

<!-- prettier-ignore -->
| Kind | Fill | Edge | Icon | Use |
| --- | --- | --- | --- | --- |
| Information | `sunken` | `line` | "i" in a circle | Plain facts the person needs here: the demo's Accounts, how Charges work, what happens next |
| Warning | `warning-soft` | `warning-line` | Triangle | Something that will cost them unless they act, such as a Delivery they can still skip before tomorrow |
| Error | `danger-soft` | `danger-line` | "!" | Something went wrong, and what to do about it |

Information is the default. Use Warning only when ignoring it costs something, and never as decoration. A notice has no button; at most a Link in its text. (An empty state, below, is not a notice.) Contrast: `ink` on `sunken` 13.5:1 light and 13.7:1 dark.

**Empty states.** A `sunken` panel with a hills illustration, one sentence in Display 700, one sentence of help in `muted`, and one button. Example: "No Vendors in Hilton yet." / "Try another Town, or look at everyone in the Midlands." / _Show all Towns_.

**Dialogs and the Feedback button.** `raised`, 24px radius, scrim `rgba(7,20,14,.6)`. The Feedback button is a round 48px `primary` button, bottom-right, 16px from the edges, above the bottom bar.

**Inbox.** Rows on `raised`, a 8px `accent` dot for unread plus a bold title. The icon badge is `accent` with `on-accent` text, 18px high, fully round.

## 8. Tone of the words

- South African English. Dates "Tue 3 Dec"; times "07:30"; money "R45", "R45.50" (no decimals when whole, never "ZAR", never a space after R).
- Warm, plain, specific, short. Say what happens next. Talk like the person at the stall, not the app: "Your first Delivery is tomorrow." "Hilltop Bakehouse hands it over at Howick market on Saturday."
- Use the Glossary's words exactly: Vendor, Customer, Product, Subscription, Delivery, Delivery Schedule, Collection Point, Town, Inbox. Never "seller", "item", "order", "plan", "basket", "checkout".
- Not a supermarket: no exclamation marks, no "Hurry", "Limited", "Best deal", "Save", "Add to cart".
- Buttons are verbs: _Subscribe_, _Buy once_, _Cancel Subscription_, _Mark handed over_. Errors say what went wrong and what to do: "That email is already signed up. Sign in instead?" Never "Oops".
- Every price is followed or preceded by what it buys: "R180 per Delivery".

## 9. Accessibility and phones

- Check every screen at 320, 390 and 768px, in light and dark, with 200% text zoom. Nothing scrolls sideways.
- Text contrast 4.5:1, control edges and focus 3:1, a visible focus ring on everything focusable.
- Colour never carries meaning alone (status has words; errors have an icon and text).
- Tap targets 44px. Buttons at least 8px apart.
- `prefers-reduced-motion` turns all movement off. `prefers-color-scheme` drives light and dark; the theme icon's choice (cookie) wins.
- Images have alt text; icons that carry meaning have labels; decorative ones are `aria-hidden`.

## 10. For the Factory and Inspector

- Build from `theme.css`'s names. Adding a colour means adding it to this file first (a One-way door), then to `theme.css`.
- **New UI follows this file from now on**, from §7's components to §8's words, not the look of the page it lands on. The Owner decided this on 29 Nov 2026.
- The groundwork comes first, in one Ticket: replace `theme.css` values with 2.2 and the Honey accent in 2.3; add the new names `sunken`, `header`, `accent-ink`, `accent-soft`, `focus`; update the contrast tests in `app/modules/theme/tests/`; load the fonts in `app/fonts/`. Until it merges, new UI uses the nearest name `theme.css` already has. Then the Designer's Tickets restyle what's already built: the home page, header and Vendor cards first. Each is small, two-way and visual only.
- Nothing in this file changes what the Marketplace does. A pattern here that needs new behaviour (a Vendor photo upload, filter pills, a bottom bar) is built under its own Ticket from Lead, and until it exists the current page keeps working.
- Inspector's checks for UI changes: named colours only, both schemes screenshotted, 320px screenshot, one accent element per screen, fonts as in §3, the words in §8.

## 11. Notes

The Owner approved this file on 28 Nov 2026: Honey is the accent, and the name in the header is **Midlands Marketplace**.

The mockups use made-up Vendors (Hilltop Bakehouse, Dargle Free-Range Eggs, Nottingham Road Veg Co.) and AI-generated placeholder photos. They show the feel, not real content. The home-page mockup shows the **Midlands Marketplace** wordmark. The Vendor page mockup is a _forward-looking_ pattern: today the Marketplace has no public Vendor page, and Vendors can't yet add photos (DIRECTION priority 6).

— Designer (Marketplace Team)
