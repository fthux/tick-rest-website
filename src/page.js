import { languagePath } from './seo.js';
import { content } from './copy.js';
import { img, heroSizes } from './images.js';
import { languagePickerMarkup } from './language-picker.js';
import { galleryMarkup, galleryDialogMarkup } from './gallery.js';

const repo = 'https://github.com/fthux/tick-rest-macos';
const release = `${repo}/releases/latest`;
export const command = `brew tap fthux/tap
brew install --cask fthux/tap/tickrest`;
export const minutes = [20, 50, 25];

const icons = {
  play: '<circle cx="12" cy="12" r="10.5"/><path fill="currentColor" stroke="none" d="M10 7.5 16.5 12 10 16.5Z"/>',
  arrow: '<path d="M6 18 18 6M6 6h12v12"/>',
  down: '<path d="M12 3v18m-7-7 7 7 7-7"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 4.5V3H3v12h1.5"/>',
  leaf: '<path d="M20 4C9 1 2 6 5 14c3 8 15 5 15-10Z M5 20l10-10M9 15v-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const external = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label} ${icon('arrow')}</a>`;
const brand = `<a class="brand" href="#"><img src="/images/app-icon.png" width="36" height="36" alt="">Tick Rest</a>`;

function header(language, t) {
  return `<a class="skip-link" href="#main">${t.skip}</a>
    <header class="header">
      <nav class="shell" aria-label="${language === 'en' ? 'Main navigation' : '主导航'}">
        ${brand}
        <div class="nav-links">
          <a href="#experience">${t.nav[0]}</a>
          <a href="#features">${t.nav[1]}</a>
          <a href="#gallery">${t.nav[2]}</a>
          <a data-demo href="${languagePath(language)}demo/" target="_blank" rel="noopener">${t.demo}</a>
        </div>
        <div class="nav-actions">
          ${external(repo, 'GitHub')}
          ${languagePickerMarkup(language, t.lang)}
          <a class="button quick-install" href="#download">${t.nav[3]}</a>
        </div>
      </nav>
    </header>`;
}

const backgrounds = ['fullscreen-wallpaper', 'fullscreen-gradient', 'fullscreen-solid-color'];
const windows = ['reminder-card-normal', 'reminder-card-small', 'reminder-card-mini'];

export function previewSpec(t, { mode, background, size }) {
  const label = mode ? t.sizes[size] : t.backgrounds[background];
  return {
    name: mode ? windows[size] : backgrounds[background],
    alt: `${t.modes[mode]} — ${label}`,
    className: mode ? `window-screenshot size-${size}` : 'fullscreen-screenshot',
    sizes: mode ? `(max-width: 665px) 64vw, ${[420, 340, 280][size]}px` : heroSizes,
  };
}

function previewGroup(t, state, mode) {
  const current = mode ? state.size : state.background;
  const options = mode ? t.sizes : t.backgrounds;
  const active = state.mode === mode;
  return `<div class="preview-group" role="group" aria-label="${t.modes[mode]}" data-group="${mode}">
    <button data-mode="${mode}" aria-pressed="${active}" aria-controls="preview-stage">${t.modes[mode]}</button>
    ${options.map((label, i) => `<button data-preview="${i}" aria-pressed="${active && current === i}" aria-controls="preview-stage">
      <i class="${mode ? 'window-shape' : 'swatch'} option-${i}" aria-hidden="true"></i>${label}
    </button>`).join('')}
  </div>`;
}

function hero(language, t, state) {
  const { name, alt, className, sizes } = previewSpec(t, state);
  return `<section id="hero" class="hero shell">
    <div class="hero-copy">
      <h1>${t.hero}</h1>
      <p>${t.intro}</p>
      <div id="pause" class="hero-actions">
        <a class="button" href="#download">${t.install} ${icon('down')}</a>
        <a id="try-demo" data-demo href="${languagePath(language)}demo/" target="_blank" rel="noopener">${icon('play')} ${t.demo}</a>
      </div>
    </div>
    <div id="experience" role="region" aria-label="${t.nav[0]}">
      <div id="preview-stage" aria-live="polite" aria-atomic="true">${img(name, alt, className, true, { sizes })}</div>
      <div id="preview-options">${previewGroup(t, state, 0)}${previewGroup(t, state, 1)}</div>
      <p id="preview-status" role="status"></p>
    </div>
    <div class="ribbon">
      <a href="#native">${t.ribbon[0]} ${icon('down')}</a>
      ${t.ribbon.slice(1).map(item => `<span>${item}</span>`).join('')}
    </div>
  </section>`;
}

function features(t, preset) {
  const galleryLink = (index, tab) => `<a class="gallery-link" href="#gallery" data-gallery-link="${tab}">${t.galleryLinks[index]} ${icon('down')}</a>`;
  const number = n => `<span class="chapter" aria-hidden="true">0${n}</span>`;
  return `<section id="features" class="shell" aria-label="${t.detailsTitle}">
    <article id="rhythm" class="feature reveal">
      <div class="feature-copy">
        ${number(1)}<h2>${t.rhythmTitle}</h2><p>${t.rhythmText}</p>
        <div class="segmented preset-buttons" role="group" aria-label="${t.rhythmTitle}">
          ${t.presets.map((p,i) => `<button data-preset="${i}" aria-pressed="${i===preset}" aria-controls="dial">${p}</button>`).join('')}
        </div>
        <button id="start-pause" aria-haspopup="dialog">${icon('play')} ${t.pauseButton}</button>
        ${galleryLink(0, 0)}
      </div>
      <div id="dial" aria-live="polite" aria-atomic="true">
        <div class="timer" style="--minutes:${minutes[preset]}">
          <div class="timer-hand"></div>
          <span id="preset-time">${minutes[preset]}</span><small>${t.minuteUnit}</small>
        </div>
        <p id="preset-detail">${t.presetDetails[preset]}</p>
      </div>
    </article>
    <article id="focus" class="feature reveal">
      <div class="feature-copy">
        ${number(2)}<h2>${t.menuTitle}</h2><p>${t.menuText}</p><p>${t.adaptText}</p>
        ${galleryLink(1, 1)}
      </div>
      ${img('menu-items', t.menuAlt, 'menu-image')}
    </article>
    <article id="statistics" class="feature reveal">
      <div class="feature-copy">
        ${number(3)}<h2>${t.statsTitle}</h2><p>${t.statsText}</p>
        ${galleryLink(2, 3)}
      </div>
      <div class="stats-image">${img('8_light', t.statsAlt, '', false, {sizes: '(max-width: 740px) 78vw, 490px'})}</div>
    </article>
  </section>`;
}

// Compressed macOS release archives, in bytes. Keep this snapshot independent of the latest download link.
const macRelease = {
  version: '1.0.2',
  archives: { 'Apple Silicon': 2855802, Intel: 2929880, Universal: 4942274 },
};

function nativeSection(t) {
  const megabyte = 1_000_000;
  const upperBound = Math.floor(Math.max(...Object.values(macRelease.archives)) / megabyte) + 1;
  const figures = [`&lt; ${upperBound}<small> MB</small>`, '100<small>%</small>', '0'];
  const sizes = Object.entries(macRelease.archives).map(([name, bytes]) =>
    `<span>${name} <data value="${bytes}">${(bytes / megabyte).toFixed(2)} MB</data></span>`
  );
  return `<section id="native" class="shell reveal" aria-labelledby="native-title">
    <div class="native-divider" aria-hidden="true">${icon('leaf')}</div>
    <h2 id="native-title">${t.nativeTitle}</h2>
    <p class="native-intro">${t.nativeIntro}</p>
    <div class="native-facts">
      ${t.nativeFacts.map(([label, description], i) => `<div class="native-fact">
        <h3><span>${figures[i]}</span>${label}</h3>
        <p>${description}</p>
      </div>`).join('')}
    </div>
    <p class="size-note"><span>v${macRelease.version} ${t.sizeNote}</span>${sizes.join('')}</p>
  </section>`;
}

function download(t, help) {
  return `<section id="download" class="shell">
    <div class="download-title reveal">
      <img src="/images/app-icon.png" width="72" height="72" alt="">
      <h2>${t.getTitle}</h2>
      <p>${t.requirements}</p>
    </div>
    <div class="install reveal">
      <h3>${t.brewLabel} <span>${t.recommended}</span></h3>
      <ol>${t.installSteps.map(step => `<li>${step}</li>`).join('')}</ol>
      <div class="command-row">
        <code id="brew-command">${command}</code>
        <button class="button" id="copy-command">${icon('copy')}${t.copy}</button>
      </div>
      <p id="copy-status" role="status"></p>
      <div class="download-links">
        <span>${t.brewHelp} ${external('https://brew.sh/', t.brewHelpLink)}</span>
        ${external(release, t.manual)}
      </div>
    </div>
    <aside class="signing-note" aria-labelledby="signing-title">
      <h3 id="signing-title">${t.signingTitle}</h3>
      <p>${t.signingNote}</p><p>${t.signingHelp} ${help}</p>
    </aside>
    <p class="windows-note">${t.windowsText}</p>
  </section>`;
}

function faq(t, faqOpen, help) {
  return `<section id="faq" class="faq-section shell">
    <h2>${t.faqTitle}</h2>
    <div class="faq-list">
      ${t.faqs.map(([q,a], i) => `<details id="faq-${i}" ${faqOpen.includes(i) ? 'open' : ''}>
        <summary>${q}<span aria-hidden="true">+</span></summary>
        <div><p>${a}</p>${i === 2 ? help : ''}</div>
      </details>`).join('')}
    </div>
  </section>`;
}

function footer(t) {
  return `<footer><div class="shell">
    <div class="footer-brand">${brand}<p>${t.footer}</p></div>
    <div class="footer-links">
      ${external(repo, t.source)}${external(`${repo}/releases`, t.releases)}
      ${external(`${repo}/blob/master/LICENSE`, 'AGPLv3')}
    </div>
    <small>© ${new Date().getFullYear()} Tick Rest</small>
  </div></footer>`;
}

function pauseDialog(t) {
  return `<dialog id="pause-dialog" aria-labelledby="pause-title" aria-describedby="pause-description">
    <button id="close-pause" autofocus>${t.close} ${icon('close')}</button>
    <div class="breathing-circle">${icon('leaf')}</div>
    <h2 id="pause-title">${t.breathe}</h2>
    <p id="pause-description">${t.breatheSub}</p>
    <span id="pause-count" role="timer">00:20</span>
    <p id="pause-announcement" class="sr-only" role="status"></p>
  </dialog>`;
}

export function renderPage(language, { mode = 0, background = 0, size = 0, preset = 0, faqOpen = [] } = {}) {
  const t = content[language];
  const help = external(`https://support.apple.com/${language === 'en' ? 'en-us' : 'zh-cn'}/102445`, t.appleGuide);
  return `${header(language, t)}
    <main id="main" tabindex="-1">
      ${hero(language, t, {mode, background, size})}
      ${features(t, preset)}
      ${nativeSection(t)}
      ${galleryMarkup(language)}
      ${download(t, help)}
      ${faq(t, faqOpen, help)}
    </main>
    ${footer(t)}
    ${galleryDialogMarkup(language)}
    ${pauseDialog(t)}`;
}
