# Development

Local setup, repository layout, and release notes for Backloggd Plus.

For contribution guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md). Agent-oriented architecture notes live in [AGENTS.md](AGENTS.md).

## Prerequisites

- [Node.js](https://nodejs.org/) 20+ (see `engines` in `package.json`)
- npm
- A userscript manager for browser testing ([Tampermonkey](https://www.tampermonkey.net/), [Violentmonkey](https://violentmonkey.github.io/), or [ScriptCat](https://scriptcat.org/))

## Scripts

```bash
npm install
npm run dev      # Vite serve — open/install the generated "dev:" userscript
npm test         # Node built-in test runner — pure helpers only
npm run build    # Readable + minified bundles → dist/ + copy to repo root
npm run ci       # tests + build + verify committed artifacts (same as GitHub Actions)
```

| Script | Purpose |
|--------|---------|
| `npm run dev` | Vite + vite-plugin-monkey; installable userscript prefixed with `dev:` |
| `npm test` | `node --test` over `tests/**/*.test.js` (settings normalization, dock geometry, settings-domain classifier) |
| `npm run build` | Readable bundle + minified mirror → `dist/`, then copy all install artifacts to the repo root |
| `npm run ci` | `npm test` + `build` + verify `dist` ↔ root artifacts (set `CI=true` or pass `--git` for freshness vs HEAD) |

### Build artifacts

`npm run build` runs Vite twice and copies three files to the repository root:

| Pass | Output | Minified | Purpose |
|------|--------|----------|---------|
| `vite build` | `backloggd-plus.user.js` | No | Readable, bundled script for Greasy Fork / ScriptCat and the GitHub raw install URL |
| `vite build --mode min` | `backloggd-plus.user.min.js` | Yes (Terser) | Compact mirror for local installs; not published on Greasy Fork |
| first pass only | `backloggd-plus.meta.js` | — | Metadata mirror for update checks |

Greasy Fork allows bundling but rejects minified code, so the default artifact keeps whitespace and identifier names. Its only generated long line — vite-plugin-monkey's single inline-CSS string — is split into rule-sized chunks by a small build plugin; the CSS bytes are unchanged. The min pass writes its own `@updateURL` / `@downloadURL` and emits no `.meta.js`, so both full builds keep identical `@name` / `@namespace` / `@version` and installing one replaces the other.

## Project site

The localized website — landing page, documentation and release notes — lives in [`site/`](site/) and is built with [Eleventy](https://www.11ty.dev/). It deploys to GitHub Pages at https://nemoking1210.github.io/backloggd-plus/.

```bash
cd site
npm install
npm run dev      # Eleventy dev server with live reload
npm run build    # static site → site/_site/
npm test         # node --test over site/test/**/*.test.js
```

- **Content sources:** landing copy and UI strings live in `site/src/locales/<code>.json` (10 languages with identical keys — a parity test enforces it). Docs pages are generated from the root `README*.md` files, and the updates page from `CHANGELOG.md`; there is no separate copy to maintain.
- **Base path:** production builds use `/backloggd-plus/` (the GitHub Pages project path); `npm run dev` serves from `/`. Override with `SITE_BASE_PATH`. Internal links go through Eleventy's `url` filter.
- **README markers:** `<!-- blp:readme -->` … `<!-- /blp:readme -->` wraps the language switcher and badge wall that the site renders itself. Keep the markers, and keep the `##` / `###` heading order — `site/lib/sections.js` is the canonical list, and the docs generator throws, naming the locale and expected heading, when a README heading changes.
- **Pages setting:** repository → Settings → Pages → Source: **GitHub Actions**. The `pages.yml` workflow builds `site/` and deploys it.
- **Release sync:** bump `package.json`, add the `CHANGELOG.md` entry, rebuild the userscript and the site. The updates page reads the changelog directly, so it needs no edit.
- **Lockfile:** `chokidar` is a direct devDependency on purpose — nunjucks declares it as an optional peer, and without the explicit entry npm writes `extraneous` lockfile entries that make `npm ci` fail on Linux with a darwin-only `fsevents` error. `site/test/lockfile.test.js` guards this.

## Local workflow

1. Edit source under [`src/`](src/) (entry: [`src/main.js`](src/main.js)).
2. Userscript metadata (`@match`, `@connect`, localized `@name` / `@description`, …) lives in [`vite.config.js`](vite.config.js) — not in the built files.
3. Version is `package.json` → header `@version` and in-script `SCRIPT_VERSION`.
4. After changes that should ship, run `npm run build` and commit the regenerated root `backloggd-plus.user.js` / `backloggd-plus.user.min.js` / `backloggd-plus.meta.js`.
5. Pull requests run [CI](.github/workflows/ci.yml), which fails if those files are out of date.

### Notes

- **`npm run dev`:** install the served userscript once in your manager; HMR applies while the server runs.
- **Built files:** after `npm run build`, you can install the root `backloggd-plus.user.js` (readable) or `backloggd-plus.user.min.js` (compact); Violentmonkey **Track local file** works on either. Both carry the same `@name` / `@namespace` / `@version`, so installing one replaces the other.
- Do **not** hand-edit committed `.user.js` / `.user.min.js` / `.meta.js`.
- Do **not** commit localhost `@updateURL` / `@downloadURL` values.

### Configuration

Shared constants live in [`src/constants.js`](src/constants.js); feature toggles and UI strings are in settings / [`src/i18n/`](src/i18n/).

## How it works

```
Backloggd game page                    Steam / SteamDB app page
       │                                      │
       ▼                                      ▼
Enrichment rows (Steam/MC/Links)     Steam: .apphub_OtherSiteInfo
       │                             SteamDB: nav.app-links → .btn
       ▼
storesearch → appdetails
```

SPA navigations on Backloggd use Turbo events, `MutationObserver`, and an href poll.

### Settings rail

Settings open in a docked right-hand rail (`src/features/settings-panel.js`) instead of a modal. The panel is driven by a detached draft snapshot (`state.js` → `previewSettings` / `snapshotSettings`); `features/settings-preview.js` (`applyLiveSettings`) pushes it onto the live page, gated by the pure classifier in `features/settings-domains.js` so only the affected subsystems re-render. Dock geometry and the remembered width/tab live in `features/settings-dock.js`; per-tab decorative boards in `features/settings-preview-boards.js` (pinned and collapsible, with the collapsed list persisted in GM storage); icons in `features/settings-icons.js`; rail styles in `styles/settings-rail.css`.

Hovering or focusing a setting also spotlights the matching page block: the pure registry in `features/settings-spotlight-targets.js` maps each key to page-scoped selectors plus the reveal override, and `features/settings-spotlight.js` highlights a visible target or temporarily forces a hidden one on through the same live-preview pipeline, restoring the captured snapshot on leave unless a draft edit superseded it. Site language is the only change that still requires a page reload.

## Repository layout

```text
backloggd-plus/
├── src/                     # ESM source (edit here)
│   ├── main.js              # Bootstrap / init
│   ├── constants.js         # Keys, URLs, DEFAULT_SETTINGS
│   ├── state.js             # Mutable settings / locale / cache handles
│   ├── settings.js          # load/save settings, link helpers
│   ├── cache.js             # GM lookup cache + overrides
│   ├── gm.js                # GM_xmlhttpRequest wrapper
│   ├── api/                 # External data fetchers
│   ├── features/            # UI features (enrichment, cards, …)
│   ├── i18n/                # Translations (locales/ per language)
│   ├── styles/              # CSS
│   └── utils/               # Shared helpers
├── scripts/                 # Build / CI helpers
├── site/                    # Eleventy site: landing, docs, updates (10 locales)
├── docs/screenshots/        # README preview images
├── package.json             # Version + npm scripts
├── vite.config.js           # Vite + vite-plugin-monkey metadata
├── backloggd-plus.user.js       # Built readable userscript (committed)
├── backloggd-plus.user.min.js   # Built minified mirror (committed)
├── backloggd-plus.meta.js       # Built metadata companion (committed)
├── README.md
├── DEVELOPMENT.md
├── CONTRIBUTING.md
├── CHANGELOG.md
└── LICENSE
```

| File | Purpose |
|------|---------|
| `src/` | Source of truth for script logic (modules) |
| `backloggd-plus.user.js` | Readable full script served at `@downloadURL` / `@updateURL`; the file to publish on Greasy Fork / ScriptCat (build output) |
| `backloggd-plus.user.min.js` | Minified mirror with its own `@downloadURL` / `@updateURL`; for local installs only — never upload it to Greasy Fork |
| `backloggd-plus.meta.js` | Lightweight metadata mirror for the readable build; managers may fetch it for update checks |

## Script metadata

Key `// ==UserScript==` fields used by managers (declared in `vite.config.js`):

| Field | Value |
|-------|-------|
| `@namespace` | `https://github.com/NemoKing1210/backloggd-plus` |
| `@version` | Semantic version (must be bumped on every release) |
| `@updateURL` / `@downloadURL` | Raw GitHub URL of the artifact itself: `backloggd-plus.user.js` or `backloggd-plus.user.min.js` |
| `@homepageURL` | This repository |
| `@supportURL` | GitHub Issues |
| `@license` | MIT |
| `@grant` | `GM_xmlhttpRequest`, `GM_getValue`, `GM_setValue`, `GM_addStyle`, `GM_registerMenuCommand` |
| `@connect` | `store.steampowered.com`, `api.steampowered.com`, `steamdb.info`, `gamestatus.info`, … |
| `@match` | Backloggd `/*`, Steam Store/Community `/app/*`, SteamDB `/app/*` |

Localized `@name` and `@description` tags are provided for en, ru, zh-CN, es, pt-BR, de, fr, ja, ko, and pl.

## Required permissions

| Grant | Purpose |
|-------|---------|
| `GM_xmlhttpRequest` | Fetch external data when features need it (bypasses CORS) |
| `GM_getValue` / `GM_setValue` | Persist settings and cache between sessions |
| `GM_addStyle` | Inject UI styles |
| `GM_registerMenuCommand` | Open settings from the manager menu |

`@connect` covers Steam Store / Steam Web API, SteamDB (optional HTML meta), and GameStatus / HLTB / OpenCritic / ProtonDB. Do not expand `@connect` or `@grant` beyond what is needed.

## Releases

1. Bump `version` in [`package.json`](package.json) (single source of truth for `@version` and `SCRIPT_VERSION`).
2. Run `npm run build` to regenerate root `backloggd-plus.user.js` / `.user.min.js` / `.meta.js`.
3. Add a Keep a Changelog entry in [`CHANGELOG.md`](CHANGELOG.md).
4. Update the README version badge / docs if they mention the version or new behavior.
5. Rebuild the site (`cd site && npm run build`) — it reads the READMEs and changelog, so new docs sections and release notes appear automatically.
6. Push to `main` (or create a GitHub Release).

Changing `SCRIPT_VERSION` also clears the lookup cache on next run (`blp_cache_script_version`).

Catalog pages on Greasy Fork / ScriptCat may lag behind GitHub; `@updateURL` / `@downloadURL` point at GitHub `main`.
