import './style.css';
import { languageFromPath, metaMarkup } from '../seo.js';
import { Engine } from './core/engine.js';
import { dateRange, History } from './core/history.js';
import { backgroundFrom, applyBackground, solidPresets, gradientPresets, stopList } from './core/background.js';
import { restore, snapshot } from './core/session.js';
import { defaults, dotColors, options, planFields, preset, read, routine, scheduleSession,
  settingsFrom, validRoutine, write } from './core/settings.js';
import { StatusMenu, menuPresentation } from './status-menu.js';
import { syncDesktopWindow } from './desktop.js';
import { button, createUI, icon, time } from './ui.js';
import { chime, draggable, setCardFolded, shell, unlockSound } from './shell.js';
import { notificationPermission, Warnings } from './notifications.js';
import { availableDisplays, Displays } from './displays.js';
import { importWallpaper, loadWallpapers, removeWallpaper, wallpaperLimit } from './wallpapers.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
let language = languageFromPath(location.pathname);
const s = settingsFrom(read('settings'), location.search);
if (!validRoutine(s)) Object.assign(s, preset('tickrest'), { warning: defaults.warning });
s.introduced = true;
write('settings',s);
let draft = s.plan === 'custom' ? planFields(s) : preset(s.plan);
let reference = { ...draft }, pending = null;
let selectedStop = 0;
let appearance = backgroundFrom(read('appearance'),s), wallpapers = [], wallpaperBusy = false;
let ui, t, tabs, duration, desktop, menu, screen, resetWindow, resetCard, previousFocus;
let windowState = 'open', zoomed = false, sidebar = true, exited = false, desktopDialog;
let clockFormat, monthFormat;
let tab = 'general', period = 'today', sample = false, customStart, customEnd;
let last = performance.now(), activity = Date.now(), lastView = '', lastStats = 0;
let previewUntil = 0, setupPreview = false, resumeSetup = false, showResult = false, notifiedWarning = null, storageNotice = '', identifyTimeout, nativeToastTimeout;
let setupStep = 0, setupPlan = s.plan, setupStyle = s.style, setupManual = s.manual;
let stats = new History(read('statistics'),read('history'));
let deltaStats = new History();
function recordStat(type, seconds, at) {
  if (seconds === null) {
    stats.event(type,at);
    deltaStats.event(type,at);
  } else {
    stats.measure(type,seconds,at);
    deltaStats.measure(type,seconds,at);
  }
}
const displays = new Displays(() => {
  write('displays',{ scope:displays.scope, selected:displays.selected });
  if (tab === 'mac') renderSettings();
  update();
}, act => {
  if (!['now','later','skip','end','pause'].includes(act)) return;
  if (s.sound) unlockSound();
  tick();
  actions[act]();
  update();
  save();
},read('displays'));
const warningNotifications = new Warnings();

const engine = new Engine(routine(s), false, (outcome, seconds, kind, at) => {
  recordStat(outcome,null,at);
  if (engine.quick && outcome === 'completed') showResult = true;
}, recordStat);

function readSession() {
  try { return JSON.parse(sessionStorage.getItem('tickrest.session')); }
  catch { return null; }
}

function save() {
  try { sessionStorage.setItem('tickrest.session', JSON.stringify({
    timer:snapshot(engine,scheduleSession(s,new Date())), pending,
  })); } catch { /* Timer still works without persistent browser storage. */ }
  if (Object.keys(deltaStats.days).length) {
    const merged = new History(read('statistics'),read('history'));
    for (const [day, values] of Object.entries(deltaStats.retained())) {
      for (const [key, value] of Object.entries(values)) merged.add(day,key,value);
    }
    if (write('statistics',merged.retained())) {
      stats = merged;
      deltaStats = new History();
    }
  }
}

const stored = readSession();
if (restore(engine,stored?.timer,scheduleSession(s,new Date()),s.warning) && stored?.pending) {
  const next = settingsFrom({ ...s, ...planFields(stored.pending) });
  if (validRoutine(next)) {
    if (engine.kind && engine.elapsed > 0) {
      pending = next.plan === 'custom' ? planFields(next) : preset(next.plan);
      resetDraft(pending);
    } else {
      Object.assign(s,planFields(next));
      engine.plan = routine(s);
      engine.start();
      engine.grace = Math.max(30,s.warning);
      write('settings',s);
      resetDraft(s);
    }
  }
}

