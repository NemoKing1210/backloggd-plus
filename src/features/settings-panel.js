import { GM_getValue, GM_setValue } from '$';
import {
  buildCacheMeterHtml,
  buildCacheTabBadgeHtml,
  clearCache,
  clearSteamOverride,
  getSteamOverride,
  paintCacheMeter,
  pruneDisabledCacheCategories,
  setSteamDisabled,
  setSteamOverride,
} from '../cache.js';
import { CONVERT_CURRENCIES } from '../api/fx.js';
import {
  AUTHOR_AVATAR_URL,
  AUTHOR_BACKLOGGD_HANDLE,
  AUTHOR_BACKLOGGD_URL,
  AUTHOR_EMAIL,
  AUTHOR_HANDLE,
  AUTHOR_NAME,
  AUTHOR_URL,
  CACHE_HOURS_MAX,
  ACCENT_PRESETS,
  CONTRIBUTORS,
  DATA_TRANSFER_REPO_URL,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_SETTINGS,
  FAVICON_URL,
  LINK_DOMAINS,
  OPENCRITIC_KEY_URL,
  REPO_URL,
  SCRIPT_VERSION,
  SETTINGS_DOCK_KEY,
  SETTINGS_TAB_KEY,
  STEAM_COUNTRY_CODES,
} from '../constants.js';
import { LOCALE_FLAG_AUTO, LOCALE_FLAGS, LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, fmt } from '../i18n/index.js';
import { applyAccentColor, normalizeAccentColor } from './accent.js';
import { sitePackCodes } from './site-locale.js';
import {
  buildSettingsExport,
  coerceApiKey,
  linkLabelKey,
  normalizeCustomLinksStyle,
  normalizeMiniProfileTrigger,
  parseSettingsImport,
  saveSettings,
  settingsExportFilename,
} from '../settings.js';
import { previewSettings, reloadRuntimeSettings, settings, snapshotSettings, t } from '../state.js';
import {
  CUSTOM_LINK_LABEL_MAX,
  CUSTOM_LINK_MAX,
  CUSTOM_LINK_URL_MAX,
  LINK_PLACEHOLDERS,
  LINK_TITLE_FORMATS,
  formatTitleForUrl,
  isCustomLinkId,
  isHttpUrl,
  newCustomLinkId,
  normalizeIconUrl,
  normalizeTitleFormat,
  resolveCustomLinkUrl,
  resolveIconUrl,
} from '../utils/custom-links.js';
import { escapeAttr, escapeHtml } from '../utils/html.js';
import { normalizeSettings } from '../utils/settings-normalize.js';
import { scheduleCardBadges } from './cards.js';
import { enrichGamePage, getPageContext, removeEnrichment } from './enrichment.js';
import {
  buildSettingsSearchEmptyHtml,
  buildSettingsSearchHtml,
  initSettingsSearch,
} from './settings-search.js';
import { iconMarkup } from './settings-icons.js';
import { BOARD_TABS, createPreviewBoard } from './settings-preview-boards.js';
import {
  DOCK_COMPACT,
  DOCK_DEFAULT,
  DOCK_MAX,
  DOCK_MIN,
  clampDockWidth,
  dockOffset,
  isFullDock,
} from './settings-dock.js';
import { PREVIEW_DEBOUNCE_MS, applyLiveSettings } from './settings-preview.js';
import { changedSettingKeys } from './settings-domains.js';
import { endSpotlight, markDraftApplied, spotlightSetting } from './settings-spotlight.js';
import { queueToast, showToast } from './toast.js';

/** The rail currently mounted in the document; survives Turbo body swaps. */
let liveDock = null;

/** Release the docked-page geometry from `<html>`. */
function clearDockGeometry(rootEl = document.documentElement) {
  rootEl.classList.remove('blp-settings-docked', 'blp-settings-resizing');
  rootEl.removeAttribute('data-blp-dock-full');
  rootEl.style.removeProperty('--blp-settings-dock');
  rootEl.style.removeProperty('--blp-settings-panel');
}

const SETTINGS_TABS = [
  { id: 'general', labelKey: 'sectionGeneral' },
  { id: 'home', labelKey: 'sectionHome' },
  { id: 'profile', labelKey: 'sectionProfile' },
  { id: 'game', labelKey: 'sectionGame' },
  { id: 'lists', labelKey: 'sectionLists' },
  { id: 'translate', labelKey: 'sectionTranslate' },
  { id: 'cache', labelKey: 'sectionCache' },
  { id: 'debug', labelKey: 'sectionDebug' },
  { id: 'about', labelKey: 'sectionAbout' },
];

function switchHtml(attrs, on) {
  return `
    <button
      type="button"
      role="switch"
      aria-checked="${on ? 'true' : 'false'}"
      class="blp-switch${on ? ' is-on' : ''}"
      ${attrs}
    ><span class="blp-switch__thumb" aria-hidden="true"></span></button>
  `;
}

function toggleHtml(key, on, hintKey) {
  const hint = hintKey
    ? `<span class="blp-toggle__hint">${escapeHtml(t[hintKey])}</span>`
    : '';
  return `
    <div class="blp-toggle" data-blp-sample="${escapeAttr(key)}">
      <span class="blp-toggle__text">
        <span class="blp-toggle__label">${escapeHtml(t[key])}</span>
        ${hint}
      </span>
      ${switchHtml(`data-blp-toggle="${escapeAttr(key)}"`, on)}
    </div>
  `;
}

function listHtml(...rows) {
  return `<div class="blp-settings-list">${rows.filter(Boolean).join('')}</div>`;
}

/**
 * Settings group: titled block with optional hint and one or more lists.
 * Use on every settings tab so spacing between groups stays consistent.
 */
function groupHtml(titleKey, hintKey, ...content) {
  const hint = hintKey
    ? `<p class="blp-settings__intro">${escapeHtml(t[hintKey])}</p>`
    : '';
  return `
    <section class="blp-settings-group">
      <header class="blp-settings-group__head">
        <h3>${escapeHtml(t[titleKey])}</h3>
        ${hint}
      </header>
      ${content.filter(Boolean).join('')}
    </section>
  `;
}

/** Field ids that drive a preview board sample. */
const FIELD_SAMPLE_KEYS = {
  'blp-ui-locale': 'uiLocale',
  'blp-site-locale': 'siteLocale',
  'blp-steam-cc': 'steamCountry',
  'blp-convert-ccy': 'convertCurrency',
  'blp-oc-source': 'openCriticSource',
  'blp-oc-key': 'openCriticApiKey',
  'blp-translate-locale': 'translateTargetLocale',
  'blp-translate-mode': 'translateDisplayMode',
  'blp-user-mp-trigger': 'userMiniProfileTrigger',
  'blp-game-mp-trigger': 'gameMiniProfileTrigger',
  'blp-custom-links-style': 'customLinksStyle',
  'blp-cache-hours': 'cacheHours',
};

function fieldHtml(id, label, controlHtml, hint, sampleKey) {
  const sample = sampleKey || FIELD_SAMPLE_KEYS[id];
  return `
    <div class="blp-field"${sample ? ` data-blp-sample="${escapeAttr(sample)}"` : ''}>
      <label for="${escapeAttr(id)}">${escapeHtml(label)}</label>
      ${controlHtml}
      ${hint ? `<p class="blp-hint">${escapeHtml(hint)}</p>` : ''}
    </div>
  `;
}

function backupActionHtml(action, titleKey, hintKey) {
  return `
    <div class="blp-settings-backup__item">
      <button type="button" class="blp-btn" data-blp-settings-${escapeAttr(action)}>
        ${escapeHtml(t[titleKey])}
      </button>
      <p class="blp-hint blp-settings-backup__hint">${escapeHtml(t[hintKey])}</p>
    </div>
  `;
}

function downloadJsonFile(filename, data) {
  const text = `${JSON.stringify(data, null, 2)}\n`;
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsText(file);
  });
}

function settingsImportErrorMessage(code) {
  if (code === 'too_large') return t.toastSettingsImportTooLarge;
  if (code === 'empty') return t.toastSettingsImportEmpty;
  if (code === 'invalid_json' || code === 'not_settings') return t.toastSettingsImportInvalid;
  return t.toastSettingsImportReadFailed;
}

function normalizeTranslateLocale(code) {
  const raw = code || 'auto';
  return raw === 'auto' || SUPPORTED_LOCALES.includes(raw) ? raw : 'auto';
}

function buildTranslateTabBadgeHtml(code) {
  const localeCode = normalizeTranslateLocale(code);
  const label = localeCode.toUpperCase();
  const title =
    localeCode === 'auto' ? t.translateAsUi : LOCALE_NATIVE_NAMES[localeCode] || label;
  return `<span class="blp-settings__tab-badge blp-settings__tab-badge--low" data-blp-translate-tab-badge title="${escapeAttr(title)}" aria-label="${escapeAttr(title)}">${escapeHtml(label)}</span>`;
}

function paintTranslateTabBadge(root, code) {
  const badge = root?.querySelector?.('[data-blp-translate-tab-badge]');
  if (!badge) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = buildTranslateTabBadgeHtml(code).trim();
  const next = wrap.firstElementChild;
  if (next) badge.replaceWith(next);
}

const LINK_PLACEHOLDER_LABEL_KEYS = {
  title: 'linkPhTitle',
  slug: 'linkPhSlug',
  appid: 'linkPhAppid',
  year: 'linkPhYear',
  id: 'linkPhId',
};
const LINK_FORMAT_LABEL_KEYS = {
  encoded: 'linkFormatEncoded',
  plus: 'linkFormatPlus',
  slug: 'linkFormatSlug',
  underscore: 'linkFormatUnderscore',
  compact: 'linkFormatCompact',
};
/** Sample game used by the live preview in the custom link editor. */
const LINK_PREVIEW_GAME = {
  title: 'Half-Life 2',
  slug: 'half-life-2',
  appId: 220,
  year: 2004,
  gameId: '1234',
};

const ICON_GRIP =
  '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></svg>';
const ICON_EDIT =
  '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.8 2.7a1.5 1.5 0 0 1 2.1 2.1l-7.6 7.6-3 .9.9-3z"/></svg>';
const ICON_REMOVE =
  '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.8 7v4M9.2 7v4"/></svg>';

/** Favicon for a custom link: its own icon, else the favicon of the template's host. */
function customLinkIconUrl(link) {
  const own = resolveIconUrl(link?.icon, link?.url);
  if (own) return own;
  try {
    const host = new URL(String(link?.url ?? '').replace(/\{[^}]*\}/g, 'x')).hostname.replace(
      /^www\./,
      ''
    );
    return host ? FAVICON_URL.replace('{domain}', encodeURIComponent(host)) : '';
  } catch (_) {
    return '';
  }
}

/**
 * Modal editor for one custom quick link.
 * @param {{ link?: object|null, onSave: (data: {label:string,url:string,format:string,icon:string}) => void }} opts
 */
