import './style.css';
import { languageFromPath, metaMarkup } from '../seo.js';
import { Engine } from './core/engine.js';
import { dateRange, History } from './core/history.js';
import { backgroundFrom, applyBackground, solidPresets, gradientPresets, stopList } from './core/background.js';
import { restore, snapshot } from './core/session.js';
import { defaults, dotColors, options, planFields, preset, read, routine, scheduleSession,
  settingsFrom, validRoutine, write } from './core/settings.js';
import { button, createUI, icon, time } from './ui.js';
import { chime, draggable, shell, unlockSound } from './shell.js';
import { notificationPermission, Warnings } from './notifications.js';
import { availableDisplays, Displays } from './displays.js';
import { importWallpaper, loadWallpapers, removeWallpaper, wallpaperLimit } from './wallpapers.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
let language = languageFromPath(location.pathname);
const s = settingsFrom(read('settings'), location.search);
if (!validRoutine(s)) Object.assign(s, preset('tickrest'), { warning: defaults.warning });
let draft = s.plan === 'custom' ? planFields(s) : preset(s.plan);
let reference = { ...draft }, pending = null;
let appearance = backgroundFrom(read('appearance'),s), wallpapers = [], wallpaperBusy = false;
let ui, t, tabs, duration, desktop, menu, screen, resetWindow, resetCard, previousFocus;
let tab = 'plan', period = 'today', sample = false, customStart, customEnd;
let last = performance.now(), activity = Date.now(), lastView = '', lastStats = 0;
let previewUntil = 0, setupPreview = false, resumeSetup = false, showResult = false, notifiedWarning = null, storageNotice = '', identifyTimeout;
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

