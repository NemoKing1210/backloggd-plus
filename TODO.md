# TODO

Task backlog for Backloggd Plus — planned, in-progress, and recently completed work.

`CHANGELOG.md` records what already shipped (Keep a Changelog + SemVer); this file is the queue of what comes next. Keep it in English (canonical docs language); it is an internal working document, so it is not localized.

## Rules

1. One task per entry. Split unrelated work into separate entries.
2. Every entry has a priority, area, plan, and a checkable **Done when** list. Write it in enough detail to execute later without re-reading the original conversation — context, current vs desired behavior, affected files, and a plan sketch.
3. A task may move to **In progress** only after its **Plan** is written.
4. A task is complete only when every **Done when** item is checked and verified (`npm run build`, `npm run ci`, manual check where practical).
5. User-visible work ships through [AGENTS.md § Releases](AGENTS.md#releases): version bump, rebuild, `CHANGELOG.md` entry, README / platform docs.
6. Keep the file current: new requests get an entry, blocked tasks record a blocker, finished tasks leave after release.
7. Speculative work lives under **Ideas (P3)** and is not started without approval.

## Priority

| Marker | Meaning | Target |
|--------|---------|--------|
| **P0** | Blocker, security issue, data loss, broken release | Immediately |
| **P1** | Next up — planned for the current cycle | Next |
| **P2** | Accepted but not scheduled | When time permits |
| **P3** | Idea / needs discussion | Not scheduled |

## Areas

Game page · Lists & cards · Settings · Home page · Steam / SteamDB · APIs & cache · i18n · Site language · Docs · Build & CI · Security · Performance

## In progress

### [P1] Localized project website (landing, docs, updates)

- **Area:** Docs · **Type:** Feature · **Refs:** —
- **Status:** In progress
- **Why:** The userscript has no public home beyond the README and catalog listings. A website gives users one visual place to understand the script, see real screenshots, install it, read localized docs and follow releases. It mirrors the sibling `x-plus` site but in backloggd.com's visual language.
- **Context:** No `site/` exists. `docs/screenshots/` already has the five screenshots to reuse. READMEs exist in 10 languages with matching h2/h3 structure. `CHANGELOG.md` is Keep a Changelog. GitHub Pages will serve `https://nemoking1210.github.io/backloggd-plus/`. Design: `docs/superpowers/specs/2026-12-14-backloggd-plus-site-design.md`; plan: `docs/superpowers/plans/2026-12-14-backloggd-plus-site.md`.
- **Plan:**
  1. Scaffold `site/` (Eleventy 3 + markdown-it) with config, locale parity validation, ten locale JSON files and a language-detecting root redirect. Add the TODO entry and `.gitignore` entries.
  2. Build the Backloggd-styled shell: base layout, header/footer/language switcher, hero, responsive CSS and menu JS.
  3. Add the feature bento, screenshot gallery with lightbox, install steps (raw URL + Greasy Fork / ScriptCat), and More Plus scripts panel.
  4. Generate docs from `README*.md` (markers, fixed section ids, TOC, link/image rewriting) and updates from `CHANGELOG.md`.
  5. Add 404, sitemap, robots and SEO/hreflang polish.
  6. Update all 10 READMEs, platform docs, DEVELOPMENT/AGENTS; bump to `0.10.0`; rebuild artifacts; add CHANGELOG entry.
  7. Add a site job to CI and a GitHub Pages deploy workflow.
  8. Verify locally (`site` tests/build, root `npm run ci`), check responsive/lightbox/TOC manually, close this entry.
- **Done when:**
  - [ ] `/{locale}/`, `/{locale}/docs/`, `/{locale}/updates/` exist for all 10 locales, styled after backloggd.com
  - [ ] Install buttons point at the readable GitHub raw `.user.js`; Greasy Fork / ScriptCat linked as secondary options
  - [ ] Docs are generated from localized READMEs with a working TOC and rewritten links/images
  - [ ] Updates list the newest CHANGELOG releases with localized chrome
  - [ ] `cd site && npm test && npm run build` passes
  - [ ] Root `npm run ci` passes and artifacts carry `0.10.0`
  - [ ] All 10 READMEs + `docs/platforms/*` link the website; DEVELOPMENT/AGENTS describe the site
  - [ ] `CHANGELOG.md` has the `0.10.0` entry, including the one-time cache-clear note
  - [ ] CI tests/builds the site and `pages.yml` deploys it to GitHub Pages
- **Progress (2026-12-14):** steps 1–5 done and committed (scaffold, shell, bento/gallery/install/family, docs from READMEs, updates from CHANGELOG, 404/sitemap/robots). Step 6 (READMEs, platform docs, `0.10.0`) in progress; steps 7–8 (CI/Pages, verification) remain.
- **Blocked by:** —
- **Notes:** Design leaves English release-note text untranslated; only the updates page chrome is localized.

## Next (P1)

_No tasks queued._

## Backlog (P2)

_No accepted tasks._

## Ideas (P3)

_No ideas yet._

## Done (unreleased)

Shipped but not yet cut into a release. Clear this table after the version lands in `CHANGELOG.md`.

| Version | Date | Task |
|---------|------|------|
| — | — | — |

## Task template

Copy this into the matching priority section. Write the entry as if the person executing it has no memory of this conversation:

```markdown
### [P1] Short imperative title

- **Area:** Game page · **Type:** Feature · **Refs:** #123
- **Status:** Not started
- **Why:** One or two sentences on the user problem and intended outcome.
- **Context:** Current behavior and where it lives (files, DOM selectors, APIs), constraints (cache / i18n / permissions), prior discussion or issue links.
- **Plan:**
  1. Identify the DOM hooks / API calls and existing modules to reuse.
  2. Implement in `src/...`.
  3. Add strings to `src/i18n/locales/*` (all locales) if user-facing.
  4. Verify on Backloggd with `npm run dev` (and built file).
- **Done when:**
  - [ ] Behavior works and matches Backloggd's look
  - [ ] New user-facing strings exist in all 10 UI locales
  - [ ] `@connect` / `@grant` not expanded unless justified
  - [ ] `npm run build` produced fresh root artifacts
  - [ ] `npm run ci` passes
  - [ ] `CHANGELOG.md` entry + `package.json` version bump (if user-visible)
  - [ ] README / `docs/platforms/*` updated (if user-facing copy changed)
- **Blocked by:** — (only when blocked)
- **Notes:** Links, screenshots, risks, related entries.
```

### Field reference

| Field | Required | Notes |
|-------|----------|-------|
| Title | Yes | Imperative mood, short, prefixed with the priority marker |
| **Area** / **Type** | Yes | Area from the list above · Type: Feature, Bug, Docs, i18n, Security, Performance, Refactor, Chore |
| **Status** | Yes | Not started · In progress · Blocked · Done |
| **Why** | Yes | The problem, not the implementation |
| **Context** | Yes | Current behavior, code locations, constraints, links — enough to resume without the original conversation |
| **Plan** | Yes before coding | Numbered steps; files/modules; cache, i18n, and permission impact |
| **Done when** | Yes | Verifiable checks; include i18n, build, CI, changelog when relevant |
| **Blocked by** | When blocked | What is missing and who/what unblocks it |
| **Notes** | Optional | Links, issue numbers, screenshots, follow-ups |
