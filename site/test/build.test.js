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

test('the screenshot gallery is a lightbox with captions over the images', () => {
  const files = [
    ['settings-panel.png', 1060, 1020],
    ['game-page-steam.png', 880, 670],
    ['game-page-stats.png', 880, 930],
    ['settings-search.png', 1060, 1020],
    ['quick-links.png', 880, 125],
  ];
  for (const [file, width, height] of files) {
    assert.ok(
      existsSync(join(out, 'assets', 'screenshots', file)),
      `${file} copied into the build`,
    );
  }
  for (const code of CODES) {
    const html = read(join(out, code, 'index.html'));
    const copy = localeJson(code);
    for (const [file, width, height] of files) {
      const src = `/backloggd-plus/assets/screenshots/${file}`;
      assert.ok(html.includes(`data-lightbox-src="${src}"`), `${code}: ${file} opens`);
      assert.ok(html.includes(`src="${src}"`), `${code}: ${file} image`);
      assert.ok(html.includes(`width="${width}"`), `${code}: ${file} width`);
      assert.ok(html.includes(`height="${height}"`), `${code}: ${file} height`);
      assert.ok(html.includes('class="shot__frame"'), `${code}: framed tile`);
    }
    assert.equal((html.match(/class="shot__frame"/g) || []).length, 5, `${code}: five tiles`);
    for (const item of Object.values(copy.landing.shots)) {
      if (typeof item !== 'object') continue;
      assert.ok(decodeEntities(html).includes(item.caption), `${code}: caption`);
      assert.ok(html.includes(item.alt), `${code}: alt`);
      assert.ok(decodeEntities(html).includes(item.tag), `${code}: tag`);
    }
    assert.ok(html.includes('data-lightbox hidden'), `${code}: hidden lightbox`);
    assert.ok(html.includes('data-lightbox-image'), `${code}: lightbox image`);
    assert.ok(
      html.includes(`data-lightbox-close aria-label="${copy.landing.shots.close}"`),
      `${code}: labeled close`,
    );
    assert.ok(
      decodeEntities(html).includes(copy.landing.shots.hint),
      `${code}: hint`,
    );
    assert.ok(html.includes('loading="lazy"'), `${code}: lazy images`);
  }
});

test('the install section offers the raw build, catalogs and managers', () => {
  for (const code of CODES) {
    const html = read(join(out, code, 'index.html'));
    const copy = localeJson(code);
    const install = copy.landing.install;

    assert.ok(decodeEntities(html).includes(install.title), `${code}: install title`);
    assert.ok(decodeEntities(html).includes(install.step1Title), `${code}: step 1`);
    assert.ok(decodeEntities(html).includes(install.step2Title), `${code}: step 2`);
    assert.ok(decodeEntities(html).includes(install.step3Title), `${code}: step 3`);
    assert.equal((html.match(/<li>\s*<h3>/g) || []).length >= 3, true, `${code}: numbered steps`);
    for (const manager of ['tampermonkey', 'violentmonkey', 'greasemonkey', 'scriptcat']) {
      assert.ok(decodeEntities(html).includes(install[manager]), `${code}: ${manager} row`);
    }
    assert.ok(decodeEntities(html).includes(install.manual), `${code}: manual row`);
    assert.ok(html.includes('id="raw-url"'), `${code}: raw URL field`);
    assert.ok(html.includes('readonly'), `${code}: readonly field`);
    assert.ok(html.includes('data-copy-target="raw-url"'), `${code}: copy button`);
    assert.ok(decodeEntities(html).includes(copy.ui.copyUrl), `${code}: copy label`);
    assert.ok(html.includes(copy.ui.copied), `${code}: copied label`);
    assert.ok(
      html.includes('https://greasyfork.org/ru/scripts/587296-backloggd-plus'),
      `${code}: Greasy Fork`,
    );
    assert.ok(
      html.includes('https://scriptcat.org/ru/script-show-page/7077'),
      `${code}: ScriptCat`,
    );
    assert.ok(decodeEntities(html).includes(install.catalogNote), `${code}: catalog note`);
  }
});

test('the Plus family lists five sibling scripts with install links', () => {
  const slugs = ['x-plus', 'steam-plus', 'youtube-plus', 'github-plus', 'letterboxd-plus'];
  const icons = ['x-plus.svg', 'steam.png', 'youtube.png', 'github.png', 'letterboxd.png'];
  for (const icon of icons) {
    assert.ok(
      existsSync(join(out, 'assets', 'favicons', icon)),
      `${icon} copied into the build`,
    );
  }
  for (const code of CODES) {
    const html = read(join(out, code, 'index.html'));
    const copy = localeJson(code);
    const scripts = copy.landing.family.scripts;
    assert.equal(Object.keys(scripts).length, 5, `${code}: five scripts`);
    for (const [key, script] of Object.entries(scripts)) {
      assert.ok(decodeEntities(html).includes(script.name), `${code}: ${key} name`);
      assert.ok(decodeEntities(html).includes(script.desc), `${code}: ${key} desc`);
    }
    for (const slug of slugs) {
      const repo = `https://github.com/NemoKing1210/${slug}`;
      const install = `https://raw.githubusercontent.com/NemoKing1210/${slug}/main/${slug}.user.js`;
      assert.ok(html.includes(repo), `${code}: ${slug} repo`);
      assert.ok(html.includes(install), `${code}: ${slug} install`);
    }
    assert.equal((html.match(/class="family__row"/g) || []).length, 5, `${code}: five rows`);
  }
});

