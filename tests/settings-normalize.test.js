import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../src/constants.js';
import { normalizeSettings } from '../src/utils/settings-normalize.js';

test('normalizeSettings merges defaults for null and partial input', () => {
  const full = normalizeSettings(null);
  assert.equal(full.showSteam, DEFAULT_SETTINGS.showSteam);
  assert.deepEqual(full.links, DEFAULT_SETTINGS.links);
  assert.equal(full.customLinks.length, 0);
  assert.ok(full.linkOrder.includes('igdb'));
  const partial = normalizeSettings({ showSteam: false });
  assert.equal(partial.showSteam, false);
  assert.equal(partial.showHltb, DEFAULT_SETTINGS.showHltb);
});

test('normalizeSettings returns detached links and custom links', () => {
  const first = normalizeSettings({ links: { igdb: false } });
  const second = normalizeSettings(first);
  first.links.igdb = true;
  first.customLinks.push({ id: 'x', label: 'x', url: 'https://x.test', enabled: true });
  assert.equal(second.links.igdb, false);
  assert.equal(second.customLinks.length, 0);
});

test('normalizeSettings sanitizes link lists', () => {
  const out = normalizeSettings({
    customLinks: [
      { id: 'c_keep1', label: 'Keep', url: 'https://example.com/{slug}', enabled: false },
    ],
    linkOrder: ['missing', 'c_keep1'],
  });
  assert.equal(out.customLinks.length, 1);
  assert.equal(out.customLinks[0].id, 'c_keep1');
  assert.equal(out.linkOrder[0], 'c_keep1');
  assert.equal(out.linkOrder.includes('missing'), false);
  assert.ok(out.linkOrder.includes('igdb'));
});

test('normalizeSettings keeps the legacy profile migration', () => {
  const out = normalizeSettings({ showUserMiniProfile: false });
  for (const key of [
    'showProfilePage',
    'showProfileHeader',
    'showProfileTierChip',
    'showProfileStats',
    'showProfileNav',
    'showProfileFavorites',
  ]) {
    assert.equal(out[key], false, key);
  }
});
