/**
 * Where each setting shows up on the live page, used by the settings spotlight.
 *
 * A key may affect blocks on more than one page type (price: the Steam row and
 * the card badges), so every entry is an array of page-scoped target sets.
 * `selectors` are tried in order; injected nodes come before the native
 * containers they decorate, because disabling the feature removes only our
 * nodes — a native-only selector would always look visible and the reveal
 * branch would never run. `force` is the settings override applied when no
 * target is visible, so a hidden block can be rendered for the peek.
 *
 * Pages: `home` (`/`), `game` (game detail), `profile` (user page), `covers`
 * (any page with cover grids), `any`. `targetsFor` merges `any` with the
 * current page.
 */

import { HOME_BLOCK_SETTINGS } from '../constants.js';

/** Settings that never produce a page block; no spotlight is attempted. */
export const NO_SPOTLIGHT = [
  'cacheHours',
  'cacheGameData',
  'cacheUserProfiles',
  'cacheTranslations',
  'cacheFx',
  // Security: the key must never drive a temporary reveal or a page probe.
  'openCriticApiKey',
];

/** Home toggles reuse the exact blocks their hide rules target. */
const HOME_TARGETS = Object.fromEntries(
  HOME_BLOCK_SETTINGS.map(({ key, selectors }) => [
    key,
    [{ page: 'home', selectors: [...selectors], force: { [key]: true } }],
  ])
);

const COVER = ['.game-cover'];
const CARD_BADGES = ['.blp-card-badges', '.game-cover'];
const LINKS_ROWS = ['[data-blp-enrich="links"]', '[data-blp-enrich="customlinks"]'];
const REVIEW_BTN = ['.blp-translate-btn[data-blp-translate-kind="review"]'];

