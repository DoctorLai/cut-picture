// @vitest-environment node
import { readFileSync } from 'node:fs';

import { JSDOM } from 'jsdom';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';

import { supportedLocales } from '../src/i18n.js';
import { adsensePlugin } from '../vite.config.js';

it('builds localized HTML with self-canonicals and reciprocal language links', async () => {
  const { output } = await build({
    logLevel: 'silent',
    build: { write: false },
  });
  const base = 'https://doctorlai.github.io/cut-picture/';
  const urls = new Map([['x-default', base]]);
  for (const { code } of supportedLocales) {
    urls.set(code, code === 'en' ? base : `${base}${code}.html`);
  }

  for (const { code } of supportedLocales) {
    const file = code === 'en' ? 'index.html' : `${code}.html`;
    const page = output.find(({ fileName }) => fileName === file);
    expect(page, file).toBeDefined();
    const messages = JSON.parse(readFileSync(`public/lang/${code}.json`));
    const dom = new JSDOM(page.source);
    const { document } = dom.window;

    expect(document.documentElement.lang).toBe(code);
    expect(document.documentElement.dir).toBe(
      ['ar', 'fa'].includes(code) ? 'rtl' : 'ltr',
    );
    expect(document.querySelector('h1').textContent).toBe(
      messages['app.title'],
    );
    expect(document.querySelector('.intro').textContent).toBe(
      messages['app.intro'],
    );
    expect(document.title).toBe(messages['meta.title']);
    for (const key of ['description', 'keywords']) {
      expect(document.querySelector(`meta[name="${key}"]`).content).toBe(
        messages[`meta.${key}`],
      );
    }
    expect(document.querySelector('link[rel="canonical"]').href).toBe(
      urls.get(code),
    );
    const alternates = document.querySelectorAll('link[rel="alternate"]');
    expect(alternates).toHaveLength(urls.size);
    expect(
      new Map(Array.from(alternates, (link) => [link.hreflang, link.href])),
    ).toEqual(urls);
    dom.window.close();
  }
});

describe('AdSense build plugin', () => {
  it('injects the AdSense script for the configured client in builds', () => {
    const plugin = adsensePlugin({
      enabled: true,
      client: 'ca-pub-1234567890123456',
    });

    expect(plugin.apply).toBe('build');
    expect(plugin.transformIndexHtml()).toEqual([
      {
        tag: 'script',
        attrs: {
          async: true,
          src: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456',
          crossorigin: 'anonymous',
        },
        injectTo: 'head',
      },
    ]);
  });

  it('omits the script when disabled', () => {
    const plugin = adsensePlugin({ enabled: false, client: '' });

    expect(plugin.transformIndexHtml()).toEqual([]);
  });

  it('rejects malformed client IDs', () => {
    const plugin = adsensePlugin({ enabled: true, client: 'pub-123"><b>' });

    expect(() => plugin.transformIndexHtml()).toThrow(
      'Invalid AdSense client ID',
    );
  });
});
