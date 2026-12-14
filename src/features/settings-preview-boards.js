import { t } from '../state.js';
import { escapeAttr, escapeHtml } from '../utils/html.js';
import { loadPreviewCollapsed, savePreviewCollapsed } from '../settings.js';
import { normalizeCollapsedTabs } from './settings-domains.js';
import { iconMarkup } from './settings-icons.js';

/** Tabs that get a decorative preview board (About, Cache and Debug have none). */
export const BOARD_TABS = ['general', 'home', 'profile', 'game', 'cards', 'translate'];

const HOME_ROW_KEYS = [
  'showHomeWidgets',
  'showHomePopularFriends',
  'showHomeFriendsActivity',
  'showHomeTrending',
  'showHomeNews',
  'showHomeFriendReviews',
  'showHomePopularReviews',
  'showHomeFriendLists',
  'showHomePopularLists',
  'showHomeComingSoon',
  'showHomeRecentlyAnticipated',
  'showHomeSleeperHits',
];

const HOME_LANDING_KEYS = [
  'showHomePromoBanner',
  'showHomeHero',
  'showHomeCoverMarquee',
  'showHomeAbout',
  'showHomeShowcase',
];

/** Collapsed board ids; loaded once per page, persisted on every toggle. */
let collapsedTabs = null;
function collapsedSet() {
  if (!collapsedTabs) {
    collapsedTabs = new Set(normalizeCollapsedTabs(loadPreviewCollapsed(), BOARD_TABS));
  }
  return collapsedTabs;
}

/**
 * A board is decorative (`aria-hidden` stage) and never receives pointer events
 * except on its bar, which carries the collapse toggle.
 * `update(draft)` redraws it from the draft; `sample(id)` outlines the part
 * controlled by the row currently hovered or focused.
 */
function makeBoard(tabId, build) {
  const node = document.createElement('section');
  node.className = 'blp-settings-preview';
  node.dataset.blpPreview = tabId;
  const collapsed = collapsedSet().has(tabId);
  const label = collapsed ? t.settingsPreviewExpand : t.settingsPreviewCollapse;
  const stageId = `blp-preview-stage-${tabId}`;
  node.innerHTML = `
    <div class="blp-settings-preview__bar">
      <span class="blp-settings-preview__label">${escapeHtml(t.settingsPreview)}</span>
      <button
        type="button"
        class="blp-settings-preview__toggle"
        data-blp-preview-toggle
        aria-expanded="${collapsed ? 'false' : 'true'}"
        aria-controls="${escapeAttr(stageId)}"
        aria-label="${escapeAttr(label)}"
        title="${escapeAttr(label)}"
      >${iconMarkup('chevron', 16)}</button>
    </div>
    <div class="blp-settings-preview__stage" id="${escapeAttr(stageId)}" aria-hidden="true">
      ${build()}
    </div>
    <p class="blp-settings-preview__hint" aria-hidden="true">
      ${escapeHtml(t.settingsPreviewHint)}
      <span class="blp-settings-preview__spot-hint">${escapeHtml(t.settingsPreviewSpotlightHint)}</span>
    </p>
  `;
  node.classList.toggle('is-collapsed', collapsed);
  const toggle = node.querySelector('[data-blp-preview-toggle]');
  toggle?.addEventListener('click', () => {
    const nextCollapsed = !node.classList.contains('is-collapsed');
    node.classList.toggle('is-collapsed', nextCollapsed);
    const set = collapsedSet();
    if (nextCollapsed) set.add(tabId);
    else set.delete(tabId);
    savePreviewCollapsed([...set]);
    toggle.setAttribute('aria-expanded', String(!nextCollapsed));
    const nextLabel = nextCollapsed ? t.settingsPreviewExpand : t.settingsPreviewCollapse;
    toggle.setAttribute('aria-label', nextLabel);
    toggle.title = nextLabel;
  });
  const board = {
    node,
    update() {},
    sample(id) {
      node.querySelectorAll('.is-sample').forEach((el) => el.classList.remove('is-sample'));
      if (!id) return;
      node
        .querySelectorAll(`[data-sample="${CSS.escape(id)}"]`)
        .forEach((el) => el.classList.add('is-sample'));
    },
    destroy() {
      node.remove();
    },
  };
  return board;
}

