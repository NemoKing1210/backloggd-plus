# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.10.1] - 2026-12-14

### Changed

- The project website and userscript managers now use the same Backloggd Plus icon, with a gold B and a pink plus.

## [0.10.0] - 2026-12-14

### Added

- **Project website**: a localized landing, docs and release-notes site at https://nemoking1210.github.io/backloggd-plus/ (10 languages, Backloggd-styled), generated from `README*.md` and `CHANGELOG.md`

### Changed

- Version bump to `0.10.0` clears the lookup cache once on the next run (expected behavior of `SCRIPT_VERSION`), so the first page load after updating re-fetches data

## [0.9.1] - 2026-12-14

### Added

- **Minified mirror**: `backloggd-plus.user.min.js` keeps the compact Terser build for local installs. It carries its own `@updateURL` / `@downloadURL` and the same `@name` / `@namespace` / `@version` as the readable build, so installing one replaces the other. Never upload it to Greasy Fork

### Changed

- The default `backloggd-plus.user.js` build is now readable — bundled but not minified — so Greasy Fork's readable-code rule is satisfied. The plugin's single inline-CSS string is split into rule-sized chunks so no generated line looks minified; the CSS bytes are unchanged
- `npm run build` now runs two Vite passes (readable, then `--mode min`) and copies all three artifacts to the repository root; CI uploads the minified mirror too
- `verify:artifacts` now checks the pair: readable longest line < 5000 chars, under the 2 MB Greasy Fork limit, minified longest line > 5000 chars and smaller file, matching `@name` / `@namespace` / `@version`, and per-file update/download URLs

## [0.9.0] - 2026-12-14

### Added

- **Pinned preview boards**: the decorative board at the top of each settings tab now sticks to the top of the scrolling panel while the list moves under it, and every board has a chevron that collapses it to a slim bar. The collapsed state is remembered per board, so a long tab can keep its miniature or hide it for more room
- **Page spotlight**: hovering or focusing a setting highlights the real page block it controls. When that setting currently hides the block, the block is temporarily revealed through the live-preview pipeline and restored when the pointer or focus leaves; a draft edit made during the peek always wins over the restore. Covered settings include home-page blocks, game rows and their sub-parts, cover badges, profile chrome, translation buttons, links, and the Plus button
- Card badge processing is capped to six covers during a spotlight peek, and automatic review translation stays off during a reveal

## [0.8.3] - 2026-12-14

### Changed

- The Cache and Debug tabs no longer show a decorative preview board: neither has a page-level block to preview. About, Cache and Debug are now the only tabs without a board; the other six keep theirs

## [0.8.2] - 2026-12-14

### Changed

- The settings rail opens 720 px wide by default (was 480 px). A width the user picks with the resizer is still remembered; on smaller windows the rail keeps yielding to the 760 px page minimum

## [0.8.1] - 2026-12-14

### Fixed

- Opening Settings no longer throws `Cannot access 'cancelDraft' before initialization`: the rail's Cancel and Close buttons captured the handler before its declaration. Both now call it lazily, so the rail opens normally again

## [0.8.0] - 2026-12-14

### Added

- **Docked settings rail**: Settings open in a right-hand rail that pushes the page instead of covering it with a modal. Vertical icon tabs, inline search, a 360–760 px resizer (pointer and keyboard), compact mode for narrow rails and full-width mode on small screens; the chosen width and the last tab are remembered
- **Live preview**: edits apply to the page as you make them. Cancel restores the saved state; Save persists without reloading, and the footer shows when the draft differs from what is saved
- **Preview boards**: every tab except About shows a miniature Backloggd UI — navbar, home rows, profile page, game rows, cover badges, translation cards, cache meter, debug hatch — that reacts to the draft and outlines the part controlled by the hovered or focused setting
- Settings search re-indexes itself after a UI-language change

### Changed

- Settings save no longer reloads the page. Site language is the only exception: the footer says a reload is needed and the button becomes **Save & Reload page**
- Changing the UI language inside the rail relabels the rail and the injected page UI (game rows, card badges, nav entry, translate buttons, profile chrome) immediately

### Fixed

- The rail survives Turbo navigation: it re-attaches with the open draft when Backloggd swaps the page body, and a cached page snapshot can no longer restore a dead rail or leave the page padded with no rail
- The OpenCritic API key is no longer serialized into the input's `value` attribute; it is assigned as a DOM property after render
- The content heading and tab badge match the remembered tab when the rail opens
- Escape goes to Fix match / Export / other open modals instead of closing the rail, and those dialogs now sit above the rail
- A live UI-language change keeps the active search query, no longer accumulates search listeners, and relabels the close button
- Changing the translation target language or display mode clears already-rendered translations
- Site-language translation skips the whole rail, including its resizer label

## [0.7.103] - 2026-11-15

### Fixed

- Game and user mini-profile cards no longer stick on screen after going back a page (or returning from another page with the browser cache): Turbo's page snapshot and the back/forward cache could restore an open card that the script no longer tracked, leaving a frozen preview at its old position. Open cards are now removed before the page is cached and reset on every navigation, and a late profile fetch can no longer paint the previous page's card onto a new page

## [0.7.102] - 2026-11-14

### Added

- **Settings → Home page**: choose which home page blocks stay visible. Signed-in blocks: Widgets, Popular with friends, Latest from friends, Recently trending, Latest news, Friend reviews, Popular reviews, Friend lists, Popular lists, and the Coming soon / Recently anticipated / Sleeper hits trio. Guest landing blocks: promo banner, hero & site stats, cover marquee, "What is Backloggd?" and the feature showcases. Hiding is CSS-only and scoped to `/`, so it follows Turbo navigation and never touches other pages. On by default; all 10 UI languages; included in settings backups

## [0.7.101] - 2026-11-13

### Security

