import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function collectKeys(value, prefix = '', out = []) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      collectKeys(child, prefix ? `${prefix}.${key}` : key, out);
    }
  } else {
    out.push(prefix);
  }
  return out;
}

export function assertLocaleParity(locales) {
  const reference = collectKeys(locales.en).sort();
  for (const [code, value] of Object.entries(locales)) {
    if (code === 'en') continue;
    const keys = collectKeys(value).sort();
    const missing = reference.filter((key) => !keys.includes(key));
    const extra = keys.filter((key) => !reference.includes(key));
    if (missing.length || extra.length) {
      throw new Error(
        `locale "${code}" keys differ from en — missing: ${missing.join(', ') || 'none'}; ` +
          `extra: ${extra.join(', ') || 'none'}`,
      );
    }
  }
}

export function loadLocales(dirUrl) {
  const dir = fileURLToPath(dirUrl);
  return Object.fromEntries(
    readdirSync(dir)
      .filter((name) => name.endsWith('.json'))
      .map((name) => {
        const code = name.slice(0, -'.json'.length);
        return [code, JSON.parse(readFileSync(new URL(name, dirUrl), 'utf8'))];
      }),
  );
}