function openLinkEditor({ link = null, onSave }) {
  if (document.querySelector('.blp-link-editor-backdrop')) return;
  const opener = document.activeElement;
  const title = link ? t.linkEditorEditTitle : t.linkEditorAddTitle;

  const formatOptions = LINK_TITLE_FORMATS.map((fmtId) => {
    const example = formatTitleForUrl(LINK_PREVIEW_GAME.title, fmtId);
    const selected = normalizeTitleFormat(link?.format) === fmtId ? 'selected' : '';
    return `<option value="${fmtId}" ${selected}>${escapeHtml(t[LINK_FORMAT_LABEL_KEYS[fmtId]])} — ${escapeHtml(example)}</option>`;
  }).join('');
  const chips = LINK_PLACEHOLDERS.map(
    (ph) =>
      `<button type="button" class="blp-chip" data-blp-le-ph="${ph}" title="${escapeAttr(t[LINK_PLACEHOLDER_LABEL_KEYS[ph]])}">{${ph}}</button>`
  ).join('');

  const backdrop = document.createElement('div');
  backdrop.className = 'blp-confirm-backdrop blp-link-editor-backdrop';
  backdrop.innerHTML = `
    <form class="blp-confirm-dialog blp-link-editor" role="dialog" aria-modal="true" aria-label="${escapeAttr(title)}" novalidate>
      <h3>${escapeHtml(title)}</h3>
      <div class="blp-field">
        <label for="blp-le-name">${escapeHtml(t.linkEditorName)}</label>
        <input id="blp-le-name" type="text" maxlength="${CUSTOM_LINK_LABEL_MAX}" autocomplete="off"
          placeholder="${escapeAttr(t.linkEditorNamePh)}" value="${escapeAttr(link?.label || '')}" />
      </div>
      <div class="blp-field">
        <label for="blp-le-url">${escapeHtml(t.linkEditorUrl)}</label>
        <input id="blp-le-url" type="text" inputmode="url" maxlength="${CUSTOM_LINK_URL_MAX}" autocomplete="off" spellcheck="false"
          placeholder="https://example.com/search?q={title}" value="${escapeAttr(link?.url || '')}" />
        <div class="blp-link-editor__chips" role="group" aria-label="${escapeAttr(t.linkEditorPlaceholders)}">${chips}</div>
        <p class="blp-hint">${escapeHtml(t.linkEditorUrlHint)}</p>
      </div>
      <div class="blp-field">
        <label for="blp-le-format">${escapeHtml(t.linkEditorFormat)}</label>
        <select id="blp-le-format">${formatOptions}</select>
        <p class="blp-hint">${escapeHtml(t.linkEditorFormatHint)}</p>
      </div>
      <div class="blp-field">
        <label for="blp-le-icon">${escapeHtml(t.linkEditorIcon)}</label>
        <input id="blp-le-icon" type="text" inputmode="url" maxlength="600" autocomplete="off" spellcheck="false"
          placeholder="https://example.com/favicon.png  ·  /favicon.ico" value="${escapeAttr(link?.icon || '')}" />
        <p class="blp-hint">${escapeHtml(t.linkEditorIconHint)}</p>
      </div>
      <div class="blp-link-editor__preview" aria-live="polite">
        <span class="blp-link-editor__preview-label">${escapeHtml(t.linkEditorPreview)} · ${escapeHtml(LINK_PREVIEW_GAME.title)}</span>
        <span class="blp-link-editor__preview-link"><img class="blp-favicon" alt="" width="14" height="14" referrerpolicy="no-referrer" data-blp-le-preview-icon hidden /><span data-blp-le-preview-name></span></span>
        <code class="blp-link-editor__preview-url" data-blp-le-preview-url></code>
      </div>
      <p class="blp-link-editor__error" role="alert" data-blp-le-error hidden></p>
      <div class="blp-actions">
        <button type="button" class="blp-btn" data-blp-le-cancel>${escapeHtml(t.cancel)}</button>
        <button type="submit" class="blp-btn blp-primary">${escapeHtml(t.linkEditorDone)}</button>
      </div>
    </form>
  `;

  const form = backdrop.querySelector('form');
  const nameInput = backdrop.querySelector('#blp-le-name');
  const urlInput = backdrop.querySelector('#blp-le-url');
  const formatSelect = backdrop.querySelector('#blp-le-format');
  const iconInput = backdrop.querySelector('#blp-le-icon');
  const errorEl = backdrop.querySelector('[data-blp-le-error]');
  const previewIcon = backdrop.querySelector('[data-blp-le-preview-icon]');
  const previewName = backdrop.querySelector('[data-blp-le-preview-name]');
  const previewUrl = backdrop.querySelector('[data-blp-le-preview-url]');

  const current = () => ({
    label: nameInput.value.replace(/\s+/g, ' ').trim(),
    url: urlInput.value.trim(),
    format: normalizeTitleFormat(formatSelect.value),
    icon: iconInput.value.trim(),
  });

  const paintPreview = () => {
    const data = current();
    previewName.textContent = data.label || '—';
    const resolved = resolveCustomLinkUrl(data, LINK_PREVIEW_GAME);
    previewUrl.textContent = resolved || '—';
    const iconUrl = customLinkIconUrl(data);
    if (iconUrl) {
      previewIcon.src = iconUrl;
      previewIcon.hidden = false;
    } else {
      previewIcon.removeAttribute('src');
      previewIcon.hidden = true;
    }
    errorEl.hidden = true;
  };
  [nameInput, urlInput, iconInput].forEach((el) => el.addEventListener('input', paintPreview));
  formatSelect.addEventListener('change', paintPreview);

  backdrop.querySelectorAll('[data-blp-le-ph]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const token = `{${btn.getAttribute('data-blp-le-ph')}}`;
      const start = urlInput.selectionStart ?? urlInput.value.length;
      const end = urlInput.selectionEnd ?? start;
      urlInput.setRangeText(token, start, end, 'end');
      urlInput.focus();
      paintPreview();
    });
  });

  const close = () => {
    document.removeEventListener('keydown', onKeydown, true);
    backdrop.remove();
    if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
  };
  const onKeydown = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  const fail = (message, field) => {
    errorEl.textContent = message;
    errorEl.hidden = false;
    field?.focus();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = current();
    if (!data.label) return fail(t.linkEditorErrName, nameInput);
    if (!isHttpUrl(data.url) || !resolveCustomLinkUrl(data, LINK_PREVIEW_GAME)) {
      return fail(t.linkEditorErrUrl, urlInput);
    }
    if (data.icon && !normalizeIconUrl(data.icon)) return fail(t.linkEditorErrIcon, iconInput);
    close();
    onSave({ ...data, icon: normalizeIconUrl(data.icon) });
  });
  backdrop.querySelector('[data-blp-le-cancel]')?.addEventListener('click', close);
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });

  document.body.appendChild(backdrop);
  document.addEventListener('keydown', onKeydown, true);
  paintPreview();
  nameInput.focus();
}

const CACHE_SOURCE_KEYS = [
  'cacheGameData',
  'cacheUserProfiles',
  'cacheTranslations',
  'cacheFx',
];

/** Preview meter “off” badges from unsaved draft without committing settings. */
function previewCacheMeterFromDraft(root, draft) {
  const prev = {};
  for (const key of CACHE_SOURCE_KEYS) {
    prev[key] = settings[key];
    settings[key] = draft[key] !== false;
  }
  try {
    paintCacheMeter(root);
  } finally {
    for (const key of CACHE_SOURCE_KEYS) {
      settings[key] = prev[key];
    }
  }
}

const TAB_ICONS = {
  general: 'general',
  home: 'home',
  profile: 'profile',
  game: 'game',
  lists: 'cards',
  translate: 'translate',
  cache: 'cache',
  debug: 'debug',
  about: 'about',
};

function buildTabsHtml(activeId, draft) {
  const tabs = SETTINGS_TABS.map(({ id, labelKey }) => {
    const active = id === activeId;
    const label = t[labelKey];
    let badge = '';
    if (id === 'cache') badge = buildCacheTabBadgeHtml();
    else if (id === 'translate') {
      badge = buildTranslateTabBadgeHtml(draft?.translateTargetLocale || settings.translateTargetLocale);
    }
    return `
      <button
        type="button"
        class="blp-settings__tab${active ? ' is-active' : ''}"
        id="blp-tab-${escapeAttr(id)}"
        data-blp-tab="${escapeAttr(id)}"
        aria-current="${active ? 'true' : 'false'}"
        aria-controls="blp-panel-${escapeAttr(id)}"
        title="${escapeAttr(label)}"
      >${iconMarkup(TAB_ICONS[id] || 'general', 18)}<span class="blp-settings__tab-label">${escapeHtml(label)}</span>${badge}</button>
    `;
  }).join('');
  return `<span class="blp-settings__tab-ink" aria-hidden="true"></span>${tabs}`;
}

function panelAttrs(id, activeId) {
  const active = id === activeId;
  return `class="blp-settings__panel${active ? ' is-active' : ''}" id="blp-panel-${escapeAttr(id)}" role="region" aria-labelledby="blp-tab-${escapeAttr(id)}"${active ? '' : ' hidden'}`;
}

/** Panel id → board id where the two differ. */
const BOARD_TAB_FOR_PANEL = { lists: 'cards' };

/** Mount point replaced by the tab's preview board after the panels render. */
function previewHostHtml(tabId) {
  const boardId = BOARD_TAB_FOR_PANEL[tabId] || tabId;
  if (!isBoardTab(boardId)) return '';
  return `<div class="blp-settings-preview" data-blp-preview="${escapeAttr(boardId)}"></div>`;
}

function isBoardTab(tabId) {
  return BOARD_TABS.includes(tabId);
}

function personCardHtml({ name, handle, url, avatarUrl, email }) {
  const emailHtml = email
    ? `<a class="blp-about__email" href="mailto:${escapeAttr(email)}">${escapeHtml(email)}</a>`
    : '';
  return `
    <div class="blp-about__author-row">
      <a
        class="blp-about__avatar-link"
        href="${escapeAttr(url)}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${escapeAttr(name)}"
      >
        <img
          class="blp-about__avatar"
          src="${escapeAttr(avatarUrl)}"
          alt=""
          width="56"
          height="56"
          loading="lazy"
          decoding="async"
        />
      </a>
      <div class="blp-about__author-info">
        <a
          class="blp-about__name"
          href="${escapeAttr(url)}"
          target="_blank"
          rel="noopener noreferrer"
        >${escapeHtml(name)}</a>
        <span class="blp-about__handle">@${escapeHtml(handle)}</span>
        ${emailHtml}
      </div>
    </div>
  `;
}

function aboutLinkHtml({ url, domain, label, hint }) {
  const icon = FAVICON_URL.replace('{domain}', encodeURIComponent(domain));
  return `
    <a
      class="blp-about__link"
      href="${escapeAttr(url)}"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img class="blp-about__link-icon" src="${escapeAttr(icon)}" alt="" width="16" height="16" loading="lazy" decoding="async" />
      <span class="blp-about__link-text">
        <span class="blp-about__link-label">${escapeHtml(label)}</span>
        <span class="blp-about__link-hint">${escapeHtml(hint)}</span>
      </span>
    </a>
  `;
}

function buildAboutHtml() {
  const contributorsBlock = CONTRIBUTORS.length
    ? groupHtml(
        'aboutContributors',
        'aboutContributorsThanks',
        `
          <div class="blp-settings-list blp-settings-list--stack blp-about__people-card">
            <div class="blp-about__people">
              ${CONTRIBUTORS.map((person) => personCardHtml(person)).join('')}
            </div>
          </div>
        `
      )
    : '';

  return `
    ${groupHtml(
      'sectionAbout',
      null,
      `
        <div class="blp-settings-list blp-settings-list--stack blp-about__script">
          <p class="blp-about__desc">${escapeHtml(t.aboutDescription)}</p>
          <div class="blp-about__meta">
            <span class="blp-about__chip">v${escapeHtml(SCRIPT_VERSION)}</span>
            <span class="blp-about__chip">${escapeHtml(t.aboutLicense)}</span>
          </div>
          ${aboutLinkHtml({
            url: REPO_URL,
            domain: 'github.com',
            label: t.aboutRepo,
            hint: t.repoAbout,
          })}
          <p class="blp-about__note blp-about__note--contribute">${escapeHtml(t.aboutContributeBody)}</p>
        </div>
      `
    )}
    ${groupHtml(
      'aboutAuthor',
      null,
      `
        <div class="blp-settings-list blp-settings-list--stack blp-about__author">
          ${personCardHtml({
            name: AUTHOR_NAME,
            handle: AUTHOR_HANDLE,
            url: AUTHOR_URL,
            avatarUrl: AUTHOR_AVATAR_URL,
            email: AUTHOR_EMAIL,
          })}
          ${aboutLinkHtml({
            url: AUTHOR_BACKLOGGD_URL,
            domain: 'backloggd.com',
            label: t.aboutBackloggd,
            hint: fmt(t.aboutBackloggdHint, { user: AUTHOR_BACKLOGGD_HANDLE }),
          })}
          <p class="blp-about__note">${escapeHtml(t.aboutBackloggdNote)}</p>
        </div>
      `
    )}
    ${contributorsBlock}
  `;
}

function syncTabInk(root) {
  const tabs = root.querySelector('.blp-settings__tabs');
  const ink = root.querySelector('.blp-settings__tab-ink');
  const active = root.querySelector('.blp-settings__tab.is-active');
  if (!tabs || !ink || !active) return;
  ink.style.height = `${active.offsetHeight}px`;
  ink.style.transform = `translateY(${active.offsetTop}px)`;
}

function setSwitchOn(btn, on) {
  btn.classList.toggle('is-on', on);
  btn.setAttribute('aria-checked', on ? 'true' : 'false');
}

