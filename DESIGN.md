# Base.Tube design system

How every screen of the Studio (`/ai-thumbnails/*`), of the Creator Hub (`/creator-hub/*`), of a
person's profile (`/profile/*`) and of the public site (home, Discover, videos, channels, search,
subscriptions, leaderboard, passes, sign-in) looks, reads and behaves. The page that presents the
passes (`/content-passes`), the help and legal pages and the landing pages are not covered yet.

The Creator Hub lives in `src/studio/hub`, the profile in `src/studio/profile`, the public site in
`src/studio/site`. When another page of base.tube moves to this design, move it whole and delete the
old one: never restyle half a page.

A creator opens the Studio between two edits, on a laptop or a phone, to get a thumbnail
they are proud of. The room is dark and neutral so that the thumbnail is the only thing
with color. One screen, one job, one filled button.

The Creator Hub is where the same creator runs a channel: what happened, what to do next. The
same room, with figures and lists in place of images.

The profile is for everyone: who I am, what I bought, what I watched, what I earned.

The public site is for watching. The same dark, but the pictures of the videos fill the window:
see "The public site" below.

`npm run lint:studio` checks what a script can check. CI runs it as a test.

## Text

- Delete all text a person can act without. No sentence under a page title. No sublabel.
- An input has one label. The only line under it is its error.
- Helpful but not needed goes in an `InfoTip` (the `info` prop of `Field`, `Switch`, `Checkbox`).
- Each fact appears once per page. The menu shows the credits: a page does not repeat them.
- Plain and literal. No slogan, no cute heading, no "X, not Y".
- A button names its exact action: "Create 3 thumbnails", "Save channel style". Never "Submit", "Continue", "OK".
- No label above a heading, no "01 / 02", no capitals.
- Never join words with `·`, `|` or `•`. Use two elements and a gap.
- An error says what happened and what to do. No code, no status number.
- US English, sentence case, no exclamation mark.
- Every word lives in `src/studio/copy`, one file per area. A screen holds no sentence.

### One word per thing

| Say | Never |
| --- | --- |
| thumbnail | concept, output, generation, artifact |
| create (thumbnails) | generate, run, launch |
| project | workspace, draft |
| version | variant, iteration, revision |
| edit (an AI change) | correction, refinement, retouch |
| audit | review, check, analysis, diagnosis |
| channel style | profile, channel profile, brand kit, saved style |
| template | inspiration, preset |
| text (the words on the thumbnail) | headline, overlay, lettering, copy |
| hook | creator hook, angle |
| Video / Short (16:9 / 9:16) | landscape, portrait |
| credits | quota, balance, usage |
| audience opinions (AI viewers) | personas, persona votes |

In the Creator Hub and the profile:

| Say | Never |
| --- | --- |
| Add videos | upload, import |
| draft (a video not published yet) | upload, pending video |
| pass | content pass, NFT, token |
| customer (bought a pass) / holder (has one now) | buyer, collector, fan |
| earnings | revenue, income, sales amount |
| pause / resume sales | disable, deactivate, unpublish |

## Less UI

- Delete low-value data: counts, dates, KPI tiles, bars, unless a person acts on them.
- The fewest borders possible, never nested. Surfaces separate by their grey, groups by space.
- No colored edge on one side, no glow, no gradient, no pulsing dot, no glass, no decorative icon.
- Never a sparkle icon. An icon matches its meaning or is not there.
- Color only for meaning: orange is the main action, red/yellow/green are states.
- A badge only for an exception a person must notice. Never for the default case or plain metadata.
- A section that does not apply is not drawn. An empty state only where a person can add the missing thing, with the button that adds it.
- Brands show their logo (`YouTubeLogo`), not their name.

## Layout

- Related things sit close (8–12 px); groups are far apart (32–40 px).
- A control sits next to what it changes.
- The main content is above the fold at 1440×800. Check 768 and 375 wide too: nothing scrolls sideways.
- One dominant element per view. On most of our screens it is an image.
- In the Studio, the Creator Hub and the profile, `Page` sets the width. Inside it, text uses the width it has: no extra `max-w`.
- Siblings have the same size and line up exactly.
- Nothing moves: space is reserved for loading, hover and selection. Weight never changes on selection.

## Behavior

- A whole row or card is clickable, and shows it before hover (a chevron, an image frame).
- Summary first. A long list stops after a screenful with "Show more". Only a wall of pictures on the public site goes on by itself.
- One skeleton, shaped like the final layout. Never two in a row, never an empty state while loading.
- One filled button per view: `primary` (orange) when it makes or buys something, `solid` when it does not. Everything else is `secondary` or `ghost`.
- Never a dialog over a dialog. Use a step inside the dialog, or an inline panel.
- Tabs, filters, search and the selected item live in the address (`useUrlState`), so a view can be shared and survives a refresh.
- `Escape` closes the top layer only. Focus returns to what opened it.
- Work that costs credits keeps the rules of `docs/THUMBNAIL_STUDIO_FRONTEND.md` §8: one click on a button that shows its price.
- Motion: 150–250 ms, `ease-st-out`, `transform` and `opacity` only. Nothing opened by a key moves. Only a new thumbnail makes an entrance.

## The public site

It must not look like YouTube, nor like any other video site: no side menu, no grid of small cards
under a header, no row of round category buttons. Each page keeps one idea of its own.

