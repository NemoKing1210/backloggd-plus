import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { README_SECTIONS } from '../lib/sections.js';
import { parseDocs, rewriteHref, stripGeneratedHeader } from '../lib/docs.js';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const CODES = ['en', 'ru', 'zh', 'es', 'pt', 'de', 'fr', 'ja', 'ko', 'pl'];
const BLOB = 'https://github.com/NemoKing1210/backloggd-plus/blob/main';

const readmePath = (code) =>
  code === 'en' ? join(repoRoot, 'README.md') : join(repoRoot, `README.${code}.md`);
const readme = (code) => readFileSync(readmePath(code), 'utf8');
const options = (locale) => ({
  locale,
  basePath: '/backloggd-plus/',
  rawBase: 'https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main',
  blobBase: BLOB,
});

test('every README carries the generated-header markers', () => {
  for (const code of CODES) {
    const markdown = readme(code);
    assert.ok(markdown.includes('<!-- blp:readme -->'), `${code}: opening marker`);
    assert.ok(markdown.includes('<!-- /blp:readme -->'), `${code}: closing marker`);
  }
});

test('the parser strips the generated header block', () => {
  const markdown = readme('en');
  const stripped = stripGeneratedHeader(markdown);
  assert.ok(!stripped.includes('blp:readme'));
  assert.ok(!stripped.includes('[Русский](README.ru.md)'));
  assert.ok(stripped.includes('## Screenshots'));
});

test('every locale produces the canonical section ids', () => {
  for (const code of CODES) {
    const { toc } = parseDocs(readme(code), options(code));
    assert.deepEqual(
      toc.map((section) => section.id),
      [
        'screenshots',
        'quick-install',
        'updates',
        'features',
        'supported-pages',
        'development',
        'affiliation',
        'license',
      ],
      `${code}: top-level ids`,
    );
    assert.deepEqual(
      toc[1].children.map((section) => section.id),
      ['install-from-url', 'manual-install'],
      `${code}: install subsections`,
    );
  }
});

test('English headings match the canonical section list', () => {
  const { toc } = parseDocs(readme('en'), options('en'));
  const flat = toc.flatMap((section) => [section, ...section.children]);
  assert.deepEqual(
    flat.map((section) => [section.level, section.text]),
    README_SECTIONS.map((section) => [section.level, section.en]),
  );
});

test('localized headings keep their own text', () => {
  const { toc } = parseDocs(readme('ru'), options('ru'));
  assert.equal(toc[0].id, 'screenshots');
  assert.notEqual(toc[0].text, 'Screenshots');
});

test('images and relative links point at the site and the repository', () => {
  const { html } = parseDocs(readme('en'), options('en'));
  assert.ok(!html.includes('raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/docs/screenshots'));
  assert.ok(html.includes('/backloggd-plus/assets/screenshots/settings-panel.png'));
  assert.equal(
    rewriteHref('DEVELOPMENT.md', { blobBase: BLOB }),
    `${BLOB}/DEVELOPMENT.md`,
  );
  assert.equal(rewriteHref('https://example.com'), 'https://example.com');
  assert.equal(rewriteHref('#quick-install'), '#quick-install');
});

test('in-page links resolve to a rendered heading id in every locale', () => {
  for (const code of CODES) {
    const { html } = parseDocs(readme(code), options(code));
    const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]));
    const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => decodeURIComponent(match[1]));
    assert.ok(anchors.length >= 2, `${code}: README keeps its in-page links`);
    for (const anchor of anchors) {
      assert.ok(ids.has(anchor), `${code}: #${anchor} has no matching heading id`);
    }
  }
});

test('a changed heading fails with the locale and the expected heading', () => {
  const markdown = readme('en').replace('## Features', '### Features');
  assert.throws(
    () => parseDocs(markdown, options('ru')),
    /\(ru\).*"Features"/,
  );
});
