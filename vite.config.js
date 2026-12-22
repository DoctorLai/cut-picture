import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { JSDOM } from 'jsdom';
import { defineConfig } from 'vite';

import {
  defaultLocale,
  localePage,
  supportedLocales,
  translatePage,
} from './src/i18n.js';
import { getPageLocale } from './src/url-settings.js';

// Google AdSense, added to production builds only. Edit these defaults or
// override them per build with ADSENSE_ENABLED=true|false and ADSENSE_CLIENT.
const adsense = {
  enabled: (process.env.ADSENSE_ENABLED || 'true') === 'true',
  client: process.env.ADSENSE_CLIENT || 'ca-pub-5311181282559050',
};

const packageJson = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url)),
);
const [year, month, day] = packageJson.version.split('.');
const versionDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

function getRevision() {
  if (process.env.GITHUB_SHA) {
    return process.env.GITHUB_SHA.slice(0, 7);
  }
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'unknown';
  }
}

export function adsensePlugin({ enabled, client }) {
  return {
    name: 'cut-picture-adsense',
    apply: 'build',
    transformIndexHtml() {
      if (!enabled) {
        return [];
      }
      if (!/^ca-pub-\d+$/.test(client)) {
        throw new Error(`Invalid AdSense client ID: ${client}`);
      }
      return [
        {
          tag: 'script',
          attrs: {
            async: true,
            src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`,
            crossorigin: 'anonymous',
          },
          injectTo: 'head',
        },
      ];
    },
  };
}

function createPageRenderer(html) {
  const dom = new JSDOM(html);
  const { document } = dom.window;
  const base = document.querySelector('link[rel="canonical"]').href;
  for (const { code } of [...supportedLocales, { code: 'x-default' }]) {
    const link = document.createElement('link');
    link.rel = 'alternate';
    link.hreflang = code;
    link.href =
      code === 'x-default' ? base : new URL(localePage(code), base).href;
    document.head.append('  ', link, '\n  ');
  }

  return ({ code, label }) => {
    const messages = JSON.parse(
      readFileSync(new URL(`./public/lang/${code}.json`, import.meta.url)),
    );
    translatePage(document, code, messages);
    const option = document.querySelector('#languageSelect option');
    option.value = code;
    option.textContent = label;
    return dom.serialize();
  };
}

function localizedPagesPlugin() {
  return {
    name: 'cut-picture-localized-pages',
    enforce: 'post',
    transformIndexHtml(html, { server, originalUrl, path }) {
      if (server && path === '/index.html') {
        const pathname = (originalUrl ?? path).split('?')[0];
        const locale =
          getPageLocale(pathname) ??
          supportedLocales.find(({ code }) => code === defaultLocale);
        return createPageRenderer(html)(locale);
      }
    },
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      const render = createPageRenderer(index.source);
      for (const locale of supportedLocales) {
        const source = render(locale);
        if (locale.code === defaultLocale) {
          index.source = source;
        } else {
          this.emitFile({
            type: 'asset',
            fileName: localePage(locale.code),
            source,
          });
        }
      }
    },
  };
}

function sitemapPlugin() {
  return {
    name: 'cut-picture-sitemap',
    enforce: 'post',
    generateBundle(_, bundle) {
      const urls = Object.values(bundle)
        .filter(({ fileName }) => fileName.endsWith('.html'))
        .map(({ source }) => source.match(/rel="canonical"\s+href="(.+?)"/)[1])
        .sort();
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((url) => `  <url><loc>${url}</loc></url>`),
          '</urlset>\n',
        ].join('\n'),
      });
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(`${versionDate} (${getRevision()})`),
  },
  plugins: [adsensePlugin(adsense), localizedPagesPlugin(), sitemapPlugin()],
  build: {
    emptyOutDir: true,
    rolldownOptions: { input: ['index.html', 'docs/index.html'] },
    sourcemap: true,
  },
});