| Page | Its idea |
| --- | --- |
| Home | one video fills the window; the others are a mosaic that rises over it |
| Video | the player fills the window; the others rise over it; the actions sit on the wheel |
| Discover, channels, subscriptions | a wall of pictures from edge to edge, large and small |
| One channel | its picture fills the top; its videos rise over it |
| Search | the words are the title of the page, corrected in place |
| A pass on sale | its picture fills the window with its title and price; its videos rise over it; paying opens beside the picture |
| Watching a pass | the video page; what rises is the pass first, then the person's other passes, its creator's, then the site |
| Just paid | the picture of the pass and one button: Watch |
| Leaderboard | a podium, then the others |
| Sign-in, sign-up | the form, beside the video the person was about to watch |
| Welcome | one question: the window cut in two |

- The menu floats at the top (`Dock`); a phone has its bars (`PhoneBars`). Places where people make
  something keep the side menu.
- What changes a page (tabs, order, filters) floats at the bottom: `Tabs floating`, `FloatingBar`,
  `floatingItem`. It stands aside for the video that goes on in the corner (`useBarPlace`).
- A page that opens on a picture: a stage that stays in place, and a `RisingSheet` over it (`useRise`, `StageDim`).
- Paying: `StagePanel` with a `footer`, so the total and its button stay in view. It is not a dialog:
  the wallet and the sign-in open over it. The consent sentences are the server's, word for word.
- A wall: `VideoWall`, `PassWall`, `ChannelWall`. Lines are always whole. A tile without a picture is
  never a large one. `WallEnd` brings the next ones; after a failure it waits for a press.
- Words over a picture stand on `st-shade` (`st-shade-tile` on a small one), never on a colored band.
- `text-stage` (36 to 64) is for the one title of a stage.
- A count of zero is not written: nobody needs "0 views".
- A channel or a person without a picture shows the first letter of the name (`Avatar`), never a grey figure.
- The wheel of the video page is orange although it buys nothing: it is the sign of Base.Tube.
- Signing in brings the person back to the page they were on (`join/returnTo.ts`).
- Loading a video's details is not a view. Playing it is.

## The mobile app

`apps/mobile` follows the same rules, with its own building blocks: values in `src/theme.ts`, parts in
`src/ui`, words in `src/copy.ts`. Each page keeps the idea it has on the public site.

- The menu floats at the bottom (`FloatingTabBar`). What changes a page floats just above it (`FloatingBar`).
- Watching needs no account. An action that needs one opens the sign-in (`useWhenSignedIn`), then comes back to the page.
- The actions of a video are on the wheel, under the right thumb. A video that plays goes on in the corner when the page moves.
- A decision opens a `Sheet` from the bottom. Comments and details open a `Panel` under the video, which stays in view.
- The owner of a channel finds its statistics in the profile (`src/creator`): the figures and the chart are `Figure` and `BarChart` of `src/ui`. Changing a channel stays on the website.
- Nothing about passes is shown until `EXPO_PUBLIC_SHOW_PASSES` is `true`: Apple limits how an app may sell them.

## Charts

Straight lines, square marks, isolated points always visible. One color for the creator's
data, grey for the rest. Values in `tabular-nums`.

- A figure is a `Figure`: its name, its value, one line that gives it a scale. Never a percentage of a very small number.
- A figure that could not be read says so. It never shows 0.
- A chart has one axis that starts at 0, and its values can be read without a mouse.

## Building blocks

Import from `src/studio/ui`. If one is missing, add it there; never style around it.

| Need | Use |
| --- | --- |
| Page | `Page`, `PageHeader` (title, tabs, actions) |
| Surface | `Panel` (never one inside another) |
| Action | `Button`, `ButtonLink`, `IconButton` (label required), `buttonClass` for a file label |
| Priced action | `StudioPaidAction` inside `StudioCreditsScope` |
| Field | `Field` around `Input`, `Textarea`, `Select`; `SearchInput`; `ImageField` for an upload |
| Choice | `Segmented` (2–5 short options), `Select` (more), `Switch` (applies at once), `Checkbox` |
| Views | `Tabs` + `TabPanel` (one page; `floating` on the public site), `LinkTabs` (pages of a section) |
| Before what cannot be undone | `ConfirmDialog` |
| A link or a key to take | `CopyField` |
| Layers | `Dialog` (a decision), `Sheet` (details beside the page), `Popover`, `Menu`, `Tooltip`, `InfoTip`, `Tip` (in `src/studio/tips`: what to do next, shown once) |
| Lists | `LinkRow` (whole row clickable), `Table` (several facts per row), `Rows` + `Row` (label and value) |
| Feedback | `toast` (news), `Notice` (needs action), `LoadError`, `EmptyState`, `Skeleton`, `Working`, `ProgressBar` |
| Figures | `Figure`, `LineChart` (over time), `BarList` (side by side) |
| Images | `Thumb`, `MakingTile`, `Avatar` |
| A page about the chosen channel | `ChannelPage` (in `src/studio/hub`) |
| A video, a pass, a channel on the public site | `VideoCard`, `PassTile`, `VideoWall`, `ChannelWall` (in `src/studio/site`) |
| Signed out | `SignInGate`; `ProtectedRoute` for a page that needs an account |

Colors are `st-*` classes; their values are written once, in `src/studio/tokens.css`.
Text sizes: `text-ui-xs` 12, `text-ui-sm` 13, `text-ui` 14 (default), `text-title` 16,
`text-heading` 20, `text-display` 26, `text-hero` 36, `text-stage` 36 to 64 (public site only). Monospace is for literal machine text only.

Depth, back to front: `st-shell` (window) → `st-surface` (page) → `st-raised` (panel) →
`st-overlay` (dialog, menu). `st-well` is the hole an image sits in.

An exception to a rule is written where it happens: `// design-check: allow <reason>`.
