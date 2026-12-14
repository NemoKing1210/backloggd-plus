# AGENTS.md — Backloggd Plus

Instructions for AI coding agents working in this repository.

## Project

Userscript that extends [Backloggd](https://www.backloggd.com) with extra game information, richer UI, and quality-of-life features. Compatible with Tampermonkey, Violentmonkey, Greasemonkey, [ScriptCat](https://scriptcat.org/), and similar managers.

Listed on:
- Greasy Fork: https://greasyfork.org/ru/scripts/587296-backloggd-plus
- ScriptCat: https://scriptcat.org/ru/script-show-page/7077

Catalog mirrors may lag behind `main`; GitHub raw / `@updateURL` is the source of truth for the newest version.

Built with [Vite](https://vitejs.dev/) + [vite-plugin-monkey](https://github.com/lisonge/vite-plugin-monkey).

- **Source:** `src/main.js`
- **Canonical install artifacts (committed):** `backloggd-plus.user.js` (readable — the file to publish on Greasy Fork / ScriptCat), `backloggd-plus.user.min.js` (minified mirror for local installs, never uploaded to Greasy Fork), `backloggd-plus.meta.js` (metadata mirror for the readable build; also `@downloadURL` / `@updateURL`)
- **Version source of truth:** `package.json` `version` (userscript header + `SCRIPT_VERSION`)
- **Docs:** `README.md` (English, canonical) and localized `README.<locale>.md` (`ru`, `zh`, `es`, `pt`, `de`, `fr`, `ja`, `ko`, `pl`), `DEVELOPMENT.md`, `CONTRIBUTING.md`, `CHANGELOG.md` (Keep a Changelog + SemVer), `TODO.md` (task backlog + workflow), `docs/screenshots/`, `docs/platforms/` (Greasy Fork / ScriptCat listing copy)
- **Website:** https://nemoking1210.github.io/backloggd-plus/ — Eleventy site in `site/` (landing, docs, updates in all 10 languages); docs are generated from the READMEs and the updates page from `CHANGELOG.md`
- **License:** MIT

Edit source under `src/`, then run `npm run build` to refresh the root install files. Do not hand-edit the built `.user.js` / `.user.min.js` / `.meta.js`.

When user-facing README content changes (features, screenshots, status, supported pages, install/update notes, contributors, affiliation), keep `docs/platforms/greasyfork.md` and `docs/platforms/scriptcat.md` in sync — those files are the paste-ready Additional info for the catalog listings — and update the localized `README.<locale>.md` files too. Prefer absolute GitHub/`raw.githubusercontent.com` URLs in README and platform docs so images and links work outside the repo.

## Repository layout

```text
backloggd-plus/
├── src/
│   ├── main.js              # Bootstrap / init
│   ├── constants.js         # Keys, URLs, DEFAULT_SETTINGS
│   ├── state.js             # Mutable settings / locale / cache handles
│   ├── settings.js          # load/save settings, link helpers
│   ├── cache.js             # GM lookup cache + overrides
│   ├── gm.js                # GM_xmlhttpRequest wrapper
│   ├── i18n/                # TRANSLATIONS (locales/*.js) + locale helpers
│   ├── utils/               # html, title match, debounce, slug, custom-links (quick-link templates / order), card-morph (shared mini-profile soft update)
│   ├── styles/              # CSS (injected via vite-plugin-monkey)
│   ├── api/                 # Steam, SteamDB meta, HLTB, OpenCritic, ProtonDB, GameStatus
│   └── features/            # Enrichment, gallery, cards, settings UI, toasts, host pages
├── scripts/
│   ├── copy-dist.mjs        # Copies dist → root after build
│   ├── verify-artifacts.mjs # CI: dist ↔ root + git freshness
│   └── lib/artifacts.mjs    # Shared artifact filenames
├── site/                    # Eleventy website: landing, docs, updates (10 locales)
│   ├── lib/                 # config, docs/changelog parsers, locale validation
│   ├── src/                 # Nunjucks templates, locale JSON, CSS/JS, _data
│   ├── test/                # node --test build + parser tests
│   └── eleventy.config.js
├── docs/
│   ├── screenshots/         # README / catalog preview images
│   └── platforms/           # Greasy Fork / ScriptCat listing descriptions
├── .github/
│   ├── workflows/ci.yml     # Build + verify committed artifacts
│   └── dependabot.yml
├── dist/                    # Vite output (gitignored)
├── backloggd-plus.user.js       # Built readable userscript (committed, Greasy Fork)
├── backloggd-plus.user.min.js   # Built minified mirror (committed, local installs)
├── backloggd-plus.meta.js       # Built metadata-only mirror for update checks
├── package.json
├── vite.config.js
├── README.md                # User-facing install + features (English)
├── README.<locale>.md       # Localized READMEs: ru, zh, es, pt, de, fr, ja, ko, pl
├── DEVELOPMENT.md           # Local setup, layout, releases
├── CONTRIBUTING.md          # PR guidelines + contributors
├── SECURITY.md              # Vulnerability reporting + security model
├── CHANGELOG.md
├── TODO.md                  # Task backlog (planned / in progress / done)
├── LICENSE
├── AGENTS.md                # This file (cross-tool agent instructions)
└── CLAUDE.md                # Claude Code entry → imports AGENTS.md
```

## Architecture (high level)

1. Match Backloggd and Steam app pages at `document-idle`.
2. On **Backloggd:** bootstrap styles, settings, DOM scan, `MutationObserver`, and Turbo/href SPA hooks.
3. **Game pages:** inject native detail rows after `#game-page-platforms` (`Steam` = owned · wishlist · price · sale end/recent low · reviews · categories · tags, `SteamDB` = franchise · supported systems · technologies · last record update, `Metacritic`, `OpenCritic`, `HLTB`, `Deck/Proton`, `Players`, `GameStatus`, `Links` — built-in sites plus user-defined URL templates, reorderable in Settings → Game via `linkOrder` / `customLinks`, see `utils/custom-links.js`); SteamDB icon before `h1`, optional Backloggd game ID after the title from `#game-page-meta[data-game-id]` when Settings → Game → Show game ID is on (click copies numeric ID); logo under **Change cover** (shimmer skeletons first, fade in when assets load) with an **Export** button beneath it and in the log editor footer when Settings → Game → Show export is on (modal → Notion CSV / Markdown / JSON; text/numeric rating; Date start/end, Platform Windows PC→PC, Is DLC from log modal); Steam screenshots gallery after `turbo-frame#game-stats` (store `appdetails` screenshots; reusable `openBlpImageViewer` lightbox with zoom/pan/filmstrip); similar games strip under screenshots (`IStoreQueryService/MoreLikeThis` + weighted tag Jaccard %; cards → Backloggd; same cover badges as list grids when enabled); resolve title + IGDB link from DOM. Skeletons while Steam/GS/scores load; rows paint progressively as each source returns; link favicons via Google s2. **Fix match** stores a per-slug Steam App ID override (`blp_steam_overrides`).
4. **List/cover grids:** viewport-lazy badges on `.game-cover` (price / Steam review % / owned / wishlist / GameStatus; per-type toggles under Settings → Game card) with request concurrency limits; hover mini-profile popover (Backloggd game page parse + Steam lite / GameStatus; `showGameMiniProfile` / optional preload; cache `game:mini:{slug}`); on the game page, the same badge + mini-profile pipeline targets Similar games covers instead.
5. On **Steam** app pages: inject a SteamDB-style Backloggd button into `.apphub_OtherSiteInfo` (slug from Steam URL or title).
6. On **SteamDB** app pages: inject a `.btn` into `nav.app-links` (prefer IGDB slug from the page); harvest Franchise / Systems / Technologies / Last Record Update from the live info table into the GM lookup cache for Backloggd.
7. Steam enrichment: optional override App ID, else parallel `storesearch` (session + guest) → merge items → pick best app with strict title scoring (exact / edition-suffix only; reject prefix spin-offs like Minecraft→Dungeons; no first-result fallback) → `appdetails` + `appreviews` + popular tags / platforms / purchase options / franchise (`IStoreBrowseService/GetItems` with `include_basic_info` + `tagdata/populartags`) via `GM_xmlhttpRequest` (`@connect store.steampowered.com`, `api.steampowered.com`). If both miss and region ≠ US, retry search with `cc=US` and note it on the Steam row. Ownership + wishlist via `dynamicstore/userdata` (`rgOwnedApps`, `rgWishlist`) using the browser Steam session (no API key).
8. Steam extras (after Steam App ID): icon/cover from Steam `GetItems` (`community_icon` + `header`); players from `GetNumberOfCurrentPlayers`; Deck compat + supported OS from `platforms`; ProtonDB tier from `protondb.com/api/v1/reports/summaries/{appId}.json`. Franchise / Supported Systems primarily from Steam GetItems. Technologies / Last Record Update from SteamDB app HTML — remote GM fetch is often Cloudflare-blocked; when the userscript runs on `steamdb.info/app/*`, harvest the info table into `blp_cache_v1` (`steamdb:meta:{appId}`) so Backloggd can read it. Do not scrape SteamDB `/api/*`.
9. GameStatus enrichment (after Steam App ID): slug candidates — Backloggd `--1` → `-remake` first, then store URL / title / page slug → `GET gamestatus.info/back/api/gameinfo/game/{slug}/` (match `steam_prod_id`, ≤2 attempts, 404 = miss). Status chips: ready / partial / pending / release-today (`@connect gamestatus.info`).
10. Score enrichment (by title): OpenCritic — optional user RapidAPI key (Settings → Game → OpenCritic source) first, else PCGamingWiki article wikitext (`Infobox game/row/reception|OpenCritic|id/slug`) → OpenCritic game page parse, else DuckDuckGo HTML search (`@connect opencritic-api.p.rapidapi.com`, `www.pcgamingwiki.com`, `opencritic.com`, `html.duckduckgo.com`); the API key is never exported; HowLongToBeat bleed init + search (`@connect howlongtobeat.com`) with title match scoring.
11. Cache in `GM_getValue` / `GM_setValue` (`blp_cache_v1`); settings in `blp_settings` (incl. per-link toggles). Unified `getCached` / `setCached` with per-entry `ttlMs` and access time (`at`) for LRU. Cache successful Steam / GameStatus / SteamDB media / SteamDB meta / screenshots / similar games / HLTB / OpenCritic / ProtonDB hits only — do not persist misses or request errors. Do **not** cache live player counts. Userdata / tag map use fixed short TTLs (independent of `cacheHours`). Persist debounces, prunes expired entries, and LRU-evicts toward a soft ~5 MB budget (pins userdata + tag map). Saves merge this tab's dirty keys onto the freshest stored value (never write a stale snapshot) and follow other tabs via `GM_addValueChangeListener`; Steam title lookups try the year-keyed entry, then the yearless one (`steamTitleCacheKeys`).
12. UI strings in `TRANSLATIONS` / browser locale; settings via navbar **Plus** button (`btn btn-main`, same as **Log a Game**) and `GM_registerMenuCommand`. Settings search (`features/settings-search.js`) indexes the panel DOM at open (toggles / fields / whole groups) — new settings are searchable automatically if they use `toggleHtml` / `fieldHtml` inside `groupHtml`. Toast host (`showToast` / `queueToast`) for settings save, cache clear, Fix match, and version-bump cache wipe. Debug mode keeps using the lookup cache and marks each enrichment section with hatch + Cache/Network/Mixed badge (`_cache` is ephemeral, not persisted).

**Home page (`/`):** Settings → Home page hides native blocks (widgets, Popular with friends, friends activity, reviews, lists, trending, news, the Coming soon trio, and the guest landing blocks) through `data-blp-home` / `data-blp-home-hidden` root attributes and `:has()` rules in `styles/main.css`. `features/homepage.js` sets the tokens on every scan; hidden blocks are matched by Backloggd ids / "See More" hrefs, so no DOM is rewritten.

Keep rate limits polite: cache TTLs, request dedupe (`inflight`), debounce on DOM rescans. Do not add IGDB/Twitch credentials unless the user asks for API-backed enrichment.

**Website (`site/`):** Eleventy 3 + Nunjucks. One page set per locale (`/{{locale}}/`, `/{{locale}}/docs/`, `/{{locale}}/updates/`) plus a language-detecting root redirect, `404.html`, `sitemap.xml` and `robots.txt`. `lib/docs.js` parses each `README*.md` (marker block stripped, canonical heading ids from `lib/sections.js`, relative links → GitHub blob, screenshots → site assets); `lib/changelog.js` parses `CHANGELOG.md` into the newest six releases. Copy lives in `src/locales/*.json` with a parity test; `src/_data/site.js` exposes base path, origin, version and asset hash. Styles follow Backloggd tokens (`src/assets/styles.css`).

## Conventions

- Vanilla JS ESM modules under `src/`; no frameworks. Import GM APIs from `$` (`vite-plugin-monkey/dist/client`).
- Prefer existing patterns: put shared constants in `constants.js`, locale strings in `i18n/`, APIs in `api/`, UI hooks in `features/`. Mutable runtime state lives in `state.js` (`export let` live bindings). Keep locale maps, DOM helpers, and cache helpers close to their callers.
- Match Backloggd’s look where possible when injecting UI.
- Do not expand `@connect` or `@grant` beyond what is needed (declare in `vite.config.js` `userscript`; grants also auto-detected from `$` imports).
- Userscript metadata lives in `vite.config.js` — not hand-written in built files.
- Do not commit localhost `@updateURL` / `@downloadURL` values.
- After changing source or metadata, run `npm run build` so root `.user.js` / `.user.min.js` / `.meta.js` stay in sync.
- `npm run build` runs Vite twice: the default pass is bundled but **not minified** (Greasy Fork rejects minified code), and `--mode min` produces `backloggd-plus.user.min.js` with Terser. The readable pass also splits the plugin's single inline-CSS string into rule-sized chunks so no generated line looks minified; the min pass leaves it alone. Edit `src/` for readable code, not the committed bundles.
- `backloggd-plus.user.js` is the file for Greasy Fork / ScriptCat. Never upload `.user.min.js` there: both builds share `@name` / `@namespace` / `@version`, so installing one replaces the other.

## Task workflow (`TODO.md`)

`TODO.md` is the task backlog: the single place for planned, in-progress, and recently completed work. `CHANGELOG.md` is the history of what shipped; `TODO.md` is the queue of what comes next. Read it before starting any feature, fix, or refactor.

1. **Read `TODO.md` first.** Pick the highest-priority unblocked task that matches the request. If the request is not already an entry, add one (use the template in `TODO.md`) before writing code. Describe it in detail — close to a plan, not a one-line reminder: context and current behavior, desired behavior, affected files/modules/DOM hooks/APIs, constraints (cache, i18n, permissions), risks, and references. The entry must stand on its own so a later session can execute it without re-discovering the context.
2. **Write the plan before touching code.** Fill in the entry's **Plan** field: numbered steps, files/modules to touch, cache / i18n / permission impact, risks, and verification commands. Keep it specific enough to follow without re-reading the original conversation, and update it with anything learned during implementation. For multi-step or risky work, use plan mode and get approval first. No implementation starts without a written plan.
3. **Move the entry to In progress** and set `**Status:** In progress`. Work one task at a time; keep unrelated refactors out of it.
4. **Implement in small increments** following § Conventions and § Architecture. Keep the diff inside the task's scope.
5. **Verify before claiming completion.** `npm run build` and `npm run ci` must pass; check the affected page/feature manually where practical. Never mark a task done on an unverified claim.
6. **Ship user-visible work** through § Releases (version bump, rebuild, `CHANGELOG.md`, README / platform docs).
7. **Close the entry.** Tick the **Done when** checklist, log version + date under **Done (unreleased)**, and delete the entry once the release is cut into `CHANGELOG.md`. If blocked, add `**Blocked by:**` with the reason.
8. **Keep it honest.** Do not silently drop tasks, do not mark done with unmet criteria, and do not promote speculative work out of **Ideas (P3)** without approval.

## Releases

When shipping a user-visible change:

1. Bump `version` in `package.json` (single source of truth for `@version` and `SCRIPT_VERSION`).
2. Run `npm run build` to regenerate `backloggd-plus.user.js`, `backloggd-plus.user.min.js`, and `backloggd-plus.meta.js`.
3. Add a Keep a Changelog entry in `CHANGELOG.md`.
4. Update README version badge / docs if they mention the version or new behavior.
5. If README user-facing copy changed, update `docs/platforms/greasyfork.md` and `docs/platforms/scriptcat.md` to match.
6. Close the shipped entries in `TODO.md` (done checklist, version + date, then remove them after the release is recorded here).

Changing `SCRIPT_VERSION` (via `package.json`) also clears the lookup cache on next run (`blp_cache_script_version`).

## Localization

UI locales: `en`, `ru`, `zh`, `es`, `pt`, `de`, `fr`, `ja`, `ko`, `pl` (plus `auto` = browser).

- Default `uiLocale` is `auto`; users can override in Settings → General.
- Add every new user-facing string to **all** `TRANSLATIONS` locales.
- Keep localized `@name` / `@description` in `vite.config.js` aligned when changing the product description.

## Do not

- Hand-edit committed `backloggd-plus.user.js` / `backloggd-plus.user.min.js` / `backloggd-plus.meta.js` (always rebuild).
- Publish `backloggd-plus.user.min.js` on Greasy Fork, or minify the readable artifact by hand (Greasy Fork requires readable code).
- Add TypeScript or a frontend framework unless explicitly requested.
- Imply affiliation with Backloggd in docs or UI copy.
- Break Backloggd’s native navigation, forms, or list/infinite-scroll behavior.
- Start implementation without a plan in `TODO.md`, or leave a completed task's checklist unticked.
- Record a task in `TODO.md` as a vague one-liner; capture the context and a plan sketch so it survives across sessions.

## Local testing

```bash
npm install
npm run dev      # Vite serve — install the generated server userscript (prefix "dev:")
npm test         # Node built-in runner — pure helpers only, no new dependencies
npm run build    # Readable + minified bundles → dist/ + copy to repo root
npm run ci       # tests + build + verify committed artifacts match (same as GitHub Actions)
```

- **Violentmonkey / Tampermonkey / ScriptCat:** install from the Vite open URL during `npm run dev`, or from the built root `backloggd-plus.user.js` (readable) / `backloggd-plus.user.min.js` (compact) after `npm run build`.
- **Website:** `cd site && npm install`, then `npm run dev` (serve), `npm run build` (`site/_site/`), `npm test` (build + parser tests). CI runs the site tests in a separate job; GitHub Pages deploys `site/` via `.github/workflows/pages.yml`. Docs pages are generated from `README*.md` (keep the `<!-- blp:readme -->` markers and the heading order listed in `site/lib/sections.js`); the updates page is generated from `CHANGELOG.md`. Locale JSON files must keep key parity.
- Do not commit temporary localhost `@updateURL` / `@downloadURL` values.
- CI (`.github/workflows/ci.yml`) runs `npm ci` → `npm run ci` on pushes/PRs to `main` (`CI=true` enables the git freshness check). If it fails, rebuild and commit the root `.user.js` / `.user.min.js` / `.meta.js`. Locally, `npm run ci` checks `dist` ↔ root; pass `--git` to `verify:artifacts` (or set `CI=true`) to also require a clean working tree vs HEAD. `verify:artifacts` also rejects a readable build with any line ≥ 5000 chars (minification), a readable build over Greasy Fork's 2 MB limit, a min build that is not smaller, mismatched `@name` / `@namespace` / `@version`, and per-file `@updateURL` / `@downloadURL`.