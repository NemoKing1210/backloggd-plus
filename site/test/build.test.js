import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const out = join(siteRoot, '_site');
const CODES = ['en', 'ru', 'zh', 'es', 'pt', 'de', 'fr', 'ja', 'ko', 'pl'];
const RAW_INSTALL =
  'https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js';

const read = (path) => readFileSync(path, 'utf8');
const localeJson = (code) =>
  JSON.parse(read(join(siteRoot, 'src', 'locales', `${code}.json`)));
const decodeEntities = (value) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

before(() => {
  execSync('npm run build', { cwd: siteRoot, stdio: 'pipe' });
});

test('the root page redirects by browser language', () => {
  const html = read(join(out, 'index.html'));
  assert.match(html, /http-equiv="refresh" content="0; url=\.\/en\/"/);
  assert.ok(html.includes('location.replace'));
  assert.ok(html.includes('aliases'));
  assert.ok(html.includes("var pick = 'en'"));
  for (const code of CODES) {
    assert.ok(html.includes(`${code}/`));
    assert.ok(html.includes(`hreflang="${code}"`), `hreflang ${code}`);
  }
});

test('every locale has a landing page with the Backloggd shell', () => {
  for (const code of CODES) {
    const html = read(join(out, code, 'index.html'));
    const copy = localeJson(code);
    const decoded = decodeEntities(html);

    assert.match(html, new RegExp(`<html lang="${code}"`), `${code}: html lang`);
    assert.ok(html.includes(copy.meta.title), `${code}: title`);
    assert.ok(decoded.includes(copy.landing.hero.title), `${code}: hero title`);
    assert.ok(decoded.includes(copy.landing.hero.lead), `${code}: hero lead`);
    assert.ok(decoded.includes(copy.landing.hero.disclaimer), `${code}: disclaimer`);
    assert.ok(html.includes(RAW_INSTALL), `${code}: raw install URL`);
    assert.ok(
      html.includes(`/backloggd-plus/assets/styles.css?v=`),
      `${code}: base-path stylesheet`,
    );
    assert.ok(
      html.includes(
        `href="https://nemoking1210.github.io/backloggd-plus/${code}/"`,
      ),
      `${code}: canonical`,
    );
  }
});

test('the header links every language and marks the current one', () => {
  for (const code of CODES) {
    const html = read(join(out, code, 'index.html'));
    for (const other of CODES) {
      assert.ok(
        html.includes(`href="/backloggd-plus/${other}/"`),
        `${code}: language link ${other}`,
      );
    }
    assert.ok(
      html.includes(`href="/backloggd-plus/${code}/" aria-current="page"`),
      `${code}: current language`,
    );
  }
});

test('the feature bento has seven tappable cards and one wide card', () => {
  for (const code of CODES) {
    const html = read(join(out, code, 'index.html'));
    const copy = localeJson(code);
    const cards = copy.landing.features.cards;

    assert.equal(Object.keys(cards).length, 7, `${code}: seven cards`);
    for (const [key, card] of Object.entries(cards)) {
      assert.ok(decodeEntities(html).includes(card.title), `${code}: ${key} title`);
      assert.ok(decodeEntities(html).includes(card.desc), `${code}: ${key} desc`);
    }
    assert.ok(html.includes('feature--wide'), `${code}: wide card`);
    assert.equal(
      (html.match(/class="feature__link"/g) || []).length,
      7,
      `${code}: seven links`,
    );
    assert.ok(
      html.includes(`href="/backloggd-plus/${code}/docs/#features"`),
      `${code}: docs anchor`,
    );
    assert.ok(
      decodeEntities(html).includes(copy.landing.features.learnMore),
      `${code}: learn more`,
    );
  }
});

test('the stylesheet wraps long translations and collapses the nav', () => {
  const css = read(join(out, 'assets', 'styles.css'));
  assert.ok(css.includes('overflow-wrap: break-word'));
  assert.ok(css.includes('@media (max-width: 900px)'));
  const html = read(join(out, 'en', 'index.html'));
  assert.ok(html.includes('data-site-menu'), 'menu toggle');
});
