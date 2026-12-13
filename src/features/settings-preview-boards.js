import { t } from '../state.js';
import { escapeHtml } from '../utils/html.js';

/** Tabs that get a decorative preview board (About intentionally has none). */
export const BOARD_TABS = [
  'general',
  'home',
  'profile',
  'game',
  'cards',
  'translate',
  'cache',
  'debug',
];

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

/**
 * A board is decorative (`aria-hidden`) and never receives pointer events.
 * `update(draft)` redraws it from the draft; `sample(id)` outlines the part
 * controlled by the row currently hovered or focused.
 */
function makeBoard(tabId, build) {
  const node = document.createElement('section');
  node.className = 'blp-settings-preview';
  node.dataset.blpPreview = tabId;
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = `
    <span class="blp-settings-preview__label">${escapeHtml(t.settingsPreview)}</span>
    ${build()}
    <p class="blp-settings-preview__hint">${escapeHtml(t.settingsPreviewHint)}</p>
  `;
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

/** Builder registry; tabs without an entry render no board. */
const BUILDERS = {
  general: buildGeneral,
  home: buildHome,
};

const UPDATERS = {
  general: (board, draft) => updateGeneral(board.node, draft),
  home: (board, draft) => updateHome(board.node, draft),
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
