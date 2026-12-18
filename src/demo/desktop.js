import { icon } from './ui.js';

const glyph = (body, box = '0 0 48 48') => `<svg aria-hidden="true" viewBox="${box}">${body}</svg>`;
const apple = glyph('<path fill="currentColor" d="M17.1 12.6c0-2 1.1-3.1 2.5-4-1-1.6-2.5-2.4-4.4-2.6-1.9-.2-3.5 1-4.5 1-1 0-2.5-1-4-1C3.5 6 1 8.6 1 12.5c0 3.3 2.9 9.5 5.2 9.5 1.1 0 2.2-.8 3.8-.8 1.7 0 2.7.8 3.9.8 2.2 0 4.5-4.1 5.2-6.1a4 4 0 0 1-2-3.3ZM14 4.5C15 3.4 15.6 2 15.5 1c-1.4 0-3 .9-4 2-1 1-1.7 2.4-1.5 3.5 1.5.1 3-.8 4-2Z"/>','0 0 22 23');

const dockArt = {
  finder: glyph(`<defs><linearGradient id="finder-blue" x2="0" y2="1"><stop stop-color="#55ccff"/><stop offset="1" stop-color="#126cf0"/></linearGradient></defs>
    <path fill="url(#finder-blue)" d="M0 0h27c-4 5-7 14-7 23h6c-1 7 0 17 4 25H0Z"/>
    <path fill="none" stroke="#122344" stroke-width="1.9" stroke-linecap="round" d="M12 13v5m23-5v5M9 29c7 8 22 8 30-1"/>`),
  safari: glyph(`<defs><linearGradient id="compass-blue" x2="0" y2="1"><stop stop-color="#4de6ff"/><stop offset="1" stop-color="#0757ef"/></linearGradient></defs>
    <circle cx="24" cy="24" r="20" fill="url(#compass-blue)"/>
    <circle cx="24" cy="24" r="17" fill="none" stroke="#fffd" stroke-width="3" stroke-dasharray=".7 2.64"/>
    <path fill="#ff493c" d="M39 9 21 21l6 6Z"/><path fill="#fff" d="M9 39l12-18 6 6Z"/><path fill="#1113" d="M9 39 39 9 27 27Z"/>`),
  settings: glyph(`<circle cx="24" cy="24" r="20" fill="#353942" stroke="#f6f7f9"/>
    <circle cx="24" cy="24" r="17" fill="none" stroke="#adb0b8" stroke-dasharray="1.4 1.57" stroke-width="3.6"/>
    <circle cx="24" cy="24" r="14" fill="none" stroke="#15191d" stroke-width="3"/>
    <g stroke="#c7c9cd" fill="none" stroke-width="3.4"><circle cx="24" cy="24" r="11"/>
    <path d="M24 13v11l10 5m-10-5-10 5"/><circle cx="24" cy="24" r="4" fill="#343841"/></g>
    <circle cx="24" cy="24" r="13" stroke="#fff" fill="none" stroke-width=".6"/>`),
  messages: glyph('<path fill="white" d="M40 23c0 8-7 14-16 14l-7-1-7 4 2-8c-3-3-4-6-4-9 0-8 7-14 16-14s16 6 16 14Z"/>'),
  photos: glyph('<g opacity=".82"><ellipse fill="#f8c332" cx="24" cy="15" rx="7" ry="12"/><ellipse fill="#ff6850" cx="24" cy="15" rx="7" ry="12" transform="rotate(45 24 24)"/><ellipse fill="#ec4b8c" cx="24" cy="15" rx="7" ry="12" transform="rotate(90 24 24)"/><ellipse fill="#9865ed" cx="24" cy="15" rx="7" ry="12" transform="rotate(135 24 24)"/><ellipse fill="#54a5f2" cx="24" cy="15" rx="7" ry="12" transform="rotate(180 24 24)"/><ellipse fill="#3ec3cc" cx="24" cy="15" rx="7" ry="12" transform="rotate(225 24 24)"/><ellipse fill="#53c369" cx="24" cy="15" rx="7" ry="12" transform="rotate(270 24 24)"/><ellipse fill="#a6cb42" cx="24" cy="15" rx="7" ry="12" transform="rotate(315 24 24)"/></g><circle cx="24" cy="24" r="4" fill="white"/>'),
  trash: glyph(`<defs><linearGradient id="bin-silver"><stop stop-color="#a1adba"/><stop offset=".35" stop-color="#f8fcff"/><stop offset="1" stop-color="#a6b0bd"/></linearGradient></defs>
    <path fill="url(#bin-silver)" stroke="#f0f7ff" d="M8 7h32l-4 35q-12 4-24 0Z"/>
    <ellipse fill="#919aa7" stroke="#f7fcff" stroke-width="2" cx="24" cy="7" rx="16" ry="4"/>
    <path stroke="#808b9d" stroke-width="1.6" opacity=".65" d="m13 14 2 25m3-24 1 25m5-25v25m6-25-1 25m6-26-2 25"/>`),
  downloads: glyph(`<defs><linearGradient id="folder-blue" x2="0" y2="1"><stop stop-color="#80dcff"/><stop offset="1" stop-color="#168dea"/></linearGradient></defs>
    <path fill="#3990d1" d="M2 12q0-3 3-3h14l4 4h20q3 0 3 3v23H2Z"/><rect x="4" y="15" width="40" height="14" rx="2" fill="white"/>
    <rect x="2" y="17" width="44" height="25" rx="3" fill="url(#folder-blue)"/>
    <path fill="none" stroke="#07539c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M24 22v13m-5-5 5 5 5-5"/>`),
};
const dockItem = (key, label, art, action = '', attrs = '') => {
  const visual = `<span class="dock-art dock-${key}">${art}</span><span class="dock-tooltip" aria-hidden="true">${label}</span>`;
  return action ? `<button type="button" class="dock-item" data-act="${action}" aria-label="${label}" ${attrs}>${visual}</button>` :
    `<span class="dock-item" aria-hidden="true" ${attrs}>${visual}</span>`;
};