function activateSettingsTab(root, tabId) {
  if (!SETTINGS_TABS.some((tab) => tab.id === tabId)) return;
  endSpotlight();
  GM_setValue(SETTINGS_TAB_KEY, tabId);
  root.querySelectorAll('[data-blp-tab]').forEach((btn) => {
    const on = btn.getAttribute('data-blp-tab') === tabId;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-current', on ? 'true' : 'false');
  });
  root.querySelectorAll('.blp-settings__panel').forEach((panel) => {
    const on = panel.id === `blp-panel-${tabId}`;
    panel.classList.toggle('is-active', on);
    panel.hidden = !on;
  });
  const meta = SETTINGS_TABS.find((tab) => tab.id === tabId);
  const title = root.querySelector('[data-blp-content-title]');
  if (title && meta) title.textContent = t[meta.labelKey];
  const badgeHost = root.querySelector('[data-blp-content-badge]');
  if (badgeHost) {
    const tabBadge = root.querySelector(
      `[data-blp-tab="${tabId}"] .blp-settings__tab-badge`
    );
    badgeHost.innerHTML = tabBadge ? tabBadge.outerHTML : '';
  }
  syncTabInk(root);
  root.querySelector('.blp-settings__tabs')?.querySelector('.blp-settings__tab.is-active')?.scrollIntoView({
    block: 'nearest',
    behavior: 'smooth',
  });
}

function openConfirmDialog({ title, message, confirmLabel, danger = false, onConfirm }) {
  if (document.querySelector('.blp-confirm-backdrop')) return;

  const backdrop = document.createElement('div');
  backdrop.className = 'blp-confirm-backdrop';
  backdrop.innerHTML = `
    <div class="blp-confirm-dialog" role="dialog" aria-modal="true" aria-label="${escapeAttr(title)}">
      <h3>${escapeHtml(title)}</h3>
      <p class="blp-hint">${escapeHtml(message)}</p>
      <div class="blp-actions">
        <button type="button" class="blp-btn" data-blp-confirm-cancel>${escapeHtml(t.cancel)}</button>
        <button type="button" class="blp-btn ${danger ? 'blp-danger' : 'blp-primary'}" data-blp-confirm-ok>${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `;

  const close = () => {
    document.removeEventListener('keydown', onKeydown, true);
    backdrop.remove();
  };

  const onKeydown = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('[data-blp-confirm-cancel]')?.addEventListener('click', close);
  backdrop.querySelector('[data-blp-confirm-ok]')?.addEventListener('click', () => {
    close();
    onConfirm?.();
  });

  document.body.appendChild(backdrop);
  document.addEventListener('keydown', onKeydown, true);
  backdrop.querySelector('[data-blp-confirm-cancel]')?.focus();
}

/** Custom quick-link entry by id inside a settings draft. */
export function findDraftCustomLink(draft, id) {
  return (draft?.customLinks || []).find((link) => link.id === id) || null;
}

/** Whether a built-in or custom link is enabled in a settings draft. */
export function isDraftLinkOn(draft, id) {
  return isCustomLinkId(id)
    ? findDraftCustomLink(draft, id)?.enabled !== false
    : (draft?.links || {})[id] !== false;
}

/** Inner markup of one link row, shared by the panel builder and the link editor. */
export function buildLinkRowInnerHtml(draft, id) {
  const custom = isCustomLinkId(id);
  const entry = custom ? findDraftCustomLink(draft, id) : null;
  const label = custom ? entry?.label || '' : t[linkLabelKey(id)] || id;
  const iconUrl = custom
    ? customLinkIconUrl(entry)
    : FAVICON_URL.replace('{domain}', encodeURIComponent(LINK_DOMAINS[id] || id));
  const icon = iconUrl
    ? `<img class="blp-favicon" src="${escapeAttr(iconUrl)}" alt="" width="14" height="14" referrerpolicy="no-referrer" />`
    : '';
  const tag = custom ? `<span class="blp-link-tag">${escapeHtml(t.linkCustomTag)}</span>` : '';
  const actions = custom
    ? `<span class="blp-link-row__actions">
          <button type="button" class="blp-link-row__btn" data-blp-link-edit title="${escapeAttr(t.linkEdit)}" aria-label="${escapeAttr(t.linkEdit)}">${ICON_EDIT}</button>
          <button type="button" class="blp-link-row__btn blp-link-row__btn--danger" data-blp-link-remove title="${escapeAttr(t.linkRemove)}" aria-label="${escapeAttr(t.linkRemove)}">${ICON_REMOVE}</button>
        </span>`
    : '';
  return `
      <button type="button" class="blp-link-row__grip" data-blp-link-grip title="${escapeAttr(t.linkDrag)}" aria-label="${escapeAttr(t.linkDrag)}">${ICON_GRIP}</button>
      <span class="blp-toggle__text">
        <span class="blp-toggle__label">${icon}${escapeHtml(label)}${tag}</span>
      </span>
      ${actions}
      ${switchHtml(`data-blp-link="${escapeAttr(id)}"`, isDraftLinkOn(draft, id))}
    `;
}

/** One draggable link row for the Game tab's Links group. */
export function buildLinkRowHtml(draft, id) {
  return `<div class="blp-toggle blp-link-row" data-blp-link-id="${escapeAttr(id)}" data-blp-sample="showLinks">${buildLinkRowInnerHtml(draft, id)}</div>`;
}

/**
 * All nine tab panels, rendered from a settings draft. Every value the panel
 * shows comes from `draft`, so a re-render reflects unsaved edits.
 */
