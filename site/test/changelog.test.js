import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { parseChangelog, renderInline } from '../lib/changelog.js';

const changelog = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');

test('the changelog parser keeps the newest six releases', () => {
  const releases = parseChangelog(changelog);
  assert.equal(releases.length, 6);
  assert.equal(releases[0].version, '0.10.1');
  assert.equal(releases[0].date, '2026-12-14');
  assert.equal(releases[0].latest, true);
  assert.equal(releases.filter((release) => release.latest).length, 1);
  assert.equal(releases[1].version, '0.10.0');
  assert.deepEqual(
    releases[1].groups.map((group) => group.title),
    ['Added', 'Changed'],
  );
  assert.ok(releases[1].groups[0].items[0].startsWith('**Project website**'));
  assert.ok(
    releases.every(
      (release) => release.version !== 'Unreleased' && /^\d{4}-\d{2}-\d{2}$/.test(release.date),
    ),
  );
});

test('a release without a date is rejected', () => {
  assert.throws(() => parseChangelog('## [1.0.0]\n\n- item\n'), /date/i);
});

test('inline items keep formatting and never emit raw HTML', () => {
  const [release] = parseChangelog(
    '## [1.0.0] - 2026-01-02\n\n### Added\n\n' +
      '- **Bold** `code` [link](https://example.com)\n' +
      '- <script>alert(1)</script>\n',
    { limit: 1 },
  );
  assert.equal(release.version, '1.0.0');
  const html = release.groups[0].items.map(renderInline).join('\n');
  assert.ok(html.includes('<strong>Bold</strong>'));
  assert.ok(html.includes('<code>code</code>'));
  assert.ok(html.includes('<a href="https://example.com">link</a>'));
  assert.ok(!html.includes('<script>'));
});
