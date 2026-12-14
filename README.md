# Backloggd Plus

<!-- blp:readme -->

[English](README.md) · [Русский](README.ru.md) · [中文](README.zh.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md)

[![CI](https://github.com/NemoKing1210/backloggd-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/backloggd-plus/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-nemoking1210.github.io-fc6399?style=for-the-badge&labelColor=16181c)](https://nemoking1210.github.io/backloggd-plus/)
[![Install userscript](https://img.shields.io/badge/Install-userscript-7c5cff?style=for-the-badge)](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js)
[![Greasy Fork](https://img.shields.io/badge/Greasy_Fork-587296-1a1d24?style=for-the-badge&labelColor=670000)](https://greasyfork.org/ru/scripts/587296-backloggd-plus)
[![ScriptCat](https://img.shields.io/badge/ScriptCat-7077-1a1d24?style=for-the-badge&labelColor=f59e0b)](https://scriptcat.org/ru/script-show-page/7077)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/backloggd-plus/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-0.10.0-green?style=for-the-badge)](https://github.com/NemoKing1210/backloggd-plus/blob/main/CHANGELOG.md)

<!-- /blp:readme -->

A userscript that extends [Backloggd](https://www.backloggd.com) with extra game information, richer UI, and quality-of-life improvements — without leaving the site.

Website: [nemoking1210.github.io/backloggd-plus](https://nemoking1210.github.io/backloggd-plus/) — landing page, documentation in every language, and release notes.

Compatible with [Tampermonkey](https://www.tampermonkey.net/), [Violentmonkey](https://violentmonkey.github.io/), [Greasemonkey](https://www.greasespot.net/), [ScriptCat](https://scriptcat.org/), and other managers that support the `// ==UserScript==` metadata block.

Also listed on [Greasy Fork](https://greasyfork.org/ru/scripts/587296-backloggd-plus) and [ScriptCat](https://scriptcat.org/ru/script-show-page/7077).

> **Note:** Catalog pages on Greasy Fork / ScriptCat may lag behind this repository — I don’t always manage to push every release there right away. Sorry about that. For the newest build, prefer the [GitHub raw install URL](#quick-install) (or clone and `npm run build`). The script’s `@updateURL` / `@downloadURL` also point at GitHub `main`.

> **Status:** early (`0.10.0`). Backloggd enrichment + list badges + Steam / SteamDB → Backloggd buttons.

## Screenshots

The real userscript running on a live Backloggd game page.

![Backloggd Plus settings panel with General, Profile, Game page, Game card, Translation, Cache, Debug and About tabs](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/settings-panel.png)

| | |
|---|---|
| ![Steam rows on a Backloggd game page](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/game-page-steam.png)<br>**Game page rows** — Steam owned · price · reviews · tags and categories, SteamDB details, Metacritic, Deck/Proton, players, GameStatus | ![Plus rating, screenshots gallery and similar games](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/game-page-stats.png)<br>**Scores & extras** — Plus rating average, Steam screenshots gallery, similar games with cover badges |
| ![Settings search filtering every tab](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/settings-search.png)<br>**Settings search** — filters every tab at once; matches highlighted, results grouped by tab | ![Quick links row with built-in and custom links](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots/quick-links.png)<br>**Quick links** — built-in sites plus your own URL templates, shown as links or buttons |

Also on game pages: skeletons while data loads, translate buttons, Fix match, game ID, SteamDB icon and cover, export (Notion CSV / Markdown / JSON), and hover mini-profiles on covers.

## Quick install

1. Install a userscript manager ([Tampermonkey](https://www.tampermonkey.net/), [Violentmonkey](https://violentmonkey.github.io/), or [ScriptCat](https://scriptcat.org/) recommended).
2. Install from GitHub (raw URL below), [Greasy Fork](https://greasyfork.org/ru/scripts/587296-backloggd-plus), or [ScriptCat](https://scriptcat.org/ru/script-show-page/7077).

**Install URL (GitHub — newest):**

```
https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js
```

[![Install](https://img.shields.io/badge/⬇_Install-GitHub_raw-1a1d24?style=for-the-badge&labelColor=7c5cff)](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js)
[![Install on Greasy Fork](https://img.shields.io/badge/⬇_Install-Greasy_Fork-1a1d24?style=for-the-badge&labelColor=670000)](https://greasyfork.org/ru/scripts/587296-backloggd-plus)
[![Install on ScriptCat](https://img.shields.io/badge/⬇_Install-ScriptCat-1a1d24?style=for-the-badge&labelColor=f59e0b)](https://scriptcat.org/ru/script-show-page/7077)

> **Which build?** The GitHub install URL above serves the readable, unminified script. A compact [`backloggd-plus.user.min.js`](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.min.js) mirror is also published for local installs. Both share `@name`, `@namespace` and `@version`, so installing one replaces the other — use the readable build for Greasy Fork.

### Install from URL (dashboard)

| Manager | Path |
|---------|------|
| Tampermonkey | Dashboard → **Utilities** → **Install from URL** |
| Violentmonkey | Dashboard → **+** → **Install from URL** |
| Greasemonkey | Add-on menu → **New User Script** → paste the raw URL |
| ScriptCat | [Script page](https://scriptcat.org/ru/script-show-page/7077) → **Установить скрипт**, or install the [extension](https://scriptcat.org/) and use the GitHub raw URL |

Paste the [GitHub install URL](#quick-install) above when installing from a manager dashboard. Catalog installs: [Greasy Fork](https://greasyfork.org/ru/scripts/587296-backloggd-plus) · [ScriptCat](https://scriptcat.org/ru/script-show-page/7077).

### Manual install

1. Open the built [`backloggd-plus.user.js`](https://github.com/NemoKing1210/backloggd-plus/blob/main/backloggd-plus.user.js) in this repository (or run `npm run build` after cloning).
2. Copy the entire file contents.
3. In your userscript manager, create a new script and paste the code.
4. Save and enable the script.

## Updates

The script includes `@updateURL` and `@downloadURL` metadata pointing to the raw GitHub file. Supported managers check for updates automatically.

Release steps for maintainers: see [DEVELOPMENT.md § Releases](https://github.com/NemoKing1210/backloggd-plus/blob/main/DEVELOPMENT.md#releases).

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

## Development & contributing

- [DEVELOPMENT.md](https://github.com/NemoKing1210/backloggd-plus/blob/main/DEVELOPMENT.md) — local setup, repo layout, metadata, permissions, releases
- [CONTRIBUTING.md](https://github.com/NemoKing1210/backloggd-plus/blob/main/CONTRIBUTING.md) — PR guidelines, conventions, localization, contributors
- [AGENTS.md](https://github.com/NemoKing1210/backloggd-plus/blob/main/AGENTS.md) — architecture notes for AI coding agents
- [SECURITY.md](https://github.com/NemoKing1210/backloggd-plus/blob/main/SECURITY.md) — how to report a vulnerability privately, scope, and how the script handles your data

```bash
npm install
npm run dev      # Vite serve — install the generated "dev:" userscript
npm run build    # Production → dist/ + copy to repo root
npm run ci       # Same checks as GitHub Actions
```

## Affiliation

This project is **not affiliated** with Backloggd. It is an independent community userscript.

## License

[MIT](https://github.com/NemoKing1210/backloggd-plus/blob/main/LICENSE) — Copyright (c) 2026 NemoKing
