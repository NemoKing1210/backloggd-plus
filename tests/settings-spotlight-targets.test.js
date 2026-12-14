import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, HOME_BLOCK_SETTINGS } from '../src/constants.js';
import {
  NO_SPOTLIGHT,
  SPOTLIGHT_TARGETS,
  forceFor,
  isSpotlightSetting,
  targetsFor,
} from '../src/features/settings-spotlight-targets.js';

test('targetsFor merges the any-page and current-page target sets', () => {
  const selectors = targetsFor('showSteam', 'game');
  assert.ok(selectors.includes('[data-blp-enrich="steam"]'));
  assert.equal(forceFor('showSteam', 'game').showSteam, true);
  assert.deepEqual(targetsFor('showSteam', 'home'), []);
});

test('every show* default either has a target or is intentionally target-less', () => {
  const missing = Object.keys(DEFAULT_SETTINGS).filter(
    (key) => key.startsWith('show') && !SPOTLIGHT_TARGETS[key] && !NO_SPOTLIGHT.includes(key)
  );
  assert.deepEqual(missing, []);
});

test('every home block has a selector and a target forcing it on', () => {
  for (const block of HOME_BLOCK_SETTINGS) {
    assert.ok(block.selectors?.length > 0, `${block.key} has no selectors`);
    const sets = SPOTLIGHT_TARGETS[block.key] || [];
    assert.ok(sets.length > 0, `${block.key} has no target`);
    assert.ok(
      sets.some((set) => set.page === 'home' && set.force?.[block.key] === true),
      `${block.key} is not forced on`
    );
    for (const selector of block.selectors) {
      assert.ok(targetsFor(block.key, 'home').includes(selector), `${block.key} misses ${selector}`);
    }
  }
});

test('every force key is a real default setting', () => {
  for (const [key, sets] of Object.entries(SPOTLIGHT_TARGETS)) {
    for (const set of sets) {
      for (const forced of Object.keys(set.force || {})) {
        assert.ok(forced in DEFAULT_SETTINGS, `${key} forces unknown ${forced}`);
      }
    }
  }
});

test('spotlight forces hidden settings on and the Fuse toggle off', () => {
  assert.equal(forceFor('hideHomepageFuse', 'any').hideHomepageFuse, false);
  assert.equal(forceFor('showHomeHero', 'home').showHomeHero, true);
});

test('isSpotlightSetting is page-scoped', () => {
  assert.equal(isSpotlightSetting('showHomeHero', 'home'), true);
  assert.equal(isSpotlightSetting('showHomeHero', 'game'), false);
  assert.equal(isSpotlightSetting('cacheHours', 'any'), false);
});