export function buildPanelsHtml(draft, activeTab = 'general') {
  const customLinksStyle = normalizeCustomLinksStyle(draft.customLinksStyle);
  const customLinksStyleSelect = `
    <select id="blp-custom-links-style">
      <option value="link" ${customLinksStyle === 'link' ? 'selected' : ''}>${escapeHtml(t.customLinksStyleLink)}</option>
      <option value="button" ${customLinksStyle === 'button' ? 'selected' : ''}>${escapeHtml(t.customLinksStyleButton)}</option>
    </select>
  `;

  const linkRowInnerHtml = (id) => buildLinkRowInnerHtml(draft, id);
  const linkRowHtml = (id) => buildLinkRowHtml(draft, id);
  const linksListHtml = `
    <div class="blp-settings-list" data-blp-links-list>
      ${toggleHtml('showLinks', draft.showLinks)}
      ${toggleHtml('customLinksSeparate', draft.customLinksSeparate === true, 'customLinksSeparateHint')}
      ${fieldHtml('blp-custom-links-style', t.customLinksStyle, customLinksStyleSelect, t.customLinksStyleHint)}
      ${draft.linkOrder.map(linkRowHtml).join('')}
      <div class="blp-link-add">
        <button type="button" class="blp-btn" data-blp-link-add>+ ${escapeHtml(t.linkAdd)}</button>
        <span class="blp-hint" data-blp-link-limit></span>
      </div>
    </div>
  `;

  const localeSelect = `
    <select id="blp-ui-locale">
      <option value="auto" ${(draft.uiLocale || 'auto') === 'auto' ? 'selected' : ''}>${LOCALE_FLAG_AUTO} ${escapeHtml(t.uiLanguageAuto)}</option>
      ${SUPPORTED_LOCALES.map((code) => {
        const selected = draft.uiLocale === code ? 'selected' : '';
        const name = LOCALE_NATIVE_NAMES[code] || code;
        const flag = LOCALE_FLAGS[code] || '';
        return `<option value="${code}" ${selected}>${flag} ${escapeHtml(name)}</option>`;
      }).join('')}
    </select>
  `;

  const siteLocale = draft.siteLocale || 'off';
  const siteLocaleSelect = `
    <select id="blp-site-locale">
      <option value="off" ${siteLocale === 'off' ? 'selected' : ''}>${escapeHtml(t.siteLanguageOff || 'As on the site')}</option>
      ${sitePackCodes().map((code) => {
        const selected = siteLocale === code ? 'selected' : '';
        const name = LOCALE_NATIVE_NAMES[code] || code;
        const flag = LOCALE_FLAGS[code] || '';
        return `<option value="${code}" ${selected}>${flag} ${escapeHtml(name)}</option>`;
      }).join('')}
    </select>
  `;

  const steamCcSelect = `
    <select id="blp-steam-cc">
      ${STEAM_COUNTRY_CODES.map(
        (cc) =>
          `<option value="${cc}" ${draft.steamCountry === cc ? 'selected' : ''}>${cc}</option>`
      ).join('')}
    </select>
  `;

  const convertCcySelect = `
    <select id="blp-convert-ccy" ${draft.showPriceConvert ? '' : 'disabled'}>
      ${CONVERT_CURRENCIES.map(
        (ccy) =>
          `<option value="${ccy}" ${
            (draft.convertCurrency || 'RUB') === ccy ? 'selected' : ''
          }>${ccy}</option>`
      ).join('')}
    </select>
  `;

  const translateLocale = draft.translateTargetLocale || 'auto';
  const translateLocaleSelect = `
    <select id="blp-translate-locale">
      <option value="auto" ${translateLocale === 'auto' ? 'selected' : ''}>${LOCALE_FLAG_AUTO} ${escapeHtml(t.translateAsUi)}</option>
      ${SUPPORTED_LOCALES.map((code) => {
        const selected = translateLocale === code ? 'selected' : '';
        const name = LOCALE_NATIVE_NAMES[code] || code;
        const flag = LOCALE_FLAGS[code] || '';
        return `<option value="${code}" ${selected}>${flag} ${escapeHtml(name)}</option>`;
      }).join('')}
    </select>
  `;

  const translateMode = draft.translateDisplayMode === 'below' ? 'below' : 'replace';
  const translateModeSelect = `
    <select id="blp-translate-mode">
      <option value="replace" ${translateMode === 'replace' ? 'selected' : ''}>${escapeHtml(t.translateModeReplace)}</option>
      <option value="below" ${translateMode === 'below' ? 'selected' : ''}>${escapeHtml(t.translateModeBelow)}</option>
    </select>
  `;

  const openCriticSource = draft.openCriticSource === 'api' ? 'api' : 'auto';
  const openCriticSourceSelect = `
    <select id="blp-oc-source" ${draft.showOpenCritic ? '' : 'disabled'}>
      <option value="auto" ${openCriticSource === 'auto' ? 'selected' : ''}>${escapeHtml(t.openCriticSourceAuto)}</option>
      <option value="api" ${openCriticSource === 'api' ? 'selected' : ''}>${escapeHtml(t.openCriticSourceApi)}</option>
    </select>
  `;
  const openCriticKeyInput = `
    <input id="blp-oc-key" type="password" autocomplete="off" spellcheck="false" maxlength="200"
      placeholder="${escapeAttr(t.openCriticApiKeyPlaceholder)}"
      ${draft.showOpenCritic && openCriticSource === 'api' ? '' : 'disabled'} />
    <a class="blp-hint-link" href="${escapeAttr(OPENCRITIC_KEY_URL)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.openCriticApiKeyLink)} ↗</a>
  `;

  const miniProfileTriggerSelect = (id, value) => {
    const current = normalizeMiniProfileTrigger(value);
    const disabled = id === 'blp-user-mp-trigger'
      ? draft.showUserMiniProfile === false
      : draft.showGameMiniProfile === false;
    return `
    <select id="${id}" ${disabled ? 'disabled' : ''}>
      <option value="hover" ${current === 'hover' ? 'selected' : ''}>${escapeHtml(t.miniTriggerHover)}</option>
      <option value="contextmenu" ${current === 'contextmenu' ? 'selected' : ''}>${escapeHtml(t.miniTriggerContextMenu)}</option>
      <option value="shiftclick" ${current === 'shiftclick' ? 'selected' : ''}>${escapeHtml(t.miniTriggerShiftClick)}</option>
    </select>
  `;
  };


  return `
      <div ${panelAttrs('general', activeTab)}>
      ${previewHostHtml('general')}
      ${groupHtml(
        'generalGroupLanguage',
        'generalGroupLanguageHint',
        listHtml(
          fieldHtml('blp-ui-locale', t.uiLanguage, localeSelect, t.uiLanguageHint),
          fieldHtml('blp-site-locale', t.siteLanguage || 'Site language', siteLocaleSelect, t.siteLanguageHint || '')
        )
      )}
      ${groupHtml(
        'generalGroupInterface',
        'generalGroupInterfaceHint',
        listHtml(
          toggleHtml('enhanceHeader', draft.enhanceHeader === true, 'enhanceHeaderHint'),
          toggleHtml('hideHomepageFuse', draft.hideHomepageFuse !== false, 'hideHomepageFuseHint'),
          toggleHtml(
            'showProfileMenuSettings',
            draft.showProfileMenuSettings === true,
            'showProfileMenuSettingsHint'
          )
        )
      )}
      ${groupHtml(
        'generalGroupAccent',
        'generalGroupAccentHint',
        `<div class="blp-settings-list blp-settings-list--stack">
          <div class="blp-accent-picker">
            <div class="blp-accent-picker__swatches" data-blp-sample="accentColor" role="group" aria-label="${escapeAttr(t.generalGroupAccent)}">
              ${ACCENT_PRESETS.map((color) => `
                <button
                  type="button"
                  class="blp-accent-picker__swatch"
                  style="--blp-swatch: ${escapeAttr(color)}"
                  data-blp-accent="${escapeAttr(color)}"
                  aria-label="${escapeAttr(color)}"
                  title="${escapeAttr(color)}"
                ></button>`).join('')}
            </div>
            <div class="blp-accent-picker__custom" data-blp-sample="accentColor">
              <input
                type="color"
                id="blp-accent-color"
                value="${escapeAttr(normalizeAccentColor(draft.accentColor))}"
                aria-label="${escapeAttr(t.accentColorPick)}"
                title="${escapeAttr(t.accentColorPick)}"
              />
              <span class="blp-accent-picker__value" data-blp-accent-value></span>
              <button type="button" class="blp-btn" data-blp-accent-reset>${escapeHtml(t.accentColorReset)}</button>
            </div>
          </div>
        </div>`
      )}
      ${groupHtml(
        'generalGroupBackup',
        'generalGroupBackupHint',
        `<div class="blp-settings-list blp-settings-list--stack">
          <div class="blp-settings-backup">
            ${backupActionHtml('export', 'settingsExport', 'settingsExportHint')}
            ${backupActionHtml('import', 'settingsImport', 'settingsImportHint')}
          </div>
          <input
            type="file"
            accept=".json,application/json,text/json"
            hidden
            data-blp-settings-import-file
          />
        </div>`
      )}
      ${groupHtml(
        'generalGroupTransfer',
        'generalGroupTransferHint',
        `<div class="blp-settings-list blp-settings-list--stack">
          ${aboutLinkHtml({
            url: DATA_TRANSFER_REPO_URL,
            domain: 'github.com',
            label: 'Backloggd Data Transfer',
            hint: t.transferLinkHint,
          })}
        </div>`
      )}
      </div>
      <div ${panelAttrs('home', activeTab)}>
      ${previewHostHtml('home')}
      ${groupHtml(
        'homeGroupPersonal',
        'homeGroupPersonalHint',
        listHtml(
          toggleHtml('showHomeWidgets', draft.showHomeWidgets !== false),
          toggleHtml('showHomePopularFriends', draft.showHomePopularFriends !== false),
          toggleHtml('showHomeFriendsActivity', draft.showHomeFriendsActivity !== false),
          toggleHtml('showHomeTrending', draft.showHomeTrending !== false),
          toggleHtml('showHomeNews', draft.showHomeNews !== false),
          toggleHtml('showHomeFriendReviews', draft.showHomeFriendReviews !== false),
          toggleHtml('showHomePopularReviews', draft.showHomePopularReviews !== false),
          toggleHtml('showHomeFriendLists', draft.showHomeFriendLists !== false),
          toggleHtml('showHomePopularLists', draft.showHomePopularLists !== false),
          toggleHtml('showHomeComingSoon', draft.showHomeComingSoon !== false),
          toggleHtml(
            'showHomeRecentlyAnticipated',
            draft.showHomeRecentlyAnticipated !== false
          ),
          toggleHtml('showHomeSleeperHits', draft.showHomeSleeperHits !== false)
        )
      )}
      ${groupHtml(
        'homeGroupLanding',
        'homeGroupLandingHint',
        listHtml(
          toggleHtml('showHomePromoBanner', draft.showHomePromoBanner !== false),
          toggleHtml('showHomeHero', draft.showHomeHero !== false),
          toggleHtml('showHomeCoverMarquee', draft.showHomeCoverMarquee !== false),
          toggleHtml('showHomeAbout', draft.showHomeAbout !== false),
          toggleHtml('showHomeShowcase', draft.showHomeShowcase !== false)
        )
      )}
      </div>
      <div ${panelAttrs('profile', activeTab)}>
      ${previewHostHtml('profile')}
      ${groupHtml(
        'profileGroupHover',
        'profileGroupHoverHint',
        listHtml(
          toggleHtml(
            'showUserMiniProfile',
            draft.showUserMiniProfile !== false,
            'showUserMiniProfileHint'
          ),
          fieldHtml(
            'blp-user-mp-trigger',
            t.miniTrigger,
            miniProfileTriggerSelect('blp-user-mp-trigger', draft.userMiniProfileTrigger),
            t.userMiniTriggerHint
          ),
          toggleHtml(
            'userMiniProfileTiers',
            draft.userMiniProfileTiers !== false,
            'userMiniProfileTiersHint'
          ),
          toggleHtml(
            'preloadUserMiniProfile',
            draft.preloadUserMiniProfile === true,
            'preloadUserMiniProfileHint'
          )
        )
      )}
      ${groupHtml(
        'profileGroupPage',
        'profileGroupPageHint',
        listHtml(
          toggleHtml('showProfilePage', draft.showProfilePage !== false, 'showProfilePageHint')
        )
      )}
      ${groupHtml(
        'profileGroupBlocks',
        'profileGroupBlocksHint',
        listHtml(
          toggleHtml(
            'showProfileHeader',
            draft.showProfileHeader !== false,
            'showProfileHeaderHint'
          ),
          toggleHtml(
            'showProfileTierChip',
            draft.showProfileTierChip !== false,
            'showProfileTierChipHint'
          ),
          toggleHtml(
            'showProfileStats',
            draft.showProfileStats !== false,
            'showProfileStatsHint'
          ),
          toggleHtml(
            'showProfileNav',
            draft.showProfileNav !== false,
            'showProfileNavHint'
          ),
          toggleHtml(
            'showProfileFavorites',
            draft.showProfileFavorites !== false,
            'showProfileFavoritesHint'
          )
        )
      )}
      </div>
      <div ${panelAttrs('game', activeTab)}>
      ${previewHostHtml('game')}
      ${groupHtml(
        'gameGroupSteam',
        null,
        listHtml(fieldHtml('blp-steam-cc', t.steamCountry, steamCcSelect, t.steamCountryHint)),
        listHtml(
          toggleHtml('showPriceConvert', Boolean(draft.showPriceConvert), 'showPriceConvertHint'),
          fieldHtml('blp-convert-ccy', t.convertCurrency, convertCcySelect, t.convertCurrencyHint)
        ),
        listHtml(
          toggleHtml('showSteam', draft.showSteam),
          toggleHtml('showSteamOwned', draft.showSteamOwned, 'showSteamOwnedHint'),
          toggleHtml('showSteamWishlist', draft.showSteamWishlist, 'showSteamWishlistHint'),
          toggleHtml('showSteamTags', draft.showSteamTags, 'showSteamTagsHint'),
          toggleHtml('showSteamCategories', draft.showSteamCategories, 'showSteamCategoriesHint')
        )
      )}
      ${groupHtml(
        'gameGroupScores',
        null,
        listHtml(
          toggleHtml('showMetacritic', draft.showMetacritic),
          toggleHtml('showOpenCritic', draft.showOpenCritic, 'showOpenCriticHint'),
          fieldHtml('blp-oc-source', t.openCriticSource, openCriticSourceSelect, t.openCriticSourceHint),
          fieldHtml('blp-oc-key', t.openCriticApiKey, openCriticKeyInput, t.openCriticApiKeyHint),
          toggleHtml('showHltb', draft.showHltb, 'showHltbHint')
        )
      )}
      ${groupHtml(
        'gameGroupCompat',
        null,
        listHtml(
          toggleHtml('showDeckProton', draft.showDeckProton, 'showDeckProtonHint'),
          toggleHtml('showGameStatus', draft.showGameStatus, 'showGameStatusHint'),
          toggleHtml('showSteamPlayers', draft.showSteamPlayers, 'showSteamPlayersHint'),
          toggleHtml('showSteamDbDetails', draft.showSteamDbDetails, 'showSteamDbDetailsHint')
        )
      )}
      ${groupHtml(
        'gameGroupMedia',
        null,
        listHtml(
          toggleHtml('showSteamDbIcon', draft.showSteamDbIcon, 'showSteamDbIconHint'),
          toggleHtml('showSteamDbCover', draft.showSteamDbCover, 'showSteamDbCoverHint'),
          toggleHtml('showSteamDbGallery', draft.showSteamDbGallery, 'showSteamDbGalleryHint'),
          toggleHtml('showSimilarGames', draft.showSimilarGames, 'showSimilarGamesHint'),
          toggleHtml('showGameStats', draft.showGameStats, 'showGameStatsHint')
        )
      )}
      ${groupHtml(
        'gameGroupTools',
        null,
        listHtml(
          toggleHtml('showExport', draft.showExport, 'showExportHint'),
          toggleHtml('showGameId', draft.showGameId, 'showGameIdHint')
        )
      )}
      ${groupHtml(
        'sectionLinks',
        'sectionLinksHint',
        linksListHtml
      )}
      ${groupHtml(
        'gameGroupHosts',
        'gameGroupHostsHint',
        listHtml(
          toggleHtml('showSteamPageLink', draft.showSteamPageLink, 'showSteamPageLinkHint'),
          toggleHtml('showSteamDbPageLink', draft.showSteamDbPageLink, 'showSteamDbPageLinkHint')
        )
      )}
      </div>
      <div ${panelAttrs('lists', activeTab)}>
      ${previewHostHtml('lists')}
      ${groupHtml(
        'sectionLists',
        'sectionListsHint',
        listHtml(toggleHtml('showCardBadges', draft.showCardBadges, 'showCardBadgesHint'))
      )}
      ${groupHtml(
        'cardGroupTypes',
        'cardGroupTypesHint',
        listHtml(
          toggleHtml('showCardBadgePrice', draft.showCardBadgePrice, 'showCardBadgePriceHint'),
          toggleHtml('showCardBadgeReview', draft.showCardBadgeReview, 'showCardBadgeReviewHint'),
          toggleHtml('showCardBadgeOwned', draft.showCardBadgeOwned, 'showCardBadgeOwnedHint'),
          toggleHtml('showCardBadgeWishlist', draft.showCardBadgeWishlist, 'showCardBadgeWishlistHint'),
          toggleHtml(
            'showCardBadgeGameStatus',
            draft.showCardBadgeGameStatus,
            'showCardBadgeGameStatusHint'
          )
        )
      )}
      ${groupHtml(
        'cardGroupHover',
        'cardGroupHoverHint',
        listHtml(
          toggleHtml(
            'showGameMiniProfile',
            draft.showGameMiniProfile !== false,
            'showGameMiniProfileHint'
          ),
          fieldHtml(
            'blp-game-mp-trigger',
            t.miniTrigger,
            miniProfileTriggerSelect('blp-game-mp-trigger', draft.gameMiniProfileTrigger),
            t.gameMiniTriggerHint
          ),
          toggleHtml(
            'gameMiniProfileTiers',
            draft.gameMiniProfileTiers !== false,
            'gameMiniProfileTiersHint'
          ),
          toggleHtml(
            'preloadGameMiniProfile',
            draft.preloadGameMiniProfile === true,
            'preloadGameMiniProfileHint'
          )
        )
      )}
      </div>
      <div ${panelAttrs('translate', activeTab)}>
      ${previewHostHtml('translate')}
      ${groupHtml(
        'sectionTranslate',
        null,
        listHtml(
          toggleHtml('showTranslate', draft.showTranslate !== false, 'showTranslateHint'),
          fieldHtml(
            'blp-translate-locale',
            t.translateTargetLocale,
            translateLocaleSelect,
            t.translateTargetLocaleHint
          ),
          fieldHtml(
            'blp-translate-mode',
            t.translateDisplayMode,
            translateModeSelect,
            t.translateDisplayModeHint
          ),
          toggleHtml(
            'translateDescription',
            draft.translateDescription !== false,
            'translateDescriptionHint'
          ),
          toggleHtml('translateReviews', draft.translateReviews !== false, 'translateReviewsHint'),
          toggleHtml(
            'translateReviewsAuto',
            draft.translateReviewsAuto === true,
            'translateReviewsAutoHint'
          )
        )
      )}
      </div>
      <div ${panelAttrs('cache', activeTab)}>
      ${previewHostHtml('cache')}
      ${groupHtml(
        'sectionCache',
        'sectionCacheHint',
        `<div class="blp-settings-list blp-settings-list--stack">
          ${buildCacheMeterHtml()}
        </div>`
      )}
      ${groupHtml(
        'sectionCacheDuration',
        null,
        `<div class="blp-settings-list blp-settings-list--stack">
          ${fieldHtml(
            'blp-cache-hours',
            t.cacheHours,
            `<input id="blp-cache-hours" type="number" min="0" max="${CACHE_HOURS_MAX}" value="${Number(draft.cacheHours) || 0}" />`,
            t.cacheHoursHint
          )}
        </div>`
      )}
      ${groupHtml(
        'sectionCacheSources',
        'sectionCacheSourcesHint',
        listHtml(
          toggleHtml('cacheGameData', draft.cacheGameData !== false, 'cacheGameDataHint'),
          toggleHtml(
            'cacheUserProfiles',
            draft.cacheUserProfiles !== false,
            'cacheUserProfilesHint'
          ),
          toggleHtml(
            'cacheTranslations',
            draft.cacheTranslations !== false,
            'cacheTranslationsHint'
          ),
          toggleHtml('cacheFx', draft.cacheFx !== false, 'cacheFxHint')
        )
      )}
      ${groupHtml(
        'sectionCacheClear',
        null,
        `<div class="blp-settings-list blp-settings-list--stack">
          <div class="blp-settings-list__actions">
            <button type="button" class="blp-btn" data-blp-clear>${escapeHtml(t.clearCache)}</button>
            <p class="blp-hint">${escapeHtml(t.cacheClearHint)}</p>
          </div>
        </div>`
      )}
      </div>
      <div ${panelAttrs('debug', activeTab)}>
      ${previewHostHtml('debug')}
      ${groupHtml(
        'sectionDebug',
        null,
        listHtml(toggleHtml('debugMode', draft.debugMode, 'debugModeHint'))
      )}
      </div>
      <div ${panelAttrs('about', activeTab)}>
      ${buildAboutHtml()}
      </div>
      ${buildSettingsSearchEmptyHtml()}
  `;
}

