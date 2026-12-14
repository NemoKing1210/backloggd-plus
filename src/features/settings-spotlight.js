/**
 * Settings spotlight: while a setting row is hovered or focused in the rail,
 * highlight the live page block it controls. When that block is hidden by the
 * setting, force the setting on through the existing live-preview pipeline,
 * wait for the block to render, then restore the exact draft state on leave.
 *
 * The spotlight never mutates the draft or persists anything; it only moves
 * the live `settings` binding, and only restores when no draft apply has
 * happened since (the generation guard).
 */

import { LINK_DOMAINS, SPOTLIGHT_TARGET_CAP } from '../constants.js';
import { snapshotSettings } from '../state.js';
import { getPageContext } from './page.js';
import { applyLiveSettings } from './settings-preview.js';
import { forceFor, isSpotlightSetting, targetsFor } from './settings-spotlight-targets.js';

export { SPOTLIGHT_TARGET_CAP };

const SPOTLIGHT_CLASS = 'blp-spotlight';
const SPOTLIGHT_ATTR = 'data-blp-spotlight';
const REVEAL_DELAY_MS = 250;
const RETRY_DELAYS = [120, 400, 900];

let active = null;
let draftGeneration = 0;
let spotlightSeq = 0;

/** Unique value per peek: cards.js caps its fan-out per run. */
function beginSpotlightRoot() {
  spotlightSeq += 1;
  document.documentElement.setAttribute(SPOTLIGHT_ATTR, String(spotlightSeq));
}

/** The page id the registry uses for the page currently on screen. */
export function spotlightPageId() {
  const path = location.pathname || '/';
  if (path === '/') return 'home';
  const ctx = getPageContext();
  if (ctx.isGamePage) return 'game';
  if (ctx.isProfile) return 'profile';
  if (document.querySelector('.game-cover')) return 'covers';
  return 'any';
}

/** Any draft edit supersedes an in-flight reveal: never restore over it. */
export function markDraftApplied() {
  draftGeneration += 1;
}

