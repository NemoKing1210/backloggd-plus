import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({ html: false, linkify: false, typographer: false });

const RELEASE = /^##\s+\[?([^\]\s]+)\]?(?:\s+-\s+(\d{4}-\d{2}-\d{2}))?\s*$/;
const GROUP = /^###\s+(.+?)\s*$/;
const ITEM = /^-\s+(.*)$/;

/** Render one changelog bullet as inline HTML; raw HTML in the source stays text. */
export function renderInline(text) {
  return md.renderInline(text);
}

/**
 * Read a Keep a Changelog file into releases, newest first. `[Unreleased]` is
 * skipped, versions must carry a date, and wrapped bullets continue the
 * previous item.
 */
export function parseChangelog(markdown, { limit = 6 } = {}) {
  const releases = [];
  let release = null;
  let group = null;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd();

    const releaseMatch = RELEASE.exec(line);
    if (releaseMatch) {
      if (releases.length >= limit) break;
      const [, version, date] = releaseMatch;
      group = null;
      if (version.toLowerCase() === 'unreleased') {
        release = null;
        continue;
      }
      if (!date) {
        throw new Error(`CHANGELOG release "${version}" is missing its date`);
      }
      release = { version, date, latest: releases.length === 0, groups: [] };
      releases.push(release);
      continue;
    }

    if (!release) continue;

    const groupMatch = GROUP.exec(line);
    if (groupMatch) {
      group = { title: groupMatch[1], items: [] };
      release.groups.push(group);
      continue;
    }

    const itemMatch = ITEM.exec(line);
    if (itemMatch && group) {
      group.items.push(itemMatch[1]);
      continue;
    }

    if (group && group.items.length && line.trim()) {
      group.items[group.items.length - 1] += ` ${line.trim()}`;
    }
  }

  if (!releases.length) throw new Error('CHANGELOG has no dated releases');
  return releases;
}
