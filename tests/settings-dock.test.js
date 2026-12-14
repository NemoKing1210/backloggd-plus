import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOCK_DEFAULT,
  DOCK_MAX,
  DOCK_MIN,
  clampDockWidth,
  dockOffset,
  isFullDock,
} from '../src/features/settings-dock.js';

test('clampDockWidth falls back to the 720px default width', () => {
  assert.equal(DOCK_DEFAULT, 720);
  assert.equal(clampDockWidth(null, 1920), 720);
  assert.equal(clampDockWidth('nope', 1920), 720);
});

test('the default width still yields to the page minimum on smaller screens', () => {
  assert.equal(clampDockWidth(null, 1280), 504); // 1280 - 760 - 16
});

test('clampDockWidth keeps the rail inside its bounds', () => {
  assert.equal(clampDockWidth(100, 1920), DOCK_MIN);
  assert.equal(clampDockWidth(2000, 1920), DOCK_MAX);
});

test('clampDockWidth leaves 760px plus the gap for the page when it can', () => {
  assert.equal(clampDockWidth(760, 1280), 504); // 1280 - 760 - 16
  assert.equal(clampDockWidth(760, 1024), DOCK_MIN); // page minimum cannot be met
});

test('clampDockWidth rounds the value', () => {
  assert.equal(clampDockWidth(480.6, 1920), 481);
});

test('dockOffset adds the gap and yields zero in full mode', () => {
  assert.equal(dockOffset(480, 1280), 496);
  assert.equal(dockOffset(480, 760), 496);
  assert.equal(dockOffset(480, 759), 0);
  assert.equal(dockOffset(2000, 1000), 1000);
  assert.equal(dockOffset(480, 0), 496);
});

test('isFullDock is true below the full-dock breakpoint', () => {
  assert.equal(isFullDock(759), true);
  assert.equal(isFullDock(760), false);
  assert.equal(isFullDock(0), false);
});