function isVisible(el) {
  if (!el?.isConnected) return false;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return false;
  const style = getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function linkAnchors(linkId) {
  const host = LINK_DOMAINS[linkId];
  if (!host) return null;
  const wanted = host.replace(/^www\./i, '').toLowerCase();
  return [...document.querySelectorAll('[data-blp-enrich="links"] .blp-ext-link, [data-blp-enrich="customlinks"] .blp-ext-link')].filter(
    (anchor) => {
      try {
        const hostname = new URL(anchor.href, location.href).hostname
          .replace(/^www\./i, '')
          .toLowerCase();
        return hostname === wanted || hostname.endsWith(`.${wanted}`);
      } catch (_) {
        return false;
      }
    }
  );
}

/** Visible targets for the key on this page, in registry priority order. */
function resolveTargets(key, page, linkId) {
  const anchors = linkId ? linkAnchors(linkId) : null;
  if (anchors) return anchors.filter(isVisible).slice(0, SPOTLIGHT_TARGET_CAP);
  const nodes = [];
  for (const selector of targetsFor(key, page)) {
    let found = [];
    try {
      found = [...document.querySelectorAll(selector)];
    } catch (_) {
      continue;
    }
    for (const el of found) {
      if (!nodes.includes(el)) nodes.push(el);
    }
  }
  return nodes.filter(isVisible);
}

function highlight(node) {
  node.classList.add(SPOTLIGHT_CLASS);
}

function scrollToTarget(node) {
  const rect = node.getBoundingClientRect();
  if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  node.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
}

function clearTimers(spot) {
  for (const id of spot.timers) window.clearTimeout(id);
  spot.timers.length = 0;
}

/** Reveal override for a single link row: turn that link on inside its row. */
function withLinkOverride(force, snapshot, linkId) {
  if (!linkId || !force) return force;
  const next = { ...force };
  if (snapshot.links && Object.prototype.hasOwnProperty.call(snapshot.links, linkId)) {
    if (snapshot.links[linkId] === false) {
      next.links = { ...snapshot.links, [linkId]: true };
    }
    return next;
  }
  const customs = Array.isArray(snapshot.customLinks) ? snapshot.customLinks : [];
  const custom = customs.find((link) => link.id === linkId);
  if (custom && custom.enabled === false) {
    next.customLinks = customs.map((link) =>
      link.id === linkId ? { ...link, enabled: true } : link
    );
  }
  return next;
}

function showTargets(spot, nodes) {
  for (const node of nodes) highlight(node);
  spot.nodes = nodes;
  if (nodes[0]) scrollToTarget(nodes[0]);
}

/**
 * Highlight the block controlled by `key`. A visible target highlights
 * immediately; a hidden one is forced on after a short hover intent and
 * retried while the page renders it.
 */
export function spotlightSetting(key, { linkId = '' } = {}) {
  if (!key) {
    endSpotlight();
    return;
  }
  if (document.documentElement.hasAttribute('data-blp-dock-full')) return;

  const page = spotlightPageId();
  if (!isSpotlightSetting(key, page)) {
    endSpotlight();
    return;
  }
  if (active && active.key === key && active.linkId === (linkId || '')) return;

  endSpotlight();

  const visible = resolveTargets(key, page, linkId);
  if (visible.length) {
    beginSpotlightRoot();
    active = { key, page, linkId: linkId || '', nodes: [], forced: false, restore: null, generation: draftGeneration, timers: [] };
    showTargets(active, visible);
    return;
  }

  const snapshot = snapshotSettings();
  const force = withLinkOverride(forceFor(key, page), snapshot, linkId);
  if (!force) return;

  const spot = {
    key,
    page,
    linkId: linkId || '',
    nodes: [],
    forced: true,
    restore: snapshot,
    generation: draftGeneration,
    timers: [],
  };
  active = spot;

  spot.timers.push(
    window.setTimeout(() => {
      if (active !== spot) return;
      beginSpotlightRoot();
      const before = snapshotSettings();
      applyLiveSettings({ ...before, ...force }, before);
      const retry = () => {
        if (active !== spot) return;
        const found = resolveTargets(key, page, linkId);
        if (found.length) {
          showTargets(spot, found);
          clearTimers(spot);
          return true;
        }
        return false;
      };
      if (retry()) return;
      for (const delay of RETRY_DELAYS) {
        spot.timers.push(
          window.setTimeout(() => {
            if (active !== spot || spot.nodes.length) return;
            retry();
          }, delay)
        );
      }
      // Native fallbacks keep the peek anchored even if the source never paints.
      if (page === 'game' || page === 'home') {
        spot.timers.push(
          window.setTimeout(() => {
            if (active !== spot || spot.nodes.length) return;
            const fallback =
              page === 'game'
                ? document.getElementById('game-page-platforms')
                : document.querySelector('main');
            if (fallback) {
              showTargets(spot, [fallback]);
            }
          }, RETRY_DELAYS[RETRY_DELAYS.length - 1] + 200)
        );
      }
    }, REVEAL_DELAY_MS)
  );
}

/** Remove the highlight, and restore the pre-reveal settings if still current. */
export function endSpotlight() {
  const spot = active;
  if (!spot) return;
  active = null;
  clearTimers(spot);
  for (const node of spot.nodes) node.classList.remove(SPOTLIGHT_CLASS);
  document.documentElement.removeAttribute(SPOTLIGHT_ATTR);
  if (spot.forced && spot.restore && spot.generation === draftGeneration) {
    applyLiveSettings(spot.restore, snapshotSettings());
  }
}

/** Test/debug hook: the key currently spotlighted, if any. */
export function activeSpotlight() {
  return active ? { key: active.key, page: active.page, linkId: active.linkId, nodes: active.nodes.length } : null;
}
