import { DEFAULT_SETTINGS } from '../constants.js';
import { normalizeLinkOrder, sanitizeCustomLinks } from './custom-links.js';

/** Keys that used to ride on showUserMiniProfile before the Profile settings tab. */
const PROFILE_PAGE_SETTING_KEYS = [
  'showProfilePage',
  'showProfileHeader',
  'showProfileTierChip',
  'showProfileStats',
  'showProfileNav',
  'showProfileFavorites',
];

/**
 * Old combined toggle: mini-profile off meant no profile-page chrome either.
 * Only the legacy payload (without an explicit showProfilePage) is migrated, so
 * a user who saved after the split keeps their choice.
 */
export function migrateProfilePageSettings(raw, merged) {
  if (!('showProfilePage' in raw) && raw.showUserMiniProfile === false) {
    for (const key of PROFILE_PAGE_SETTING_KEYS) {
      merged[key] = false;
    }
  }
  return merged;
}

/** Normalize the quick-link list + order fields of a settings object in place. */
function normalizeLinkLists(cfg) {
  cfg.customLinks = sanitizeCustomLinks(cfg.customLinks);
  cfg.linkOrder = normalizeLinkOrder(cfg.linkOrder, cfg.customLinks);
  return cfg;
}

/**
 * Merge a stored or draft payload onto the defaults and normalize the link
 * lists. Always returns a detached object: nested `links`, `customLinks` and
 * `linkOrder` are new, so a preview draft can never alias the live settings.
 */
export function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const merged = {
    ...DEFAULT_SETTINGS,
    ...source,
    links: { ...DEFAULT_SETTINGS.links, ...(source.links || {}) },
  };
  normalizeLinkLists(merged);
  return migrateProfilePageSettings(source, merged);
}