export const SPOTLIGHT_TARGETS = {
  ...HOME_TARGETS,

  // Chrome / general
  accentColor: [{ page: 'any', selectors: ['#blp-nav-settings', '#blp-profile-menu-settings'] }],
  enhanceHeader: [{ page: 'any', selectors: ['#primary-nav'] }],
  hideHomepageFuse: [
    {
      page: 'any',
      selectors: [
        '.prosper-adframe',
        '.fuse-unit',
        '.min-fuse-height[data-fuse]',
        '[data-fuse]',
        '[id*="fuse"]',
      ],
      force: { hideHomepageFuse: false },
    },
  ],
  showProfileMenuSettings: [
    {
      page: 'any',
      selectors: ['#blp-profile-menu-settings'],
      force: { showProfileMenuSettings: true },
    },
  ],
  uiLocale: [
    {
      page: 'any',
      selectors: ['#blp-nav-settings', '[data-blp-enrich]', '.blp-card-badges'],
    },
  ],
  siteLocale: [
    { page: 'any', selectors: ['#primary-nav', '#game-description', '.review-card'] },
  ],

  // Game page rows
  showSteam: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true },
    },
  ],
  showSteamOwned: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true, showSteamOwned: true },
    },
  ],
  showSteamWishlist: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true, showSteamWishlist: true },
    },
  ],
  showSteamTags: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true, showSteamTags: true },
    },
  ],
  showSteamCategories: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true, showSteamCategories: true },
    },
  ],
  showPriceConvert: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true, showPriceConvert: true },
    },
    {
      page: 'covers',
      selectors: ['.blp-card-badge--price', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgePrice: true, showPriceConvert: true },
    },
  ],
  convertCurrency: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true },
    },
    {
      page: 'covers',
      selectors: ['.blp-card-badge--price', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgePrice: true },
    },
  ],
  steamCountry: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steam"]'],
      force: { showSteam: true },
    },
    {
      page: 'covers',
      selectors: ['.blp-card-badge--price', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgePrice: true },
    },
  ],
  showMetacritic: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="metacritic"]'],
      force: { showMetacritic: true },
    },
  ],
  showOpenCritic: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="opencritic"]'],
      force: { showOpenCritic: true },
    },
  ],
  openCriticSource: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="opencritic"]'],
      force: { showOpenCritic: true },
    },
  ],
  showHltb: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="hltb"]'],
      force: { showHltb: true },
    },
  ],
  showDeckProton: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="deckproton"]'],
      force: { showDeckProton: true },
    },
  ],
  showSteamPlayers: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="players"]'],
      force: { showSteamPlayers: true },
    },
  ],
  showGameStatus: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="gamestatus"]'],
      force: { showGameStatus: true },
    },
  ],
  showSteamDbDetails: [
    {
      page: 'game',
      selectors: ['[data-blp-enrich="steamdb"]'],
      force: { showSteamDbDetails: true },
    },
  ],
  showSteamDbIcon: [
    {
      page: 'game',
      selectors: ['[data-blp-steamdb="icon"]'],
      force: { showSteamDbIcon: true },
    },
  ],
  showSteamDbCover: [
    {
      page: 'game',
      selectors: ['[data-blp-steamdb="cover"]'],
      force: { showSteamDbCover: true },
    },
  ],
  showSteamDbGallery: [
    {
      page: 'game',
      selectors: ['[data-blp-steamdb="gallery"]'],
      force: { showSteamDbGallery: true },
    },
  ],
  showSimilarGames: [
    {
      page: 'game',
      selectors: ['[data-blp-similar]'],
      force: { showSimilarGames: true },
    },
  ],
  showGameStats: [
    {
      page: 'game',
      selectors: ['turbo-frame#game-stats'],
      force: { showGameStats: true },
    },
  ],
  showExport: [
    {
      page: 'game',
      selectors: ['[data-blp-export="btn"]', '[data-blp-export="log-btn"]'],
      force: { showExport: true },
    },
  ],
  showGameId: [
    {
      page: 'game',
      selectors: ['[data-blp-game-id]'],
      force: { showGameId: true },
    },
  ],
  debugMode: [
    {
      page: 'game',
      selectors: ['[data-blp-debug]'],
      force: { debugMode: true },
    },
  ],

  // Cross-site buttons; highlighted when the rail is opened on that host.
  showSteamPageLink: [
    {
      page: 'any',
      selectors: ['#blp-steam-backloggd-btn'],
      force: { showSteamPageLink: true },
    },
  ],
  showSteamDbPageLink: [
    {
      page: 'any',
      selectors: ['#blp-steamdb-backloggd-btn'],
      force: { showSteamDbPageLink: true },
    },
  ],

  // Links row
  showLinks: [
    {
      page: 'game',
      selectors: LINKS_ROWS,
      force: { showLinks: true },
    },
  ],
  customLinks: [
    {
      page: 'game',
      selectors: LINKS_ROWS,
      force: { showLinks: true },
    },
  ],
  customLinksSeparate: [
    {
      page: 'game',
      selectors: LINKS_ROWS,
      force: { showLinks: true, customLinksSeparate: true },
    },
  ],
  customLinksStyle: [
    {
      page: 'game',
      selectors: LINKS_ROWS,
      force: { showLinks: true },
    },
  ],
  linkOrder: [
    {
      page: 'game',
      selectors: LINKS_ROWS,
      force: { showLinks: true },
    },
  ],

  // Cards / lists
  showCardBadges: [
    {
      page: 'covers',
      selectors: CARD_BADGES,
      force: { showCardBadges: true },
    },
  ],
  showCardBadgePrice: [
    {
      page: 'covers',
      selectors: ['.blp-card-badge--price', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgePrice: true },
    },
  ],
  showCardBadgeReview: [
    {
      page: 'covers',
      selectors: ['.blp-card-badge--review', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgeReview: true },
    },
  ],
  showCardBadgeOwned: [
    {
      page: 'covers',
      selectors: ['.blp-card-badge--owned', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgeOwned: true },
    },
  ],
  showCardBadgeWishlist: [
    {
      page: 'covers',
      selectors: ['.blp-card-badge--wishlist', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgeWishlist: true },
    },
  ],
  showCardBadgeGameStatus: [
    {
      page: 'covers',
      selectors: ['.blp-card-badge--gs', ...CARD_BADGES],
      force: { showCardBadges: true, showCardBadgeGameStatus: true },
    },
  ],
  showGameMiniProfile: [
    {
      page: 'covers',
      selectors: [...COVER],
      force: { showGameMiniProfile: true },
    },
  ],
  gameMiniProfileTrigger: [
    {
      page: 'covers',
      selectors: [...COVER],
      force: { showGameMiniProfile: true },
    },
  ],
  gameMiniProfileTiers: [
    {
      page: 'covers',
      selectors: [...COVER],
      force: { showGameMiniProfile: true },
    },
  ],
  preloadGameMiniProfile: [
    {
      page: 'covers',
      selectors: [...COVER],
      force: { showGameMiniProfile: true },
    },
  ],
  showUserMiniProfile: [
    {
      page: 'any',
      selectors: ['a[href^="/u/"]'],
      force: { showUserMiniProfile: true },
    },
  ],
  userMiniProfileTrigger: [
    {
      page: 'any',
      selectors: ['a[href^="/u/"]'],
      force: { showUserMiniProfile: true },
    },
  ],
  userMiniProfileTiers: [
    {
      page: 'any',
      selectors: ['a[href^="/u/"]'],
      force: { showUserMiniProfile: true },
    },
  ],
  preloadUserMiniProfile: [
    {
      page: 'any',
      selectors: ['a[href^="/u/"]'],
      force: { showUserMiniProfile: true },
    },
  ],

  // Profile page
  showProfilePage: [
    {
      page: 'profile',
      selectors: [
        '.blp-profile-header',
        '.blp-profile-tier-chip',
        '.blp-profile-stats',
        '.blp-profile-nav',
        '.blp-profile-favorites',
        '#profile-header',
        '#profile-stats',
        '#profile-nav',
        '#profile-favorites',
      ],
      force: { showProfilePage: true },
    },
  ],
  showProfileHeader: [
    {
      page: 'profile',
      selectors: ['.blp-profile-header', '#profile-header'],
      force: { showProfilePage: true, showProfileHeader: true },
    },
  ],
  showProfileTierChip: [
    {
      page: 'profile',
      selectors: ['.blp-profile-tier-chip'],
      force: { showProfilePage: true, showProfileTierChip: true },
    },
  ],
  showProfileStats: [
    {
      page: 'profile',
      selectors: ['#profile-stats.blp-profile-stats', '#profile-stats'],
      force: { showProfilePage: true, showProfileStats: true },
    },
  ],
  showProfileNav: [
    {
      page: 'profile',
      selectors: ['.blp-profile-nav', '.blp-profile-nav-row', '#profile-nav', '#profile-nav-row'],
      force: { showProfilePage: true, showProfileNav: true },
    },
  ],
  showProfileFavorites: [
    {
      page: 'profile',
      selectors: ['#profile-favorites.blp-profile-favorites', '#profile-favorites'],
      force: { showProfilePage: true, showProfileFavorites: true },
    },
  ],

  // Translate controls
  showTranslate: [
    {
      page: 'game',
      selectors: ['.blp-translate-btn'],
      force: { showTranslate: true, translateReviewsAuto: false },
    },
  ],
  translateDescription: [
    {
      page: 'game',
      selectors: ['.blp-translate-btn[data-blp-translate-kind="desc"]', '.blp-translate-desc-slot'],
      force: {
        showTranslate: true,
        translateDescription: true,
        translateReviewsAuto: false,
      },
    },
  ],
  translateReviews: [
    {
      page: 'game',
      selectors: REVIEW_BTN,
      force: { showTranslate: true, translateReviews: true, translateReviewsAuto: false },
    },
  ],
  translateReviewsAuto: [
    {
      page: 'game',
      selectors: REVIEW_BTN,
      force: { showTranslate: true, translateReviews: true, translateReviewsAuto: false },
    },
  ],
  translateTargetLocale: [
    { page: 'game', selectors: ['.blp-translate-result'] },
  ],
  translateDisplayMode: [
    { page: 'game', selectors: ['.blp-translate-result'] },
  ],
};

function matchingSets(key, page) {
  const sets = SPOTLIGHT_TARGETS[key];
  if (!Array.isArray(sets)) return [];
  const current = page || 'any';
  return sets.filter((set) => set.page === 'any' || set.page === current);
}

/** Unique selector list for a key on the current page, in priority order. */
export function targetsFor(key, page) {
  const out = [];
  for (const set of matchingSets(key, page)) {
    for (const selector of set.selectors || []) {
      if (!out.includes(selector)) out.push(selector);
    }
  }
  return out;
}

/** Merged reveal override for a key on the current page, or null when none. */
export function forceFor(key, page) {
  const out = {};
  let any = false;
  for (const set of matchingSets(key, page)) {
    for (const [name, value] of Object.entries(set.force || {})) {
      out[name] = value;
      any = true;
    }
  }
  return any ? out : null;
}

/** Whether hovering this key can spotlight anything on the current page. */
export function isSpotlightSetting(key, page) {
  return targetsFor(key, page).length > 0;
}
