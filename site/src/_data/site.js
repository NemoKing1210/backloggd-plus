import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  BASE_PATH,
  BLOB_BASE,
  GREASY_FORK_URL,
  RAW_INSTALL_URL,
  REPO_URL,
  SCRIPTCAT_URL,
  SITE_ORIGIN,
} from '../../lib/config.js';

const pkg = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
);

const hash = createHash('sha1');
for (const file of ['styles.css', 'site.js']) {
  hash.update(readFileSync(new URL(`../assets/${file}`, import.meta.url)));
}

const names = {
  en: 'English',
  ru: 'Русский',
  zh: '中文',
  es: 'Español',
  pt: 'Português',
  de: 'Deutsch',
  fr: 'Français',
  ja: '日本語',
  ko: '한국어',
  pl: 'Polski',
};

const aliases = {
  en: 'en',
  ru: 'ru',
  zh: 'zh',
  'zh-cn': 'zh',
  'zh-tw': 'zh',
  'zh-hans': 'zh',
  'zh-hant': 'zh',
  es: 'es',
  pt: 'pt',
  'pt-br': 'pt',
  'pt-pt': 'pt',
  de: 'de',
  fr: 'fr',
  ja: 'ja',
  ko: 'ko',
  pl: 'pl',
};

export default {
  locales: Object.keys(names),
  names,
  aliases,
  version: pkg.version,
  assetVersion: hash.digest('hex').slice(0, 8),
  basePath: BASE_PATH,
  origin: SITE_ORIGIN,
  ogImage: `${SITE_ORIGIN}${BASE_PATH}assets/screenshots/settings-panel.png`,
  rawInstallUrl: RAW_INSTALL_URL,
  repoUrl: REPO_URL,
  changelogUrl: `${BLOB_BASE}/CHANGELOG.md`,
  issuesUrl: `${REPO_URL}/issues`,
  licenseUrl: `${BLOB_BASE}/LICENSE`,
  greasyForkUrl: GREASY_FORK_URL,
  scriptCatUrl: SCRIPTCAT_URL,
};
