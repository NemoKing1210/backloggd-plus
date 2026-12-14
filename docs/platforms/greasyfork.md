# Backloggd Plus

Userscript that extends [Backloggd](https://www.backloggd.com) with extra game information, richer UI, and quality-of-life improvements — without leaving the site.

> **Note:** This catalog page may lag behind GitHub. For the newest build, prefer the [GitHub raw install URL](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js). The script’s `@updateURL` / `@downloadURL` also point at GitHub `main`.

> **Which build?** This listing publishes the readable, unminified `backloggd-plus.user.js`. The GitHub release also ships a compact [`backloggd-plus.user.min.js`](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.min.js) mirror for local installs only. Both share `@name`, `@namespace` and `@version`, so installing one replaces the other.

> **Status:** early. Backloggd enrichment + list badges + Steam / SteamDB → Backloggd buttons.

**Links**

- Website: https://nemoking1210.github.io/backloggd-plus/
- Greasy Fork: https://greasyfork.org/scripts/587296-backloggd-plus
- GitHub: https://github.com/NemoKing1210/backloggd-plus
- Install (newest): https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js
- Changelog: https://github.com/NemoKing1210/backloggd-plus/blob/main/CHANGELOG.md

## Screenshots

<p align="center">
  <img src="https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/settings-panel.png" alt="Settings panel — General, Profile, Game page, Game card, Translation, Cache, Debug and About tabs" width="900" />
  <br />
  <em>Settings — every feature has a toggle or field, with search across all tabs</em>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/game-page-steam.png" alt="Game page — Steam enrichment, SteamDB, Metacritic, Deck/Proton, players, GameStatus" width="900" />
  <br />
  <em>Game page — Steam (owned · price · reviews · tags), SteamDB, Metacritic, Deck/Proton, players, GameStatus</em>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/game-page-stats.png" alt="Game page — Plus rating, screenshots gallery, and similar games" width="900" />
  <br />
  <em>Game page — Plus rating average, Steam screenshots gallery, similar games with cover badges</em>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/settings-search.png" alt="Settings search filtering every tab and highlighting matches" width="800" />
  <br />
  <em>Settings search — filter every tab at once; matches highlighted, results grouped by tab</em>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/quick-links.png" alt="Quick links row with built-in and custom links" width="900" />
  <br />
  <em>Quick links — built-in sites plus your own URL templates, shown as links or buttons</em>
</p>

## Features

**Home page (`/`):**

- Per-block visibility (Settings → Home page): turn off Widgets, Popular with friends, Latest from friends, Recently trending, Latest news, Friend reviews, Popular reviews, Friend lists, Popular lists, and Coming soon / Recently anticipated / Sleeper hits; guest landing blocks (promo banner, hero & site stats, cover marquee, "What is Backloggd?", feature showcases) can be hidden too

**Game pages (`/games/{slug}/`):**

- Native detail rows under Platforms — **Steam** (owned · wishlist · price · sale end / recent low · reviews · tags), **SteamDB** (franchise · systems · technologies · last record update), **Metacritic**, **OpenCritic**, **HLTB**, **Deck / Proton**, **Players**, **GameStatus**, **Links**
- **Fix match** — override the automatic Steam App ID when store search is wrong (saved per slug); leave the App ID blank to mark a game as not on Steam
- SteamDB visuals: app icon before the title, logo under **Change cover**, online player count
- SteamDB details row: franchise / OS from Steam store APIs; technologies & last record update from SteamDB when reachable
- Export button under the Steam header and in the log editor (optional; Settings → Game; Notion CSV / Markdown / JSON)
- Optional Backloggd game ID after the title (Settings → Game; click to copy)
- Translate buttons on the game description and review cards (Settings → Translation; Google Translate)
- Steam header / community icon on game pages; screenshot gallery after game stats
- Similar games under screenshots (Steam More Like This) with tag match %; cards link to Backloggd and can show the same cover badges as list grids
- Skeleton placeholders while Steam / GameStatus / score data loads
- Quick links with favicons (IGDB, Steam, SteamDB, Metacritic, OpenCritic, HLTB, PCGamingWiki, IsThereAnyDeal, GOG DB, GamesLike); reorder them by dragging, and add your own links from a URL template (`{title}` with a format of your choice, `{slug}`, `{appid}`, `{year}`, `{id}`) with an optional custom icon
- Steam **Owned** / **Wishlist** badges when you are logged into Steam in the same browser (no API key)
- GameStatus status badges on game pages and cover grids
- Works without API keys (Steam Store public endpoints + session userdata + GameStatus / HLTB / ProtonDB public APIs; OpenCritic found via PCGamingWiki, optional own RapidAPI key in Settings)

**Lists / search / journal (cover grids):**

- Compact badges on `.game-cover` cards — price, Steam review %, Owned, Wishlist, GameStatus (lazy-loaded in viewport; per-type toggles in Settings → Game card)
- Mini-profile on covers (hover by default; or right-click / Shift + click) — title, Backloggd rating, platforms, Steam price/reviews, GameStatus, quick links; card tier (Rookie → Legend) follows the Backloggd rating (optional viewport preload)
- Same cover badges / mini-profiles on Similar games cards (game page strip)

**Steam app pages** (`store.steampowered.com/app/*`, `steamcommunity.com/app/*`):

- Backloggd icon button in `.apphub_OtherSiteInfo` (same style as SteamDB / Community Hub)
- Link built from the Steam URL slug or game title

**SteamDB app pages** (`steamdb.info/app/*`):

- Backloggd button in `nav.app-links` (same `.btn` style as Store / IGDB)
- Prefers IGDB slug from the page when available

**Settings** (navbar **Plus** on Backloggd / userscript manager menu):
- Docked right-hand rail that pushes the page instead of covering it: vertical icon tabs, resizable 360–760 px (pointer and keyboard), compact and full-width modes; width and last tab remembered
- Live preview: every change applies to the page as you edit. Cancel restores the saved state and Save persists without reloading — Site language is the one exception and reloads on save
- Preview boards: pinned to the top of the scrolling panel and collapsible, so a long tab keeps its miniature visible; every tab except Cache and Debug shows a miniature Backloggd UI that reacts to the draft and outlines the control you hover or focus
- Page spotlight: hovering or focusing a setting highlights the real block it controls; when that setting hides the block, it is revealed for the peek and restored when you move away

- Tabbed panel: General · Home page · User profile · Game page · Game card · Translation · Cache · Debug · About
- Settings search: type in the box (or press `/` / `Ctrl+K`) to filter every tab at once — matches in labels and hints are highlighted, results are grouped by tab, `Esc` clears
- Interface language (Auto or fixed locale)
- Home page: per-block visibility for the signed-in feed and the guest landing (widgets, friend blocks, reviews, lists, trending, news, the Coming soon trio, promo banner, hero, cover marquee, showcases)
- User profile: mini-profile cards on avatars and usernames (hover by default; or right-click / Shift + click; optional viewport preload); game covers inside the card (favorites / recent) open the game mini-profile; tier skin by games played can be turned off; profile-page tier chrome with per-block toggles (header, tier chip, stats, nav, favorites)
- Steam store region (price currency)
- Toggles for Steam / owned / wishlist / tags / Metacritic / OpenCritic / HLTB / Deck·Proton / GameStatus / players / SteamDB icon & logo / screenshots gallery / similar games / native game stats block / game ID / translation (description & reviews) / list cover badges (per type) / game mini-profile hover cards / links / Steam & SteamDB Backloggd buttons
- Debug mode: one panel with clickable source links and a full response dump
- Per-site link visibility (IGDB, Steam, SteamDB, Metacritic, OpenCritic, HLTB, PCGamingWiki, IsThereAnyDeal, GOG DB, GamesLike)
- Cache duration + clear cache (expired prune + LRU soft limit; library/tag map keep short TTLs; online players are live)

## Supported pages

| Site | URL pattern |
|------|-------------|
| Backloggd | `https://www.backloggd.com/*` |
| Backloggd (apex) | `https://backloggd.com/*` |
| Steam Store (app) | `https://store.steampowered.com/app/*` |
| Steam Community (app) | `https://steamcommunity.com/app/*` |
| SteamDB (app) | `https://steamdb.info/app/*` |

## Updates

The script includes `@updateURL` and `@downloadURL` metadata pointing to the raw GitHub file. Supported managers check for updates automatically.

## Contributors

Thanks to everyone who helps improve Backloggd Plus:

- [Nikitamce](https://github.com/Nikitamce)
- [MaksVolkov7863](https://github.com/MaksVolkov7863)

## Affiliation

This project is **not affiliated** with Backloggd. It is an independent community userscript.

## License

[MIT](https://github.com/NemoKing1210/backloggd-plus/blob/main/LICENSE) — Copyright (c) 2026 NemoKing