function mount() {
  language = languageFromPath(location.pathname);
  ui = createUI(language,s);
  ({t,tabs,duration} = ui);
  document.documentElement.lang = ui.locale;
  $('#app').innerHTML = shell(ui);
  desktop = $('#desktop');
  menu = new StatusMenu($('#menu'),$('#status'));
  clockFormat = new Intl.DateTimeFormat(ui.locale,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  monthFormat = new Intl.DateTimeFormat(ui.locale,{month:'short'});
  $('#status').addEventListener('keydown',event => {
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    openMenu(event.key === 'ArrowUp');
  });
  screen = $('#screen');
  $('.scroll').addEventListener('scroll',event=>{
    $('.title').classList.toggle('scrolled',event.target.scrollTop>0);
  });
  resetWindow = draggable($('#window'),$('#workspace'));
  resetCard = draggable($('#card'),screen);
  lastView = '';
  syncWindow();
  renderSettings();
  update();
}

function changeLanguage() {
  const currentDialog = $('dialog[open]')?.id;
  const advanced = $('.advanced')?.open;
  const scroll = $('.scroll').scrollTop;
  mount();
  if (advanced && $('.advanced')) $('.advanced').open = true;
  $('.scroll').scrollTop = scroll;
  if (currentDialog === 'setup-dialog') showSetup();
  if (currentDialog === 'clear-dialog') showClear();
  if (currentDialog === 'result-dialog') $('#result-dialog').showModal();
  if (currentDialog === 'desktop-dialog' && desktopDialog) showDesktopDialog(desktopDialog);
  const template = document.createElement('template');
  template.innerHTML = metaMarkup(language,true);
  for (const node of template.content.children) {
    const key = ['property','name','hreflang','rel'].find(attr => node.hasAttribute(attr));
    const selector = key ? `[${key}="${node.getAttribute(key)}"]` : 'title';
    document.head.querySelector(selector)?.replaceWith(node.cloneNode(true));
  }
  if (!$('dialog[open]') && screen.hidden) ($('.language') || $('#status')).focus({preventScroll:true});
}

function renderSettings({ scroll = true } = {}) {
  document.documentElement.style.colorScheme = s.theme === 'system' ? 'light dark' : s.theme;
  applyBackground(desktop,s,appearance,wallpapers);
  $('#mobile-tabs').value = tab;
  $('#window h2').textContent = tabs[tab];
  $$('nav button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.tab === tab));
  const advanced = $('.advanced')?.open;
  const top = $('.scroll').scrollTop;
  $('#settings').dataset.page = tab;
  selectedStop = Math.min(selectedStop,appearance.stops.length-1);
  $('#settings').innerHTML = ui.views[tab]({ draft, reference, pending, appearance, selectedStop, wallpapers, history:stats,
    period, customStart, customEnd, sample, storageNotice, permission:notificationPermission(), hasBreak:!!engine.kind, displays, availableDisplays:availableDisplays(), sampler });
  if ($('.advanced')) $('.advanced').open = Boolean(advanced);
  if (scroll) $('.scroll').scrollTop = top;
  for (const link of $$('.language')) link.search = new URLSearchParams({ plan:s.plan, style:s.style, size:s.size, background:s.background });
  updateSampler();
}

function selectTab(name) {
  tab = name;
  error('');
  windowState = 'open';
  syncWindow();
  renderSettings({scroll:false});
  $('.scroll').scrollTop = 0;
}

function dismissIntro() {
  s.introduced = true;
  write('settings',s);
}

function error(message) {
  $('#error').textContent = message;
  $('#error').hidden = !message;
}

function nativeToast(message = t('This control is available in the macOS app.','此控件仅在 macOS 应用中可用。')) {
  const toast = $('#native-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(nativeToastTimeout);
  nativeToastTimeout = setTimeout(() => { toast.hidden = true; }, 2600);
}

function settingValue(field) {
  if (field.type === 'checkbox') return field.checked;
  if (['number','range'].includes(field.type)) return field.valueAsNumber;
  return field.value;
}

function apply(key,value) {
  const next = settingsFrom({ ...s, [key]:value });
  if (next[key] !== value || !validRoutine(next) || (pending && !validRoutine({ ...next, ...pending })) ||
    (next.schedule && (!next.days || next.start === next.end))) {
    error(ui.n(key==='idleMinutes'?'validation.idle_timeout':tab==='schedule'?'validation.schedule':'validation.prewarning'));
    renderSettings();
    $("[data-key='" + key + "']")?.focus({preventScroll:true});
    return;
  }
  error('');
  Object.assign(s,next);
  if (key === 'locale') {
    write('settings',s);
    changeLanguage();
    $('[data-key=locale]')?.focus({preventScroll:true});
    return;
  }
  if (['position','size','style'].includes(key)) resetCard();
  if (['style','size','background'].includes(key)) updateURL(key,value);
  if (key === 'notifications' && !value) closeNotification();
  write('settings',s);
  renderSettings();
  $("[data-key='" + key + "']")?.focus({preventScroll:true});
}

function updateURL(key,value) {
  const url = new URL(location.href);
  // Incoming marketing links stay shareable. Preferences without a query use storage.
  if (url.searchParams.has(key)) {
    url.searchParams.set(key,value);
    history.replaceState(null,'',url);
  }
}

function resetDraft(plan) {
  draft = plan.plan === 'custom' ? planFields(plan) : preset(plan.plan);
  reference = { ...draft };
}

function editDraft(key,value) {
  if (key === 'plan' && value !== 'custom') draft = preset(value);
  else {
    if (draft.plan !== 'custom') draft = { ...draft, basePlan:draft.plan, plan:'custom' };
    if (key !== 'plan') draft[key] = value;
    if (key === 'model' && value === 'dual') draft.duration = Math.min(draft.duration,300);
  }
  renderSettings();
  $("[data-draft='" + key + "']")?.focus({preventScroll:true});
}

function installPlan(plan) {
  const ready = engine.phase === 'ready', mode = engine.pauseUntil || engine.paused;
  Object.assign(s,planFields(plan));
  engine.plan = routine(s);
  if (!ready) {
    engine.start();
    if (mode) engine.setPause(mode);
    if (!engine.quick) recordStat('planChanged',null);
  }
  pending = null;
  write('settings',s);
  updateURL('plan',s.plan);
}

function applyPlan(plan) {
  if (!validRoutine({ ...s,...plan })) return;
  if (!engine.quick && (engine.phase === 'rest' || engine.kind && engine.elapsed > 0)) pending = { ...plan };
  else installPlan(plan);
  resetDraft(plan);
  renderSettings();
}

function statusText() {
  if (engine.paused) return t('Paused','已暂停');
  if (engine.awayAt !== null) return t('Inactive','离席暂停');
  if (engine.blocked) return t('Outside work hours','非工作时段');
  if (engine.suppressed && engine.phase !== 'rest') return t('Tab hidden','标签页在后台');
  const label = {
    ready:t('Ready','准备就绪'), working:t('Focus','专注中'), warning:t('Break soon','即将休息'),
    deferred:t('Snoozed','已延后'), waiting:t('Waiting to start','等待开始'), rest:t('On break','休息中'),
  }[engine.phase];
  return engine.plan.model === 'rounds' && !engine.quick ? label + ' · ' + engine.focusRound + '/' + engine.plan.rounds : label;
}

function dotState() {
  if (engine.paused || engine.blocked || engine.awayAt !== null ||
    engine.phase === 'ready' || !engine.next) return 'inactive';
  if (engine.suppressed && engine.phase !== 'rest') return 'deferred';
  return { rest:'resting', warning:'attention', waiting:'attention', deferred:'deferred' }[engine.phase] || 'working';
}

function openMenu(last = false) {
  menu.render(menuPresentation(engine,ui,s.introduced,exited));
  menu.show({last});
}

function hideMenu(focus = false) { menu.hide(focus); }

function syncWindow() {
  const win = $('#window');
  win.classList.toggle('zoom',zoomed);
  win.classList.toggle('sidebar-hidden',!sidebar);
  const toggle = win.querySelector('[data-act=sidebar]');
  toggle.title = ui.n(sidebar?'settings.sidebar.hide':'settings.sidebar.show');
  toggle.setAttribute('aria-label',toggle.title);
  syncDesktopWindow(win,$('#dock-minimized'),windowState);
  $('#foreground-app').textContent = windowState === 'open' ? 'Tick Rest' : 'Finder';
  $('#dock-settings').classList.toggle('dock-running',windowState !== 'closed');
}

function openSettings(name = tab) {
  exited = false;
  if (tab !== name) selectTab(name);
  else {
    windowState = 'open';
    syncWindow();
  }
  $('#window .title').focus({preventScroll:true});
}

function setWindowState(state) {
  windowState = state;
  syncWindow();
  (state === 'minimized' ? $('#dock-minimized') : $('#status')).focus({preventScroll:true});
}

function sampler() {
  return `<section class="timer-sampler">
    <h3 class="group-title">${t('Web timer controls','网页计时控制')}</h3>
    <div class="group timer-control-group">
      <div class="timer-mode" role="group" aria-label="${t('Timer mode','计时模式')}">
        ${button('real',t('Real time','正常计时'))}${button('quick',t('Quick demo','快速体验'))}
      </div>
      <div class="timer-actions">
        <button id="run" data-act="run">${runLabel()}</button>
        ${button('now',t('Break now','立即休息'))}${button('reset',t('Stop timer','停止计时'))}
        ${button('welcome',t('Setup guide','设置向导'))}
      </div>
      <p id="hint"></p>
    </div>
  </section>`;
}

function updateSampler() {
  if (!$('#run')) return;
  for (const b of $$('.timer-mode button')) b.disabled = Boolean(engine.kind);
  for (const [mode,active] of [['quick',engine.quick],['real',!engine.quick]]) {
    $('.timer-mode [data-act='+mode+']').setAttribute('aria-pressed',String(active));
  }
  $('#run').textContent = runLabel();
  $('.timer-actions [data-act=now]').disabled = engine.phase === 'rest' || engine.awayAt !== null || !engine.next;
  $('.timer-actions [data-act=reset]').disabled = engine.phase === 'ready';
  $('#hint').textContent = pending ? t('New plan starts after this break.','新方案将在本次休息处理后生效。') :
    engine.quick ? t('5s focus · 3s warning · 20s break','专注 5 秒 · 预告 3 秒 · 休息 20 秒') :
    t('Keep this tab open. Background reminders may be delayed.','请保持页面打开，后台标签页的提醒可能延迟。');
}

function runLabel() {
  if (engine.phase === 'ready') return engine.quick ? t('Start demo','开始体验') : t('Start timer','开始计时');
  return engine.paused ? t('Resume','继续') : t('Pause','暂停');
}

function showCard() {
  const demonstrating = Boolean(previewUntil);
  const previewStyle = setupPreview ? setupStyle : s.style;
  const p = demonstrating ? (setupPreview ? routine(preset(setupPlan)) : routine(s)) : engine.plan;
  const kind = demonstrating ? (p.shortEnabled ? 'short' : p.longEnabled ? 'long' : 'short') : engine.kind;
  const waiting = !demonstrating && engine.phase === 'waiting';
  const gentle = (demonstrating ? previewStyle : s.style) === 'gentle';
  if (!gentle || screen.hidden) setCardFolded($('#card'),false);
  if (screen.hidden) {
    previousFocus = document.activeElement;
    resetCard();
    if (!demonstrating && s.sound) chime(s.tone);
  }
  hideMenu();
  if ($('#setup-dialog').open) { $('#setup-dialog').close(); resumeSetup = true; }
  if ($('#clear-dialog').open) $('#clear-dialog').close();
  if ($('#result-dialog').open) $('#result-dialog').close();
  screen.className = gentle ? `gentle ${s.position} ${s.size}` : s.background;
  screen.hidden = false;
  $('#protection-preview')?.close();
  const { n } = ui;
  $('#card .card-title > svg').outerHTML = icon(kind==='long'?'walk':gentle?'eye':'leaf');
  $('#kind').textContent = ui.kindTitle(p,kind);
  const idea = p.model==='dual' ? n('idea.'+kind+'.'+(Math.max(0,engine.idea-1)%5)) :
    n(p.model==='single' && (p.id==='eye202020'||p.base==='eye202020')?'plan.eye_idea':'plan.movement_idea');
  $('#idea').textContent = demonstrating && !gentle ? n('rest.preview') : idea;
  $('#mini-idea p').textContent = idea;
  const roundNote = $('#round-note');
  roundNote.hidden = demonstrating || engine.quick || p.model !== 'rounds';
  roundNote.textContent = n(engine.midFocus?'plan.rest_mid_focus':'plan.rest_after_focus',engine.focusRound,p.rounds);
  $('#card small').hidden = demonstrating && !gentle;
  $('#card small').textContent = n(demonstrating?'rest.preview':waiting?'rest.waiting':'rest.running');
  const limit = engine.postponed >= engine.limit;
  const skipResult = demonstrating ? '' : pending ? n('plan.skip_apply_plan',ui.planTitle(pending)) :
    p.model!=='rounds' || engine.quick ? '' :
    engine.midFocus ? n('plan.skip_resume_focus',engine.focusRound,time(p.interval-engine.short)) :
    engine.round>=p.rounds ? n('plan.skip_new_group',time(p.interval)) : n('plan.skip_next_focus',engine.round+1,time(p.interval));
  const skip = button('skip',n('rest.skip'),`title="${skipResult}"${!engine.quick && !waiting ? ' class="prominent"' : ''}`);
  const postpone = button('later',engine.quick ? t('Remind in ','延后 ') + duration(engine.delay) : n('rest.defer',engine.delay/60),limit ? 'disabled' : '');
  const early = button('end',t('End early','提前结束'));
  $('#actions').innerHTML = demonstrating ? button('closePreview',n('common.close'),'class="prominent"') :
    waiting ? button('now',n('rest.start'),'class="prominent"') + postpone + skip :
    engine.quick ? button('pause',engine.paused ? t('Resume','继续') : t('Pause','暂停'),'class="prominent"') + postpone + skip + early :
    skip + postpone;
  if (!demonstrating && limit) {
    $('#actions').insertAdjacentHTML('beforeend','<span>'+n(engine.limit?'rest.defer_limit':'rest.defer_disabled')+'</span>');
  }
  if (skipResult) $('#actions').insertAdjacentHTML('beforeend','<span>'+n('rest.skip_result',skipResult)+'</span>');
  const local = demonstrating || displays.includeMain;
  desktop.classList.toggle('external-reminder',!local);
  for (const node of [$('.bar'),$('#workspace'),$('#dock')]) node.inert = local && !gentle;
  if (local && (!gentle || !document.activeElement.closest('#settings'))) $('#actions button').focus({preventScroll:true});
}

function closeCard() {
  if (screen.hidden) return;
  screen.hidden = true;
  desktop.classList.remove('external-reminder');
  for (const node of [$('.bar'),$('#workspace'),$('#dock')]) node.inert = false;
  if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
  if (document.activeElement === document.body) $('#status').focus({preventScroll:true});
  if (resumeSetup) { resumeSetup = false; showSetup(); }
}

function closeNotification() {
  warningNotifications.close();
}

function warn(deliver) {
  const kind=engine.next;
  const seconds=engine.quick?20:kind==='long'?engine.plan.longDuration:engine.plan.duration;
  const title=ui.n('warning.body',engine.quick?3:s.warning,ui.kindTitle(engine.plan,kind),duration(seconds));
  $('#notice').innerHTML = icon('leaf') + '<div><b>Tick Rest</b>'+title+'</div>';
  if (!deliver) return;
  if (s.sound) chime(s.tone);
  if (!engine.quick && s.notifications) warningNotifications.show('Tick Rest',title);
}

function update(now = Date.now()) {
  if (previewUntil && (previewUntil <= now || engine.kind)) {
    previewUntil = 0;
    setupPreview = false;
  }
  if (pending && !engine.kind) {
    const changed = JSON.stringify(draft) !== JSON.stringify(reference);
    installPlan(pending);
    if (!changed) resetDraft(s);
    if (tab === 'plan') renderSettings();
  }
  const view = [engine.phase,engine.quick,engine.paused,engine.kind,engine.next,engine.idea,statusText(),s.style,s.size,s.position,s.background,
    !!pending,!!previewUntil,displays.includeMain,s.showCountdown,s.showDot,dotState(),exited].join('/');
  if (view !== lastView) {
    lastView = view;
    const onBreak = ['rest','waiting'].includes(engine.phase) && engine.awayAt === null && !engine.blocked;
    if (onBreak || previewUntil) showCard();
    else closeCard();
    $('#phase').textContent = statusText();
    $('#status i').hidden = !s.showDot || exited;
    $('#status-caption').hidden = !s.showCountdown || exited;
    updateSampler();
    const warning = engine.phase === 'warning' && !engine.paused && !engine.blocked && !engine.suppressed && engine.awayAt === null;
    $('#notice').hidden = !warning;
    if (warning) {
      const kind = engine.next;
      warn(notifiedWarning !== kind);
      notifiedWarning = kind;
    } else if (notifiedWarning !== null) {
      notifiedWarning = null;
      closeNotification();
    }
    if (showResult && !$('dialog[open]')) {
      showResult = false;
      $('#result-dialog').showModal();
    }
    const preview = $('[data-act=preview]');
    if (preview) preview.disabled = Boolean(engine.kind);
  }
  const status = menuPresentation(engine,ui,s.introduced,exited);
  const statusIcon = $('#status-symbol');
  if (statusIcon.dataset.symbol !== status.symbol) {
    statusIcon.dataset.symbol = status.symbol;
    statusIcon.innerHTML = icon(status.symbol);
  }
  const caption = $('#status-caption');
  if (caption.textContent !== status.clock) caption.textContent = status.clock;
  const statusLabel = 'Tick Rest · ' + (status.rows[0] || statusText());
  if ($('#status').getAttribute('aria-label') !== statusLabel) $('#status').setAttribute('aria-label',statusLabel);
  $('#status i').style.backgroundColor = s[dotState()];
  const remaining = previewUntil ? '00:05' : time(engine.remaining);
  const compact = previewUntil ? ui.n('rest.compact_preview',remaining) :
    engine.phase === 'waiting' ? ui.n('rest.compact_waiting') : ui.n('rest.compact_running',remaining);
  const timer = $('#card [data-time]');
  const text = $('#card').classList.contains('folded') ? compact : remaining;
  if (timer.textContent !== text) timer.textContent = text;
  displays.render(screen,!screen.hidden && !previewUntil,remaining,compact,t,ui.locale);
  const date = new Date(now), clock = clockFormat.format(date);
  if ($('#system-date').textContent !== clock) $('#system-date').textContent = clock;
  if (menu.open) {
    menu.render(status);
    menu.position();
  }
  const day = String(date.getDate());
  if ($('#dock-day').textContent !== day) {
    $('#dock-day').textContent = day;
    $('#dock-month').textContent = monthFormat.format(date);
  }
}

function tick() {
  const now = Date.now(), monotonic = performance.now(), session = scheduleSession(s,new Date(now));
  const away = s.idle && now-activity >= s.idleMinutes*60000;
  engine.tick(Math.max(0,(monotonic-last)/1000),{ now, session, manual:s.manual, warning:s.warning,
    away, awaySince:activity, suppressed:s.deferHidden && document.hidden });
  if (engine.phase === 'rest') activity = now;
  last = monotonic;
  update(now);
  if (now-lastStats >= 5000) {
    lastStats = now;
    save();
    if (tab === 'stats' && !document.activeElement.closest('#settings')) renderSettings();
  }
}

function start() {
  exited = false;
  syncWindow();
  dismissIntro();
  last = performance.now();
  activity = Date.now();
  engine.start();
}

function beginBreak(kind) {
  dismissIntro();
  engine.now(kind);
}

function showSetup() {
  const setup = $('#setup-dialog');
  const { n } = ui;
  const headings = ['intro_title','rhythm','style','ready'].map(key=>n('welcome.'+key));
  const items = (list, labels, value, type, descriptions = []) => `<div class="setup-choices">
    ${list.map((id,index)=> button(type,`${labels[index]}${descriptions[index] ? `<small>${descriptions[index]}</small>` : ''}`,
      `data-value="${id}" aria-pressed="${id === value}"`)).join('')}</div>`;
  const body = [
    `<p>${n('welcome.intro_body')}</p>`,
    items(options.plan.slice(0,4),ui.labels.plan,setupPlan,'setupPlan',options.plan.slice(0,4).map(key=>n('welcome.plan.'+key))),
    items(options.style,ui.labels.style,setupStyle,'setupStyle',options.style.map(key=>n('welcome.style.'+key))) +
      items(['auto','manual'],[n('start_mode.automatic'),n('start_mode.manual')],setupManual ? 'manual' : 'auto','setupManual') +
      button('setupPreview',n('reminder.preview'),`class="link" ${engine.kind ? 'disabled' : ''}`),
    `<p>${t('Start real time mode to follow your plan, or try the short walkthrough with Quick demo.','使用正常计时按方案运行，或者先用快速体验试一次。')}</p>`,
  ][setupStep];
  setup.innerHTML = `<div class="setup-mark">${icon('leaf')} Tick Rest · ${n('welcome.step',setupStep+1)}</div>
    <h2 id="setup-title">${headings[setupStep]}</h2>${body}<div class="dialog-actions">
    ${button(setupStep ? 'setupBack' : 'setupClose',setupStep ? t('Back','上一步') : t('Close','关闭'))}
    ${button(setupStep===3 ? 'setupDone' : 'setupNext',setupStep===3 ? t('Done','完成') : t('Continue','继续'),'class="primary"')}</div>`;
  if (!setup.open) setup.showModal();
  setup.querySelector('.primary').focus({preventScroll:true});
}

function showClear() {
  const dialog = $('#clear-dialog');
  dialog.innerHTML = `<h2 id="clear-title">${t('Clear break statistics?','清除休息统计？')}</h2>
    <p>${t('This removes this browser’s saved break statistics. Your plans, appearance and images will stay.','此操作会删除本浏览器内保存的休息统计，保留方案、外观和图片。')}</p>
    <div class="dialog-actions">${button('cancelClear',t('Cancel','取消'))}
    ${button('clearStats',t('Clear statistics','清除统计'),'class="danger"')}</div>`;
  if (!dialog.open) dialog.showModal();
}

function openPreview() {
  if (engine.kind) return;
  previewUntil = Date.now() + 5000;
}

function setAppearance(key,value, refresh) {
  const tested = backgroundFrom({ ...appearance,[key]:value },s);
  appearance = tested;
  write('appearance',appearance);
  applyBackground(desktop,s,appearance,wallpapers);
  if (refresh) renderSettings();
}

async function addWallpaper(file) {
  if (!file || wallpaperBusy || wallpapers.length >= wallpaperLimit) return;
  wallpaperBusy = true;
  try {
    const result = await importWallpaper(file);
    wallpapers.push(result);
    setAppearance('custom',result.id,true);
    error('');
  } catch { error(t('Choose a PNG, JPEG, WebP or AVIF image up to 20 MB. Local browser storage must be available.','请选择不超过 20 MB 的 PNG、JPEG、WebP 或 AVIF 图片，并确认浏览器允许本地存储。')); }
  finally { wallpaperBusy = false; }
}

function quit() {
  if (engine.phase === 'rest') engine.finish('ended');
  if (pending) installPlan(pending);
  engine.reset();
  previewUntil = 0;
  setupPreview = resumeSetup = false;
  showResult = false;
  closeNotification();
  displays.close();
  exited = true;
  setWindowState('closed');
}

function showDesktopDialog(kind) {
  desktopDialog = kind;
  const dialog = $('#desktop-dialog');
  const content = kind === 'quit' ? [
    t('Quit Tick Rest?','退出 Tick Rest？'),
    t('Your current break will end. Your settings and statistics will be kept.','当前休息将结束，设置和休息统计会保留。'),
    button('closeDesktopDialog',t('Cancel','取消')) + button('quitConfirmed',t('Quit Tick Rest','退出 Tick Rest'),'class="danger"'),
  ] : [
    t('Check for updates…','检查更新…'),
    t('The web edition updates when a new release is published to this site. Visit the macOS releases page for the desktop app.','网页版随网站发布更新。macOS 应用可在版本发布页查看更新。'),
    '<a href="https://github.com/fthux/tick-rest-macos/releases/latest" target="_blank" rel="noopener">' + t('macOS releases','macOS 版本发布') + '</a>' +
      button('closeDesktopDialog',t('Close','关闭')),
  ];
  dialog.innerHTML = `<h2 id="desktop-dialog-title">${content[0]}</h2><p>${content[1]}</p><div class="dialog-actions">${content[2]}</div>`;
  if (!dialog.open) dialog.showModal();
}

const actions = {
  menu: () => menu.open ? hideMenu(true) : openMenu(),
  pauseMenu: () => menu.submenu(true,true),
  closeSettings: () => setWindowState('closed'),
  minimize: () => setWindowState('minimized'),
  desktopFinder: () => {
    if (windowState === 'open' && !exited) setWindowState('minimized');
    else $('#status').focus({preventScroll:true});
  },
  restore: () => openSettings(),
  settingsMenu: () => openSettings(),
  about: () => openSettings('about'),
  nativeUnavailable: () => nativeToast(),
  copyEmail: async () => {
    try { await navigator.clipboard.writeText('penleymcleod@gmail.com'); nativeToast(t('Email address copied.','邮箱已复制。')); }
    catch { nativeToast(t('Clipboard access is unavailable in this browser.','当前浏览器无法访问剪贴板。')); }
  },
  copyShareLink: async () => {
    try { await navigator.clipboard.writeText(new URL(ui.home+'demo/',location.origin).href); nativeToast(t('Link copied.','链接已复制。')); }
    catch { nativeToast(t('Clipboard access is unavailable in this browser.','当前浏览器无法访问剪贴板。')); }
  },
  shareMenu: b => {
    const menu = b.parentElement.querySelector('.native-share-menu');
    if (!menu) return;
    const open = menu.hidden;
    menu.hidden = !open;
    b.setAttribute('aria-expanded',String(open));
  },
  checkUpdates: () => nativeToast(),
  closeDesktopDialog: () => $('#desktop-dialog').close(),
  quit: () => engine.phase === 'rest' ? showDesktopDialog('quit') : quit(),
  quitConfirmed: () => { $('#desktop-dialog').close(); quit(); },
  launch: () => openSettings(),
  zoom: () => { zoomed = !zoomed; resetWindow(); syncWindow(); },
  sidebar: () => {
    sidebar = !sidebar;
    syncWindow();
    $('.window-toolbar [data-act=sidebar]').focus({preventScroll:true});
  },
  dismiss: dismissIntro,
  welcome: () => { setupStep = 0; setupPlan = s.basePlan || (s.plan === 'custom' ? 'tickrest' : s.plan); setupStyle = s.style; setupManual = s.manual; showSetup(); },
  setupBack: () => { setupStep--; showSetup(); },
  setupNext: () => { setupStep++; showSetup(); },
  setupClose: () => $('#setup-dialog').close(),
  setupPlan: b => { setupPlan = b.dataset.value; showSetup(); },
  setupStyle: b => { setupStyle = b.dataset.value; showSetup(); },
  setupPreview: () => {
    if (engine.kind) return;
    setupPreview = resumeSetup = true;
    $('#setup-dialog').close();
    openPreview();
  },
  setupManual: b => { setupManual = b.dataset.value === 'manual'; showSetup(); },
  setupDone: () => {
    const next = preset(setupPlan);
    if (!validRoutine({ ...s,...next })) s.warning = defaults.warning;
    s.manual = setupManual;
    apply('style',setupStyle);
    applyPlan(next);
    dismissIntro();
    $('#setup-dialog').close();
    selectTab('plan');
  },
  quickStart: () => { if (!engine.kind) { engine.quick = true; start(); } },
  quick: () => { if (!engine.quick) { engine.quick = true; engine.reset(); } },
  real: () => { if (engine.quick) { engine.quick = false; engine.reset(); } },
  run: () => engine.phase === 'ready' ? start() : actions.pause(),
  reset: () => { engine.reset(); previewUntil = 0; },
  now: () => beginBreak(),
  short: () => beginBreak('short'),
  long: () => beginBreak('long'),
  pause: () => engine.setPause(!engine.paused),
  resumeTimer: () => engine.setPause(false),
  pauseIndefinite: () => engine.setPause(true),
  pause15: () => engine.setPause(Date.now()+900000),
  pause60: () => engine.setPause(Date.now()+3600000),
  pauseToday: () => { const tomorrow = new Date(); engine.setPause(tomorrow.setHours(24,0,0,0)); },
  restartRound: () => engine.restart(false),
  restartGroup: () => engine.restart(true),
  skip: () => engine.finish('skipped'),
  end: () => engine.finish('ended'),
  later: () => engine.postpone(),
  collapse: () => {
    resetCard();
    setCardFolded($('#card'),!$('#card').classList.contains('folded'));
  },
  restorePlan: () => { draft = preset(draft.basePlan || (draft.plan === 'custom' ? 'tickrest' : draft.plan)); renderSettings(); },
  cancelPlan: () => { draft = { ...reference }; renderSettings(); },
  cancelPending: () => { pending = null; resetDraft(s); renderSettings(); },
  applyPlan: () => applyPlan(draft),
  position: b => { apply('position',b.dataset.position); $('[data-position='+s.position+']')?.focus({preventScroll:true}); },
  protectionPreview: () => { $('#protection-preview').showModal(); },
  closeProtectionPreview: () => { $('#protection-preview').close(); },
  centerWallpaper: () => { setAppearance('positionX',50); setAppearance('positionY',50); renderSettings(); },
  resetBackground: () => {
    Object.assign(s,{ background:defaults.background, color:defaults.color, from:defaults.from, to:defaults.to });
    appearance = backgroundFrom(null,s);
    apply('background',defaults.background);
    write('appearance',appearance);
    renderSettings();
  },
  preview: openPreview,
  closePreview: () => { previewUntil = 0; setupPreview = false; },
  testSound: () => { unlockSound(); chime(s.tone); },
  resetDots: () => { Object.assign(s,dotColors); write('settings',s); renderSettings(); },
  notifications: async () => {
    try { if (await Notification.requestPermission() === 'granted') apply('notifications',true); }
    catch { error(t('This browser could not enable notifications.','当前浏览器无法启用通知。')); }
    renderSettings();
  },
  solidPreset: b => apply('color',solidPresets[Number(b.dataset.index)]),
  builtInWallpaper: b => setAppearance('builtIn',b.dataset.value,true),
  selectStop: b => {
    selectedStop=Number(b.dataset.index);
    renderSettings();
    $('.color-stop[aria-pressed=true]').focus({preventScroll:true});
  },
  gradientPreset: b => {
    selectedStop=0;
    const index = Number(b.dataset.index);
    appearance = backgroundFrom({ ...appearance, kind:index===5 ? 'radial' : 'linear', angle:45,
      centerX:50, centerY:50, radius:100, stops:stopList(gradientPresets[index]) },s);
    write('appearance',appearance);
    renderSettings();
  },
  anglePreset: b => { setAppearance('angle',Number(b.dataset.value),true); },
  centerGradient: () => { setAppearance('centerX',50); setAppearance('centerY',50); renderSettings(); },
  addStop: () => {
    if (appearance.stops.length >= 5) return;
    const sorted = [...appearance.stops].sort((a,b)=>a.at-b.at);
    const pairs = sorted.slice(1).map((stop,i)=>({ gap:stop.at-sorted[i].at, at:Math.round((stop.at+sorted[i].at)/2), color:sorted[i].color }));
    const widest = pairs.sort((a,b)=>b.gap-a.gap)[0];
    selectedStop=appearance.stops.length;
    setAppearance('stops',[...appearance.stops,{at:widest.at,color:widest.color}],true);
  },
  removeStop: b => { selectedStop=0; if (appearance.stops.length>2) setAppearance('stops',appearance.stops.filter((_,i)=>i!==Number(b.dataset.index)),true); },
  reverseStops: () => setAppearance('stops',appearance.stops.map(stop=>({ ...stop,at:100-stop.at })).reverse(),true),
  chooseWallpaper: b => setAppearance('custom',b.dataset.id,true),
  removeWallpaper: async () => {
    const id = appearance.custom;
    if (!id || wallpaperBusy) return;
    wallpaperBusy = true;
    try {
      await removeWallpaper(id);
      wallpapers = wallpapers.filter(w=>w.id!==id);
      setAppearance('custom',wallpapers[0]?.id || '',true);
    } catch { error(t('Could not remove the local image.','无法删除本地图片。')); }
    finally { wallpaperBusy = false; }
  },
  sample: () => { sample = !sample; renderSettings(); },
  confirmClear: showClear,
  cancelClear: () => $('#clear-dialog').close(),
  clearStats: () => {
    stats.clear();
    deltaStats.clear();
    write('history',null);
    const cleared = write('statistics',{});
    save();
    $('#clear-dialog').close();
    storageNotice = cleared ? ui.n('data.clear_success') :
      t('Could not save the change in this browser.','当前浏览器无法保存此修改。');
    renderSettings();
  },
  share: async () => {
    const url = new URL(ui.home+'demo/',location.origin).href;
    try {
      if (navigator.share) await navigator.share({title:'Tick Rest',url});
      else { await navigator.clipboard.writeText(url); error(t('Link copied.','链接已复制。')); }
    } catch (e) { if (e.name !== 'AbortError') error(t('Could not share the link.','无法分享链接。')); }
  },
  dismissResult: () => $('#result-dialog').close(),
  again: () => { $('#result-dialog').close(); start(); },
  detectDisplays: async () => {
    try { await displays.connect(); error(''); }
    catch { error(t('Display access was not granted by this browser.','浏览器未授予显示器访问权限。')); }
  },
  openDisplay: b => {
    if (!displays.open(Number(b.dataset.index),t)) error(t('Allow popups to open a reminder window.','请允许弹出窗口，以打开提醒小窗。'));
    else error('');
  },
  identifyDisplay: b => displays.identify(Number(b.dataset.index),t),
  identify: () => {
    $('#identify').textContent = t('Current display','当前显示器') + ' · ' + window.screen.width + ' × ' + window.screen.height;
    $('#identify').hidden = false;
    clearTimeout(identifyTimeout);
    identifyTimeout = setTimeout(() => { $('#identify').hidden = true; },3000);
  },
  fullscreen: async () => {
    if (desktop.classList.contains('expanded')) return desktop.classList.remove('expanded');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await desktop.requestFullscreen();
    } catch { desktop.classList.toggle('expanded'); }
  },
};

$('#app').addEventListener('click',event => {
  const link = event.target.closest('.language');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    // Preserve the actual state, including draft edits and any running timer.
    s.locale = 'site';
    write('settings',s);
    history.pushState(null,'',link.href);
    changeLanguage();
    return;
  }
  const clicked = event.target.closest('button');
  const act = clicked?.dataset.act;
  document.querySelectorAll('.native-share-menu:not([hidden])').forEach(menu => {
    if (!menu.parentElement.contains(event.target)) {
      menu.hidden = true;
      menu.parentElement.querySelector('[data-act=shareMenu]')?.setAttribute('aria-expanded','false');
    }
  });
  if (act !== 'menu' && act !== 'pauseMenu') hideMenu(Boolean(clicked?.closest('#menu')));
  if (!clicked) return;
  if (['nativeUnavailable','checkUpdates','copyEmail','copyShareLink','shareMenu','share','protectionPreview','closeProtectionPreview'].includes(act)) {
    actions[act](clicked);
    return;
  }
  if (clicked.closest('.native-share-menu') && act === 'shareMenu') return;
  if (s.sound) unlockSound();
  tick();
  const { tab:name, day } = clicked.dataset;
  if (name) selectTab(name);
  if (day) {
    apply('days',s.days.includes(day) ? s.days.replace(day,'') : s.days+day);
    $('[data-day="'+day+'"]')?.focus({preventScroll:true});
  }
  if (act === 'pauseMenu' && event.pointerType === 'touch') menu.submenu(menu.sub.hidden);
  else if (act) actions[act]?.(clicked);
  update();
  save();
});

function updateSlider(field,value) {
  if (!field) return;
  field.value = value;
  field.style.setProperty('--progress',100*(value-field.min)/(field.max-field.min)+'%');
  field.closest('label').querySelector('output').textContent = field.value;
}

function moveStop(index,at) {
  const stops = appearance.stops.map((stop,i)=>i===index ? {...stop,at} : stop);
  setAppearance('stops',stops,false);
  const rail = $('.gradient-rail');
  const knob = rail.querySelector('[data-index="'+index+'"]');
  knob.style.left = at+'%';
  knob.setAttribute('aria-label',ui.n('background.stop_accessibility',at));
  rail.style.setProperty('--stops',[...stops].sort((a,b)=>a.at-b.at).map(stop=>stop.color+' '+stop.at+'%').join(','));
  updateSlider($('[data-stop="'+index+'.at"]'),at);
}

$('#app').addEventListener('pointerdown',event=>{
  const target = event.target.closest('.color-stop,[data-adjust]');
  if (!target || event.button!==0) return;
  const {adjust,index} = target.dataset;
  const rect = (adjust ? target : target.parentElement).getBoundingClientRect();
  const prefix = adjust==='image'?'position':'center';
  const initial = appearance;
  const percent = value=>Math.round(Math.min(100,Math.max(0,value)));
  target.setPointerCapture(event.pointerId);
  let changed = false;
  target.onpointermove = e=>{
    if (e.pointerId!==event.pointerId) return;
    changed = true;
    if (!adjust) {
      selectedStop = Number(index);
      moveStop(selectedStop,percent(100*(e.clientX-rect.left)/rect.width));
      return;
    }
    for (const axis of ['X','Y']) {
      const key = prefix+axis;
      const distance = e['client'+axis]-event['client'+axis];
      const size = axis==='X'?rect.width:rect.height;
      const origin = axis==='X'?rect.left:rect.top;
      const value = percent(adjust==='image' ? initial[key]-distance*100/size : (e['client'+axis]-origin)*100/size);
      setAppearance(key,value,false);
      updateSlider($('[data-appearance="'+key+'"]'),value);
    }
  };
  target.onlostpointercapture = ()=>{
    target.onpointermove = null;
    if (changed && !adjust) renderSettings();
  };
});


$('#app').addEventListener('input',event => {
  const field = event.target;
  if (field.type!=='range') return;
  updateSlider(field,field.valueAsNumber);
  if (field.dataset.appearance) setAppearance(field.dataset.appearance,field.valueAsNumber,false);
  if (field.dataset.stop) moveStop(selectedStop,field.valueAsNumber);
});

$('#app').addEventListener('change',event => {
  const field = event.target, value = settingValue(field);
  const {key, draft, appearance:aKey, stop, stats:statKey, display:displayKey} = field.dataset;
  const hexAppearance = field.dataset.hexAppearance;
  const hexStop = field.dataset.hexStop;
  const hexKey = field.dataset.hexKey;
  if (hexAppearance || hexStop || hexKey) {
    if (!/^#[\da-f]{6}$/i.test(value)) {
      nativeToast(t('Enter a six-digit HEX color, such as #1A2E26.','请输入六位十六进制色值，例如 #1A2E26。'));
      return;
    }
    if (hexAppearance) setAppearance(hexAppearance,value,true);
    else if (hexStop) {
      const [index] = hexStop.split('.');
      setAppearance('stops',appearance.stops.map((item,i) => i===Number(index) ? { ...item,color:value } : item),true);
    } else apply(hexKey,value);
    return;
  }
  if (field.id === 'mobile-tabs') selectTab(field.value);
  if (field.id === 'wallpaper-file') addWallpaper(field.files[0]);
  if (key) {
    tick();
    apply(key,key === 'manual' ? value === 'manual' : key === 'warning' ? Number(value) : value);
  }
  if (draft) {
    if (field.type==='number' && !field.validity.valid) renderSettings();
    else editDraft(draft,value);
  }
  if (aKey) {
    setAppearance(aKey,value,field.type !== 'range');
    $('[data-appearance="'+aKey+'"]')?.focus({preventScroll:true});
  }
  if (stop) {
    const [index, prop] = stop.split('.');
    if (prop === 'color' || Number.isFinite(value)) {
      setAppearance('stops',appearance.stops.map((item,i) => i===Number(index) ? { ...item,[prop]:value } : item),true);
    } else field.value = appearance.stops[index][prop];
    $('[data-stop="'+stop+'"]')?.focus({preventScroll:true});
  }
  if (displayKey === 'scope') displays.setScope(value);
  if (displayKey === 'selection') displays.select(value);
  if (statKey) {
    if (statKey === 'period') {
      const previous = dateRange(period,Date.now(),customStart,customEnd);
      period = value;
      if (period === 'custom') ({start:customStart,end:customEnd}=previous);
    } else if (value) {
      if (statKey === 'start') {
        customStart = value;
        customEnd = [customStart,customEnd].sort()[1];
      } else {
        customEnd = value;
        customStart = [customStart,customEnd].sort()[0];
      }
    }
    renderSettings();
    $('[data-stats="'+statKey+'"]')?.focus({preventScroll:true});
  }
  update();
  save();
});

for (const type of ['pointerdown','focusin']) {
  document.addEventListener(type,event => {
    if (menu.open && !event.target.closest('#menu,#status')) hideMenu();
  });
}
window.addEventListener('blur',()=>hideMenu());
document.addEventListener('keydown',e => {
  if ($('dialog[open]')) return;
  if ((e.metaKey || e.ctrlKey) && e.key === ',' && !desktop.querySelector('.bar').inert) {
    e.preventDefault();
    hideMenu();
    actions.settingsMenu();
    return;
  }
  if (e.key === 'Escape') {
    if (menu.open) hideMenu(true);
    else if ($('.native-share-menu:not([hidden])')) {
      const share = $('.native-share-menu:not([hidden])'); share.hidden = true;
      share.parentElement.querySelector('[data-act=shareMenu]')?.setAttribute('aria-expanded','false');
    }
    else if (previewUntil) actions.closePreview();
    else if (!screen.hidden) engine.finish(engine.phase === 'waiting' ? 'skipped' : 'ended');
    else desktop.classList.remove('expanded');
    update();
    save();
  }
});
for (const type of ['keydown','pointerdown','pointermove','wheel']) {
  document.addEventListener(type,() => { activity = Date.now(); },{passive:true});
}

mount();
loadWallpapers().then(items=>{
  wallpapers = items;
  // Loading saved images must not replace unrelated controls during interaction.
  if (appearance.source !== 'custom' || s.background !== 'wallpaper') return;
  if (tab === 'style') renderSettings();
  else applyBackground(desktop,s,appearance,wallpapers);
}).catch(()=>{});
window.addEventListener('popstate',changeLanguage);
window.addEventListener('resize',()=>{ resetWindow(); resetCard(); menu.position(); });
window.addEventListener('pagehide',()=>{ closeNotification(); displays.close(); save(); });
window.addEventListener('storage',event=>{
  if (event.key !== 'tickrest.demo.statistics') return;
  const fresh = new History(read('statistics'),read('history'));
  for (const [day, values] of Object.entries(deltaStats.retained())) {
    for (const [key, value] of Object.entries(values)) fresh.add(day,key,value);
  }
  stats = fresh;
  if (tab === 'stats' && !document.activeElement.closest('#settings')) renderSettings();
});
document.addEventListener('visibilitychange',tick);
setInterval(tick,250);