function buildGeneral() {
  return makeBoard('general', () => `
    <div class="blp-sp blp-sp--general">
      <div class="blp-sp-nav" data-sample="enhanceHeader">
        <span class="blp-sp-nav__wordmark">Backloggd</span>
        <span class="blp-sp-nav__spacer"></span>
        <span class="blp-sp-nav__btn blp-sp-nav__btn--accent" data-sample="accentColor">
          Log a Game
        </span>
        <span class="blp-sp-nav__gear" data-sample="showProfileMenuSettings">⚙</span>
      </div>
      <div class="blp-sp-general__head" data-sample="enhanceHeader">
        <span class="blp-sp-general__title">The Legend of Zelda</span>
        <span class="blp-sp-chip" data-sample="uiLocale">EN</span>
      </div>
      <p class="blp-sp-general__text" data-sample="siteLocale">
        An open-world adventure across Hyrule.
      </p>
      <div class="blp-sp-menu" data-sample="showProfileMenuSettings">
        <span class="blp-sp-menu__dot"></span> ${escapeHtml(t.navSettings)}
      </div>
    </div>
  `);
}

function buildHome() {
  return makeBoard('home', () => `
    <div class="blp-sp blp-sp--home">
      ${HOME_ROW_KEYS.map(
        (key) => `
        <div class="blp-sp-home__row" data-sample="${key}" data-home-key="${key}">
          <span class="blp-sp-home__bar"></span>
          <span class="blp-sp-home__label">${escapeHtml(t[key])}</span>
        </div>`
      ).join('')}
      <div class="blp-sp-home__landing" data-sample="showHomeHero">
        <span class="blp-sp-home__landing-title">${escapeHtml(t.homeGroupLanding)}</span>
        <div class="blp-sp-home__chips">
          ${HOME_LANDING_KEYS.map(
            (key) =>
              `<span class="blp-sp-home__chip" data-sample="${key}" data-home-key="${key}">${escapeHtml(t[key])}</span>`
          ).join('')}
        </div>
      </div>
    </div>
  `);
}

function updateGeneral(node, draft) {
  node.querySelector('.blp-sp-nav')?.classList.toggle('is-floating', draft.enhanceHeader === true);
  const chip = node.querySelector('[data-sample="uiLocale"]');
  if (chip) {
    const code = draft.uiLocale === 'auto' ? '' : String(draft.uiLocale || '').toUpperCase();
    chip.textContent = code || 'AUTO';
    chip.classList.toggle('is-auto', !code);
  }
  const menu = node.querySelector('.blp-sp-menu');
  if (menu) menu.hidden = draft.showProfileMenuSettings !== true;
  const text = node.querySelector('[data-sample="siteLocale"]');
  if (text) text.classList.toggle('is-translated', Boolean(draft.siteLocale && draft.siteLocale !== 'off'));
}

function updateHome(node, draft) {
  node.querySelectorAll('[data-home-key]').forEach((row) => {
    const key = row.getAttribute('data-home-key');
    row.hidden = draft[key] === false;
  });
}