/**
 * Read every rendered control back into `draft`. The panel is the source of
 * truth for values the user typed; `draft` is what the live preview reads.
 */
export function syncDraftFromFields(root, draft) {
  if (!root || !draft) return;

  root.querySelectorAll('[data-blp-toggle]').forEach((btn) => {
    const key = btn.getAttribute('data-blp-toggle');
    if (key) draft[key] = btn.getAttribute('aria-checked') === 'true';
  });

  root.querySelectorAll('[data-blp-link]').forEach((btn) => {
    const id = btn.getAttribute('data-blp-link');
    if (!id) return;
    const on = btn.getAttribute('aria-checked') === 'true';
    if (isCustomLinkId(id)) {
      const entry = (draft.customLinks || []).find((l) => l.id === id);
      if (entry) entry.enabled = on;
    } else {
      draft.links = draft.links || {};
      draft.links[id] = on;
    }
  });

  const value = (selector) => root.querySelector(selector)?.value;

  const uiLocale = value('#blp-ui-locale');
  if (uiLocale != null) {
    draft.uiLocale =
      uiLocale === 'auto' || SUPPORTED_LOCALES.includes(uiLocale) ? uiLocale : 'auto';
  }
  const siteLocale = value('#blp-site-locale');
  if (siteLocale != null) {
    draft.siteLocale =
      siteLocale === 'off' || sitePackCodes().includes(siteLocale) ? siteLocale : 'off';
  }
  const steamCc = value('#blp-steam-cc');
  if (steamCc != null) draft.steamCountry = String(steamCc).toUpperCase();
  const convertCcy = value('#blp-convert-ccy');
  if (convertCcy != null) draft.convertCurrency = String(convertCcy).toUpperCase();
  const ocSource = value('#blp-oc-source');
  if (ocSource != null) draft.openCriticSource = ocSource === 'api' ? 'api' : 'auto';
  const ocKey = root.querySelector('#blp-oc-key');
  if (ocKey) draft.openCriticApiKey = coerceApiKey(ocKey.value);

  const translateLocale = value('#blp-translate-locale');
  if (translateLocale != null) {
    draft.translateTargetLocale =
      translateLocale === 'auto' || SUPPORTED_LOCALES.includes(translateLocale)
        ? translateLocale
        : 'auto';
  }
  const translateMode = value('#blp-translate-mode');
  if (translateMode != null) {
    draft.translateDisplayMode = translateMode === 'below' ? 'below' : 'replace';
  }
  const userTrigger = value('#blp-user-mp-trigger');
  if (userTrigger != null) draft.userMiniProfileTrigger = normalizeMiniProfileTrigger(userTrigger);
  const gameTrigger = value('#blp-game-mp-trigger');
  if (gameTrigger != null) draft.gameMiniProfileTrigger = normalizeMiniProfileTrigger(gameTrigger);

  const linksStyle = value('#blp-custom-links-style');
  if (linksStyle != null) draft.customLinksStyle = normalizeCustomLinksStyle(linksStyle);

  const cacheHours = value('#blp-cache-hours');
  if (cacheHours != null) {
    const hours = Number(cacheHours);
    draft.cacheHours = Number.isFinite(hours)
      ? Math.max(0, Math.min(CACHE_HOURS_MAX, hours))
      : DEFAULT_SETTINGS.cacheHours;
  }

  const accent = value('#blp-accent-color');
  if (accent) draft.accentColor = normalizeAccentColor(accent);

  const list = root.querySelector('[data-blp-links-list]');
  if (list) {
    draft.linkOrder = [...list.querySelectorAll('[data-blp-link-id]')].map((row) =>
      row.getAttribute('data-blp-link-id')
    );
  }
}

