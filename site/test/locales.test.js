import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadLocales, assertLocaleParity } from '../lib/validate.js';

const LOCALES_DIR = new URL('../src/locales/', import.meta.url);
const CODES = ['en', 'ru', 'zh', 'es', 'pt', 'de', 'fr', 'ja', 'ko', 'pl'];

test('every supported locale has a JSON file', () => {
  const locales = loadLocales(LOCALES_DIR);
  assert.deepEqual(Object.keys(locales).sort(), [...CODES].sort());
  assert.equal(fileURLToPath(LOCALES_DIR).length > 0, true);
});

test('locale files share the same keys as English', () => {
  const locales = loadLocales(LOCALES_DIR);
  assertLocaleParity(locales);
});

test('every locale carries the required non-empty copy', () => {
  const locales = loadLocales(LOCALES_DIR);
  for (const code of CODES) {
    const locale = locales[code];
    assert.ok(locale.meta.name, `${code}: meta.name`);
    assert.ok(locale.meta.title, `${code}: meta.title`);
    assert.ok(locale.ui.install, `${code}: ui.install`);
    assert.ok(locale.landing.hero.title, `${code}: landing.hero.title`);
  }
});
