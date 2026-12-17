import './style.css';
import { content } from './copy.js';
import { renderPage, previewSpec, command, minutes } from './page.js';
import { setResponsiveImage } from './images.js';
import { bindLanguagePicker } from './language-picker.js';
import { bindGallery } from './gallery.js';
import { bindPause } from './pause.js';
import { languageFromPath, languagePath, updateMetadata } from './seo.js';

let language = languageFromPath(location.pathname);
const state = { mode: 0, background: 0, size: 0, preset: 0 };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let observer;
let stopPause;
let copyTimer;

function readingPosition() {
  const anchors = [...document.querySelectorAll('main section[id], #experience, .feature, .faq-list details')];
  const distance = el => Math.abs(el.getBoundingClientRect().top - 90);
  const anchor = anchors.reduce((best, el) => distance(el) < distance(best) ? el : best);
  return { id: anchor.id, top: anchor.getBoundingClientRect().top };
}

function switchLanguage(next, { keyboard = false, push = false } = {}) {
  const position = readingPosition();
  language = next;
  if (push) history.pushState(null, '', languagePath(language) + location.search + location.hash);
  clearTimeout(copyTimer);
  stopPause();
  document.body.classList.remove('dialog-open');
  const faqOpen = [...document.querySelectorAll('.faq-list details')].flatMap((el, i) => el.open ? [i] : []);
  document.querySelector('#app').innerHTML = renderPage(language, { ...state, faqOpen });
  updateMetadata(language);
  const anchor = document.getElementById(position.id);
  window.scrollBy({ top: anchor.getBoundingClientRect().top - position.top, behavior: 'instant' });
  bindPage();
  document.querySelector('.language-picker').dataset.keyboard = String(keyboard);
  document.querySelector('#language').focus({ preventScroll: true });
}

function observeReveals() {
  observer?.disconnect();
  const items = document.querySelectorAll('.reveal');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.remove('pending'));
    return;
  }
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('pending');
      observer.unobserve(entry.target);
    }
  });
  for (const el of items) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('pending');
    observer.observe(el);
  }
}

function updateDemoLinks() {
  const params = new URLSearchParams();
  if (state.previewSelected) {
    params.set('style', state.mode ? 'gentle' : 'overlay');
    params.set('background', ['wallpaper', 'gradient', 'solid'][state.background]);
    params.set('size', ['normal', 'small', 'mini'][state.size]);
  }
  if (state.presetSelected) params.set('plan', ['eye202020', 'fiftyTen', 'pomodoro'][state.preset]);
  for (const link of document.querySelectorAll('[data-demo]')) link.search = params.toString();
}

function bindPreview(t) {
  const stage = document.querySelector('#preview-stage');
  const options = document.querySelector('#preview-options');
  const status = document.querySelector('#preview-status');
  let revision = 0;
  let displayed = { mode: state.mode, size: state.size, background: state.background };
  function markSelection() {
    const selected = state.mode ? state.size : state.background;
    for (const group of options.children) {
      const active = Number(group.dataset.group) === state.mode;
      group.querySelector('[data-mode]').setAttribute('aria-pressed', active);
      group.querySelectorAll('[data-preview]').forEach(el => {
        el.setAttribute('aria-pressed', active && Number(el.dataset.preview) === selected);
      });
    }
  }

  options.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const request = ++revision;
    state.mode = Number(button.closest('[data-group]').dataset.group);
    const key = state.mode ? 'size' : 'background';
    if (button.hasAttribute('data-preview')) state[key] = Number(button.dataset.preview);
    state.previewSelected = true;
    updateDemoLinks();
    markSelection();

    // Keep the current frame visible until the latest selection has decoded.
    const { name, alt, className, sizes } = previewSpec(t, state);
    const next = new Image();
    next.alt = alt;
    next.className = className;
    setResponsiveImage(next, name, sizes);
    status.textContent = '';
    stage.setAttribute('aria-busy', 'true');
    try {
      await next.decode();
      if (request !== revision || !stage.isConnected) return;
    } catch {
      if (request !== revision || !stage.isConnected) return;
      Object.assign(state, displayed);
      updateDemoLinks();
      markSelection();
      status.textContent = t.previewError;
      return;
    } finally {
      if (request === revision) stage.setAttribute('aria-busy', 'false');
    }
    displayed = { mode: state.mode, size: state.size, background: state.background };
    const previous = stage.firstElementChild;
    stage.replaceChildren(next);
    if (!reducedMotion.matches) {
      previous.setAttribute('aria-hidden', 'true');
      stage.append(previous);
      const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      fade.onfinish = () => previous.remove();
    }
  });
}

function bindPresets(t) {
  const buttons = document.querySelectorAll('[data-preset]');
  buttons.forEach(button => button.addEventListener('click', () => {
    state.preset = Number(button.dataset.preset);
    state.presetSelected = true;
    updateDemoLinks();
    buttons.forEach(el => el.setAttribute('aria-pressed', el === button));
    document.querySelector('.timer').style.setProperty('--minutes', minutes[state.preset]);
    document.querySelector('#preset-time').textContent = minutes[state.preset];
    document.querySelector('#preset-detail').textContent = t.presetDetails[state.preset];
  }));
}

function bindCopy(t) {
  const status = document.querySelector('#copy-status');
  const code = document.querySelector('#brew-command');
  document.querySelector('#copy-command').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(command);
      status.textContent = t.copied;
    } catch {
      if (!code.isConnected) return;
      status.textContent = t.copyFailed;
      window.getSelection().selectAllChildren(code);
    }
    if (!status.isConnected) return;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { status.textContent = ''; }, 3000);
  });
}

function bindPage() {
  const t = content[language];
  bindLanguagePicker((selected, keyboard) => switchLanguage(selected, { keyboard, push: true }));
  updateDemoLinks();
  bindPreview(t);
  bindPresets(t);
  bindCopy(t);
  bindGallery(language);
  stopPause = bindPause(t);
  document.documentElement.classList.replace('no-js', 'js');
  observeReveals();
}

function updateHeader() {
  document.documentElement.classList.toggle('scrolled', scrollY > 10);
  document.documentElement.classList.toggle('past-intro', scrollY > 350);
}

window.addEventListener('popstate', () => {
  const next = languageFromPath(location.pathname);
  if (next !== language) switchLanguage(next);
});
window.addEventListener('scroll', updateHeader, { passive: true });
reducedMotion.addEventListener('change', observeReveals);
if (!document.querySelector('#app main')) document.querySelector('#app').innerHTML = renderPage(language);
document.querySelector('#hero').classList.add('intro');
bindPage();
updateHeader();