export function openSettings(tabId) {
  // A Turbo navigation detaches the rail from `<body>` for a moment; re-attach
  // it instead of opening a second one.
  if (liveDock) {
    if (!document.contains(liveDock)) document.body.appendChild(liveDock);
    return;
  }
  const stale = document.querySelector('.blp-settings-dock');
  if (stale) {
    // A Turbo snapshot from an older run restores a rail without listeners.
    stale.remove();
    clearDockGeometry();
  }

  // Preview drafts are detached snapshots: mutating them never touches GM storage.
  const baseline = snapshotSettings();
  let draft = snapshotSettings();
  let lastPreview = snapshotSettings();

  const rememberedTab = GM_getValue(SETTINGS_TAB_KEY, '');
  const activeTab = SETTINGS_TABS.some((tab) => tab.id === tabId)
    ? tabId
    : SETTINGS_TABS.some((tab) => tab.id === rememberedTab)
      ? rememberedTab
      : 'general';
  const opener = document.activeElement;
  const dock = document.createElement('div');
  dock.id = 'blp-settings-dock';
  dock.className = 'blp-settings-dock';
  // Keep Turbo's page snapshot from caching a rail without listeners.
  dock.setAttribute('data-turbo-temporary', '');
  liveDock = dock;
  dock.innerHTML = `
    <div class="blp-settings-dock__resizer" role="separator" aria-orientation="vertical" tabindex="0" aria-label="${escapeAttr(t.settingsPanelResize)}"></div>
    <aside class="blp-settings" role="complementary" aria-label="${escapeAttr(t.panelTitle)}">
      <header class="blp-settings__header">
        <div class="blp-settings__brand">
          <span class="blp-settings__mark" aria-hidden="true">${iconMarkup('general', 18)}</span>
          <div class="blp-settings__brand-text">
            <h2>${escapeHtml(t.panelTitle)} <span class="blp-settings__ver">v${escapeHtml(SCRIPT_VERSION)}</span></h2>
            <p class="blp-settings__sub">${escapeHtml(t.panelSubtitle)}</p>
          </div>
        </div>
        ${buildSettingsSearchHtml()}
        <button type="button" class="blp-settings__close" data-blp-close aria-label="${escapeAttr(t.close)}" title="${escapeAttr(t.close)}">${iconMarkup('close', 18)}</button>
      </header>
      <div class="blp-settings__main">
        <nav class="blp-settings__tabs" aria-label="${escapeAttr(t.panelTitle)}">
          ${buildTabsHtml(activeTab, draft)}
        </nav>
        <div class="blp-settings__content">
          <div class="blp-settings__content-head">
            <h3 data-blp-content-title>${escapeHtml(t.sectionGeneral)}</h3>
            <span class="blp-settings__content-badge" data-blp-content-badge></span>
          </div>
          <div class="blp-settings__body">
          ${buildPanelsHtml(draft, activeTab)}
          </div>
          <div class="blp-settings__actions">
            <span class="blp-settings__reload-hint" data-blp-reload-hint hidden>${escapeHtml(t.settingsReloadNeeded)}</span>
            <span class="blp-settings__dirty" data-blp-dirty-chip aria-live="polite" hidden>
              <span class="blp-settings__dirty-dot" aria-hidden="true"></span>
              <span class="blp-settings__dirty-text">${escapeHtml(t.settingsPreviewing)}</span>
              <span class="blp-settings__dirty-hint">${escapeHtml(t.settingsPreviewingHint)}</span>
            </span>
            <button type="button" class="blp-settings__reset" data-blp-reset title="${escapeAttr(t.resetSettings)}">${iconMarkup('reset', 16)}<span>${escapeHtml(t.resetSettings)}</span></button>
            <button type="button" class="blp-btn" data-blp-cancel>${escapeHtml(t.close)}</button>
            <button type="button" class="blp-primary" data-blp-save>${escapeHtml(t.save)}</button>
          </div>
        </div>
      </div>
    </aside>
  `;

  const close = () => {
    if (dock.dataset.blpClosing === '1') return;
    endSpotlight();
    dock.dataset.blpClosing = '1';
    dock.classList.remove('is-open');
    // Release the page as the rail slides out.
    rootEl.classList.remove('blp-settings-docked');
    document.removeEventListener('keydown', onKeydown, true);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('turbo:render', keepOnTurbo);
    document.removeEventListener('turbo:load', keepOnTurbo);
    search?.destroy();
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      dock.remove();
      if (liveDock === dock) liveDock = null;
      clearDockGeometry(rootEl);
      // Drop any unsaved accent preview.
      applyAccentColor();
      if (opener?.isConnected && typeof opener.focus === 'function') opener.focus();
    };
    dock.addEventListener('transitionend', done, { once: true });
    setTimeout(done, 240);
  };
  const dialog = dock.querySelector('.blp-settings');
  const resizer = dock.querySelector('.blp-settings-dock__resizer');
  const rootEl = document.documentElement;
  const viewportWidth = () => window.innerWidth || rootEl.clientWidth || 0;
  let wantedWidth = clampDockWidth(GM_getValue(SETTINGS_DOCK_KEY, DOCK_DEFAULT), viewportWidth());

  const effectiveMax = () => clampDockWidth(DOCK_MAX, viewportWidth());
  const applyGeometry = () => {
    const viewport = viewportWidth();
    const width = clampDockWidth(wantedWidth, viewport);
    const full = isFullDock(viewport);
    dock.style.setProperty('--blp-settings-panel', `${width}px`);
    rootEl.style.setProperty('--blp-settings-dock', `${dockOffset(width, viewport)}px`);
    dialog.classList.toggle('is-compact', !full && width < DOCK_COMPACT);
    dialog.classList.toggle('is-full', full);
    rootEl.toggleAttribute('data-blp-dock-full', full);
    if (full) endSpotlight();
    if (resizer) {
      resizer.setAttribute('aria-valuemin', String(DOCK_MIN));
      resizer.setAttribute('aria-valuemax', String(effectiveMax()));
      resizer.setAttribute('aria-valuenow', String(width));
      resizer.tabIndex = full ? -1 : 0;
    }
  };
  applyGeometry();

  /**
   * Turbo replaces `<body>` on navigation, which detaches the rail while the
   * previewed draft and the page padding stay. Re-attach it so the rail and
   * its unsaved state survive the visit, as the design requires.
   */
  function keepOnTurbo() {
    if (liveDock !== dock) return;
    endSpotlight();
    if (!document.contains(dock)) document.body.appendChild(dock);
    applyGeometry();
  }
  document.addEventListener('turbo:render', keepOnTurbo);
  document.addEventListener('turbo:load', keepOnTurbo);

  let dragState = null;
  let dragFrame = 0;
  let dragClientX = 0;
  const commitWidth = (width) => {
    wantedWidth = clampDockWidth(width, viewportWidth());
    applyGeometry();
  };
  const persistWidth = () => GM_setValue(SETTINGS_DOCK_KEY, wantedWidth);

  const queueResize = (clientX) => {
    dragClientX = clientX;
    if (dragFrame) return;
    dragFrame = requestAnimationFrame(() => {
      dragFrame = 0;
      if (!dragState) return;
      commitWidth(dragState.startWidth - (dragClientX - dragState.startX));
    });
  };

  resizer?.addEventListener('pointerdown', (e) => {
    if (isFullDock(viewportWidth())) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    resizer.setPointerCapture?.(e.pointerId);
    dragState = {
      startX: e.clientX,
      startWidth: clampDockWidth(wantedWidth, viewportWidth()),
    };
    rootEl.classList.add('blp-settings-resizing');
  });
  resizer?.addEventListener('pointermove', (e) => {
    if (dragState) queueResize(e.clientX);
  });
  const endDrag = (e) => {
    if (!dragState) return;
    dragState = null;
    if (dragFrame) {
      cancelAnimationFrame(dragFrame);
      dragFrame = 0;
    }
    rootEl.classList.remove('blp-settings-resizing');
    resizer.releasePointerCapture?.(e.pointerId);
    persistWidth();
    resizer.focus({ preventScroll: true });
  };
  resizer?.addEventListener('pointerup', endDrag);
  resizer?.addEventListener('pointercancel', endDrag);
  resizer?.addEventListener('keydown', (e) => {
    if (isFullDock(viewportWidth())) return;
    const step = e.shiftKey ? 48 : 16;
    const current = clampDockWidth(wantedWidth, viewportWidth());
    let next = null;
    if (e.key === 'ArrowLeft') next = current + step;
    else if (e.key === 'ArrowRight') next = current - step;
    else if (e.key === 'Home') next = DOCK_MIN;
    else if (e.key === 'End') next = effectiveMax();
    if (next == null) return;
    e.preventDefault();
    commitWidth(next);
    persistWidth();
  });

  const onKeydown = (e) => {
    if (e.key === 'Escape') {
      // Another modal owns Escape while it is open.
      if (
        document.querySelector(
          '.blp-confirm-backdrop, .blp-fix-match-backdrop, .blp-export-backdrop, .blp-viewer'
        )
      ) {
        return;
      }
      e.preventDefault();
      if (search?.handleEscape()) return;
      cancelDraft();
    }
  };

  let search = initSettingsSearch(dialog, { activateTab: activateSettingsTab });

  const onResize = () => {
    syncTabInk(dialog);
    applyGeometry();
  };
  window.addEventListener('resize', onResize);

  const boards = new Map();
  const mountBoards = () => {
    dock.querySelectorAll('[data-blp-preview]').forEach((host) => {
      const tabId = host.getAttribute('data-blp-preview');
      if (!tabId || boards.has(tabId)) return;
      const board = createPreviewBoard(tabId);
      if (!board) {
        host.remove();
        return;
      }
      host.replaceWith(board.node);
      boards.set(tabId, board);
      board.update(draft);
    });
  };
  mountBoards();

  const activeBoard = () => {
    const tabId = dialog
      .querySelector('.blp-settings__tab.is-active')
      ?.getAttribute('data-blp-tab');
    return boards.get(BOARD_TAB_FOR_PANEL[tabId] || tabId) || null;
  };
  const setSample = (id) => {
    const board = activeBoard();
    boards.forEach((other) => {
      if (other !== board) other.sample(null);
    });
    board?.sample(id);
  };
  /** Row → registry key (and link id) for the real-page spotlight. */
  const setSpotlight = (row) => {
    if (!row) {
      endSpotlight();
      return;
    }
    const key =
      row.getAttribute('data-blp-setting') || row.getAttribute('data-blp-sample') || '';
    if (!key) {
      endSpotlight();
      return;
    }
    spotlightSetting(key, { linkId: row.getAttribute('data-blp-link-id') || '' });
  };
  const spotlightRow = (node) => node?.closest?.('[data-blp-sample], [data-blp-setting]') || null;
  dialog.addEventListener('pointerover', (e) => {
    const row = e.target?.closest?.('[data-blp-sample]');
    if (!row || row.contains(e.relatedTarget)) return;
    setSample(row.getAttribute('data-blp-sample'));
    setSpotlight(spotlightRow(e.target));
  });
  dialog.addEventListener('pointerout', (e) => {
    const row = e.target?.closest?.('[data-blp-sample]');
    if (!row || row.contains(e.relatedTarget)) return;
    setSample(null);
    setSpotlight(null);
  });
  dialog.addEventListener('focusin', (e) => {
    const row = e.target?.closest?.('[data-blp-sample]');
    if (row) {
      setSample(row.getAttribute('data-blp-sample'));
      setSpotlight(spotlightRow(e.target));
    }
  });
  dialog.addEventListener('focusout', (e) => {
    if (e.target?.closest?.('[data-blp-sample]')) {
      setSample(null);
      setSpotlight(null);
    }
  });

  // cancelDraft is declared below; wrap so the binding is read on click.
  dock.querySelector('[data-blp-cancel]')?.addEventListener('click', () => cancelDraft());
  dock.querySelector('[data-blp-close]')?.addEventListener('click', () => cancelDraft());

  const syncAccentPicker = () => {
    const color = normalizeAccentColor(draft.accentColor);
    const input = dock.querySelector('#blp-accent-color');
    if (input) input.value = color;
    const valueEl = dock.querySelector('[data-blp-accent-value]');
    if (valueEl) valueEl.textContent = color.toUpperCase();
    dock.querySelectorAll('[data-blp-accent]').forEach((swatch) => {
      const on = swatch.dataset.blpAccent === color;
      swatch.classList.toggle('is-active', on);
      swatch.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
  const setAccent = (value) => {
    draft.accentColor = normalizeAccentColor(value);
    syncAccentPicker();
    onDraftChange();
  };
  syncAccentPicker();

  dock.addEventListener('click', (e) => {
    const swatch = e.target?.closest?.('[data-blp-accent]');
    if (swatch) {
      e.preventDefault();
      setAccent(swatch.dataset.blpAccent);
      return;
    }
    if (e.target?.closest?.('[data-blp-accent-reset]')) {
      e.preventDefault();
      setAccent(DEFAULT_ACCENT_COLOR);
    }
  });

  dock.addEventListener('input', (e) => {
    if (e.target?.id === 'blp-accent-color') {
      draft.accentColor = normalizeAccentColor(e.target.value);
      syncAccentPicker();
    }
    onDraftChange();
  });
  dock.addEventListener('change', (e) => {
    if (e.target?.id === 'blp-oc-source') syncOpenCriticFields();
    if (e.target?.id === 'blp-translate-locale') {
      paintTranslateTabBadge(dock, e.target.value);
      syncTabInk(dialog);
    }
    onDraftChange();
  });

  dialog?.querySelector('.blp-settings__tabs')?.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('[data-blp-tab]');
    if (!btn || !dialog.contains(btn)) return;
    activateSettingsTab(dialog, btn.getAttribute('data-blp-tab'));
  });

  dialog?.querySelector('.blp-settings__tabs')?.addEventListener('keydown', (e) => {
    const tabs = [...dialog.querySelectorAll('[data-blp-tab]')];
    const current = e.target?.closest?.('[data-blp-tab]');
    if (!current || !tabs.length) return;
    const idx = tabs.indexOf(current);
    if (idx < 0) return;
    let next = -1;
    if (e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const tabId = tabs[next].getAttribute('data-blp-tab');
    activateSettingsTab(dialog, tabId);
    tabs[next].focus();
  });

  dialog?.querySelector('.blp-settings__tabs')?.addEventListener(
    'scroll',
    () => syncTabInk(dialog),
    { passive: true }
  );

  const syncOpenCriticFields = () => {
    const src = dock.querySelector('#blp-oc-source');
    const key = dock.querySelector('#blp-oc-key');
    if (src) src.disabled = !draft.showOpenCritic;
    if (key) key.disabled = !draft.showOpenCritic || src?.value !== 'api';
  };
  dock.querySelector('#blp-oc-source')?.addEventListener('change', syncOpenCriticFields);

  dock.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('[data-blp-toggle]');
    if (!btn || !dock.contains(btn)) return;
    e.preventDefault();
    const key = btn.getAttribute('data-blp-toggle');
    draft[key] = !draft[key];
    setSwitchOn(btn, draft[key]);
    if (key === 'showPriceConvert') {
      const sel = dock.querySelector('#blp-convert-ccy');
      if (sel) sel.disabled = !draft.showPriceConvert;
    }
    if (key === 'showOpenCritic') syncOpenCriticFields();
    if (key === 'showUserMiniProfile' || key === 'showGameMiniProfile') {
      const sel = dock.querySelector(
        key === 'showUserMiniProfile' ? '#blp-user-mp-trigger' : '#blp-game-mp-trigger'
      );
      if (sel) sel.disabled = draft[key] === false;
    }
    if (
      key === 'cacheGameData' ||
      key === 'cacheUserProfiles' ||
      key === 'cacheTranslations' ||
      key === 'cacheFx'
    ) {
      previewCacheMeterFromDraft(dock, draft);
      syncTabInk(dialog);
    }
    onDraftChange();
  });

  // The links list is re-rendered with the panels, so every access resolves it live.
  const linksList = () => dock.querySelector('[data-blp-links-list]');
  const linkRows = () => [...(linksList()?.querySelectorAll('[data-blp-link-id]') || [])];
  const syncLinkOrder = () => {
    draft.linkOrder = linkRows().map((row) => row.getAttribute('data-blp-link-id'));
  };
  const syncLinkAddState = () => {
    const list = linksList();
    const full = draft.customLinks.length >= CUSTOM_LINK_MAX;
    const addBtn = list?.querySelector('[data-blp-link-add]');
    const limit = list?.querySelector('[data-blp-link-limit]');
    if (addBtn) addBtn.disabled = full;
    if (limit) limit.textContent = full ? fmt(t.linkLimit, { n: CUSTOM_LINK_MAX }) : '';
  };
  syncLinkAddState();

  /**
   * Re-label the shell parts that live outside the rebuildable body (brand,
   * search, tab strip, footer copy). A UI-locale change cannot be undone in
   * place, so these labels must be regenerated from the new `t`.
   */
  const relabelShell = () => {
    dock.querySelector('.blp-settings')?.setAttribute('aria-label', t.panelTitle);
    dock
      .querySelector('.blp-settings-dock__resizer')
      ?.setAttribute('aria-label', t.settingsPanelResize);
    const h2 = dock.querySelector('.blp-settings__brand-text h2');
    if (h2) {
      h2.innerHTML = `${escapeHtml(t.panelTitle)} <span class="blp-settings__ver">v${escapeHtml(SCRIPT_VERSION)}</span>`;
    }
    const sub = dock.querySelector('.blp-settings__sub');
    if (sub) sub.textContent = t.panelSubtitle;
    const searchInput = dock.querySelector('[data-blp-search]');
    if (searchInput) {
      searchInput.placeholder = t.settingsSearchPlaceholder;
      searchInput.setAttribute('aria-label', t.settingsSearchLabel);
      searchInput.title = t.settingsSearchShortcut;
    }
    const searchClear = dock.querySelector('[data-blp-search-clear]');
    if (searchClear) {
      searchClear.setAttribute('aria-label', t.settingsSearchClear);
      searchClear.title = t.settingsSearchClear;
    }
    const nav = dock.querySelector('.blp-settings__tabs');
    if (nav) {
      const activeId =
        dock.querySelector('.blp-settings__tab.is-active')?.getAttribute('data-blp-tab') ||
        activeTab;
      nav.setAttribute('aria-label', t.panelTitle);
      nav.innerHTML = buildTabsHtml(activeId, draft);
    }
    const dirtyText = dock.querySelector('.blp-settings__dirty-text');
    if (dirtyText) dirtyText.textContent = t.settingsPreviewing;
    const dirtyHint = dock.querySelector('.blp-settings__dirty-hint');
    if (dirtyHint) dirtyHint.textContent = t.settingsPreviewingHint;
    const reset = dock.querySelector('[data-blp-reset]');
    if (reset) {
      reset.title = t.resetSettings;
      const label = reset.querySelector('span');
      if (label) label.textContent = t.resetSettings;
    }
    const closeBtn = dock.querySelector('[data-blp-close]');
    if (closeBtn) {
      closeBtn.setAttribute('aria-label', t.close);
      closeBtn.title = t.close;
    }
  };

  /** Footer reflects whether the draft diverges from the saved baseline. */
  const updateFooterState = () => {
    const dirty = changedSettingKeys(baseline, draft).length > 0;
    const reload = draft.siteLocale !== baseline.siteLocale;
    const saveBtn = dock.querySelector('[data-blp-save]');
    const cancelBtn = dock.querySelector('[data-blp-cancel]');
    if (saveBtn) {
      saveBtn.textContent = reload ? t.saveReload : t.save;
      saveBtn.disabled = !dirty;
      saveBtn.title = reload ? t.settingsReloadNeeded : '';
    }
    const reloadHint = dock.querySelector('[data-blp-reload-hint]');
    if (reloadHint) {
      reloadHint.textContent = t.settingsReloadNeeded;
      reloadHint.hidden = !reload;
    }
    if (cancelBtn) cancelBtn.textContent = dirty ? t.cancel : t.close;
    const chip = dock.querySelector('[data-blp-dirty-chip]');
    if (chip) chip.hidden = !dirty;
    dock.dataset.blpDirty = dirty ? '1' : '0';
    dock.dataset.blpReload = reload ? '1' : '0';
  };

  let previewTimer = 0;
  const applyDraftPreview = () => {
    endSpotlight();
    markDraftApplied();
    const uiLocaleChanged = lastPreview.uiLocale !== draft.uiLocale;
    applyLiveSettings(draft, lastPreview);
    lastPreview = snapshotSettings();
    if (uiLocaleChanged) {
      // Every panel string came from the old locale: rebuild the shell labels,
      // then the panels and the search index from the new `t`.
      relabelShell();
      renderPanels();
      return;
    }
    updateFooterState();
    boards.forEach((board) => board.update(draft));
  };
  /** Push the pending draft to the page right now (used before Save/Cancel). */
  const flushPreview = () => {
    if (previewTimer) {
      window.clearTimeout(previewTimer);
      previewTimer = 0;
    }
    syncDraftFromFields(dock, draft);
    applyDraftPreview();
  };
  /** One entry point for every control change: sync, debounce, preview. */
  const onDraftChange = () => {
    if (dock.dataset.blpClosing === '1') return;
    // End the peek first (restores the pre-reveal snapshot), then let the
    // pending draft become the truth it must not be restored over.
    endSpotlight();
    markDraftApplied();
    syncDraftFromFields(dock, draft);
    updateFooterState();
    if (previewTimer) window.clearTimeout(previewTimer);
    previewTimer = window.setTimeout(() => {
      previewTimer = 0;
      applyDraftPreview();
    }, PREVIEW_DEBOUNCE_MS);
  };

  /** The OpenCritic key must never be serialized into markup. */
  const hydrateSecretFields = () => {
    const keyInput = dock.querySelector('#blp-oc-key');
    if (keyInput) keyInput.value = draft.openCriticApiKey || '';
  };

  /** Rebuild every panel from the draft (Reset, and layout changes later). */
  const renderPanels = () => {
    endSpotlight();
    const body = dock.querySelector('.blp-settings__body');
    if (!body) return;
    const activeId =
      dialog.querySelector('.blp-settings__tab.is-active')?.getAttribute('data-blp-tab') ||
      activeTab;
    const scrollTop = body.scrollTop;
    const searchQuery = search?.getQuery?.() || '';
    const focusedId =
      dock.contains(document.activeElement) && document.activeElement.id
        ? document.activeElement.id
        : '';
    search?.destroy();
    search = null;
    boards.forEach((board) => board.destroy());
    boards.clear();
    body.innerHTML = buildPanelsHtml(draft, activeId);
    hydrateSecretFields();
    search = initSettingsSearch(dialog, { activateTab: activateSettingsTab });
    if (searchQuery) search.setQuery(searchQuery);
    mountBoards();
    activateSettingsTab(dialog, activeId);
    syncAccentPicker();
    syncLinkAddState();
    paintCacheMeter(dock);
    paintTranslateTabBadge(dock, draft.translateTargetLocale);
    updateFooterState();
    body.scrollTop = scrollTop;
    if (focusedId) {
      dock.querySelector(`#${CSS.escape(focusedId)}`)?.focus({ preventScroll: true });
    }
  };

  /** Cancel discards the draft and restores anything the preview already applied. */
  const cancelDraft = () => {
    if (previewTimer) {
      window.clearTimeout(previewTimer);
      previewTimer = 0;
    }
    if (dock.dataset.blpClosing === '1') return;
    endSpotlight();
    previewSettings(baseline);
    if (changedSettingKeys(lastPreview, baseline).length) {
      applyLiveSettings(baseline, lastPreview, { force: true });
    }
    lastPreview = snapshotSettings();
    close();
  };

  updateFooterState();

  const toggleLinkRow = (row) => {
    const id = row.getAttribute('data-blp-link-id');
    if (isCustomLinkId(id)) {
      const entry = findDraftCustomLink(draft, id);
      if (entry) entry.enabled = entry.enabled === false;
    } else {
      draft.links[id] = draft.links[id] === false;
    }
    const sw = row.querySelector('.blp-switch');
    if (sw) setSwitchOn(sw, isDraftLinkOn(draft, id));
  };

  /** Move `row` before `ref` (null = after the last link row), animating the rows it passes. */
  const moveLinkRow = (row, ref) => {
    const list = linksList();
    if (!list) return false;
    const rows = linkRows();
    const first = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
    const anchor = ref || list.querySelector('.blp-link-add');
    if (row.nextElementSibling === anchor) return false;
    list.insertBefore(row, anchor);
    rows.forEach((r) => {
      if (r === row) return;
      const dy = first.get(r) - r.getBoundingClientRect().top;
      if (!dy) return;
      r.style.transition = 'none';
      r.style.transform = `translateY(${dy}px)`;
      void r.offsetHeight; // commit the start frame, then let it glide to its slot
      r.style.transition = 'transform 0.16s ease';
      r.style.transform = '';
    });
    return true;
  };

  let linkDrag = null;
  const placeDraggedRow = () => {
    if (!linkDrag) return;
    const list = linksList();
    if (!list) return;
    const { row, y } = linkDrag;
    // offsetTop ignores the FLIP transforms still in flight, so the slots do not jitter.
    const localY = y - list.getBoundingClientRect().top;
    const others = linkRows().filter((r) => r !== row);
    const before = others.find((r) => localY < r.offsetTop + r.offsetHeight / 2) || null;
    moveLinkRow(row, before);
  };
  const dragTick = () => {
    if (!linkDrag) return;
    const body = dock.querySelector('.blp-settings__body');
    if (body) {
      const rect = body.getBoundingClientRect();
      const edge = 48;
      if (linkDrag.y < rect.top + edge) body.scrollTop -= Math.ceil((rect.top + edge - linkDrag.y) / 4);
      else if (linkDrag.y > rect.bottom - edge) {
        body.scrollTop += Math.ceil((linkDrag.y - (rect.bottom - edge)) / 4);
      }
    }
    placeDraggedRow();
    linkDrag.raf = requestAnimationFrame(dragTick);
  };
  const onLinkDragMove = (e) => {
    if (!linkDrag || e.pointerId !== linkDrag.pointerId) return;
    linkDrag.y = e.clientY;
    placeDraggedRow();
  };
  const onLinkDragEnd = (e) => {
    if (!linkDrag || e.pointerId !== linkDrag.pointerId) return;
    cancelAnimationFrame(linkDrag.raf);
    linkDrag.row.classList.remove('is-dragging');
    document.documentElement.classList.remove('blp-link-dragging');
    document.removeEventListener('pointermove', onLinkDragMove);
    document.removeEventListener('pointerup', onLinkDragEnd);
    document.removeEventListener('pointercancel', onLinkDragEnd);
    linkDrag = null;
    syncLinkOrder();
    onDraftChange();
  };

  dock.addEventListener('pointerdown', (e) => {
    if (!e.target.closest?.('[data-blp-links-list]')) return;
    const grip = e.target.closest?.('[data-blp-link-grip]');
    const row = grip?.closest('[data-blp-link-id]');
    if (!row || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    linkDrag = { row, pointerId: e.pointerId, y: e.clientY, raf: 0 };
    row.classList.add('is-dragging');
    document.documentElement.classList.add('blp-link-dragging');
    document.addEventListener('pointermove', onLinkDragMove);
    document.addEventListener('pointerup', onLinkDragEnd);
    document.addEventListener('pointercancel', onLinkDragEnd);
    linkDrag.raf = requestAnimationFrame(dragTick);
  });

  dock.addEventListener('keydown', (e) => {
    if (!e.target.closest?.('[data-blp-links-list]')) return;
    const grip = e.target.closest?.('[data-blp-link-grip]');
    if (!grip || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const row = grip.closest('[data-blp-link-id]');
    const rows = linkRows();
    const idx = rows.indexOf(row);
    if (e.key === 'ArrowUp' && idx > 0) moveLinkRow(row, rows[idx - 1]);
    else if (e.key === 'ArrowDown' && idx < rows.length - 1) moveLinkRow(row, rows[idx + 2] || null);
    else return;
    syncLinkOrder();
    onDraftChange();
    grip.focus();
  });

  const editLinkRow = (row) => {
    const id = row.getAttribute('data-blp-link-id');
    const entry = findDraftCustomLink(draft, id);
    if (!entry) return;
    openLinkEditor({
      link: entry,
      onSave: (data) => {
        Object.assign(entry, data);
        row.innerHTML = buildLinkRowInnerHtml(draft, id);
        onDraftChange();
      },
    });
  };

  dock.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-blp-links-list]')) return;
    const list = linksList();
    const row = e.target.closest?.('[data-blp-link-id]');
    if (e.target.closest?.('[data-blp-link-add]')) {
      if (draft.customLinks.length >= CUSTOM_LINK_MAX) return;
      openLinkEditor({
        onSave: (data) => {
          const entry = { id: newCustomLinkId(), enabled: true, ...data };
          draft.customLinks.push(entry);
          list
            ?.querySelector('.blp-link-add')
            ?.insertAdjacentHTML('beforebegin', buildLinkRowHtml(draft, entry.id));
          syncLinkOrder();
          syncLinkAddState();
          const added = list?.querySelector(`[data-blp-link-id="${entry.id}"]`);
          added?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          added?.classList.add('is-flash');
          window.setTimeout(() => added?.classList.remove('is-flash'), 1100);
          onDraftChange();
        },
      });
      return;
    }
    if (!row) return;
    if (e.target.closest('[data-blp-link-grip], a, input, select')) return;
    if (e.target.closest('[data-blp-link-edit]')) {
      editLinkRow(row);
      return;
    }
    if (e.target.closest('[data-blp-link-remove]')) {
      const id = row.getAttribute('data-blp-link-id');
      draft.customLinks = draft.customLinks.filter((l) => l.id !== id);
      row.remove();
      syncLinkOrder();
      syncLinkAddState();
      onDraftChange();
      return;
    }
    toggleLinkRow(row);
    onDraftChange();
  });

  dock.addEventListener('click', (e) => {
    const row = e.target?.closest?.('.blp-toggle:not([data-blp-link-id])');
    if (!row) return;
    if (e.target.closest('.blp-switch, a, select, input, button')) return;
    row.querySelector('.blp-switch')?.click();
  });

  dock.addEventListener('click', (e) => {
    if (!e.target?.closest?.('[data-blp-clear]')) return;
    const count = clearCache();
    paintCacheMeter(dock);
    syncTabInk(dialog);
    showToast(count ? fmt(t.cacheCleared, { count }) : t.cacheEmpty, {
      type: count ? 'success' : 'info',
      title: count ? t.toastCacheClearedTitle : t.cacheEmptyTitle,
    });
  });

  dock.querySelector('[data-blp-settings-export]')?.addEventListener('click', () => {
    try {
      // Prefer live draft so unsaved panel tweaks are included in the backup.
      const cc = dock.querySelector('#blp-steam-cc')?.value;
      const hours = Number(dock.querySelector('#blp-cache-hours')?.value);
      const uiLocale = dock.querySelector('#blp-ui-locale')?.value;
      const translateLocaleVal = dock.querySelector('#blp-translate-locale')?.value;
      const translateModeVal = dock.querySelector('#blp-translate-mode')?.value;
      const convertCcy = dock.querySelector('#blp-convert-ccy')?.value;
      const userTriggerVal = dock.querySelector('#blp-user-mp-trigger')?.value;
      const gameTriggerVal = dock.querySelector('#blp-game-mp-trigger')?.value;
      const snapshot = {
        ...draft,
        links: { ...draft.links },
        customLinks: draft.customLinks.map((l) => ({ ...l })),
      };
      if (uiLocale != null) snapshot.uiLocale = uiLocale;
      if (translateLocaleVal != null) snapshot.translateTargetLocale = translateLocaleVal;
      if (translateModeVal != null) snapshot.translateDisplayMode = translateModeVal;
      const linksStyleVal = dock.querySelector('#blp-custom-links-style')?.value;
      if (linksStyleVal != null) snapshot.customLinksStyle = normalizeCustomLinksStyle(linksStyleVal);
      if (cc != null) snapshot.steamCountry = cc;
      if (convertCcy != null) snapshot.convertCurrency = convertCcy;
      if (userTriggerVal != null) snapshot.userMiniProfileTrigger = userTriggerVal;
      if (gameTriggerVal != null) snapshot.gameMiniProfileTrigger = gameTriggerVal;
      if (Number.isFinite(hours)) snapshot.cacheHours = hours;

      downloadJsonFile(settingsExportFilename(), buildSettingsExport(snapshot));
      showToast(t.toastSettingsExported, {
        type: 'success',
        title: t.toastSettingsExportedTitle,
      });
    } catch (_) {
      showToast(t.toastSettingsExportFailed, {
        type: 'error',
        title: t.toastSettingsExportFailedTitle,
      });
    }
  });

  const importFileInput = dock.querySelector('[data-blp-settings-import-file]');
  const applyImportedSettings = (parsed) => {
    // Backups never carry the API key; keep the one already saved on this device.
    if (!parsed.settings.openCriticApiKey) {
      parsed.settings.openCriticApiKey = settings.openCriticApiKey || '';
    }
    saveSettings(parsed.settings);
    reloadRuntimeSettings();
    pruneDisabledCacheCategories();
    queueToast(t.toastSettingsImported, {
      type: 'success',
      title: t.toastSettingsImportedTitle,
    });
    location.reload();
  };

  const handleSettingsImportFile = async (file) => {
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const parsed = parseSettingsImport(text, file.size || 0);
      if (!parsed.ok) {
        showToast(settingsImportErrorMessage(parsed.code), {
          type: 'error',
          title: t.toastSettingsImportFailedTitle,
        });
        return;
      }
      openConfirmDialog({
        title: t.settingsImportConfirmTitle,
        message: t.settingsImportConfirm,
        confirmLabel: t.settingsImportConfirmAction,
        danger: true,
        onConfirm: () => applyImportedSettings(parsed),
      });
    } catch (_) {
      showToast(t.toastSettingsImportReadFailed, {
        type: 'error',
        title: t.toastSettingsImportFailedTitle,
      });
    }
  };

  dock.querySelector('[data-blp-settings-import]')?.addEventListener('click', () => {
    if (!importFileInput) return;
    importFileInput.value = '';
    importFileInput.click();
  });

  importFileInput?.addEventListener('change', () => {
    const file = importFileInput.files?.[0];
    void handleSettingsImportFile(file);
  });

  dock.querySelector('[data-blp-reset]')?.addEventListener('click', () => {
    openConfirmDialog({
      title: t.resetSettingsConfirmTitle,
      message: t.resetSettingsConfirm,
      confirmLabel: t.resetSettingsConfirmAction,
      danger: true,
      onConfirm: () => {
        draft = normalizeSettings({});
        renderPanels();
        flushPreview();
      },
    });
  });

  dock.querySelector('[data-blp-save]')?.addEventListener('click', () => {
    endSpotlight();
    if (previewTimer) {
      window.clearTimeout(previewTimer);
      previewTimer = 0;
    }
    syncDraftFromFields(dock, draft);
    const needsReload = draft.siteLocale !== baseline.siteLocale;
    // Apply whatever the debounce had not pushed yet, so a fast Save does not
    // leave the page in the previous UI locale after the rail closes.
    if (!needsReload && changedSettingKeys(lastPreview, draft).length) {
      applyLiveSettings(draft, lastPreview);
      lastPreview = snapshotSettings();
    }
    saveSettings(draft);
    reloadRuntimeSettings();
    pruneDisabledCacheCategories();
    queueToast(t.toastSettingsSaved, {
      type: 'success',
      title: t.toastSettingsSavedTitle,
    });
    if (needsReload) {
      location.reload();
      return;
    }
    close();
  });

  document.body.appendChild(dock);
  hydrateSecretFields();
  activateSettingsTab(dialog, activeTab);
  document.addEventListener('keydown', onKeydown, true);
  requestAnimationFrame(() => {
    // Paint the rail first, then shift the page on the next frame.
    rootEl.classList.add('blp-settings-docked');
    dock.classList.add('is-open');
    syncTabInk(dialog);
    // Move focus into the rail without trapping it there.
    dock.querySelector('.blp-settings__tab.is-active')?.focus({ preventScroll: true });
  });
}