test('every locale renders a docs page from its README', () => {
  const ids = [
    'screenshots', 'quick-install', 'install-from-url', 'manual-install',
    'updates', 'features', 'supported-pages', 'development', 'affiliation', 'license',
  ];
  for (const code of CODES) {
    const html = read(join(out, code, 'docs', 'index.html'));
    const copy = localeJson(code);
    const readme = read(
      join(siteRoot, '..', code === 'en' ? 'README.md' : `README.${code}.md`),
    );
    const headings = [...readme.matchAll(/^#{2,3} (.+)$/gm)].map((match) => match[1]);

    assert.ok(html.includes(`<h1>${copy.ui.docs}</h1>`), `${code}: docs title`);
    assert.ok(!html.includes('blp:readme'), `${code}: markers stripped`);
    assert.ok(!html.includes('<h1>Backloggd Plus</h1>'), `${code}: repo title dropped`);
    for (const id of ids) {
      assert.ok(html.includes(`id="${id}"`), `${code}: heading id ${id}`);
      assert.ok(html.includes(`data-docs-section="${id}"`), `${code}: toc link ${id}`);
    }
    for (const heading of headings) {
      assert.ok(decodeEntities(html).includes(heading), `${code}: heading "${heading}"`);
    }
    assert.ok(
      html.includes(`href="https://nemoking1210.github.io/backloggd-plus/${code}/docs/"`),
      `${code}: docs canonical`,
    );
    assert.ok(html.includes('docs-toc__progress'), `${code}: reading progress`);
  }
});

test('every locale renders the newest six changelog releases', () => {
  const changelog = read(join(siteRoot, '..', 'CHANGELOG.md'));
  const versions = [
    ...changelog.matchAll(/^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})/gm),
  ].slice(0, 6);
  assert.equal(versions.length, 6);
  for (const code of CODES) {
    const html = read(join(out, code, 'updates', 'index.html'));
    const copy = localeJson(code);
    assert.ok(html.includes(`<h1>${copy.updates.title}</h1>`), `${code}: updates title`);
    assert.ok(decodeEntities(html).includes(copy.updates.hint), `${code}: hint`);
    assert.equal(
      (html.match(/updates-release--latest/g) || []).length,
      1,
      `${code}: one latest release`,
    );
    for (const [, version, date] of versions) {
      assert.ok(html.includes(`v${version}`), `${code}: version ${version}`);
      assert.ok(html.includes(`data-date="${date}"`), `${code}: date ${date}`);
    }
    assert.ok(
      html.includes('https://github.com/NemoKing1210/backloggd-plus/blob/main/CHANGELOG.md'),
      `${code}: changelog link`,
    );
  }
});

test('the site ships a 404 page, sitemap and robots file', () => {
  const notFound = read(join(out, '404.html'));
  for (const code of CODES) {
    assert.ok(notFound.includes(`/backloggd-plus/${code}/`), `404: ${code} link`);
  }
  assert.ok(notFound.includes('name="robots" content="noindex"'), '404: noindex');

  const sitemap = read(join(out, 'sitemap.xml'));
  assert.equal((sitemap.match(/<url>/g) || []).length, 30, 'sitemap: thirty urls');
  for (const code of CODES) {
    for (const path of ['', 'docs/', 'updates/']) {
      assert.ok(
        sitemap.includes(
          `<loc>https://nemoking1210.github.io/backloggd-plus/${code}/${path}</loc>`,
        ),
        `sitemap: ${code}/${path}`,
      );
    }
  }

  const robots = read(join(out, 'robots.txt'));
  assert.ok(robots.includes('User-agent: *'), 'robots: user agent');
  assert.ok(robots.includes('Allow: /'), 'robots: allow');
  assert.ok(
    robots.includes(
      'Sitemap: https://nemoking1210.github.io/backloggd-plus/sitemap.xml',
    ),
    'robots: sitemap',
  );
});

test('every page carries the social preview metadata', () => {
  const image =
    'property="og:image" content="https://nemoking1210.github.io/backloggd-plus/assets/screenshots/settings-panel.png"';
  for (const code of CODES) {
    for (const parts of [['index.html'], ['docs', 'index.html'], ['updates', 'index.html']]) {
      const html = read(join(out, code, ...parts));
      assert.ok(html.includes(image), `${code}/${parts.join('/')}: og:image`);
      assert.ok(
        html.includes('name="twitter:card" content="summary_large_image"'),
        `${code}/${parts.join('/')}: twitter card`,
      );
      assert.ok(
        html.includes('property="og:title"'),
        `${code}/${parts.join('/')}: og:title`,
      );
    }
  }
});

test('the stylesheet wraps long translations and collapses the nav', () => {
  const css = read(join(out, 'assets', 'styles.css'));
  assert.ok(css.includes('overflow-wrap: break-word'));
  assert.ok(css.includes('@media (max-width: 900px)'));
  const html = read(join(out, 'en', 'index.html'));
  assert.ok(html.includes('data-site-menu'), 'menu toggle');
});
