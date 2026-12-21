import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { content } from '../src/copy.js';
import { renderPage } from '../src/page.js';
import { heroSizes } from '../src/images.js';
import { metadata, site } from '../src/seo.js';
const dist = new URL('../dist/', import.meta.url);

test('both languages provide complete static HTML and localized share metadata', async () => {
  for (const [language, file, path] of [['en', 'index.html', '/'], ['zh-CN', 'zh-CN/index.html', '/zh-CN/']]) {
    const html = await readFile(new URL(file, dist), 'utf8');
    assert.ok(html.includes(`<html lang="${language}"`));
    assert.ok(html.includes(`<h1>${content[language].hero}</h1>`));
    assert.ok(html.includes(content[language].signingNote));
    assert.ok(html.includes('<code id="brew-command">brew tap fthux/tap\nbrew install --cask fthux/tap/tickrest</code>'));
    assert.equal((html.match(/<details id="faq-/g) || []).length, content[language].faqs.length);
    assert.ok(html.includes(`<link rel="canonical" href="${site}${path}">`));
    assert.ok(html.includes(`<meta property="og:title" content="${metadata[language].title}">`));
    assert.ok(html.includes(`<meta property="og:image" content="${site}${metadata[language].image}">`));
    for (const lang of ['en', 'zh-CN', 'x-default']) assert.ok(html.includes(`hreflang="${lang}"`));
    assert.ok(!html.includes('<!--page-meta-->'));
    assert.ok(!html.includes('<div id="app"></div>'));
    assert.ok(html.includes('class="language-fallback"'));
    assert.ok(!html.includes('tick-rest-windows'));
    // Every emitted local URL must resolve in the deployable output.
    const paths = [...html.matchAll(/(?:src|href)="(\/(?!\/)[^"#]*)"/g)].map(match => match[1]);
    for (const url of paths) await access(new URL(url.slice(1) + (url.endsWith('/') ? 'index.html' : ''), dist));
    for (const match of html.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) {
      for (const candidate of match[1].split(', ')) await access(new URL(candidate.split(' ')[0].slice(1), dist));
    }
  }
});

test('translations cover the same keys and FAQ topics', () => {
  assert.deepEqual(Object.keys(content.en).sort(), Object.keys(content['zh-CN']).sort());
  assert.equal(content.en.faqs.length, content['zh-CN'].faqs.length);
  assert.equal(content['zh-CN'].minuteUnit, '分钟');
});

test('both static pages explain native development and qualify the ZIP sizes', async () => {
  for (const [language, path] of [['en', 'index.html'], ['zh-CN', 'zh-CN/index.html']]) {
    const html = await readFile(new URL(path, dist), 'utf8');
    assert.ok(html.includes(`href="#native">${content[language].ribbon[0]}`));
    const section = html.match(/<section id="native"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(section?.includes(content[language].nativeTitle));
    assert.ok(html.indexOf('id="features"') < html.indexOf(section) && html.indexOf(section) < html.indexOf('id="gallery"'));
    assert.match(section, /SwiftUI.*AppKit/);
    assert.equal((section.match(/class="native-fact"/g) || []).length, 3);
    assert.match(section, /&lt; 5[\s\S]*100<small>%[\s\S]*<span>0<\/span>/);
    assert.match(section, /v1\.0\.2.*ZIP/);
    const sizes = [...section.matchAll(/<data value="(\d+)">([\d.]+) MB<\/data>/g)];
    assert.deepEqual(sizes.map(match => Number(match[1])), [2855802, 2929880, 4942274]);
    for (const [, bytes, mb] of sizes) assert.equal(mb, (Number(bytes) / 1_000_000).toFixed(2));
    const faq = html.slice(html.indexOf('id="faq"'));
    assert.match(faq, /Electron.*Chromium.*Node\.js/);
    assert.equal((faq.match(/<details id="faq-/g) || []).length, 6);
  }
});

test('each language has one responsive hero and six directly selectable reminder previews', async () => {
  for (const path of ['index.html', 'zh-CN/index.html']) {
    const html = await readFile(new URL(path, dist), 'utf8');
    assert.equal((html.match(/fetchpriority="high"/g) || []).length, 1);
    assert.ok(html.includes(`imagesizes="${heroSizes}"`));
    assert.ok(html.includes(` sizes="${heroSizes}"`));
    assert.equal((html.match(/<img [^>]*src="\/images\/fullscreen-wallpaper.webp"/g) || []).length, 1);
    assert.equal((html.match(/data-preview="/g) || []).length, 6);
    assert.match(html, /id="try-demo"[\s\S]*id="preview-stage"/);
    for (const [, id] of html.matchAll(/(?:href="#|aria-controls=")([^"]+)"/g)) {
      assert.ok(html.includes(`id="${id}"`), `Missing target ${id}`);
    }
  }
});

test('rendering after a language switch preserves the selected screenshot and corresponding option', () => {
  const names = [
    ['fullscreen-wallpaper', 'fullscreen-gradient', 'fullscreen-solid-color'],
    ['reminder-card-normal', 'reminder-card-small', 'reminder-card-mini'],
  ];
  for (const language of Object.keys(content)) {
    for (const [mode, options] of names.entries()) {
      for (const [i, name] of options.entries()) {
        const state = { mode, background: mode ? 2 : i, size: mode ? i : 1 };
        const html = renderPage(language, state);
        assert.ok(html.includes(`src="/images/${name}.webp"`));
        assert.deepEqual([...html.matchAll(/data-mode="(\d)" aria-pressed="true"/g)].map(m => +m[1]), [mode]);
        assert.deepEqual([...html.matchAll(/data-preview="(\d)" aria-pressed="true"/g)].map(m => +m[1]), [i]);
      }
    }
  }
});

test('responsive screenshots preserve aspect ratios and provide smaller candidates', async () => {
  const sharp = (await import('sharp')).default;
  const manifest = JSON.parse(await readFile(new URL('../src/image-manifest.json', import.meta.url), 'utf8'));
  for (const [name, image] of Object.entries(manifest)) {
    for (const width of image.widths) {
      const file = `images/${name}${width === image.width ? '' : `-${width}w`}.webp`;
      const actual = await sharp(new URL(file, dist).pathname).metadata();
      assert.equal(actual.width, width);
      assert.ok(Math.abs(actual.height - width * image.height / image.width) <= 1);
    }
  }
  assert.ok(manifest['fullscreen-wallpaper'].widths.includes(480));
  assert.ok(manifest['gallery-2-light'].widths.includes(960));
});
