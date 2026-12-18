import { draggable } from './shell.js';

// A companion window is opened explicitly on each display. This keeps the main
// scheduler in one tab and respects popup and fullscreen user-activation rules.
const keyFor = screen => [screen.left, screen.top, screen.width, screen.height].join(',');
export const availableDisplays = () => typeof globalThis.getScreenDetails === 'function';

export class Displays {
  constructor(change, onAction, preferences) {
    this.change = change;
    this.onAction = onAction;
    this.windows = new Map();
    this.scope = ['current','all','selected'].includes(preferences?.scope) ? preferences.scope : 'current';
    this.selected = typeof preferences?.selected === 'string' && /^-?\d+,-?\d+,\d+,\d+$/.test(preferences.selected) ? preferences.selected : '';
    this.details = null;
  }

  get connected() {
    if (!this.details) return [];
    const current = this.current;
    return [...this.details.screens].map(screen => {
      const key = keyFor(screen);
      const popup = this.windows.get(key)?.popup;
      return { key, screen, current:key === current, companion:Boolean(popup && !popup.closed) };
    });
  }

  get current() {
    return this.details && keyFor(this.details.currentScreen);
  }

  get targets() {
    const connected = this.connected;
    if (this.scope === 'all') return connected.filter(item => item.companion && !item.current);
    if (this.scope === 'selected') return connected.filter(item => item.key === this.selected && item.companion && !item.current);
    return [];
  }

  get includeMain() {
    return this.scope !== 'selected' || this.targets.length === 0;
  }

  async connect() {
    if (this.details) return;
    this.details = await window.getScreenDetails();
    const refresh = () => {
      const keys = new Set(this.connected.map(item => item.key));
      for (const [key, entry] of this.windows) {
        if (!keys.has(key)) {
          entry.popup.close();
          this.windows.delete(key);
        }
      }
      this.change();
    };
    this.details.addEventListener('screenschange',refresh);
    this.details.addEventListener('currentscreenchange',refresh);
    if (!this.connected.some(item => item.key === this.selected)) this.selected = this.current;
    this.change();
  }

  setScope(scope) {
    if (['current','all','selected'].includes(scope)) this.scope = scope;
    if (!this.selected) this.selected = this.current;
    this.change();
  }

  select(key) {
    if (this.connected.some(item => item.key === key)) this.selected = key;
    this.change();
  }

  open(index, t) {
    const item = this.connected[index];
    if (!item || item.current) return false;
    const existing = this.windows.get(item.key);
    if (existing && !existing.popup.closed) {
      existing.popup.focus();
      return true;
    }
    const screen = item.screen;
    const [left, top, width, height] = [screen.availLeft,screen.availTop,screen.availWidth,screen.availHeight];
    const popup = window.open('','_blank',`popup,left=${left},top=${top},width=${width},height=${height}`);
    if (!popup) return false;
    try {
      popup.moveTo(left,top);
      popup.resizeTo(width,height);
    } catch { /* Popup dimensions can be clamped by the browser. */ }
    const doc = popup.document;
    doc.title = 'Tick Rest';
    doc.head.innerHTML = '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
    for (const style of document.head.querySelectorAll('link[rel=stylesheet], style[data-vite-dev-id]')) {
      const clone = style.cloneNode(true);
      if (style.href) clone.href = style.href;
      doc.head.append(clone);
    }
    doc.body.innerHTML = `<main id="desktop" class="projection">
      <div class="bar"><span>Tick Rest</span><button type="button" data-projection="fullscreen"></button></div>
      <p class="projection-idle"></p><div id="screen" hidden></div><div id="identify" role="status" hidden></div>
    </main>`;
    doc.body.addEventListener('click', event => {
      const clicked = event.target.closest('button');
      if (!clicked) return;
      if (clicked.dataset.projection === 'fullscreen') {
        if (doc.fullscreenElement) doc.exitFullscreen().catch(()=>{});
        else doc.getElementById('desktop').requestFullscreen?.().catch(()=>{});
      }
      const act = clicked.dataset.act;
      if (act === 'collapse') {
        const folded = doc.getElementById('card').classList.toggle('folded');
        clicked.setAttribute('aria-expanded',String(!folded));
      } else if (act) this.onAction(act);
    });
    doc.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || doc.fullscreenElement) return;
      const screen = doc.getElementById('screen');
      if (!screen.hidden) this.onAction(screen.querySelector('[data-act=now]') ? 'skip' : 'end');
    });
    const entry = { popup, view:null, translate:null };
    this.windows.set(item.key,entry);
    try {
      popup.addEventListener('pagehide',() => {
        if (this.windows.get(item.key) === entry) {
          this.windows.delete(item.key);
          this.change();
        }
      });
    } catch {}
    this.change();
    this.identify(index,t);
    return true;
  }

  identify(index,t) {
    const item = this.connected[index];
    const entry = item && this.windows.get(item.key);
    if (!entry || entry.popup.closed) return;
    const marker = entry.popup.document.getElementById('identify');
    marker.textContent = (item.screen.label || t('Display','显示器')) + ' · ' + item.screen.width + ' × ' + item.screen.height;
    marker.hidden = false;
    setTimeout(()=>{ marker.hidden = true; },2500);
  }

  render(source, active, remaining, t, locale) {
    const targets = new Set(this.targets.map(item => item.key));
    for (const [key,entry] of this.windows) {
      if (entry.popup.closed) {
        this.windows.delete(key);
        continue;
      }
      const doc = entry.popup.document;
      const target = doc.getElementById('screen');
      if (!target) continue;
      if (entry.translate !== t) {
        entry.translate = t;
        doc.documentElement.lang = locale;
        doc.querySelector('[data-projection=fullscreen]').textContent = t('Toggle full screen','切换全屏');
        doc.querySelector('.projection-idle').textContent = t('Waiting for reminders from the main window.','等待主窗口的休息提醒。');
      }
      doc.documentElement.style.colorScheme = document.documentElement.style.colorScheme;
      const projected = active && targets.has(key);
      const desktop = doc.getElementById('desktop');
      const style = source.parentElement.getAttribute('style');
      if (style !== desktop.getAttribute('style')) desktop.setAttribute('style',style || '');
      desktop.classList.toggle('light-overlay',source.parentElement.classList.contains('light-overlay'));
      target.hidden = !projected;
      doc.querySelector('.projection-idle').hidden = projected;
      if (!projected) { entry.view = null; continue; }
      const card = source.querySelector('#card');
      const signature = [card.querySelector('#kind').textContent,card.querySelector('#idea').textContent,
        card.querySelector('small').textContent,card.querySelector('#round-note').textContent,card.querySelector('#actions').innerHTML,source.className].join('/');
      if (entry.view !== signature) {
        entry.view = signature;
        target.className = source.className;
        target.innerHTML = source.innerHTML;
        const cloned = target.querySelector('#card');
        cloned.style.translate = '';
        draggable(cloned,target);
        cloned.classList.remove('folded');
        cloned.querySelector('[data-act=collapse]').setAttribute('aria-expanded','true');
      }
      const clock = target.querySelector('[data-time]');
      if (clock.textContent !== remaining) clock.textContent = remaining;
    }
  }

  close() {
    const windows = [...this.windows.values()];
    this.windows.clear();
    for (const entry of windows) entry.popup.close();
  }
}