const engine = new Engine(routine(s), true, (outcome, seconds, kind, at) => {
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
  menu = $('#menu');
  screen = $('#screen');
  resetWindow = draggable($('#window'),$('#workspace'));
  resetCard = draggable($('#card'),screen);
  lastView = '';
  renderSettings();
  update();
}

function changeLanguage() {
  const currentDialog = $('dialog[open]')?.id;
  const advanced = $('.advanced')?.open;
  const scroll = $('.scroll').scrollTop;
  const target = $('#window').hidden;
  mount();
  if (target) actions.hide();
  if (advanced && $('.advanced')) $('.advanced').open = true;
  $('.scroll').scrollTop = scroll;
  if (currentDialog === 'setup-dialog') showSetup();
  if (currentDialog === 'clear-dialog') showClear();
  if (currentDialog === 'result-dialog') $('#result-dialog').showModal();
  const template = document.createElement('template');
  template.innerHTML = metaMarkup(language,true);
  for (const node of template.content.children) {
    const key = ['property','name','hreflang','rel'].find(attr => node.hasAttribute(attr));
    const selector = key ? `[${key}="${node.getAttribute(key)}"]` : 'title';
    document.head.querySelector(selector)?.replaceWith(node.cloneNode(true));
  }
  if (!$('dialog[open]') && screen.hidden) $('.language').focus({preventScroll:true});
}

function renderSettings({ scroll = true } = {}) {
  document.documentElement.style.colorScheme = s.theme === 'system' ? 'light dark' : s.theme;
  applyBackground(desktop,s,appearance,wallpapers);
  $('#mobile-tabs').value = tab;
  $('#window h2').textContent = tabs[tab];
  $$('nav button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('#intro').hidden = s.introduced || tab !== 'plan';
  const advanced = $('.advanced')?.open;
  const top = $('.scroll').scrollTop;
  $('#settings').innerHTML = ui.views[tab]({ draft, reference, pending, appearance, wallpapers, history:stats,
    period, customStart, customEnd, sample, storageNotice, permission:notificationPermission(), hasBreak:!!engine.kind, displays, availableDisplays:availableDisplays() });
  if ($('.advanced')) $('.advanced').open = Boolean(advanced);
  if (scroll) $('.scroll').scrollTop = top;
  $('.language').search = new URLSearchParams({ plan:s.plan, style:s.style, size:s.size, background:s.background });
}

function selectTab(name) {
  tab = name;
  error('');
  $('#window').hidden = false;
  $('#restore').hidden = true;
  renderSettings({scroll:false});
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

function settingValue(field) {
  if (field.type === 'checkbox') return field.checked;
  if (['number','range'].includes(field.type)) return field.valueAsNumber;
  return field.value;
}

function apply(key,value) {
  const next = settingsFrom({ ...s, [key]:value });
  if (next[key] !== value || !validRoutine(next) || (pending && !validRoutine({ ...next, ...pending })) ||
    (next.schedule && (!next.days || next.start === next.end))) {
    error(tab === 'schedule' ? t('Select workdays and different start and end times. Check the idle threshold.','请选择工作日，确保起止时间不同，并检查离席判定时长。') :
      t('Advance warning must be shorter than the current or pending work interval.','提前预告必须短于当前或待应用方案的工作间隔。'));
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
  if (engine.paused || engine.blocked || engine.awayAt !== null || engine.suppressed && engine.phase !== 'rest' ||
    engine.phase === 'ready' || !engine.next) return 'inactive';
  return { rest:'resting', warning:'attention', waiting:'attention', deferred:'deferred' }[engine.phase] || 'working';
}

function showMenu(focus = false) {
  const { plan } = engine;
  const dual = plan.model === 'dual' && !engine.quick;
  const resting = engine.phase === 'rest';
  const breakRows = dual && !resting ? ['short','long'].filter(k => engine.enabled(k)).map(kind =>
    `<small>${ui.kindTitle(plan,kind)} <span data-countdown="${kind}"></span></small>`).join('') : '';
  const startRows = !resting ? (dual ? ['short','long'].filter(k => engine.enabled(k)).map(kind =>
    button(kind === 'long' ? 'long' : 'short', kind === 'long' ? t('Start movement break','立即起身活动') : t('Start eye break','立即远眺'))).join('') :
    (engine.next ? button('now',t('Start a break now','立即休息')) : '')) : '';
  menu.innerHTML = `<small>${statusText()} <span data-time></span></small>${breakRows}<hr>${startRows}
    ${engine.kind ? button('skip',t('Skip break','跳过休息')) : ''}
    ${engine.phase === 'ready' || engine.paused ? button('run',runLabel()) :
      (engine.quick ? button('pause',t('Pause','暂停')) :
        `<details><summary>${t('Pause reminders','暂停提醒')}</summary>
        ${button('pause15',t('For 15 minutes','暂停 15 分钟'))}
        ${button('pause60',t('For 1 hour','暂停 1 小时'))}
        ${button('pauseToday',t('Until tomorrow','暂停到明天'))}
        ${button('pause',t('Until resumed','暂停直到手动恢复'))}</details>`)}
    ${plan.model === 'rounds' && !engine.quick ? button('restartRound',t('Restart this round','重启本轮')) +
      button('restartGroup',t('Restart focus group','重启本组')) : ''}
    ${engine.phase !== 'ready' && !resting ? button('reset',t('Stop timer','停止计时')) : ''}
    <hr>${button('restore',t('Settings…','设置…'))}
    <button data-tab="stats">${tabs.stats}</button><button data-tab="about">${tabs.about}</button>`;
  menu.hidden = false;
  $('#status').setAttribute('aria-expanded','true');
  if (focus) menu.querySelector('button')?.focus({preventScroll:true});
}

function hideMenu() {
  menu.hidden = true;
  $('#status').setAttribute('aria-expanded','false');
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
  if (!gentle) $('#card').classList.remove('folded');
  if (screen.hidden) {
    $('#mini-idea').open = false;
    previousFocus = document.activeElement;
    resetCard();
    $('#card').classList.remove('folded');
    $('#card [data-act=collapse]').setAttribute('aria-expanded','true');
    if (!demonstrating && s.sound) chime(s.tone);
  }
  hideMenu();
  if ($('#setup-dialog').open) { $('#setup-dialog').close(); resumeSetup = true; }
  if ($('#clear-dialog').open) $('#clear-dialog').close();
  if ($('#result-dialog').open) $('#result-dialog').close();
  screen.className = gentle ? `gentle ${s.position} ${s.size}` : s.background;
  screen.hidden = false;
  $('#preview-shell').hidden = !demonstrating;
  $('#card .card-title > svg').outerHTML = icon(kind === 'long' ? 'walk' : 'eye');
  $('#kind').textContent = ui.kindTitle(p,kind) + (demonstrating ? t(' · Preview',' · 预览') : engine.quick ? t(' · Demo',' · 快速体验') : '');
  const ideas = kind === 'long' || p.id === 'fiftyTen' || p.base === 'fiftyTen' ?
    t(['Stand up and walk a little.','Gently roll your shoulders.','Stretch your arms and back.','Get a glass of water.','Take a few slow breaths.'],
      ['站起来走一走。','轻轻活动肩膀。','伸展手臂和背部。','起身喝杯水。','慢慢做几次深呼吸。']) :
    t(['Look out of a window or across the room.','Relax your eyes and blink slowly.','Let your gaze settle on a distant object.',
      'Close your eyes briefly and relax your shoulders.','Look away from the screen and breathe slowly.'],
      ['抬起头，看看窗外或房间另一端。','放松眼睛，慢慢眨眼。','让目光停在远处的物体上。','短暂闭上眼睛，放松肩膀。','把视线移开屏幕，慢慢呼吸。']);
  const idea = demonstrating ? t('This preview doesn’t count toward your break statistics.','此预览不计入休息统计。') : ideas[Math.max(0,engine.idea-1)%ideas.length];
  $('#idea').textContent = idea;
  $('#mini-idea p').textContent = idea;
  const roundNote = $('#round-note');
  roundNote.hidden = demonstrating || engine.quick || p.model !== 'rounds';
  roundNote.textContent = (engine.midFocus ? t('Break during round {n} of {total}','第 {n} / {total} 轮专注中的休息') :
    t('Break after round {n} of {total}','第 {n} / {total} 轮专注后的休息'))
    .replace('{n}',engine.focusRound).replace('{total}',p.rounds);
  $('#card small').textContent = waiting ? t('Waiting for you to start','等待你开始休息') : t('Break time remaining','休息剩余时间');
  const limit = engine.postponed >= engine.limit;
  const skipResult = pending ? t('Apply the pending plan','应用待生效方案') :
    p.model !== 'rounds' || engine.quick ? '' :
    engine.midFocus ? t('Resume this focus round','继续本轮专注') :
    engine.round >= p.rounds ? t('Start a new focus group','开始新一组专注') : t('Start the next focus round','开始下一轮专注');
  const skip = button('skip',t('Skip','跳过'),`title="${skipResult}"${!engine.quick && !waiting ? ' class="prominent"' : ''}`);
  const postpone = button('later',t('Remind in ','延后 ') + duration(engine.delay),limit ? 'disabled' : '');
  const early = button('end',t('End early','提前结束'));
  $('#actions').innerHTML = demonstrating ? button('closePreview',t('Done','完成'),'class="prominent"') :
    waiting ? button('now',t('Start break','开始休息'),'class="prominent"') + postpone + skip :
    engine.quick ? button('pause',engine.paused ? t('Resume','继续') : t('Pause','暂停'),'class="prominent"') + postpone + skip + early :
    skip + postpone + early;
  const local = demonstrating || displays.includeMain;
  desktop.classList.toggle('external-reminder',!local);
  for (const node of [$('header'),$('.bar'),$('#workspace'),$('#dock')]) node.inert = local && !gentle;
  if (local && (!gentle || !document.activeElement.closest('#settings'))) $('#actions button').focus({preventScroll:true});
}

function closeCard() {
  if (screen.hidden) return;
  screen.hidden = true;
  desktop.classList.remove('external-reminder');
  for (const node of [$('header'),$('.bar'),$('#workspace'),$('#dock')]) node.inert = false;
  if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
  if (document.activeElement === document.body) $('#run').focus({preventScroll:true});
  if (resumeSetup) { resumeSetup = false; showSetup(); }
}

function closeNotification() {
  warningNotifications.close();
}

function warn(deliver) {
  const title = t('Break coming up','即将休息');
  $('#notice').innerHTML = icon('leaf') + title + '<span data-time></span>' + button('now',t('Start now','立即开始'));
  if (!deliver) return;
  if (s.sound) chime(s.tone);
  if (!engine.quick && s.notifications) warningNotifications.show('Tick Rest',title + ' · ' + time(engine.remaining));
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
  const ready = engine.phase === 'ready';
  const view = [engine.phase,engine.quick,engine.paused,engine.kind,engine.next,engine.idea,statusText(),s.style,s.size,s.position,s.background,
    !!pending,!!previewUntil,displays.includeMain,s.showCountdown,s.showDot,dotState()].join('/');
  if (view !== lastView) {
    lastView = view;
    const onBreak = ['rest','waiting'].includes(engine.phase) && engine.awayAt === null && !engine.blocked;
    if (onBreak || previewUntil) showCard();
    else closeCard();
    $('#phase').textContent = statusText();
    for (const b of $$('.mode button')) b.disabled = Boolean(engine.kind);
    $('#dock [data-act="now"]').disabled = engine.phase === 'rest' || engine.awayAt !== null || !engine.next;
    $('#status i').hidden = !s.showDot;
    $('#status-fallback').hidden = s.showCountdown || s.showDot;
    $('#status-fallback').innerHTML = icon('leaf');
    $('#status [data-time]').hidden = !s.showCountdown;
    $('#status').setAttribute('aria-label',statusText());
    $('#run').innerHTML = icon(ready || engine.paused ? 'play' : 'pause') + runLabel();
    if (!menu.hidden) showMenu();
    $('[data-act="quick"]').setAttribute('aria-pressed',engine.quick);
    $('[data-act="real"]').setAttribute('aria-pressed',!engine.quick);
    $('#hint').textContent = pending ? t('New plan starts after this break.','新方案将在本次休息处理后生效。') :
      engine.quick ? t('5s focus · 3s warning · 20s break','专注 5 秒 · 预告 3 秒 · 休息 20 秒') :
      t('Keep this tab open. Background reminders may be delayed.','请保持页面打开，后台标签页的提醒可能延迟。');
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
  $('#status i').style.backgroundColor = s[dotState()];
  const remaining = time(engine.remaining);
  $$('[data-time]').forEach(node => {
    const text = node.closest('#card') && previewUntil ? time((previewUntil-now)/1000) : remaining;
    if (node.textContent !== text) node.textContent = text;
  });
  $$('[data-countdown]').forEach(node => { node.textContent = time(engine.countdown(node.dataset.countdown)); });
  displays.render(screen,!screen.hidden && !previewUntil,remaining,t,ui.locale);
  const clock = new Date(now).toTimeString().slice(0,5);
  if ($('#clock').textContent !== clock) $('#clock').textContent = clock;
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
  const headings = [t('Welcome to Tick Rest','欢迎使用 Tick Rest'),t('Choose a break plan','选择休息方案'),
    t('Choose a reminder style','选择提醒方式'),t('Ready when you are','准备就绪')];
  const items = (list, labels, value, type, descriptions = []) => `<div class="setup-choices">
    ${list.map((id,index)=> button(type,`${labels[index]}${descriptions[index] ? `<small>${descriptions[index]}</small>` : ''}`,
      `data-value="${id}" aria-pressed="${id === value}"`)).join('')}</div>`;
  const body = [
    `<p>${t('Build a habit of looking away, moving and taking breaks during computer work. You can adjust everything later in Settings.','在用电脑时养成定期远眺、起身活动和休息的习惯。你随时可以在设置中调整。')}</p>`,
    items(options.plan.slice(0,4),ui.labels.plan,setupPlan,'setupPlan',ui.descriptions),
    items(options.style,ui.labels.style,setupStyle,'setupStyle') +
      items(['auto','manual'],t(['Start automatically','Start manually'],['自动开始','手动开始']),setupManual ? 'manual' : 'auto','setupManual') +
      button('setupPreview',t('Preview reminder','预览提醒'),`class="link" ${engine.kind ? 'disabled' : ''}`),
    `<p>${t('Start real time mode to follow your plan, or try the short walkthrough with Quick demo.','使用正常计时按方案运行，或者先用快速体验试一次。')}</p>`,
  ][setupStep];
  setup.innerHTML = `<div class="setup-mark">${icon('leaf')} Tick Rest · ${setupStep+1}/4</div>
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

const actions = {
  menu: () => menu.hidden ? showMenu(true) : hideMenu(),
  hide: () => { $('#window').hidden = true; $('#restore').hidden = false; $('#restore').focus({preventScroll:true}); },
  restore: () => { resetWindow(); selectTab(tab); },
  zoom: () => { resetWindow(); $('#window').classList.toggle('zoom'); },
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
  },
  quick: () => { if (!engine.quick) { engine.quick = true; engine.reset(); } },
  real: () => { if (engine.quick) { engine.quick = false; engine.reset(); } },
  run: () => engine.phase === 'ready' ? start() : actions.pause(),
  reset: () => { engine.reset(); previewUntil = 0; },
  now: () => beginBreak(),
  short: () => beginBreak('short'),
  long: () => beginBreak('long'),
  pause: () => engine.setPause(!engine.paused),
  pause15: () => engine.setPause(Date.now()+900000),
  pause60: () => engine.setPause(Date.now()+3600000),
  pauseToday: () => { const tomorrow = new Date(); engine.setPause(tomorrow.setHours(24,0,0,0)); },
  restartRound: () => engine.restart(false),
  restartGroup: () => engine.restart(true),
  skip: () => engine.finish('skipped'),
  end: () => engine.finish('ended'),
  later: () => engine.postpone(),
  collapse: b => {
    resetCard();
    b.setAttribute('aria-expanded',String(!$('#card').classList.toggle('folded')));
  },
  restorePlan: () => { draft = preset(draft.basePlan || (draft.plan === 'custom' ? 'tickrest' : draft.plan)); renderSettings(); },
  cancelPlan: () => { draft = { ...reference }; renderSettings(); },
  cancelPending: () => { pending = null; resetDraft(s); renderSettings(); },
  applyPlan: () => applyPlan(draft),
  position: b => { apply('position',b.dataset.position); $('[data-position='+s.position+']')?.focus({preventScroll:true}); },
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
  gradientPreset: b => {
    const index = Number(b.dataset.index);
    appearance = backgroundFrom({ ...appearance, kind:index===5 ? 'radial' : 'linear', angle:45,
      centerX:50, centerY:50, radius:100, stops:stopList(gradientPresets[index]) },s);
    write('appearance',appearance);
    renderSettings();
  },
  addStop: () => {
    if (appearance.stops.length >= 5) return;
    const sorted = [...appearance.stops].sort((a,b)=>a.at-b.at);
    const pairs = sorted.slice(1).map((stop,i)=>({ gap:stop.at-sorted[i].at, at:Math.round((stop.at+sorted[i].at)/2), color:sorted[i].color }));
    const widest = pairs.sort((a,b)=>b.gap-a.gap)[0];
    setAppearance('stops',[...appearance.stops,{at:widest.at,color:widest.color}],true);
  },
  removeStop: b => { if (appearance.stops.length>2) setAppearance('stops',appearance.stops.filter((_,i)=>i!==Number(b.dataset.index)),true); },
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
    storageNotice = cleared ? t('Break statistics cleared.','已清除休息统计。') :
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
  if (!event.target.closest('#menu') && clicked?.dataset.act !== 'menu' || clicked?.closest('#menu')) hideMenu();
  if (!clicked) return;
  if (s.sound) unlockSound();
  tick();
  const { act, tab:name, day } = clicked.dataset;
  if (name) selectTab(name);
  if (day) {
    apply('days',s.days.includes(day) ? s.days.replace(day,'') : s.days+day);
    $('[data-day="'+day+'"]')?.focus({preventScroll:true});
  }
  if (act) actions[act]?.(clicked);
  update();
  save();
});

$('#app').addEventListener('input',event => {
  const field = event.target;
  if (field.dataset.appearance && field.type === 'range') setAppearance(field.dataset.appearance,field.valueAsNumber,false);
});

$('#app').addEventListener('change',event => {
  const field = event.target, value = settingValue(field);
  const {key, draft, appearance:aKey, stop, stats:statKey, display:displayKey} = field.dataset;
  if (field.id === 'mobile-tabs') selectTab(field.value);
  if (field.id === 'wallpaper-file') addWallpaper(field.files[0]);
  if (key) {
    tick();
    apply(key,key === 'manual' ? value === 'manual' : key === 'warning' ? Number(value) : value);
  }
  if (draft) editDraft(draft,value);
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

document.addEventListener('keydown',e => {
  if ($('dialog[open]')) return;
  if (e.key === 'Escape') {
    if (previewUntil) actions.closePreview();
    else if (!screen.hidden) engine.finish(engine.phase === 'waiting' ? 'skipped' : 'ended');
    else if (!menu.hidden) { hideMenu(); $('#status').focus(); }
    else desktop.classList.remove('expanded');
    update();
    save();
  }
});
for (const type of ['keydown','pointerdown','pointermove','wheel']) {
  document.addEventListener(type,() => { activity = Date.now(); },{passive:true});
}

mount();
loadWallpapers().then(items=>{ wallpapers=items; renderSettings(); }).catch(()=>{});
window.addEventListener('popstate',changeLanguage);
window.addEventListener('resize',()=>{ resetWindow(); resetCard(); });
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
