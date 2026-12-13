import { previewSettings } from '../state.js';
import { applyAccentColor } from './accent.js';
import { scheduleCardBadges } from './cards.js';
import { enrichGamePage } from './enrichment.js';
import { resetGameMiniProfile, scheduleGameMiniProfiles } from './game-mini-profile.js';
import { applyFloatingHeader } from './header.js';
import { applyHomepageBlockVisibility, applyHomepageFuseVisibility } from './homepage.js';
import { scheduleProfilePage } from './profile-page.js';
import { refreshSettingsEntries } from './settings-panel.js';
import {
  changedSettingKeys,
  classifySettingsDomains,
  translationOutputChanged,
} from './settings-domains.js';
import { scanPage } from './spa.js';
import { clearTranslateResults, syncTranslateUi } from './translate.js';
import { resetUserMiniProfile, scheduleUserMiniProfiles } from './user-mini-profile.js';

/** Rapid edits inside the settings rail collapse into one live apply. */
export const PREVIEW_DEBOUNCE_MS = 120;

/**
 * Push a draft settings object onto the live page without persisting it.
 * Only the subsystems touched by the changed keys are re-applied, except for a
 * locale change, which relabels everything that was rendered in the old locale.
 */
export function applyLiveSettings(draft, previous, { force = false } = {}) {
  const changedKeys = force ? Object.keys(draft || {}) : changedSettingKeys(previous, draft);
  const domains = classifySettingsDomains(changedKeys);
  const translationStale = translationOutputChanged(previous, draft);

  // Mutating the live `settings` binding is what every feature reads. It is
  // restored from a snapshot when the draft is cancelled.
  previewSettings(draft);

  const needsReload = domains.has('siteLocale');

  if (domains.has('accent')) applyAccentColor(draft.accentColor);
  if (domains.has('chrome')) applyFloatingHeader();
  if (domains.has('home')) {
    applyHomepageFuseVisibility();
    applyHomepageBlockVisibility();
  }
  if (domains.has('nav') || domains.has('locale')) refreshSettingsEntries();

  if (domains.has('locale')) {
    // Relabelling cannot be undone in place — every string on the page was
    // rendered in the previous locale, so force the text-producing domains.
    clearTranslateResults();
    resetGameMiniProfile();
    resetUserMiniProfile();
    syncTranslateUi();
    ['game', 'cards', 'mini', 'profile', 'translate'].forEach((domain) => domains.add(domain));
  }

  if (domains.has('game') || domains.has('links') || domains.has('opencritic')) {
    enrichGamePage();
  }
  if (domains.has('cards')) scheduleCardBadges();
  if (domains.has('mini')) {
    scheduleUserMiniProfiles();
    scheduleGameMiniProfiles();
  }
  if (domains.has('profile')) scheduleProfilePage();
  if (domains.has('translate')) {
    if (translationStale) clearTranslateResults();
    syncTranslateUi();
  }

  if (changedKeys.length && domains.size === 0) scanPage();

  return { changedKeys, domains, needsReload };
}
