/**
 * Verify production userscript artifacts after `npm run build`.
 *
 * Always:
 * 1. `dist/` outputs exist and match the root copies (copy-dist sanity).
 * 2. The readable artifact is really unminified and stays under Greasy Fork's
 *    2 MB listing limit, while the `.min.js` mirror is minified and smaller.
 * 3. Both full userscripts share `@name` / `@namespace` / `@version`, and each
 *    one's `@updateURL` / `@downloadURL` points at its own file.
 *
 * When `CI=true` (GitHub Actions) or `--git` is passed:
 * 4. Rebuilding must not change tracked root artifacts vs HEAD
 *    (forces contributors to commit fresh `npm run build` output).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  ARTIFACT_FILES,
  INSTALL_ARTIFACTS,
  MINIFIED_ARTIFACT,
  READABLE_ARTIFACT,
} from './lib/artifacts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(root, 'dist');
const checkGit =
  process.env.CI === 'true' || process.argv.includes('--git');

/** Greasy Fork rejects published code that looks minified and caps listings at 2 MB. */
const MAX_READABLE_LINE = 5000;
const GREASY_FORK_LIMIT = 2_000_000;

function sha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function fail(message) {
  console.error(`verify-artifacts: ${message}`);
  process.exit(1);
}

function readArtifact(name) {
  return readFileSync(join(root, name), 'utf8');
}

function maxLineLength(source) {
  let max = 0;
  for (const line of source.split(/\r?\n/)) {
    if (line.length > max) max = line.length;
  }
  return max;
}

function headerOf(name, source) {
  const end = source.indexOf('// ==/UserScript==');
  if (end === -1) fail(`${name} has no // ==UserScript== metadata header`);
  return source.slice(0, end);
}

function metaValue(header, field) {
  const match = header.match(new RegExp(`^// @${field}\\s+(.*)$`, 'm'));
  return match ? match[1].trim() : '';
}

function mb(bytes) {
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

function runGit(args) {
  return spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
  });
}

for (const name of ARTIFACT_FILES) {
  const distPath = join(distDir, name);
  const rootPath = join(root, name);

  if (!existsSync(distPath)) {
    fail(`missing dist/${name} — run \`npm run build\` first`);
  }
  if (!existsSync(rootPath)) {
    fail(`missing ${name} — run \`npm run build\` first`);
  }

  const distHash = sha256(distPath);
  const rootHash = sha256(rootPath);
  if (distHash !== rootHash) {
    fail(
      `${name} differs from dist/${name} (copy-dist did not sync). Re-run \`npm run build\`.`,
    );
  }
  console.log(`ok  dist ↔ root  ${name}  (${distHash.slice(0, 12)}…)`);
}

const sources = new Map(
  ARTIFACT_FILES.map((name) => [name, readArtifact(name)]),
);
const headers = new Map(
  ARTIFACT_FILES.map((name) => [name, headerOf(name, sources.get(name))]),
);

const readableSource = sources.get(READABLE_ARTIFACT);
const readableSize = statSync(join(root, READABLE_ARTIFACT)).size;
const readableMaxLine = maxLineLength(readableSource);

if (readableMaxLine >= MAX_READABLE_LINE) {
  fail(
    `${READABLE_ARTIFACT} looks minified (longest line ${readableMaxLine} chars). Greasy Fork requires readable code; keep the default build unminified.`,
  );
}
if (readableSize > GREASY_FORK_LIMIT) {
  fail(
    `${READABLE_ARTIFACT} is ${mb(readableSize)}, over Greasy Fork's 2 MB limit. Do not minify the published artifact — reduce the bundle instead.`,
  );
}
console.log(
  `ok  readable    ${READABLE_ARTIFACT}  ${mb(readableSize)}  (longest line ${readableMaxLine} chars)`,
);

const minifiedSource = sources.get(MINIFIED_ARTIFACT);
const minifiedSize = statSync(join(root, MINIFIED_ARTIFACT)).size;
const minifiedMaxLine = maxLineLength(minifiedSource);

if (minifiedMaxLine <= MAX_READABLE_LINE) {
  fail(
    `${MINIFIED_ARTIFACT} does not look minified (longest line ${minifiedMaxLine} chars; expected > ${MAX_READABLE_LINE}).`,
  );
}
if (minifiedSize >= readableSize) {
  fail(
    `${MINIFIED_ARTIFACT} (${mb(minifiedSize)}) is not smaller than ${READABLE_ARTIFACT} (${mb(readableSize)}).`,
  );
}
const savings = Math.round((1 - minifiedSize / readableSize) * 100);
console.log(
  `ok  minified    ${MINIFIED_ARTIFACT}  ${mb(minifiedSize)}  (${savings}% smaller, longest line ${minifiedMaxLine} chars)`,
);

for (const field of ['name', 'namespace', 'version']) {
  const expected = metaValue(headers.get(READABLE_ARTIFACT), field);
  if (!expected) {
    fail(`${READABLE_ARTIFACT} has no @${field} metadata field`);
  }
  for (const name of ARTIFACT_FILES) {
    const actual = metaValue(headers.get(name), field);
    if (actual !== expected) {
      fail(
        `@${field} differs between ${READABLE_ARTIFACT} (${expected}) and ${name} (${actual || 'missing'}).`,
      );
    }
  }
}
console.log('ok  headers     @name / @namespace / @version match');

for (const name of INSTALL_ARTIFACTS) {
  const header = headers.get(name);
  for (const field of ['updateURL', 'downloadURL']) {
    const url = metaValue(header, field);
    if (!url.endsWith(`/${name}`)) {
      fail(
        `${name} @${field} must point at its own file (expected …/${name}, got ${url || 'nothing'}).`,
      );
    }
  }
}
console.log('ok  urls        @updateURL / @downloadURL point at each file');

if (!checkGit) {
  console.log('ok  skipped git freshness check (set CI=true or pass --git)');
  process.exit(0);
}

const gitCheck = runGit(['rev-parse', '--is-inside-work-tree']);
if (gitCheck.status !== 0) {
  fail('CI git freshness check requested, but this is not a git work tree');
}

const diff = runGit([
  'diff',
  '--exit-code',
  '--stat',
  '--',
  ...ARTIFACT_FILES,
]);
if (diff.status !== 0) {
  if (diff.stdout) process.stdout.write(diff.stdout);
  if (diff.stderr) process.stderr.write(diff.stderr);
  fail(
    [
      'committed root artifacts are stale after rebuild.',
      'Run `npm run build`, then commit the updated:',
      ...ARTIFACT_FILES.map((f) => `  - ${f}`),
    ].join('\n'),
  );
}

const missingTracked = [];
for (const name of ARTIFACT_FILES) {
  const tracked = runGit(['ls-files', '--error-unmatch', '--', name]);
  if (tracked.status !== 0) missingTracked.push(name);
}
if (missingTracked.length) {
  fail(
    `artifact file(s) are not tracked by git. Add and commit:\n${missingTracked
      .map((f) => `  - ${f}`)
      .join('\n')}`,
  );
}

console.log('ok  git working tree matches HEAD for install artifacts');
