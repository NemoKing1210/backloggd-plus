export function normalizeBasePath(value) {
  const trimmed = String(value || '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

export const SITE_ORIGIN = (
  process.env.SITE_ORIGIN || 'https://nemoking1210.github.io'
).replace(/\/+$/, '');

// Eleventy 3 loads this config in a worker, so `--serve` is not in argv there;
// it publishes the run mode through ELEVENTY_RUN_MODE instead.
const serve =
  process.env.ELEVENTY_RUN_MODE === 'serve' || process.argv.includes('--serve');

export const BASE_PATH = normalizeBasePath(
  process.env.SITE_BASE_PATH || (serve ? '/' : '/backloggd-plus/'),
);

export const REPO_URL = 'https://github.com/NemoKing1210/backloggd-plus';
export const RAW_BASE =
  'https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main';
export const RAW_INSTALL_URL = `${RAW_BASE}/backloggd-plus.user.js`;
export const BLOB_BASE = `${REPO_URL}/blob/main`;
export const GREASY_FORK_URL =
  'https://greasyfork.org/ru/scripts/587296-backloggd-plus';
export const SCRIPTCAT_URL = 'https://scriptcat.org/ru/script-show-page/7077';
