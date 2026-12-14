import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// `npm ci` on Linux fails when the lockfile carries entries npm marked
// "extraneous" (for example an auto-installed optional peer such as chokidar 3,
// which drags the darwin-only fsevents package in as a required install).
const lock = JSON.parse(
  readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'),
);

test('the lockfile has no extraneous entries', () => {
  const extraneous = Object.entries(lock.packages ?? {})
    .filter(([, entry]) => entry.extraneous)
    .map(([path]) => path);
  assert.deepEqual(extraneous, [], `extraneous lockfile entries: ${extraneous.join(', ')}`);
});

test('platform-specific packages stay optional', () => {
  for (const [path, entry] of Object.entries(lock.packages ?? {})) {
    if (!entry.os || entry.os.includes('linux') || entry.os.includes('win32')) continue;
    assert.equal(entry.optional, true, `${path} is ${entry.os.join('/')}-only but not optional`);
  }
});