function buildGame() {
  return makeBoard('game', () => `
    <div class="blp-sp blp-sp--game">
      <div class="blp-sp-game__title">
        <span class="blp-sp-game__cover"></span>
        <span class="blp-sp-game__name">Half-Life 2</span>
        <span class="blp-sp-game__icon" data-sample="showSteamDbIcon">DB</span>
        <span class="blp-sp-chip" data-sample="showGameId">#1234</span>
        <span class="blp-sp-game__export" data-sample="showExport">CSV</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showSteam" data-game-key="showSteam">
        <span class="blp-sp-game__key">Steam</span>
        <span class="blp-sp-game__val" data-sample="showSteamOwned" data-game-key="showSteamOwned">Owned</span>
        <span class="blp-sp-game__val" data-sample="showSteamWishlist" data-game-key="showSteamWishlist">Wishlist</span>
        <span class="blp-sp-game__val" data-sample="showSteamTags" data-game-key="showSteamTags">Tags</span>
        <span class="blp-sp-game__val" data-sample="showSteamCategories" data-game-key="showSteamCategories">Cats</span>
        <span class="blp-sp-game__price" data-sample="showPriceConvert">9.99</span>
        <span class="blp-sp-game__val" data-sample="steamCountry">US</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showSteamDbDetails" data-game-key="showSteamDbDetails">
        <span class="blp-sp-game__key">SteamDB</span><span class="blp-sp-game__val">Engine · API</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showMetacritic" data-game-key="showMetacritic">
        <span class="blp-sp-game__key">Metacritic</span><span class="blp-sp-game__score blp-sp-game__score--mc">96</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showOpenCritic" data-game-key="showOpenCritic">
        <span class="blp-sp-game__key">OpenCritic</span><span class="blp-sp-game__score blp-sp-game__score--oc">94</span>
        <span class="blp-sp-game__val" data-sample="openCriticSource">auto</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showHltb" data-game-key="showHltb">
        <span class="blp-sp-game__key">HLTB</span><span class="blp-sp-game__val">13h · 20h</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showDeckProton" data-game-key="showDeckProton">
        <span class="blp-sp-game__key">Deck</span><span class="blp-sp-game__score blp-sp-game__score--deck">Gold</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showSteamPlayers" data-game-key="showSteamPlayers">
        <span class="blp-sp-game__key">Players</span><span class="blp-sp-game__val">12 480</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showGameStatus" data-game-key="showGameStatus">
        <span class="blp-sp-game__key">GameStatus</span><span class="blp-sp-game__score blp-sp-game__score--gs">Ready</span>
      </div>
      <div class="blp-sp-game__row" data-sample="showLinks" data-game-key="showLinks">
        <span class="blp-sp-game__key">Links</span>
        <span class="blp-sp-game__chips" data-sample="customLinksStyle">
          <span class="blp-sp-game__chip">IGDB</span>
          <span class="blp-sp-game__chip">PCGW</span>
          <span class="blp-sp-game__chip">+</span>
        </span>
      </div>
      <div class="blp-sp-game__media">
        <span class="blp-sp-game__thumb" data-sample="showSteamDbGallery" data-game-key="showSteamDbGallery"></span>
        <span class="blp-sp-game__thumb" data-sample="showSteamDbGallery" data-game-key="showSteamDbGallery"></span>
        <span class="blp-sp-game__thumb blp-sp-game__thumb--cover" data-sample="showSteamDbCover" data-game-key="showSteamDbCover"></span>
        <span class="blp-sp-game__media-label" data-sample="showSimilarGames" data-game-key="showSimilarGames">Similar</span>
        <span class="blp-sp-game__media-label" data-sample="showGameStats" data-game-key="showGameStats">Stats</span>
      </div>
    </div>
  `);
}

function buildCards() {
  return makeBoard('cards', () => `
    <div class="blp-sp blp-sp--cards">
      <div class="blp-sp-cards__grid">
        ${[0, 1, 2]
          .map(
            () => `
          <span class="blp-sp-cards__cover">
            <span class="blp-sp-cards__badge blp-sp-cards__badge--price" data-sample="showCardBadgePrice" data-card-key="showCardBadgePrice">-75%</span>
            <span class="blp-sp-cards__badge blp-sp-cards__badge--review" data-sample="showCardBadgeReview" data-card-key="showCardBadgeReview">96%</span>
            <span class="blp-sp-cards__badge blp-sp-cards__badge--owned" data-sample="showCardBadgeOwned" data-card-key="showCardBadgeOwned">Owned</span>
            <span class="blp-sp-cards__badge blp-sp-cards__badge--wishlist" data-sample="showCardBadgeWishlist" data-card-key="showCardBadgeWishlist">Wish</span>
            <span class="blp-sp-cards__badge blp-sp-cards__badge--gs" data-sample="showCardBadgeGameStatus" data-card-key="showCardBadgeGameStatus">Ready</span>
          </span>`
          )
          .join('')}
      </div>
      <div class="blp-sp-cards__popover" data-sample="showGameMiniProfile" data-card-key="showGameMiniProfile">
        <span class="blp-sp-cards__popover-cover"></span>
        <span class="blp-sp-cards__popover-body">
          <strong>Half-Life 2</strong>
          <span data-sample="gameMiniProfileTrigger">Hover</span>
        </span>
      </div>
    </div>
  `);
}

