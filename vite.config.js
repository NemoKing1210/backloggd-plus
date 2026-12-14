import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';
import pkg from './package.json' with { type: 'json' };

const RAW_BASE =
  'https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main';

/**
 * vite-plugin-monkey inlines all CSS as one `_css("…")` call. Even when the CSS
 * is not minified, the newlines are JSON-escaped, leaving a single enormous
 * line that looks minified to Greasy Fork's review. Rewrite that one call into
 * an array of JSON strings split at top-level rule boundaries. CSS keeps its
 * exact bytes; only the JavaScript representation is chunked.
 */
const CSS_CALL = /_css\(("(?:[^"\\]|\\.)*")\);/g;
const CSS_CHUNK = 2000;

function splitCssAtRules(css) {
  const chunks = [];
  let start = 0;
  let depth = 0;
  let quote = '';
  let comment = false;
  let boundary = -1;

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    const next = css[i + 1];

    if (comment) {
      if (ch === '*' && next === '/') {
        comment = false;
        i += 1;
      }
      continue;
    }
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '*') {
      comment = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) boundary = i + 1;
    }

    if (depth === 0 && i + 1 - start >= CSS_CHUNK && boundary > start) {
      chunks.push(css.slice(start, boundary));
      start = boundary;
      boundary = -1;
    }
  }

  if (start < css.length) chunks.push(css.slice(start));
  return chunks;
}

function readableInlineCss() {
  return {
    name: 'blp:readable-inline-css',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const output of Object.values(bundle)) {
          if (output.type !== 'chunk') continue;
          output.code = output.code.replace(CSS_CALL, (match, literal) => {
            const css = JSON.parse(literal);
            if (css.length <= CSS_CHUNK) return match;
            const lines = splitCssAtRules(css).map(
              (chunk) => `  ${JSON.stringify(chunk)},`,
            );
            return `_css([\n${lines.join('\n')}\n].join(""));`;
          });
        }
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const minified = mode === 'min';
  const fileName = minified
    ? 'backloggd-plus.user.min.js'
    : 'backloggd-plus.user.js';
  const artifactUrl = `${RAW_BASE}/${fileName}`;

  return {
    build: {
      outDir: 'dist',
      // The min pass runs after the readable pass and must keep its output.
      emptyOutDir: !minified,
      // Greasy Fork requires published code to be readable: bundling is fine,
      // but the default artifact must keep whitespace and identifier names.
      minify: minified ? 'terser' : false,
      terserOptions: {
        compress: { passes: 2, pure_getters: true },
        mangle: true,
        format: { comments: false },
      },
      cssMinify: minified,
      target: 'es2018',
      reportCompressedSize: true,
    },
    esbuild: {
      legalComments: 'none',
    },
    plugins: [
      monkey({
        entry: 'src/main.js',
        userscript: {
          name: {
            '': 'Backloggd Plus',
            ru: 'Backloggd Plus',
            'zh-CN': 'Backloggd Plus',
            es: 'Backloggd Plus',
            'pt-BR': 'Backloggd Plus',
            de: 'Backloggd Plus',
            fr: 'Backloggd Plus',
            ja: 'Backloggd Plus',
            ko: 'Backloggd Plus',
            pl: 'Backloggd Plus',
          },
          namespace: 'https://github.com/NemoKing1210/backloggd-plus',
          version: pkg.version,
          description: {
            '': 'Extends Backloggd and adds a Backloggd button on Steam game pages',
            ru: 'Расширяет Backloggd и добавляет кнопку Backloggd на страницах игр Steam',
            'zh-CN': '扩展 Backloggd：更多游戏信息、更丰富的界面与使用体验',
            es: 'Amplía Backloggd con más información de juegos, UI enriquecida y mejoras QoL',
            'pt-BR': 'Amplia o Backloggd com mais info de jogos, UI enriquecida e melhorias QoL',
            de: 'Erweitert Backloggd um mehr Spielinfos, reichere UI und QoL-Features',
            fr: 'Enrichit Backloggd avec plus d’infos jeux, une UI améliorée et des QoL',
            ja: 'Backloggdを拡張：追加のゲーム情報、UI強化、QoL機能',
            ko: 'Backloggd 확장: 추가 게임 정보, 풍부한 UI, QoL 기능',
            pl: 'Rozszerza Backloggd o więcej informacji, bogatsze UI i usprawnienia QoL',
          },
          author: 'NemoKing1210',
          tag: ['backloggd', 'games'],
          homepageURL: 'https://github.com/NemoKing1210/backloggd-plus',
          supportURL: 'https://github.com/NemoKing1210/backloggd-plus/issues',
          updateURL: artifactUrl,
          downloadURL: artifactUrl,
          license: 'MIT',
          icon: `${RAW_BASE}/site/src/assets/favicon.svg`,
          match: [
            'https://www.backloggd.com/*',
            'https://backloggd.com/*',
            'https://store.steampowered.com/app/*',
            'https://steamcommunity.com/app/*',
            'https://steamdb.info/app/*',
          ],
          connect: [
            'www.backloggd.com',
            'backloggd.com',
            'store.steampowered.com',
            'api.steampowered.com',
            'steamdb.info',
            'gamestatus.info',
            'howlongtobeat.com',
            'opencritic-api.p.rapidapi.com',
            'www.pcgamingwiki.com',
            'opencritic.com',
            'html.duckduckgo.com',
            'www.protondb.com',
            'protondb.com',
            'cdn.jsdelivr.net',
            'latest.currency-api.pages.dev',
            'translate.googleapis.com',
          ],
          'run-at': 'document-idle',
          noframes: true,
        },
        server: {
          prefix: 'dev:',
        },
        build: {
          fileName,
          // Only the readable build emits the shared .meta.js mirror.
          metaFileName: !minified,
        },
      }),
      // Only the readable pass needs the split; the min pass must stay one line.
      ...(minified ? [] : [readableInlineCss()]),
    ],
  };
});
