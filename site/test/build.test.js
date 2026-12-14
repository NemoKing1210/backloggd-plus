import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const out = join(siteRoot, '_site');
const CODES = ['en', 'ru', 'zh', 'es', 'pt', 'de', 'fr', 'ja', 'ko', 'pl'];

const read = (path) => readFileSync(path, 'utf8');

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
    assert.ok(html.includes(`href="./${code}/"`) || html.includes(`href="${code}/"`) || html.includes(`${code}/`));
    assert.ok(html.includes(`hreflang="${code}"`), `hreflang ${code}`);
  }
});
