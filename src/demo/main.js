import './style.css';
import { languageFromPath, metaMarkup } from '../seo.js';
import { Engine } from './core/engine.js';
import { inSchedule, read, routine, settingsFrom, validRoutine, write } from './core/settings.js';
import { createUI, icon, time } from './ui.js';
import { chime, draggable, shell, unlockSound } from './shell.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
let language = languageFromPath(location.pathname);
const s = settingsFrom(read('settings'), location.search);
if (!validRoutine(s)) s.plan = 'tickrest';
let ui, t, tabs, duration, desktop, menu, screen, dialog, resetWindow, resetCard;
let activePlan = s.plan, pendingPlan;
let tab = 'plan', sample = false, last = Date.now(), activity = last, lastView = '';
let showResult = false, shownOnce = false, previousFocus;
const saved = read('history');
const records = Array.isArray(saved) ? saved.filter(r => Number.isFinite(r?.at) && Number.isFinite(r.seconds)).slice(-1000) : [];
const engine = new Engine(routine(s), true, (outcome, seconds, kind) => {
  records.push({ at:Date.now(), outcome, seconds, kind, quick:engine.quick });
  if (records.length > 1000) records.shift();
  write('history',records);
  if (outcome === 'completed' && (engine.quick || !shownOnce)) showResult = true;
  if (tab === 'stats') renderSettings();
});

function mount() {
  language = languageFromPath(location.pathname);
  ui = createUI(language, s);
  ({t, tabs, duration} = ui);
  $('#app').innerHTML = shell(ui);
  desktop = $('#desktop');
  menu = $('#menu');
  screen = $('#screen');
  dialog = $('dialog');
  resetWindow = draggable($('#window'), $('#workspace'));
  resetCard = draggable($('#card'), screen);
  lastView = '';
  renderSettings();
  update();
}

function changeLanguage() {
  mount();
  document.documentElement.lang = language;
  const template = document.createElement('template');
  template.innerHTML = metaMarkup(language, true);
  for (const node of template.content.children) {
    const key = ['property','name','hreflang','rel'].find(attr => node.hasAttribute(attr));
    const selector = key ? `[${key}="${node.getAttribute(key)}"]` : 'title';
    document.head.querySelector(selector)?.replaceWith(node.cloneNode(true));
  }
  $('.language').focus({preventScroll:true});
}

window.addEventListener('popstate',changeLanguage);
window.addEventListener('resize',()=>{ resetWindow(); resetCard(); });

