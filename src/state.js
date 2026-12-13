import { TRANSLATIONS, resolveLocale } from './i18n/index.js';
import { loadSettings } from './settings.js';
import { normalizeSettings } from './utils/settings-normalize.js';

export let settings = loadSettings();
export let locale = resolveLocale(settings.uiLocale);
export let t = TRANSLATIONS[locale] || TRANSLATIONS.en;
export let cacheStore = null;
export let cachePersistTimer = 0;
export const inflight = new Map();
/** In-memory Steam resolve misses for this page session (do not persist to GM cache). */
export const steamResolveMissMemory = new Set();

export function reloadRuntimeSettings() {
  settings = loadSettings();
  locale = resolveLocale(settings.uiLocale);
  t = TRANSLATIONS[locale] || TRANSLATIONS.en;
}

/**
 * Replace the live settings with a preview draft. No GM write: Save is the only
 * path that persists. Every module that reads the live `settings` binding and
 * is re-run by the preview pipeline sees the draft immediately.
 */
export function previewSettings(next) {
  settings = normalizeSettings(next);
  locale = resolveLocale(settings.uiLocale);
  t = TRANSLATIONS[locale] || TRANSLATIONS.en;
}

/** Detached, normalized copy of the live settings (baseline or draft). */
export function snapshotSettings() {
  return normalizeSettings(settings);
}

export function setCacheStore(next) {
  cacheStore = next;
}

export function setCachePersistTimer(id) {
  cachePersistTimer = id;
}
