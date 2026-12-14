/**
 * Pure change detection for the settings preview pipeline. Given two settings
 * snapshots it names the top-level keys that changed, then maps those keys to
 * the subsystems that must be re-applied on the live page.
 */

/** Top-level keys whose serialized value differs between the two snapshots. */
export function changedSettingKeys(previous, next) {
  const before = previous && typeof previous === 'object' ? previous : {};
  const after = next && typeof next === 'object' ? next : {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed = [];
  for (const key of keys) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) changed.push(key);
  }
  return changed;
}

/**
 * Domain rules, checked in this order. Explicit keys keep unrelated settings
 * out of a domain (`showGameMiniProfile` must not fall into `game`); prefixes
 * are only used where the whole family belongs together.
 */
const RULES = [
  ['accent', { keys: ['accentColor'] }],
  ['chrome', { keys: ['enhanceHeader'] }],
  ['home', { keys: ['hideHomepageFuse'], prefixes: ['showHome'] }],
  ['nav', { keys: ['showProfileMenuSettings'] }],
  [
    'game',
    {
      keys: [
        'showSteam',
        'showSteamOwned',
        'showSteamWishlist',
        'showSteamTags',
        'showSteamCategories',
        'showMetacritic',
        'showOpenCritic',
        'showHltb',
        'showDeckProton',
        'showGameStatus',
        'showSteamPlayers',
        'showSteamDbDetails',
        'showSteamDbIcon',
        'showSteamDbCover',
        'showSteamDbGallery',
        'showSimilarGames',
        'showGameStats',
        'showExport',
        'showGameId',
        'showSteamPageLink',
        'showSteamDbPageLink',
        'steamCountry',
        'showPriceConvert',
        'convertCurrency',
        'debugMode',
      ],
    },
  ],
  [
    'cards',
    {
      keys: [
        'showCardBadges',
        'showPriceConvert',
        'convertCurrency',
        'steamCountry',
      ],
      prefixes: ['showCardBadge'],
    },
  ],
  [
    'mini',
    {
      keys: [
        'showUserMiniProfile',
        'userMiniProfileTrigger',
        'userMiniProfileTiers',
        'preloadUserMiniProfile',
        'showGameMiniProfile',
        'gameMiniProfileTrigger',
        'gameMiniProfileTiers',
        'preloadGameMiniProfile',
      ],
    },
  ],
  ['profile', { prefixes: ['showProfile'] }],
  [
    'translate',
    {
      keys: ['showTranslate'],
      prefixes: ['translate'],
    },
  ],
  ['locale', { keys: ['uiLocale'] }],
  ['siteLocale', { keys: ['siteLocale'] }],
  ['cache', { prefixes: ['cache'] }],
  ['opencritic', { keys: ['showOpenCritic'], prefixes: ['openCritic'] }],
  [
    'links',
    {
      keys: [
        'showLinks',
        'links',
        'customLinks',
        'linkOrder',
        'customLinksSeparate',
        'customLinksStyle',
      ],
    },
  ],
];

/** Map changed setting keys to the domains that must be re-applied. */
export function classifySettingsDomains(keys) {
  const domains = new Set();
  for (const key of keys || []) {
    for (const [domain, rule] of RULES) {
      const exact = rule.keys?.includes(key);
      const prefix = rule.prefixes?.some((start) => key.startsWith(start));
      if (exact || prefix) domains.add(domain);
    }
  }
  return domains;
}

/**
 * True when the rendered translation output is stale: the target locale or the
 * display mode changed, so every already-translated node must be discarded.
 */
export function translationOutputChanged(previous, next) {
  const before = previous && typeof previous === 'object' ? previous : {};
  const after = next && typeof next === 'object' ? next : {};
  return (
    JSON.stringify(before.translateTargetLocale) !==
      JSON.stringify(after.translateTargetLocale) ||
    JSON.stringify(before.translateDisplayMode) !==
      JSON.stringify(after.translateDisplayMode)
  );
}

/**
 * Keep the stored collapsed-board list usable: strings only, known ids only,
 * deduped, original order preserved.
 */
export function normalizeCollapsedTabs(raw, known) {
  const allowed = new Set(Array.isArray(known) ? known : []);
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const id of raw) {
    if (typeof id !== 'string' || !allowed.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}
