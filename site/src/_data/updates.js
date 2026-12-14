import { readFileSync } from 'node:fs';
import { parseChangelog, renderInline } from '../../lib/changelog.js';
import { loadLocales } from '../../lib/validate.js';

const markdown = readFileSync(new URL('../../../CHANGELOG.md', import.meta.url), 'utf8');

const releases = parseChangelog(markdown, { limit: 6 }).map((release) => ({
  ...release,
  groups: release.groups.map((group) => ({
    title: group.title,
    items: group.items.map(renderInline),
  })),
}));

export default Object.fromEntries(
  Object.entries(loadLocales(new URL('../locales/', import.meta.url))).map(([code, locale]) => [
    code,
    {
      title: locale.updates.title,
      hint: locale.updates.hint,
      changelog: locale.updates.changelog,
      releases,
    },
  ]),
);
