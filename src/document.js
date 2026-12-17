import { renderPage } from './page.js';
import { metaMarkup } from './seo.js';
import { imageCandidates, heroSizes } from './images.js';
export function renderDocument(template, language, demo = false) {
  if (!template.includes('<!--page-meta-->') || !template.includes('<div id="app"></div>')) throw new Error('Page template markers are missing');
  const fallback = language === 'zh-CN'
    ? '<a href="/zh-CN/">返回官网</a> · 请启用 JavaScript 来体验 Tick Rest。'
    : '<a href="/">Back to Tick Rest</a> · Please enable JavaScript to try the demo.';
  return template
    .replace('<html lang="en"', `<html lang="${language}"`)
    .replace('<!--page-meta-->', metaMarkup(language, demo))
    .replace('<!--hero-preload-->', `<link rel="preload" as="image" href="/images/fullscreen-wallpaper.webp" imagesrcset="${imageCandidates('fullscreen-wallpaper')}" imagesizes="${heroSizes}">`)
    .replace('<div id="app"></div>', () => `<div id="app">${demo ? fallback : renderPage(language)}</div>`);
}
