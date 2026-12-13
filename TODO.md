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

_No tasks in progress._

## Next (P1)

### [P1] Docked settings rail with live preview

- **Area:** Settings · **Type:** Feature
- **Status:** In progress
- **Why:** Settings live in a centered modal behind a scrim and every save reloads the page, so users cannot see what a visual setting does until after the reload. The sibling `youtube-plus` project already proves a right-hand dock with live preview is a better editing experience.
- **Context:** `src/features/settings-panel.js` builds a modal (`openSettings`) with horizontal tabs, a backdrop, a scroll lock and a `Save & Reload page` footer. Most features read the live `settings` binding at render time: `src/features/spa.js` (`scanPage`) re-applies homepage/header attributes, `enrichGamePage()` rerenders rows when its token changes, `scheduleCardBadges()` is token-aware, and the mini-profile/profile/translate schedulers reapply on call. `src/features/site-locale.js` cannot un-translate a page, so site language stays a reload exception. Full design: `docs/superpowers/specs/2026-12-13-settings-dock-design.md`; plan: `docs/superpowers/plans/2026-12-13-settings-dock.md`.
- **Plan:**
  1. Add pure `settings-dock.js` geometry and `settings-domains.js` change classifier with Node built-in tests.
  2. Extract `normalizeSettings`, add `previewSettings` / `snapshotSettings` so a draft can drive the live page without persisting.
  3. Extend the game/card tokens with non-secret render keys; export translate/mini-profile reset helpers; clamp mini profiles to the visible page.
  4. Add `applyLiveSettings` (domain-gated) and make the panel draft-driven with debounced preview, Cancel restore and Save-without-reload.
  5. Replace the modal shell with a right dock: vertical icon tabs, inline search, resizer, compact/full modes, remembered width/tab, collapsible cards.
  6. Add per-tab decorative Backloggd preview boards with hover/focus highlighting, new strings in all ten locales, docs and a minor release.
- **Done when:**
  - [ ] Dock pushes the page, never covers it, and stays usable at narrow widths
  - [ ] Every live-capable setting previews immediately; Cancel restores; Save persists without reload
  - [ ] Preview boards react to the draft and highlight hovered controls
  - [ ] Site language, OpenCritic key, cache and host-page toggles communicate their delayed effect
  - [ ] UI language relabels the rail and injected page UI live
  - [ ] Search, link editor, cache meter, backup and About still work
  - [ ] New strings exist in all ten locales
  - [ ] `npm test`, `npm run build` and `npm run ci` pass
  - [ ] `CHANGELOG.md`, READMEs, platform docs and screenshots updated; version bumped
- **Blocked by:** —
- **Notes:** `youtube-plus` is the interaction reference (`src/features/settings/panel.js`, `src/styles/settings.css`) but this port keeps Backloggd's content builders instead of adopting its declarative renderer.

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