- Site language translates only presentational attributes now: form `value` attributes (privacy choices, filters, log settings) and arbitrary `data-*` attributes are left untouched, and named submit buttons keep their submitted value
- Links read from Backloggd page data (IGDB, developer and cover links) are accepted only as `http(s)` URLs, so an injected `javascript:` href cannot run when clicked
- CSV export neutralizes values that spreadsheets would evaluate as formulas; Markdown export escapes raw HTML
- The translation text extractor parses page-supplied HTML in an inert document, so images and handlers in reviewed markup are not re-loaded or re-executed
- CI pins GitHub Actions to immutable commit SHAs

## [0.7.100] - 2026-11-13

### Changed

- **Settings → General → Site language** (Russian): the dictionary now covers the whole site — short and relative times, "just now", rating tooltips and collection stats, playtime spans, earned-badge lines, the log / review buttons, journal and library labels, and the settings, account, Patreon, archive, infractions and contact pages (contributed by [Nikitamce](https://github.com/Nikitamce) / [MaksVolkov7863](https://github.com/MaksVolkov7863))

### Fixed

- Long Russian log / review buttons wrap instead of overlapping; the adjustment is applied once per button and only when the site language is Russian

## [0.7.99] - 2026-10-17

### Added

- **Settings → Game → Quick links → Custom links look**: show your own links in the Links row as plain text links (default) or as small accent-coloured buttons (all 10 languages; included in settings backups)

## [0.7.98] - 2026-10-17

### Added

- **Settings → Game → Quick links → Show custom links in a separate row**: puts your own links in their own "My links" row under the Links row instead of mixing them with the built-in sites (their order among themselves still follows the list; off by default; all 10 languages)

## [0.7.97] - 2026-10-17

### Added

- **Custom quick links** (Settings → Game → Quick links → **Add custom link**): your own entries in the game page's Links row. Each has a name, a URL template, an optional icon image URL — full or relative to the link's site, e.g. `/favicon.ico` (the site's favicon is used when blank), and a title format. Templates accept `{title}`, `{slug}` (Backloggd slug), `{appid}` (Steam App ID), `{year}` and `{id}` (Backloggd game ID). `{title}` can be written as percent-encoded, plus-separated, slug, underscores or without spaces, per link or per placeholder (`{title:plus}`). A link is hidden for games with no value for a placeholder it uses (e.g. `{appid}` off Steam). A live preview, placeholder chips and validation (http/https only) are in the editor; up to 30 custom links; each can be toggled, edited or removed
- **Reorder quick links**: drag the grip next to any link (built-in or custom) to change the order of the Links row, or focus the grip and press ↑ / ↓. Works with mouse and touch; the list scrolls while dragging near the panel edge

### Changed

- Settings backups now include custom links and the link order (no secrets involved); imports are validated and capped
- UI strings for the editor are available in all 10 languages

## [0.7.96] - 2026-10-17

### Added

- Settings search: a box in the panel header filters every tab at once (toggles, fields, group titles and hints). Words are matched in any order, ignoring case and accents; matches are highlighted and results are shown grouped under their tab with a hit count (click a heading to open that tab). Enter / ↓ jumps to the first result, `/` or `Ctrl+K` focuses the box, `Esc` clears it (a second `Esc` closes the panel). Works in all 10 UI languages

## [0.7.95] - 2026-10-17

### Fixed

- Text on solid accent buttons (Plus, Export) now picks white whenever white is readable (contrast ≥ 3:1) instead of the strictly higher ratio, so saturated accents like pink get white text; light and pastel accents (teal default, yellow, lime, sky blue) keep dark text

## [0.7.94] - 2026-10-17

### Fixed

- OpenCritic was missing for every game: its public API now answers "API key is required", and the fallback lookups crashed on an undefined title-match threshold (`TITLE_MATCH_MIN_SCORE`, also used by HowLongToBeat title matching). The threshold is now shared from `utils/title.js`
- OpenCritic game pages are read from the page state the site now ships (`&q;`-escaped), taking the tier and score of the page's own game instead of the first tier word found anywhere on the page

### Changed

- OpenCritic lookup no longer needs a key: the game is found through PCGamingWiki (its articles list the OpenCritic ID), with DuckDuckGo search as a fallback, and the OpenCritic page is read for tier and score
- New **Settings → Game → OpenCritic source**: "Automatic (no key)" or "My RapidAPI key" with a key field (kept only on this device and left out of settings backups; an import keeps the key already saved). With a key, the OpenCritic API is tried first and the keyless routes remain as fallback
- The OpenCritic key field has a "Get a key on RapidAPI" link
- Plus rating block hides the OpenCritic cell (and its name in the title) when "Show OpenCritic score" is off; the grid goes to three columns
- Steam, Metacritic and OpenCritic cells in the Plus rating block are links (Steam reviews, Metacritic page, OpenCritic page); Backloggd's stays plain
- Plus rating bar colour follows the rating (red at 1★ through amber to green at 5★) instead of one fixed blue-to-lime gradient
- `@connect`: added `www.pcgamingwiki.com` and `opencritic-api.p.rapidapi.com`, dropped `api.opencritic.com`

## [0.7.93] - 2026-10-17

### Changed

- User mini-profile card now works like the game card: the skeleton and the loaded profile are the same set of blocks, and when the profile arrives the card is updated in place instead of being replaced — unchanged parts (labels, the profile button, the name) stay put, new blocks fade in and expand, empty ones collapse, and the card's tier colors blend smoothly into the tier skin instead of snapping. A failed load collapses into the error card the same way
- The open card now follows its own height changes while blocks animate, so it stays beside the avatar / on screen
- A card that finishes loading after it was closed (while it is still fading out) no longer pops back open
- The soft-update engine is shared between the game and user cards (`utils/card-morph.js`) instead of living in the game card only

## [0.7.92] - 2026-10-17

### Fixed

- Steam data is now reused on the first hover: a game's Steam lookup made before its Backloggd year was known (list card badges or the first mini-profile open) was stored under a key without the year, and the next open looked up the year-keyed entry and fetched Steam all over again. Title lookups now fall back to the yearless entry (still rejected when it belongs to a same-named remake), on game pages too
- Game mini-profile card showed a GameStatus chip (and queried GameStatus.info) even with every GameStatus toggle off; it now follows "Show GameStatus" / the card-badge GameStatus toggle
- Several open tabs no longer overwrite each other's cache: every save is merged onto the freshest stored value instead of writing the tab's own snapshot, and tabs pick up each other's entries live (value-change listener), so data cached in one tab is a hit in the rest

### Changed

- Cache saves are cheaper: writes are coalesced (one save per ~1.5 s instead of one per 0.4 s of quiet), reading an entry no longer triggers a save (its "last used" time is flushed lazily), tab switches only save when something actually changed, and entry sizes are measured once instead of re-serializing the whole cache on every save
- GameStatus: a game it does not cover is remembered for the page session (10 min, never persisted), so list pages stop re-querying it for every cover

## [0.7.91] - 2026-10-17

### Added

- Game mini-profile cards now open from the covers inside a user mini-profile card (favorites and recent games): the game card appears beside the user card, stays above it, and both cards stay open while the pointer moves between them (hover, right-click and Shift + click modes all work; follows the game card "Open card by" and "Mini-profile" settings)
- Settings → Profile → "Played-games tiers" toggle (on by default; included in settings export/import): turn it off to get a neutral user mini-profile card without the tier skin and tier pill, like the game cards' "Rating tiers" option

### Changed

- Settings → Profile → "User mini-profile cards" description now lists what the card shows (stats, rating chart, favorites / recent games, badges) instead of the tier thresholds, and no longer implies hover is the only way to open it

## [0.7.90] - 2026-10-17

### Added

- Fix match: saving an empty Steam App ID now marks the game as not on Steam — the automatic search is skipped and no Steam data, badges or Steam-based extras are shown for that page (the Steam row keeps a "Not on Steam · manual" control; "Use automatic match" reverts it) ([#6](https://github.com/NemoKing1210/backloggd-plus/issues/6))

### Fixed

- Steam/OpenCritic/HLTB title matching no longer drops non-Latin characters: a Steam app like "マイ・プラネット─MOON CHILD─" was reduced to "moon child" and wrongly matched Backloggd's "Moon Child" (1997). Titles now keep kana/CJK/Cyrillic letters, fold fullwidth forms and strip Latin accents (so "Pokémon" ≈ "Pokemon"); all-non-Latin titles no longer collapse to an empty cache key ([#6](https://github.com/NemoKing1210/backloggd-plus/issues/6))
- Same-named remakes no longer hijack the original: Steam matching now uses the Backloggd release year. A "(YYYY)" tag on the Steam name ("Resident Evil 2 (1998)") is matched to the game's year, Steam results are cached per title+year, and an automatic exact-title match released 10+ years after the Backloggd entry (Resident Evil 2 1998 → 2019 remake) is skipped; manual App IDs are never filtered. Lists/cards use the year once the game's mini-profile is cached
- Similar games: cards for same-named remakes now link to the right Backloggd entry (Steam's Resident Evil 4 from 2023 used to open the 2005 original). The Steam release year is compared with the Backloggd year and, on a mismatch, the game's remake/remaster list is searched for the entry with a matching year (links and hover cards update in place; resolved slugs are cached)

## [0.7.89] - 2026-10-17

### Added

- Game mini-profile cards now have rating tiers like user cards: Rookie, Bronze, Silver, Gold, Platinum, Diamond, Master, Legend (from 0 up to 4.5★+ Backloggd rating) with matching skins, tier pill and cover frame; games without a rating keep the default look
- Settings → Game card → "Rating tiers" toggle (on by default; included in settings export/import)

### Changed

- Game mini-profile card now updates in place when data arrives: blocks fade in and expand/collapse smoothly instead of popping, unchanged elements (cover, title, buttons) stay untouched, and the card recolors smoothly to its rating tier; a pill placeholder holds the tier slot while loading

## [0.7.88] - 2026-10-17

### Added

- Settings → Profile / Game card: separate "Open card by" option for user and game mini-profile cards — hover (default), right-click, or Shift + click; click-opened cards stay until a click outside or Esc (included in settings export/import)

### Fixed

- Cover badges (price / reviews / owned / wishlist) are no longer drawn on the small homepage covers (Coming soon, Recently anticipated, Sleeper hits); mini-profile still works there

## [0.7.87] - 2026-10-17

### Changed

- Settings → General: "Hide Fuse ad slots" renamed to "Hide ad blocks" (all locales)

### Fixed

- Hide ad blocks also hides Backloggd's new Prosper ad frames (`.prosper-adframe`) and rows that contain only such a frame
- Game mini-profile card no longer "re-appears" or jerks while loading: skeleton → data now swaps in place without replaying the entrance animation (position eases to the new height)
- Game mini-profile (and cover badges) now work on covers in activity feeds such as "Latest from friends", whose cover link points to a log (`/u/{user}/logs/{slug}/`) instead of `/games/{slug}/`
- Game mini-profile now opens on covers in Backloggd's native Related Games block (DLC / Remakes / Editions / Series / In Bundles) on game pages; the main game cover stays excluded

## [0.7.86] - 2026-10-17

### Added

- Optional Backloggd site translation (Settings → General → Site language): built-in dictionaries in `src/i18n/site/*.json` (Russian included), off by default; contributed by [Nikitamce](https://github.com/Nikitamce) / [MaksVolkov7863](https://github.com/MaksVolkov7863)
- Settings → General → Accent color: preset swatches, custom color picker, live preview, reset; applied to Plus buttons, badges, mini-profiles, and the unified rating block (included in settings export/import)
- Settings → General → Data transfer: link to the companion [Backloggd Data Transfer](https://github.com/NemoKing1210/backloggd-data-transfer) userscript
- MaksVolkov7863 listed under Settings → About contributors

### Changed

- Profile page styling (Settings → Profile) is off by default for new installs and after a settings reset; existing saved choices are kept
- One Translate button per review; the review expand control keeps working when its label is translated

## [0.7.85] - 2026-07-28

### Changed

- User mini-profile also opens on username link hover (not only avatars), e.g. `.username-link` profile roots

## [0.7.84] - 2026-07-28

### Fixed

- Game mini-profile no longer injects a spinner into cover markup (layout stayed intact; loading stays in the popover skeleton)

## [0.7.83] - 2026-07-28

### Added

- Hover mini-profile on game cover cards (browse / search / journal / Similar games): Backloggd title, rating, platforms, description snippet, Steam price/reviews/owned·wishlist, GameStatus, and quick links
- Settings → Game card: master toggle + optional viewport preload (cached under game data as `game:mini:{slug}`)

## [0.7.82] - 2026-07-22

### Added

- Settings → General: export / import preferences as JSON (fault-tolerant merge for missing, extra, or invalid fields; lookup cache not included)

## [0.7.81] - 2026-07-22

### Added

- Settings → Cache: colored usage bar by category (game data, profiles, translations, currency, system) with per-category size and entry counts
- Settings → Cache: toggles for what to store — game data, user mini-profiles, translations, FX rates (system library/tag map stays on; saving with a source off prunes its entries)

### Changed

- Cache duration hint clarifies that profiles / translations / FX keep their own TTLs when enabled

## [0.7.80] - 2026-07-22

### Fixed

- Game page remounts paint Steam / scores / GameStatus / Proton / SteamDB / similar from lookup cache in the same tick (no full skeleton flash on revisit)
- Steam GetItems is not re-fetched when `steamdb:media` is already cached; empty store assets are stored as a sentinel so later visits stay cache hits
- Pending cache writes flush on `pagehide` / tab hide; LRU access times persist with a short throttle

## [0.7.79] - 2026-07-22

### Added

- Spinner on page avatars while a mini-profile loads (starts on hover/preload, stays until fetch finishes even if the pointer leaves; same accent ring as Translate)

## [0.7.78] - 2026-07-22

### Changed

- Settings → UI **Hide Fuse ad slots**: also hides game-page incontent / review Fuse rows (not only homepage)
- Auto-translate reviews no longer expands collapsed review bodies (manual Translate still does)

### Fixed

- Hide Fuse no longer collapses the whole `#game-profile` layout (only dedicated ad rows)

## [0.7.77] - 2026-07-22

### Added

- Settings → **Profile**: dedicated tab for mini-profile hover cards and profile-page chrome
- Per-block toggles for profile page styling: header & avatar, tier chip, stats, navigation, favorites
- Settings → Profile: **Preload in viewport** for mini-profiles (off by default; fetches when avatars enter view)

### Changed

- Settings tab label shortened to **Profile** (was “User profile”)
- **User mini-profile cards** moved from General → Profile (hover cards only; profile-page styling is separate)

## [0.7.76] - 2026-07-22

### Changed

- Docs: split development and contributor guides into `DEVELOPMENT.md` and `CONTRIBUTING.md`; slimmed down `README.md`

## [0.7.75] - 2026-07-22

### Added

- Settings → Translation: **Auto-translate reviews** when a card enters the viewport (off by default)

## [0.7.74] - 2026-07-22

### Added

- Settings → **Translation**: Google Translate for game descriptions and reviews (target language, replace or below-original display; on by default)
- Review translation card in “below original” mode with fade-in; auto-expand collapsed reviews on Translate

## [0.7.73] - 2026-07-20

### Added

- Profile favorites showcase: tier frames, rank chips, hover lift; Favorite Games title accent
- Profile nav restyled as a tier-tinted pill bar (active tab uses tier gradient)

### Fixed

- Profile avatar no longer collapses (preserve Backloggd `padding-bottom` sizing)

## [0.7.72] - 2026-07-20

### Added

- Profile page tier chrome: header wash, avatar frame, tier chip with progress to next rank, tinted stats and nav accent (same Games Played tiers as mini-profile cards)

## [0.7.71] - 2026-07-20

### Added

- Hover mini-profile cards on user avatars (reviews, lists, activity): stats, rating bars, favorites, recent games, badges
- Card tiers by Games Played: Rookie → Bronze (25+) → Silver (50+) → Gold (100+) → Platinum (200+) → Diamond (300+) → Master (500+) → Legend (1000+)
- Settings → UI toggle **User mini-profile cards** (on by default)

## [0.7.70] - 2026-07-20

### Added

- Quick links: **GamesLike** (`gameslike.co/app/{steamAppId}/…`) when a Steam App ID is resolved; toggle under Settings → Links

## [0.7.69] - 2026-07-20

### Added

- Settings → About tab: script description, GitHub repository link, and author card (avatar, name, email)

## [0.7.68] - 2026-07-20

### Added

- Settings → Cache: fill percentage on the Cache tab badge and a prominent percent in the usage card (tone shifts at 70% / 90%)

## [0.7.67] - 2026-07-18

### Added

- Settings → UI: optional floating glass header for `#primary-nav` (off by default)

## [0.7.66] - 2026-07-18

### Added

- Settings → UI tab with option to hide Fuse / incontent homepage ad slots (off by default)

### Changed

- Settings panel: grouped lists, switch toggles, sliding tab indicator, and open/close animations
- Toasts appear at the top-right
- Settings dialog is larger (≈2× width / max height)

## [0.7.65] - 2026-07-18

### Fixed

- Game ID no longer injects into the Avg Rating `h1` (only title section headings)

## [0.7.64] - 2026-07-18

### Changed

- Toasts: title + body, type icon, dismiss button, and timed progress bar

## [0.7.63] - 2026-07-18

### Added

- Optional Backloggd game ID after the title (Settings → Game; click copies the numeric ID)

## [0.7.62] - 2026-07-18

### Changed

- Export preview: hide empty fields (CSV / Markdown list and JSON)

## [0.7.61] - 2026-07-18

### Added

- Export: fill **Franchise** from the SteamDB detail row when available

## [0.7.60] - 2026-07-18

### Removed

- SteamDB row hint about visiting SteamDB to load Technologies / Last Record Update

## [0.7.59] - 2026-07-18

### Fixed

- Technologies / Last Record Update: harvest from live SteamDB app pages into cache (remote SteamDB HTML is Cloudflare-blocked from Backloggd)

## [0.7.58] - 2026-07-18

### Changed

- SteamDB detail row: labeled fact list (Franchise / Supported Systems / Technologies / Last Record Update) with OS & tech chips

## [0.7.57] - 2026-07-18

### Changed

- Franchise, Supported Systems, Technologies, and Last Record Update combined into one **SteamDB** detail row (same multi-line layout as Steam)

## [0.7.56] - 2026-07-18

### Added

- Game page rows: **Franchise**, **Supported Systems** (Steam GetItems), **Technologies**, **Last Record Update** (best-effort SteamDB HTML when Cloudflare allows)
- Settings → Game: **Show SteamDB details** toggle

## [0.7.55] - 2026-07-18

### Changed

- Export rating text map: 2½★ Normal, 3★ Good, 3½★ Great, 4★/4½★ Excellent, 5★ Amazing

## [0.7.54] - 2026-07-18

### Added

- Settings → Game: **Show export button** (off by default)

### Changed

- Export dialog: JSON format preview renders as pretty-printed JSON

## [0.7.53] - 2026-07-18

### Added

- Export formats: Markdown (Notion-style title + property lines) and JSON (same fields as CSV)

## [0.7.52] - 2026-07-18

### Changed

- Export buttons match the Plus nav control (`btn btn-main` accent, no icon)

## [0.7.51] - 2026-07-18

### Changed

- Export dialog: Rating / Status format options moved into a collapsed “Additional settings” section

## [0.7.50] - 2026-07-18

### Added

- Export dialog: status format switch (Notion mapped statuses vs original Backloggd labels)

## [0.7.49] - 2026-07-18

### Added

- Export dialog: Copy button next to Download (CSV to clipboard)

## [0.7.48] - 2026-07-18

### Changed

- Export preview: ~2× wider on desktop; lists every CSV column in export order (including `Date start` / `Date end`)

## [0.7.47] - 2026-07-18

### Changed

- Export dialog: richer preview panel — top on small screens, right side on large screens

## [0.7.46] - 2026-07-18

### Removed

- `ID` column from Notion CSV export

## [0.7.45] - 2026-07-18

### Added

- Export button in the full log editor footer (platform, dates, rating, time from the modal)
- CSV fields `Date start`, `Date end`, and `Is DLC` (from `.game-parent-category`); Windows PC → PC

## [0.7.44] - 2026-07-18

### Fixed

- Export button icon (inline SVG; `fa-download` is missing from Backloggd’s Font Awesome kit)
- Export / Download primary buttons: teal accent instead of near-black fill

## [0.7.43] - 2026-07-18

### Changed

- Export rating text map: Amazing is only a full 5★; 4★ / 4½★ export as Excellent

### Added

- Export modal option for rating as text labels or numeric stars out of 5

## [0.7.42] - 2026-07-18

### Added

- Game page export button under the Steam header banner, with a format modal (CSV first)
- Notion-compatible CSV export: page metadata, Steam tags/source, and your Backloggd rating mapped to text labels (Terrible → Amazing)

## [0.7.41] - 2026-07-17

### Changed

- Steam sale price row: Steam-style green `-n%` badge, strikethrough original price, highlighted sale price, and clearer end-date chip

## [0.7.40] - 2026-07-17

### Added

- Per-type toggles for cover badges (price, Steam review %, Owned, Wishlist, GameStatus) under Settings → Lists
- Cover badges on Similar games cards (same chips as list grids; known Steam App ID path)

## [0.7.39] - 2026-07-17

### Added

- Toast notifications for settings save, cache clear, Fix match, and script-version cache reset

## [0.7.38] - 2026-07-17

### Added

- Country flags next to languages in the Interface language settings select

## [0.7.37] - 2026-07-17

### Fixed

- Opening Settings locks page scroll until the panel closes

## [0.7.36] - 2026-07-17

### Changed

- Settings tabs: dark-themed horizontal scrollbar and clearer active/hover states

## [0.7.35] - 2026-07-17

### Added

- Settings panel tabs (General / Game page / Lists / Links / Cache / Debug)

### Changed

- Navbar **Plus** and settings ON toggles use the solid accent green (same as Save)

## [0.7.34] - 2026-07-17

### Added

- GitHub Actions CI: build userscript, verify committed artifacts match `dist/`, upload build artifacts
- `npm run ci` / `npm run verify:artifacts`; Dependabot for npm and Actions

### Documentation

- Greasy Fork / ScriptCat listing links; note that catalog versions may lag behind the repo (prefer GitHub raw)

## [0.7.33] - 2026-07-17

### Changed

- Production build minifies JS and CSS (terser) — smaller installable userscript (~30% vs unminified)

## [0.7.32] - 2026-07-17

### Changed

- Source split into ESM modules under `src/` (`api/`, `features/`, `i18n/`, `styles/`, `utils/`) for easier maintenance

## [0.7.31] - 2026-07-17

### Changed

- Development toolchain: Vite + vite-plugin-monkey (`src/` → built `backloggd-plus.user.js` / `.meta.js`)

## [0.7.30] - 2026-07-17

### Added

- Settings toggle to hide the native Backloggd game stats block (`#game-stats`)

## [0.7.29] - 2026-07-17

### Changed

- Plus rating: per-source cell skeletons while scores load; score number and meter animate as averages update

## [0.7.28] - 2026-07-17

### Fixed

- Backloggd slugs collapse dotted acronyms (`S.T.A.L.K.E.R.` → `stalker`, not `s-t-a-l-k-e-r`)

## [0.7.27] - 2026-07-17

### Fixed

- Screenshots and Similar games strips scroll horizontally inside the column (no page-wide overflow); mouse wheel over the strip scrolls sideways

## [0.7.26] - 2026-07-17

### Changed

- Debug panel is collapsible and starts collapsed (keeps open state across in-page refreshes)

## [0.7.25] - 2026-07-17

### Changed

- Online player count is never cached — always fetched live from GetNumberOfCurrentPlayers

## [0.7.24] - 2026-07-17

### Added

- Debug mode: each enrichment section (and Similar games) gets hatch styling plus a Cache / Network / Mixed badge

### Changed

- Debug mode no longer skips the lookup cache, so cache-source badges reflect real hits

## [0.7.23] - 2026-07-17

### Fixed

- Player count cache now respects its 10-minute TTL (no longer reused for the full cache duration)

### Changed

- Unified lookup cache TTL handling (per-entry `ttlMs`, system keys for players / userdata / tag map)
- Cache persist prunes expired entries and LRU-evicts toward the soft 5 MB budget

### Added

- Settings cache hint documents all lookup sources and that `0` only disables the long lookup cache

## [0.7.22] - 2026-07-17

### Added

- Similar games strip under Screenshots (Steam More Like This) with tag match % and Backloggd links

## [0.7.21] - 2026-07-16

### Fixed

- Plus rating: OpenCritic numeric score is included again (HTML parse + legacy cache bust)
- Plus rating is hidden when Backloggd is the only available source

### Changed

- Plus rating loading state mirrors the final layout (score, meter, four source cells)

## [0.7.20] - 2026-07-16

### Changed

- Plus rating restored to full-width card with stretched score + source grid (less empty space)

## [0.7.19] - 2026-07-16

### Changed

- Plus rating tile matches native Avg Rating card size/style (compact column + source bars)

## [0.7.18] - 2026-07-16

### Changed

- Plus rating is a standalone tile before `#game-stats` (Steam / Metacritic / OpenCritic / Backloggd breakdown)

## [0.7.17] - 2026-07-16

### Added

- Game page: new «Avg rating» widget — average from Steam reviews, Metacritic, OpenCritic, and Backloggd

## [0.7.16] - 2026-07-16

### Changed

- GameStatus UI copy and internal CSS/status identifiers use neutral labels (ready / partial / pending)

## [0.7.15] - 2026-07-16

### Added

- Game cover in `#interaction-sidebar` opens the image viewer (prefers hi-res `data-src`; includes Steam gallery frames when available)

## [0.7.14] - 2026-07-16

### Fixed

- Image viewer: pan/drag works at 1× zoom (grab the image itself)

## [0.7.13] - 2026-07-16

### Changed

- Image viewer shows a spinner while switching images and prefetches nearby full-size frames

## [0.7.12] - 2026-07-16

### Changed

- Image viewer uses Backloggd CSS variables (`--back-field-selected`, `--back-interact`, …); filmstrip centered; click empty backdrop (not the image) closes the viewer

## [0.7.11] - 2026-07-16

### Changed

- Image viewer: reusable `openBlpImageViewer` with zoom/pan, keyboard shortcuts, and a highlighted filmstrip of the current group

## [0.7.10] - 2026-07-16

### Changed

- Screenshots gallery SteamDB link points to `/app/{id}/screenshots/`
- SteamDB cover is included in the gallery strip and opens the lightbox on click

## [0.7.9] - 2026-07-16

### Added

- Game page: Steam screenshots gallery after `#game-stats` (horizontal strip + lightbox; Steam store assets, same as SteamDB), with settings toggle

## [0.7.8] - 2026-07-16

### Fixed

- SteamDB title icon fade-in: `is-ready` opacity no longer loses to `#game-profile h1` CSS specificity

## [0.7.7] - 2026-07-16

### Changed

- SteamDB icon and cover show shimmer skeletons immediately on game pages, then fade in when assets load

## [0.7.6] - 2026-07-16

### Changed

- OpenCritic row: spacing between tier badge and score

## [0.7.5] - 2026-07-16

### Fixed

- OpenCritic row: when `api.opencritic.com` fails, resolve the game via DuckDuckGo HTML search and parse the OpenCritic game page (tier + Top Critic score)

## [0.7.4] - 2026-07-16

### Fixed

- Game page enrichment no longer remounts on every DOM mutation while skeletons load (OpenCritic / HLTB rows stopped flickering)

## [0.7.3] - 2026-07-16

### Added

- Game page Steam row: store categories from `appdetails` (Single-player, Multi-player, …) with settings toggle

## [0.7.2] - 2026-07-16

### Changed

- List/card badges fade to 25% opacity on cover hover (instead of fully hiding)

## [0.7.1] - 2026-07-16

### Changed

- List/card badges hide on cover hover so the artwork stays readable

## [0.7.0] - 2026-07-16

### Added

- Game page rows for **OpenCritic** (tier + Top Critic score) and **HowLongToBeat** (Main / Extra / Complete)
- **Steam Deck / ProtonDB** row — Deck Verified/Playable (from Steam GetItems) plus ProtonDB tier by App ID
- Steam sale **end date** and **recent low** price when Steam Store exposes them on the purchase option
- Quick links: **PCGamingWiki**, **IsThereAnyDeal**, **GOG DB** (same per-link toggles as IGDB / HLTB)

### Changed

- `@connect` expanded for HowLongToBeat, OpenCritic, and ProtonDB
- Settings toggles for OpenCritic, HLTB, and Deck/Proton rows

## [0.6.10] - 2026-07-16

### Changed

- SteamDB cover under Change cover is no longer a clickable link

## [0.6.9] - 2026-07-16

### Changed

- Settings: sticky header and footer; only the middle sections scroll

## [0.6.8] - 2026-07-16

### Fixed

- List/card lite Steam results are cached again as partial (`tagsLoaded=false`) without overwriting a valid full entry

## [0.6.7] - 2026-07-16

### Added

- Settings: stacked cache usage meter (full / partial / free) against a soft 5 MB budget

## [0.6.6] - 2026-07-16

### Added

- Settings: show current cache entry count in the Cache section (updates after Clear cache)

## [0.6.5] - 2026-07-16

### Fixed

- Steam title matching equates Roman and Arabic numerals (e.g. Baldur's Gate III ↔ Baldur's Gate 3)

## [0.6.4] - 2026-07-16

### Fixed

- Steam title matching no longer accepts spin-offs that only share a prefix (e.g. Minecraft → Minecraft Dungeons); drops weak `startsWith` / first-result fallbacks — use **Fix match** when needed

## [0.6.3] - 2026-07-16

### Fixed

- Steam tags missing on game pages after visiting a list card first (lite card fetch no longer overwrites cache without tags; full load backfills `tagsLoaded`)

## [0.6.2] - 2026-07-16

### Fixed

- List card badges no longer flicker/reload forever for games with no Steam match (empty result marked settled; session miss memory)

## [0.6.1] - 2026-07-16

### Added

- List/card badges: Steam review % (color-tiered; Metacritic score fallback when reviews are missing)

## [0.6.0] - 2026-07-16

### Added

- List/card badges on browse, search, journal, and other cover grids: Steam price, Owned, Wishlist, GameStatus (viewport-lazy, rate-limited)
- Manual Steam App ID override via **Fix match** on game pages (persisted per Backloggd slug)
- Steam Wishlist badge next to Owned (from `dynamicstore/userdata` `rgWishlist`; hidden when owned)
- Settings: Wishlist toggle, Lists & cards → cover badges

### Changed

- Steam userdata cache now stores owned + wishlist together (`steam:userdata`)

## [0.5.15] - 2026-07-16

### Changed

- Dropped SteamDB HTML scrape (no public API; Cloudflare blocks it). Icon/cover from Steam GetItems, players from GetNumberOfCurrentPlayers only

## [0.5.14] - 2026-07-16

### Changed

- Players online: read from SteamDB `#js-charts-button` first; call Steam `GetNumberOfCurrentPlayers` only if the page scrape misses

## [0.5.13] - 2026-07-16

### Changed

- SteamDB cover image no longer forces a 2:3 aspect-ratio

## [0.5.12] - 2026-07-16

### Fixed

- SteamDB icon/cover: use Steam GetItems `community_icon` + `header` (same CDN URLs as SteamDB) instead of search capsules / Cloudflare-blocked HTML scrape

## [0.5.11] - 2026-07-16

### Fixed

- SteamDB scrape uses current page selectors: `.pagehead-title img`, `.js-open-screenshot-viewer img`, `#js-charts-button`

## [0.5.10] - 2026-07-16

### Fixed

- Hide the GameStatus row when the game is not in the GameStatus database (including debug mode)

## [0.5.9] - 2026-07-16

### Changed

- Enrichment renders progressively: Steam price/reviews first, then tags, owned, SteamDB media/players, and GameStatus as each response arrives (no wait for the full batch)

## [0.5.8] - 2026-07-16

### Fixed

- GameStatus: Backloggd slugs ending in `--1` (e.g. `resident-evil-2--1`) try `-remake` first

## [0.5.7] - 2026-07-16

### Changed

- Debug Sources grouped by module (Page, Steam, SteamDB / players, GameStatus)

## [0.5.6] - 2026-07-16

### Changed

- Debug Sources marks URLs that the script actually requests (badge + yellow edge); requested entries listed first

## [0.5.5] - 2026-07-16

### Changed

- Debug Sources list shows what each URL is for (search, price, tags, ownership, SteamDB scrape, etc.)

## [0.5.4] - 2026-07-16

### Changed

- Debug mode shows a single panel with clickable source URLs and a full (untruncated) dump

## [0.5.3] - 2026-07-16

### Changed

- SteamDB title icon size is 32?32px

## [0.5.2] - 2026-07-16

### Fixed

- SteamDB app-icon goes into desktop `.game-title-section` `h1`; app-logo appends to `#logging-sidebar-section > div > div`

## [0.5.1] - 2026-07-16

### Fixed

- SteamDB icon injects into both desktop and mobile title `h1`s
- Cover mounts under `.game-cover` with library portrait fallback (logo.png alone was often invisible)
- Re-apply icon/cover after enrichment so MutationObserver does not wipe them

## [0.5.0] - 2026-07-16

### Added

- SteamDB extras on game pages: app icon before the title (`.app-icon`), logo under **Change cover** (`.app-logo`), and online players (`.header-thing-number` / Steam API)
- Settings toggles for icon, logo, and players
- `@connect steamdb.info` (HTML scrape with Steam CDN / players API fallback)

## [0.4.16] - 2026-07-16

### Fixed

- Metacritic `/game/{slug}/` strips Backloggd disambiguators (`--1`, `--2`, …)

## [0.4.15] - 2026-07-16

### Changed

- Metacritic score badge uses the same `/game/{slug}/` URL as quick links (no Steam metacritic URL)

## [0.4.14] - 2026-07-16

### Removed

- Wikipedia from quick links and settings toggles

## [0.4.13] - 2026-07-16

### Changed

- Metacritic score rendered as a color-tier badge (green / yellow / red)

## [0.4.12] - 2026-07-16

### Changed

- Metacritic quick link uses `/game/{slug}/` (from page slug or title) instead of search

## [0.4.11] - 2026-07-16

### Fixed

- Navbar **Plus** button height matches **Log a Game**; icon uses `fa-gear` (available in Backloggd’s Font Awesome set)

## [0.4.10] - 2026-07-16

### Changed

- Navbar settings control matches native **Log a Game** (`btn btn-main mb-2 my-sm-0 py-0`)

## [0.4.9] - 2026-07-16

### Fixed

- Do not cache Steam / GameStatus misses, request failures, or empty owned/tags error fallbacks

## [0.4.8] - 2026-07-16

### Changed

- Lookup cache is cleared automatically when `SCRIPT_VERSION` changes

## [0.4.7] - 2026-07-16

### Added

- Steam row: popular community tags (via `IStoreBrowseService/GetItems`, up to 12 chips)
- Settings toggle: show Steam tags
- `@connect api.steampowered.com`

## [0.4.6] - 2026-07-16

### Fixed

- GameStatus chips: strip quotes/brackets from protection and group labels; parse JSON-array payloads

### Changed

- Protection chips use a distinct highlight for known anti-tamper labels

## [0.4.5] - 2026-07-16

### Changed

- GameStatus badge no longer shows a favicon

## [0.4.4] - 2026-07-16

### Changed

- Steam search: session + guest requests run in parallel and results are merged
- If both miss and store region ≠ US, retry search with US and show a note on the Steam row

## [0.4.3] - 2026-07-16

### Changed

- Settings: Debug section moved to the bottom; Clear cache button uses panel button styles

## [0.4.2] - 2026-07-16

### Added

- Settings: **Debug mode** — under Steam / GameStatus rows shows match/fail reason and a truncated response dump (skips cache while enabled)

## [0.4.1] - 2026-07-16

### Added

- Settings panel shows the script version (`SCRIPT_VERSION`) next to the title

### Changed

- `AGENTS.md`: release checklist includes bumping `SCRIPT_VERSION`

## [0.4.0] - 2026-07-16

### Added

- Game pages: **GameStatus** row (status badge + protection chips), resolved via Steam App ID
- Settings toggle: show GameStatus
- `@connect gamestatus.info`

## [0.3.7] - 2026-07-16

### Changed

- Steam price no longer shows the Steam favicon

## [0.3.6] - 2026-07-16

### Changed

- Hide the Steam row entirely when the game is not found on Steam (no “Not found” message)

## [0.3.5] - 2026-07-16

### Fixed

- Steam lookup: if the session search finds nothing, retry as guest (no cookies) before showing “Not found”

## [0.3.4] - 2026-07-16

### Changed

- Steam row: owned badge, price, and reviews each on their own line

## [0.3.3] - 2026-07-16

### Changed

- Steam **Owned** status rendered as a compact green badge with checkmark

## [0.3.2] - 2026-07-16

### Added

- Game pages: Steam row shows **Owned** when the game is in your Steam library (session via `dynamicstore/userdata`)
- Settings toggle: show Steam owned status (requires Steam login in the same browser)

## [0.3.1] - 2026-07-16

### Added

- SteamDB app pages: Backloggd button in `nav.app-links` (next to Store / IGDB)
- Settings toggle: show Backloggd button on SteamDB

## [0.3.0] - 2026-07-16

### Added

- Steam Store / Community app pages: Backloggd button in `.apphub_OtherSiteInfo` (SteamDB-style `btnv6_blue_hoverfade`)
- Settings toggle: show Backloggd button on Steam

## [0.2.7] - 2026-07-16

### Added

- Settings: interface language (Auto / 10 locales)

## [0.2.6] - 2026-07-16

### Changed

- Navbar Plus button uses the same `gradient-btn` / `gradient-blue` style as **Log a Game** (`#add-a-game`)

## [0.2.5] - 2026-07-16

### Added

- Navbar **Plus** button (sliders icon) opens the settings panel
- Settings: per-link toggles for IGDB, Steam, SteamDB, Metacritic, OpenCritic, HLTB, Wikipedia

## [0.2.4] - 2026-07-16

### Added

- Quick links: SteamDB (`/app/{id}/` when resolved, otherwise search)

## [0.2.3] - 2026-07-16

### Changed

- Price and Reviews merged into one native **Steam** row (`$59.99 • Very Positive (93%)`)

## [0.2.2] - 2026-07-16

### Added

- Steam Reviews row: color by Steam review tier (blue positive / yellow mixed / orange-red negative)

## [0.2.1] - 2026-07-16

### Changed

- Game page enrichment uses native Backloggd detail rows (Price, Reviews, Metacritic, Links) instead of a single “Plus” dump
- Loading state uses shimmer skeletons; external links use site favicons and `•` separators like Genres

## [0.2.0] - 2026-07-16

### Added

- Game page **Plus** panel (after Platforms): Steam price, review summary, Metacritic score, and quick links
- Steam Store lookup via public APIs (`storesearch`, `appdetails`, `appreviews`) — no API keys required
- Quick links: IGDB (from page), Steam, Metacritic, OpenCritic, HowLongToBeat, Wikipedia
- Settings panel: Steam region, feature toggles, cache duration, clear cache
- Local cache for Steam lookups; Turbo / SPA re-scan on Backloggd navigation

## [0.1.0] - 2026-07-16

### Added

- Project scaffold: installable userscript, metadata companion, docs, and MIT license
- Bootstrap on `backloggd.com` / `www.backloggd.com` with styles, locale strings, settings stub, DOM scan, and MutationObserver
- Userscript manager menu entry for settings (opens GitHub until the settings panel lands)
