import { icon } from './ui.js';

export function shell({t, home, alternate, alternateLabel, install, tabs}) {
  const tool = (action, name, text) => `<button data-act="${action}" title="${text}" aria-label="${text}">${icon(name)}</button>`;
  return `<header>
    <a href="${home}" class="brand"><img width="34" height="34" src="/images/app-icon.png" alt="">Tick Rest</a>
    <h1>${t('Online demo','在线体验')}</h1>
    <a class="home" href="${home}">${t('Back to site','返回官网')}</a>
    <a class="language" href="${alternate}">${alternateLabel}</a>${install}
  </header>
  <main id="desktop">
    <div class="bar">
      <button data-act="restore">${icon('leaf')} Tick Rest</button>
      <button id="status" data-act="menu" aria-expanded="false" aria-controls="menu"><i></i><span data-time></span><span id="status-fallback" hidden></span></button>
      <span class="wifi">${icon('wifi')}</span><span id="clock"></span>
      ${tool('fullscreen','expand',t('Toggle full screen','切换全屏'))}
    </div>
    <div id="menu" hidden></div>
    <div id="workspace">
      <section id="window">
        <aside>
          <div class="lights" data-drag>
            ${tool('hide','close',t('Close settings','关闭设置'))}
            <button data-act="hide" aria-label="${t('Minimize','最小化')}">−</button>
            <button data-act="zoom" aria-label="${t('Zoom','缩放')}">+</button>
          </div>
          <nav>${Object.entries(tabs).map(([k,title])=>`<button data-tab="${k}">${icon(k)}${title}</button>`).join('')}</nav>
          <select aria-label="${t('Settings','设置')}" id="mobile-tabs">${Object.entries(tabs).map(([k,title])=>`<option value="${k}">${title}</option>`).join('')}</select>
        </aside>
        <div class="pane">
          <div class="title" data-drag><h2></h2><span id="phase"></span><b data-time></b></div>
          <div class="scroll">
            <div id="intro"><img src="/images/app-icon.png" alt="" width="44" height="44">
            <div><b>${t('Welcome to Tick Rest','欢迎使用 Tick Rest')}</b><p>${t('Choose a plan and reminder style, or start a quick demo.','选择方案和提醒方式，也可直接开始快速体验。')}</p></div>
            <div class="welcome-links"><button class="link" data-act="welcome">${t('Set up','设置向导')}</button><button class="link" data-act="dismiss">${t('Skip','跳过')}</button></div></div>
            <div id="settings"></div>
          </div>
          <div id="error" role="alert" hidden></div>
        </div>
      </section>
      <button id="restore" data-act="restore" hidden><img src="/images/app-icon.png" width="72" height="72" alt="">${t('Open settings','打开设置')}</button>
    </div>
    <div id="dock">
      <div class="controls">
        <div class="mode"><button data-act="quick">${t('Quick demo','快速体验')}</button><button data-act="real">${t('Real time','正常计时')}</button></div>
        <button data-act="now">${icon('leaf')}${t('Break now','立即休息')}</button>
        <button id="run" data-act="run" class="primary"></button>
      </div>
      <div id="hint"></div>
    </div>
    <div id="notice" role="status" hidden></div>
    <div id="screen" hidden><button id="preview-shell" data-act="closePreview" hidden>${t('Close preview','关闭预览')}</button>
      <section id="card" aria-labelledby="kind">
        <div class="card-title" data-drag>${icon('leaf')}<b id="kind"></b>
        ${tool('collapse','collapse',t('Collapse or expand','折叠或展开'))}</div>
        <div role="timer" data-time></div>
        <p id="round-note" hidden></p>
        <small>${t('Break time remaining','休息剩余时间')}</small>
        <p id="idea"></p>
        <details id="mini-idea"><summary>${t('Rest idea','休息建议')}</summary><p></p></details>
        <div id="actions"></div>
      </section>
    </div>
    <div id="identify" role="status" hidden></div>
    <dialog id="setup-dialog" aria-labelledby="setup-title"></dialog>
    <dialog id="clear-dialog" aria-labelledby="clear-title"></dialog>
    <dialog id="result-dialog" aria-labelledby="result"><div class="success">${icon('check')}</div>
      <h2 id="result">${t('Welcome back.','休息完成。')}</h2>
      <p>${t('Install Tick Rest for reminders across all your Mac apps.','安装 Tick Rest，在使用其他应用时也能收到提醒。')}</p>
      ${install}<button data-act="again">${t('Try again','再次体验')}</button>
      ${tool('dismissResult','close',t('Close','关闭'))}
    </dialog>
  </main>`;
}

// Transform relative to the natural layout, including the nine reminder anchors.
export function draggable(box, bounds) {
  let x = 0, y = 0;
  const move = (dx, dy) => {
    const r = box.getBoundingClientRect(), b = bounds.getBoundingClientRect();
    x += Math.max(b.left - r.left, Math.min(dx, b.right - r.right));
    y += Math.max(b.top - r.top, Math.min(dy, b.bottom - r.bottom));
    box.style.translate = x + 'px ' + y + 'px';
  };
  box.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.target.closest('[data-drag]') || event.target.closest('button') ||
      box.matches('.zoom, #screen:not(.gentle) #card') || (box.id === 'window' && innerWidth <= 700)) return;
    let last = event;
    box.setPointerCapture(event.pointerId);
    box.onpointermove = e => {
      move(e.clientX - last.clientX, e.clientY - last.clientY);
      last = e;
    };
    box.onlostpointercapture = () => { box.onpointermove = null; };
  });
  const reset = () => { box.style.translate = ''; x = y = 0; };
  return reset;
}

let audio;
export function unlockSound() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}
export function chime(tone) {
  if (!audio) return;
  if (audio.state !== 'running') {
    audio.resume().then(() => playChime(tone)).catch(() => {});
  } else playChime(tone);
}
function playChime(tone) {
  const notes = { glass:[1047,1568], ping:[1480], pop:[784,523], tink:[1976,2349], purr:[294,440], hero:[659,988,1318] };
  notes[tone].forEach((frequency,i) => {
    const oscillator = audio.createOscillator(), volume = audio.createGain();
    const start = audio.currentTime + 0.085 * i;
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.075, start + 0.018);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 1.25);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 1.3);
  });
}