// Measure both ends after layout so a dragged or zoomed window lands on its Dock tile.
export function syncDesktopWindow(win, thumbnail, state) {
  const minimize = state === 'minimized', visible = state === 'open';
  const restoring = visible && !thumbnail.hidden;
  const shrinking = minimize && thumbnail.hidden && !win.hidden;
  thumbnail.hidden = !minimize;
  win.inert = !visible;
  if (!restoring && !shrinking || matchMedia('(prefers-reduced-motion: reduce)').matches || !win.animate) {
    win.hidden = !visible;
    return;
  }
  thumbnail.hidden = false;
  win.hidden = false;
  const tile = thumbnail.getBoundingClientRect(), box = win.getBoundingClientRect();
  thumbnail.hidden = !minimize;
  const dx = tile.x + tile.width/2 - box.x - box.width/2;
  const dy = tile.y + tile.height/2 - box.y - box.height/2;
  const toTile = { transform:`translate(${dx}px,${dy}px) scale(${tile.width/box.width})`, opacity:0.15 };
  const normal = { transform:'none', opacity:1 };
  const motion = win.animate(restoring ? [toTile,normal] : [normal,toTile],{
    duration:245, easing:restoring ? 'ease-out' : 'ease-in',
  });
  motion.onfinish = () => { win.hidden = win.inert; };
}

export function desktopChrome({ t }) {
  const bar = `<header class="bar mac-menubar">
    <div class="menubar-left">
      <span class="apple-mark" aria-hidden="true">${apple}</span>
      <span class="active-app" id="foreground-app"></span>
      <span class="desktop-menu-label" aria-hidden="true">${t('File','文件')}</span>
      <span class="desktop-menu-label" aria-hidden="true">${t('Edit','编辑')}</span>
      <span class="desktop-menu-label" aria-hidden="true">${t('View','显示')}</span>
      <span class="desktop-menu-label" aria-hidden="true">${t('Window','窗口')}</span>
      <span class="desktop-menu-label" aria-hidden="true">${t('Help','帮助')}</span>
    </div>
    <div class="menubar-right">
      <span class="menubar-system bluetooth" aria-hidden="true">${icon('bluetooth')}</span>
      <span class="menubar-system wifi" aria-hidden="true">${icon('wifi')}</span>
      <button id="status" class="status-item" data-act="menu" aria-haspopup="menu" aria-expanded="false" aria-controls="menu" aria-label="Tick Rest">
        <span id="status-symbol"></span><i hidden></i><span id="status-caption"></span>
      </button>
      <span class="menubar-system brightness" aria-hidden="true">${icon('sun')}</span>
      <span class="menubar-system charge" aria-hidden="true">100%</span>
      <span class="menubar-system battery" aria-hidden="true">${icon('battery')}</span>
      <button class="control-center" data-act="fullscreen" aria-label="${t('Toggle full screen','切换全屏')}" title="${t('Toggle full screen','切换全屏')}">${icon('control')}</button>
      <time class="menubar-system" id="system-date"></time>
    </div>
  </header>`;
  const dock = `<div id="dock" role="group" aria-label="${t('Dock','程序坞')}">
    <div class="dock-surface">
      ${dockItem('finder','Finder',dockArt.finder,'desktopFinder')}
      ${dockItem('safari','Safari',dockArt.safari)}
      ${dockItem('messages',t('Messages','信息'),dockArt.messages)}
      ${dockItem('photos',t('Photos','照片'),dockArt.photos)}
      ${dockItem('calendar',t('Calendar','日历'),'<span id="dock-month"></span><b id="dock-day"></b>')}
      ${dockItem('settings',t('Settings','设置'),dockArt.settings,'restore','id="dock-settings"')}
      <span class="dock-divider" aria-hidden="true"></span>
      ${dockItem('downloads',t('Downloads','下载'),dockArt.downloads)}
      ${dockItem('thumbnail',t('Restore settings window','还原设置窗口'),'<span class="thumbnail-chrome"></span><span class="thumbnail-body"></span>','restore','id="dock-minimized" hidden')}
      ${dockItem('trash',t('Trash','废纸篓'),dockArt.trash)}
    </div>
  </div>`;
  return { bar, dock };
}