function renderSettings() {
  document.documentElement.style.colorScheme = s.theme === 'system' ? 'light dark' : s.theme;
  desktop.style.setProperty('--solid',s.color);
  desktop.style.setProperty('--gradient',`linear-gradient(135deg,${s.from},${s.to})`);
  $('#mobile-tabs').value = tab;
  $('h2').textContent = tabs[tab];
  $$('nav button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('#intro').hidden = s.introduced || tab !== 'plan';
  $('#settings').innerHTML = ui.views[tab](records, sample);
  const link = $('.language');
  link.search = new URLSearchParams({ plan:s.plan, style:s.style, size:s.size, background:s.background });
}

function selectTab(name) {
  tab = name;
  sample = false;
  $('#error').hidden = true;
  $('#window').hidden = false;
  $('#restore').hidden = true;
  renderSettings();
  $('.scroll').scrollTop = 0;
}

function dismissIntro() {
  s.introduced = true;
  write('settings',s);
  $('#intro').hidden = true;
}

function error(message) {
  $('#error').textContent = message;
  $('#error').hidden = !message;
}

function apply(key,value) {
  const next = settingsFrom({ ...s, [key]:value });
  if (next[key] !== value || !validRoutine(next) || next.start === next.end) {
    error(tab === 'schedule' ? t('Choose at least one day and two different times.','请至少选择一天，开始和结束时间需要不同。') :
      t('Check the range. Long breaks and intervals must be at least as long as short ones. Dual timers allow up to 300 seconds per eye break.','请检查取值范围。长休息的间隔和时长不能小于短休息，双计时短休息最长 300 秒。'));
  } else {
    error('');
    Object.assign(s,next);
    const plan = routine(s);
    const changed = activePlan !== s.plan || Object.keys(plan).some(k => engine.plan[k] !== plan[k]);
    pendingPlan = changed ? plan : null;
    if (['plan','model'].includes(key)) $('.scroll').scrollTop = 0;
    if (['position','size','style'].includes(key)) resetCard();
    if (['sound','tone'].includes(key) && s.sound) { unlockSound(); chime(s.tone); }
    write('settings', s);
    if (['plan','style','size','background'].includes(key)) {
      const url = new URL(location.href);
      url.searchParams.set(key,value);
      history.replaceState(null,'',url);
    }
  }
  const input = $(`[data-key="${key}"]`);
  if (input && ['number','time'].includes(input.type)) {
    input.value = s[key];
  } else {
    const scroll = $('.scroll').scrollTop;
    renderSettings();
    $('.scroll').scrollTop = scroll;
    $(`[data-key="${key}"]`)?.focus({preventScroll:true});
  }
  update();
}

function statusText() {
  if (engine.paused) return t('Paused','已暂停');
  if (engine.blocked) return inSchedule(s,new Date()) ? t('Inactive','离席暂停') : t('Outside work hours','非工作时段');
  const label = {
    ready:t('Ready','准备就绪'), working:t('Focus','专注中'), warning:t('Break soon','即将休息'),
    deferred:t('Snoozed','已延后'), waiting:t('Waiting','等待开始'), rest:t('On break','休息中'),
  }[engine.phase];
  return engine.plan.model === 'rounds' ? label + ' · ' + (engine.round+1) + '/' + engine.plan.rounds : label;
}

function showMenu() {
  menu.innerHTML = `<small>${statusText()} · <span data-time></span></small>
    ${engine.phase !== 'rest' ? button('now',t('Start a break now','立即休息')) : ''}
    ${engine.plan.model !== 'single' && !engine.kind ? `<button data-act="long">${t('Start a long break','立即长休息')}</button>` : ''}
    <button data-act="run">${runLabel()}</button>
    ${engine.phase !== 'ready' && screen.hidden ? button('reset',t('Stop timer','停止计时')) : ''}
    <hr><button data-act="restore">${t('Settings…','设置…')}</button>
    <button data-tab="stats">${tabs.stats}</button>`;
  menu.hidden = false;
  $('#status').setAttribute('aria-expanded','true');
}

function hideMenu() {
  menu.hidden = true;
  $('#status').setAttribute('aria-expanded','false');
}

function runLabel() {
  if (engine.phase === 'ready') return engine.quick ? t('Start demo','开始体验') : t('Start timer','开始计时');
  return engine.paused ? t('Resume','继续') : t('Pause','暂停');
}
const button = (action, label) => `<button data-act="${action}">${label}</button>`;
function showCard() {
  const large = engine.kind === 'long';
  const waiting = engine.phase === 'waiting';
  const gentle = s.style === 'gentle';
  if (!gentle) $('#card').classList.remove('folded');
  if (screen.hidden) {
    previousFocus = document.activeElement;
    resetCard();
    $('#card').classList.remove('folded');
    if (s.sound) chime(s.tone);
  }
  hideMenu();
  if (dialog.open) dialog.close();
  screen.className = gentle ? `gentle ${s.position} ${s.size}` : s.background;
  screen.hidden = false;
  const title = engine.plan.model === 'rounds' ? (large ? t('Long break','长休息') : t('Short break','短休息')) :
    large ? t('Movement break','起身活动') : activePlan === 'fiftyTen' ? t('Break','休息') : t('Eye break','远眺休息');
  $('#kind').textContent = title + (engine.quick ? t(' · Demo',' · 快速体验') : '');
  $('#idea').textContent = large || activePlan === 'fiftyTen' ? t('Stand up and walk to a window or across the room.','站起来，走到窗边或房间另一端。') :
    t('Look away for a moment, out of a window or across the room.','抬起头，看看窗外或房间的另一端。');
  const later = engine.postponed < engine.plan.limit ?
    button('later',t('Remind in ' + duration(engine.delay), duration(engine.delay) + '后再提醒')) : '';
  $('#actions').innerHTML = (waiting ? button('now',t('Start break','开始休息')) :
    button('pause',engine.paused ? t('Resume','继续') : t('Pause','暂停'))) +
    button('skip',t('Skip','跳过')) + later +
    (waiting ? '' : button('end',t('End early','提前结束')));
  for (const node of [$('.bar'), $('#workspace'), $('#dock')]) node.inert = !gentle;
  if (!gentle || !document.activeElement.closest('#settings')) $('#actions button').focus({preventScroll:true});
}

function closeCard() {
  if (screen.hidden) return;
  screen.hidden = true;
  for (const node of [$('.bar'), $('#workspace'), $('#dock')]) node.inert = false;
  if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
  if (!previousFocus?.isConnected || document.activeElement === document.body) $('#run').focus({preventScroll:true});
}

function update() {
  const onBreak = ['rest','waiting'].includes(engine.phase);
  if (pendingPlan && !onBreak) {
    const running = engine.phase !== 'ready' && !engine.paused;
    activePlan = s.plan;
    engine.plan = pendingPlan;
    pendingPlan = null;
    if (running) engine.start();
    else engine.reset();
  }
  const ready = engine.phase === 'ready';
  const view = [engine.phase,engine.quick,engine.paused,engine.blocked,engine.kind,statusText(),s.style,
    s.size,s.position,s.background,!!pendingPlan].join('/');
  if (view !== lastView) {
    lastView = view;
    if (engine.phase === 'rest' || (engine.phase === 'waiting' && !engine.blocked)) showCard();
    else closeCard();
    $('#phase').textContent = statusText();
    for (const b of $$('.mode button')) b.disabled = onBreak;
    $('#dock [data-act="now"]').disabled = engine.phase === 'rest';
    $('#status').classList.toggle('active',!ready && !engine.paused && !engine.blocked);
    $('#run').innerHTML = icon(ready || engine.paused ? 'play' : 'pause') + runLabel();
    if (!menu.hidden) showMenu();
    $('[data-act="quick"]').setAttribute('aria-pressed',engine.quick);
    $('[data-act="real"]').setAttribute('aria-pressed',!engine.quick);
    $('#hint').textContent = engine.quick ?
      t('5s focus · 3s warning · 20s break','专注 5 秒 · 预告 3 秒 · 休息 20 秒') :
      t('Keep this tab open. Background reminders may be delayed.','请保持页面打开，后台标签页的提醒可能延迟。');
    if (pendingPlan) $('#hint').textContent = t('New routine starts after this break.','新方案将在本次休息结束后生效。');
    const warn = engine.phase === 'warning' && !engine.paused && !engine.blocked;
    $('#notice').hidden = !warn;
    if (warn) {
      $('#notice').innerHTML = icon('leaf') + t('Break in ','即将休息 ') + '<span data-time></span>' + button('now',t('Start now','立即开始'));
      if (s.sound) chime(s.tone);
    }
    if (showResult) {
      showResult = false;
      shownOnce = true;
      dialog.showModal();
    }
  }
  const remaining = time(engine.remaining);
  $$('[data-time]').forEach(node=>{ if (node.textContent !== remaining) node.textContent = remaining; });
  updateClock();
}

function updateClock() {
  const clock = new Date().toTimeString().slice(0,5);
  if ($('#clock').textContent !== clock) $('#clock').textContent = clock;
}

function tick() {
  const now = Date.now();
  if (engine.phase === 'ready' || engine.paused) {
    last = now;
    updateClock();
    return;
  }
  const available = inSchedule(s,new Date(now)) && (!s.idle || now - activity < s.idleMinutes * 60000);
  engine.tick((now-last)/1000, {available, manual:s.manual, warning:s.warning});
  last = now;
  update();
}
function start() {
  dismissIntro();
  engine.start();
  tick();
}

const actions = {
  menu: () => menu.hidden ? showMenu() : hideMenu(),
  hide: () => { $('#window').hidden = true; $('#restore').hidden = false; },
  restore: () => { resetWindow(); selectTab(tab); },
  zoom: () => { resetWindow(); $('#window').classList.toggle('zoom'); },
  dismiss: dismissIntro,
  quick: () => { if (!engine.quick) { engine.quick = true; engine.reset(); } },
  real: () => { if (engine.quick) { engine.quick = false; engine.reset(); } },
  run: () => engine.phase === 'ready' ? start() : actions.pause(),
  reset: () => engine.reset(),
  now: () => { dismissIntro(); engine.now(); },
  long: () => { dismissIntro(); engine.now('long'); },
  pause: () => { engine.paused = !engine.paused; },
  skip: () => engine.finish('skipped'),
  end: () => engine.finish('ended'),
  later: () => engine.postpone(),
  collapse: () => { resetCard(); $('#card').classList.toggle('folded'); },
  sample: () => { sample = !sample; renderSettings(); },
  dismissResult: () => dialog.close(),
  again: () => { dialog.close(); start(); },
  fullscreen: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await desktop.requestFullscreen();
    } catch { desktop.classList.toggle('expanded'); }
  },
};
$('#app').addEventListener('click', event => {
  const link = event.target.closest('.language');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    history.pushState(null,'',link.href);
    changeLanguage();
    return;
  }
  const button = event.target.closest('button');
  if (button?.dataset.act !== 'menu') hideMenu();
  if (!button) return;
  if (s.sound) unlockSound();
  tick();
  const { act, tab:name, day } = button.dataset;
  if (name) selectTab(name);
  if (day) apply('days',s.days.includes(day) ? s.days.replace(day,'') : s.days+day);
  if (act) actions[act]();
  update();
});
$('#app').addEventListener('change', event => {
  const field = event.target;
  if (field.id === 'mobile-tabs') selectTab(field.value);
  const key = field.dataset.key;
  if (key) apply(key,field.type === 'number' ? field.valueAsNumber : field.type === 'checkbox' ? field.checked : field.value);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || dialog.open) return;
  if (!screen.hidden) engine.finish(engine.phase === 'waiting' ? 'skipped' : 'ended');
  else if (!menu.hidden) { hideMenu(); $('#status').focus(); }
  else desktop.classList.remove('expanded');
  update();
});
for (const type of ['keydown','pointerdown','pointermove','wheel']) {
  document.addEventListener(type,()=>{ activity = Date.now(); },{passive:true});
}
mount();
document.addEventListener('visibilitychange',tick);
setInterval(tick,250);