function updateGame(node, draft) {
  node.querySelectorAll('[data-game-key]').forEach((row) => {
    row.hidden = draft[row.getAttribute('data-game-key')] === false;
  });
  const price = node.querySelector('[data-sample="showPriceConvert"]');
  if (price) price.textContent = `9.99 ${draft.convertCurrency || 'RUB'}`;
  const country = node.querySelector('[data-sample="steamCountry"]');
  if (country) country.textContent = draft.steamCountry || 'US';
  const oc = node.querySelector('[data-sample="openCriticSource"]');
  if (oc) oc.textContent = draft.openCriticSource === 'api' ? 'API' : 'auto';
  const chipRow = node.querySelector('[data-sample="customLinksStyle"]');
  if (chipRow) chipRow.classList.toggle('is-buttons', draft.customLinksStyle === 'button');
  const chips = node.querySelectorAll('[data-sample="customLinksStyle"] .blp-sp-game__chip');
  if (chips.length) {
    const entries = (Array.isArray(draft.linkOrder) ? draft.linkOrder : [])
      .slice(0, chips.length)
      .map((id) => {
        const custom = (draft.customLinks || []).find((link) => link.id === id);
        return custom ? custom.label || 'Link' : String(id).toUpperCase();
      });
    chips.forEach((chip, i) => {
      chip.hidden = i >= entries.length;
      if (entries[i]) chip.textContent = entries[i];
    });
  }
}

function updateCards(node, draft) {
  node.querySelectorAll('[data-card-key]').forEach((el) => {
    el.hidden = draft[el.getAttribute('data-card-key')] === false;
  });
  node.querySelectorAll('.blp-sp-cards__badge').forEach((badge) => {
    if (draft.showCardBadges === false) badge.hidden = true;
  });
  const trigger = node.querySelector('[data-sample="gameMiniProfileTrigger"]');
  if (trigger) {
    const value = draft.gameMiniProfileTrigger;
    trigger.textContent =
      value === 'contextmenu' ? 'Right-click' : value === 'shiftclick' ? 'Shift+click' : 'Hover';
  }
}

function buildProfile() {
  return makeBoard('profile', () => `
    <div class="blp-sp blp-sp--profile" data-sample="showProfilePage">
      <div class="blp-sp-profile__head" data-sample="showProfileHeader" data-profile-key="showProfileHeader">
        <span class="blp-sp-profile__avatar"></span>
        <span class="blp-sp-profile__who">
          <strong>NemoKing</strong>
          <span class="blp-sp-profile__handle">@NemoKing1210</span>
        </span>
        <span class="blp-sp-chip" data-sample="showProfileTierChip" data-profile-key="showProfileTierChip">Tier 3</span>
      </div>
      <div class="blp-sp-profile__stats" data-sample="showProfileStats" data-profile-key="showProfileStats">
        <span><strong>412</strong> played</span>
        <span><strong>87</strong> reviews</span>
        <span><strong>23</strong> lists</span>
      </div>
      <div class="blp-sp-profile__nav" data-sample="showProfileNav" data-profile-key="showProfileNav">
        <span class="is-on">Overview</span><span>Favorites</span><span>Reviews</span>
      </div>
      <div class="blp-sp-profile__grid" data-sample="showProfileFavorites" data-profile-key="showProfileFavorites">
        ${[0, 1, 2, 3].map(() => '<span class="blp-sp-profile__cover"></span>').join('')}
      </div>
      <div class="blp-sp-ump" data-sample="showUserMiniProfile" data-profile-key="showUserMiniProfile">
        <span class="blp-sp-ump__avatar"></span>
        <span class="blp-sp-ump__body">
          <strong>NemoKing</strong>
          <span data-sample="userMiniProfileTrigger">Hover</span>
        </span>
      </div>
    </div>
  `);
}

