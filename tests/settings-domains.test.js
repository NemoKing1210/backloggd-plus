import test from 'node:test';
import assert from 'node:assert/strict';
import {
  changedSettingKeys,
  classifySettingsDomains,
  normalizeCollapsedTabs,
  translationOutputChanged,
} from '../src/features/settings-domains.js';

test('changedSettingKeys reports top-level changes only', () => {
  const keys = changedSettingKeys(
    { showSteam: true, links: { igdb: true }, customLinks: [] },
    { showSteam: false, links: { igdb: false }, customLinks: [] },
  );
  assert.deepEqual(keys.sort(), ['links', 'showSteam']);
});

test('classifySettingsDomains maps representative keys', () => {
  assert.deepEqual([...classifySettingsDomains(['showSteam'])], ['game']);
  assert.deepEqual([...classifySettingsDomains(['showCardBadgePrice'])], ['cards']);
  assert.deepEqual([...classifySettingsDomains(['showGameMiniProfile'])], ['mini']);
  assert.deepEqual([...classifySettingsDomains(['showHomeWidgets'])], ['home']);
  assert.deepEqual(
    [...classifySettingsDomains(['uiLocale', 'siteLocale'])].sort(),
    ['locale', 'siteLocale']
  );
  assert.deepEqual([...classifySettingsDomains(['showLinks', 'linkOrder'])], ['links']);
  assert.deepEqual([...classifySettingsDomains(['hideHomepageFuse'])], ['home']);
});

test('showOpenCritic belongs to both game and opencritic domains', () => {
  assert.deepEqual(
    [...classifySettingsDomains(['showOpenCritic'])].sort(),
    ['game', 'opencritic']
  );
});

test('an unknown key maps to no domain', () => {
  assert.equal(classifySettingsDomains(['notASetting']).size, 0);
});

test('translationOutputChanged tracks target locale and display mode', () => {
  const base = { translateTargetLocale: 'de', translateDisplayMode: 'replace' };
  assert.equal(translationOutputChanged(base, { ...base }), false);
  assert.equal(
    translationOutputChanged(base, { ...base, translateTargetLocale: 'ru' }),
    true
  );
  assert.equal(
    translationOutputChanged(base, { ...base, translateDisplayMode: 'below' }),
    true
  );
  assert.equal(
    translationOutputChanged(base, { ...base, showTranslate: false }),
    false
  );
  assert.equal(translationOutputChanged(undefined, base), true);
});

test('normalizeCollapsedTabs keeps known board ids only', () => {
  assert.deepEqual(
    normalizeCollapsedTabs(['game', 'cache', 'game', 42, 'cards'], ['game', 'cards', 'home']),
    ['game', 'cards']
  );
  assert.deepEqual(normalizeCollapsedTabs('nope', ['game']), []);
  assert.deepEqual(normalizeCollapsedTabs(null, ['game']), []);
});