export function isSettingsOpen() {
  return Boolean(document.getElementById('blp-settings-dock'));
}

/** Close the rail through its own cancel path (discards the preview). */
export function closeSettings() {
  document.getElementById('blp-settings-dock')?.querySelector('[data-blp-close]')?.click();
}

export const NAV_BTN_ID = 'blp-nav-settings';
export const PROFILE_MENU_SETTINGS_ID = 'blp-profile-menu-settings';

export function ensureProfileMenuSettingsLink() {
  const existing = document.getElementById(PROFILE_MENU_SETTINGS_ID);
  if (settings.showProfileMenuSettings !== true) {
    existing?.remove();
    return;
  }
  if (existing) return;

  const menu =
    document.querySelector('#profile-li .dropdown-menu') ||
    document.querySelector('#navbarDropdown + .dropdown-menu');
  if (!menu) return;

  const link = document.createElement('a');
  link.id = PROFILE_MENU_SETTINGS_ID;
  link.className = 'dropdown-item py-1';
  link.href = '#';
  link.textContent = t.navSettings;
  link.title = t.navSettingsTitle;
  link.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openSettings();
  });

  const nativeSettings = menu.querySelector(
    'a.dropdown-item[href="/settings/"], a.dropdown-item[href="/settings"]'
  );
  if (nativeSettings) {
    nativeSettings.insertAdjacentElement('beforebegin', link);
    return;
  }
  const logout = menu.querySelector(
    'a.dropdown-item[href="/users/sign_out"], a.dropdown-item[href="/users/sign_out/"]'
  );
  if (logout) {
    logout.insertAdjacentElement('beforebegin', link);
    return;
  }
  menu.appendChild(link);
}

