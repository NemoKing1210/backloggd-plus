import { readFileSync } from 'node:fs';
import { BASE_PATH, BLOB_BASE, RAW_BASE } from '../../lib/config.js';
import { parseDocs } from '../../lib/docs.js';
import { loadLocales } from '../../lib/validate.js';

const codes = Object.keys(loadLocales(new URL('../locales/', import.meta.url)));

export default Object.fromEntries(
  codes.map((locale) => {
    const name = locale === 'en' ? 'README.md' : `README.${locale}.md`;
    const markdown = readFileSync(new URL(`../../../${name}`, import.meta.url), 'utf8');
    return [
      locale,
      parseDocs(markdown, { locale, basePath: BASE_PATH, rawBase: RAW_BASE, blobBase: BLOB_BASE }),
    ];
  }),
);