function buildTranslate() {
  return makeBoard('translate', () => `
    <div class="blp-sp blp-sp--translate" data-sample="showTranslate">
      <div class="blp-sp-tr__toolbar">
        <span class="blp-sp-chip" data-sample="translateTargetLocale">EN</span>
        <span class="blp-sp-tr__mode" data-sample="translateDisplayMode">replace</span>
        <span class="blp-sp-tr__auto" data-sample="translateReviewsAuto" data-tr-key="translateReviewsAuto">Auto</span>
      </div>
      <div class="blp-sp-tr__card" data-sample="translateDescription" data-tr-key="translateDescription">
        <span class="blp-sp-tr__label">Description</span>
        <p class="blp-sp-tr__orig">An open-world adventure across Hyrule.</p>
        <p class="blp-sp-tr__trans">Приключение в открытом мире Хайрула.</p>
      </div>
      <div class="blp-sp-tr__card" data-sample="translateReviews" data-tr-key="translateReviews">
        <span class="blp-sp-tr__label">Review</span>
        <p class="blp-sp-tr__orig">A landmark of its generation.</p>
        <p class="blp-sp-tr__trans">Веха своего поколения.</p>
      </div>
    </div>
  `);
}

function triggerLabel(value) {
  if (value === 'contextmenu') return 'Right-click';
  if (value === 'shiftclick') return 'Shift+click';
  return 'Hover';
}

function updateProfile(node, draft) {
  node.querySelectorAll('[data-profile-key]').forEach((el) => {
    el.hidden = draft[el.getAttribute('data-profile-key')] === false;
  });
  const root = node.querySelector('.blp-sp--profile');
  if (root) root.classList.toggle('is-off', draft.showProfilePage === false);
  const trigger = node.querySelector('[data-sample="userMiniProfileTrigger"]');
  if (trigger) trigger.textContent = triggerLabel(draft.userMiniProfileTrigger);
}

function updateTranslate(node, draft) {
  const root = node.querySelector('.blp-sp--translate');
  if (root) {
    root.classList.toggle('is-off', draft.showTranslate === false);
    root.classList.toggle('is-below', draft.translateDisplayMode === 'below');
  }
  const chip = node.querySelector('[data-sample="translateTargetLocale"]');
  if (chip) {
    const code =
      draft.translateTargetLocale && draft.translateTargetLocale !== 'auto'
        ? String(draft.translateTargetLocale).toUpperCase()
        : 'AUTO';
    chip.textContent = code;
    chip.classList.toggle('is-auto', code === 'AUTO');
  }
  const mode = node.querySelector('[data-sample="translateDisplayMode"]');
  if (mode) mode.textContent = draft.translateDisplayMode === 'below' ? 'below' : 'replace';
  node.querySelectorAll('[data-tr-key]').forEach((el) => {
    el.hidden = draft[el.getAttribute('data-tr-key')] === false;
  });
  const description = node.querySelector('[data-sample="translateDescription"]');
  if (description) description.classList.toggle('is-off', draft.translateDescription === false);
  const reviews = node.querySelector('[data-sample="translateReviews"]');
  if (reviews) reviews.classList.toggle('is-off', draft.translateReviews === false);
}

/** Builder registry; tabs without an entry render no board. */
const BUILDERS = {
  general: buildGeneral,
  home: buildHome,
  profile: buildProfile,
  game: buildGame,
  cards: buildCards,
  translate: buildTranslate,
};

const UPDATERS = {
  general: (board, draft) => updateGeneral(board.node, draft),
  home: (board, draft) => updateHome(board.node, draft),
  profile: (board, draft) => updateProfile(board.node, draft),
  game: (board, draft) => updateGame(board.node, draft),
  cards: (board, draft) => updateCards(board.node, draft),
  translate: (board, draft) => updateTranslate(board.node, draft),
};

/** Create the board for one tab, or null when the tab has none yet. */
export function createPreviewBoard(tabId) {
  const build = BUILDERS[tabId];
  if (!build) return null;
  const board = build();
  const update = UPDATERS[tabId];
  if (update) {
    board.update = (draft) => update(board, draft || {});
  }
  return board;
}