export function ensureNavSettingsButton() {
  ensureProfileMenuSettingsLink();

  const existingBtn = document.getElementById(NAV_BTN_ID);
  if (settings.showProfileMenuSettings === true) {
    existingBtn?.remove();
    return;
  }
  if (existingBtn) return;

  const btn = document.createElement('button');
  btn.id = NAV_BTN_ID;
  btn.type = 'button';
  btn.className = 'btn btn-main mb-2 my-sm-0 py-0';
  btn.title = t.navSettingsTitle;
  // fa-gear is in Backloggd’s FA set (fa-sliders often is not → empty icon + short button)
  btn.innerHTML = `<i class="fa-solid fa-gear fa-xs" aria-hidden="true"></i> ${escapeHtml(t.navSettings)}`;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    openSettings();
  });

  // Same slot as native #add-a-game ("Log a Game")
  const logGame = document.getElementById('add-a-game');
  if (logGame?.parentElement) {
    btn.classList.add('ml-2');
    const h = logGame.getBoundingClientRect().height;
    if (h > 0) document.documentElement.style.setProperty('--blp-nav-btn-h', `${Math.round(h)}px`);
    logGame.insertAdjacentElement('afterend', btn);
    return;
  }

  const logSlot = document.querySelector(
    '#navbarSupportedContent .col.my-auto, #primary-nav .col.my-auto'
  );
  if (logSlot) {
    btn.classList.add('ml-2');
    logSlot.appendChild(btn);
    return;
  }

  const nav =
    document.querySelector('#navbarSupportedContent > ul.navbar-nav') ||
    document.querySelector('#primary-nav ul.navbar-nav.ml-auto');
  if (!nav) return;

  const li = document.createElement('li');
  li.className = 'nav-item my-auto';
  li.appendChild(btn);
  nav.appendChild(li);
}

/** Rebuild the settings entry points after the locale or entry placement changed. */
export function refreshSettingsEntries() {
  document.getElementById(NAV_BTN_ID)?.remove();
  document.getElementById(PROFILE_MENU_SETTINGS_ID)?.remove();
  ensureNavSettingsButton();
}

export function openFixMatchDialog(slug, currentAppId) {
  if (!slug || document.querySelector('.blp-fix-match-backdrop')) return;

  const backdrop = document.createElement('div');
  backdrop.className = 'blp-fix-match-backdrop';
  backdrop.innerHTML = `
    <div class="blp-fix-match-dialog" role="dialog" aria-modal="true" aria-label="${escapeAttr(t.steamFixMatchTitle)}">
      <h3>${escapeHtml(t.steamFixMatchTitle)}</h3>
      <p class="blp-hint">${escapeHtml(t.steamFixMatchHint)} ${escapeHtml(t.steamFixMatchBlankHint)}</p>
      <div class="blp-error" data-blp-fix-error hidden></div>
      <input id="blp-fix-appid" type="text" inputmode="numeric" placeholder="${escapeAttr(t.steamFixMatchPlaceholder)}" value="${escapeAttr(currentAppId || getSteamOverride(slug) || '')}" />
      <div class="blp-actions">
        <button type="button" class="blp-btn" data-blp-fix-clear>${escapeHtml(t.steamFixMatchClear)}</button>
        <button type="button" class="blp-btn" data-blp-fix-cancel>${escapeHtml(t.cancel)}</button>
        <button type="button" class="blp-btn blp-primary" data-blp-fix-save>${escapeHtml(t.save)}</button>
      </div>
    </div>
  `;

  const close = () => backdrop.remove();
  const errEl = () => backdrop.querySelector('[data-blp-fix-error]');
  const input = () => backdrop.querySelector('#blp-fix-appid');

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('[data-blp-fix-cancel]')?.addEventListener('click', close);
  backdrop.querySelector('[data-blp-fix-clear]')?.addEventListener('click', () => {
    clearSteamOverride(slug);
    close();
    removeEnrichment();
    enrichGamePage();
    scheduleCardBadges(true);
    showToast(t.toastSteamMatchCleared, {
      type: 'info',
      title: t.toastSteamMatchClearedTitle,
    });
  });
  backdrop.querySelector('[data-blp-fix-save]')?.addEventListener('click', () => {
    const raw = String(input()?.value || '').trim();
    if (!raw) {
      setSteamDisabled(slug);
      close();
      removeEnrichment();
      enrichGamePage();
      scheduleCardBadges(true);
      showToast(t.toastSteamMatchNone, {
        type: 'info',
        title: t.toastSteamMatchNoneTitle,
      });
      return;
    }
    const id = Number(raw.replace(/[^\d]/g, ''));
    if (!Number.isFinite(id) || id <= 0) {
      const box = errEl();
      if (box) {
        box.hidden = false;
        box.textContent = t.steamFixMatchInvalid;
      }
      showToast(t.steamFixMatchInvalid, {
        type: 'error',
        title: t.steamFixMatchInvalidTitle,
      });
      return;
    }
    setSteamOverride(slug, id);
    close();
    removeEnrichment();
    enrichGamePage();
    scheduleCardBadges(true);
    showToast(fmt(t.toastSteamMatchSaved, { id }), {
      type: 'success',
      title: t.toastSteamMatchSavedTitle,
    });
  });

  document.body.appendChild(backdrop);
  input()?.focus();
  input()?.select();
}

export function bindFixMatchClicks() {
  if (document.documentElement.hasAttribute('data-blp-fix-bound')) return;
  document.documentElement.setAttribute('data-blp-fix-bound', '1');
  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target?.closest?.('[data-blp-fix-match]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      openFixMatchDialog(
        btn.getAttribute('data-blp-slug') || getPageContext().slug,
        btn.getAttribute('data-blp-appid') || ''
      );
    },
    true
  );
}
