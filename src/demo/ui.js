import { dotColors, options, ranges, routine, validRoutine } from './core/settings.js';

import { dateRange, periods } from './core/history.js';
import { gradientPresets, solidPresets } from './core/background.js';
import { languageChoices, nativeText, resolveLanguage, translator } from './i18n.js';
import { wallpaperLimit } from './wallpapers.js';

const paths = {
  leaf: 'M2 3c5 5 13-2 18 6 5 10-7 15-14 8Q1 12 2 3ZM8 9c3 5 10 1 14 12',
  search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  shield:'M12 3 5 6v9q0 3 7 6 7-3 7-6V6ZM9 15v-4h6v4zM10 11V9a2 2 0 1 1 4 0v2',
  general:'M10 2h4l.5 3 2 .8L19 4l2 3-2 2 .8 2 2.2.5v3l-3 .5-.8 2 1.6 2-2.8 2-2-2-2 .7-.5 2.3h-3l-.5-3-2-.8-2 1.6L3 17l2-2-.7-2L2 12.5v-3l3-.5.8-2L4 5l3-2 2 2 1-3ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  plan:'M12 7V3A9 9 0 1 1 5 6.3M8 8l5 3-1 2Z',
  schedule:'M9 7a8 8 0 0 0 9 11A8 8 0 0 1 9 7Zm4-5h3l-3 4h3m2 1h3l-3 3h3m-7 1h2l-2 2h2',
  style:'M12 3C-2 3-2 21 12 21c8 0-2-7 6-7 7 0 5-11-6-11ZM7 10a1 1 0 1 1-2 0 1 1 0 0 1 2 0M12 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0M18 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0M11 14a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  stats:'M1 20v-9q0-1 1-1h3q1 0 1 1v9zM9.5 20V7q0-1 1-1h3q1 0 1 1v13zM18 20V4q0-1 1-1h3q1 0 1 1v16z',
  mac:'M3 4h18q1.5 0 1.5 1.5v12q0 1.5-1.5 1.5H3q-1.5 0-1.5-1.5v-12Q1.5 4 3 4ZM10 19v2h4v-2m-5 2h6',
  play: 'M7 4v16l13-8z', pause: 'M8 5v14M16 5v14',
  expand: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  collapse: 'M4 4l6 6M4 10h6V4m10 16-6-6m6 0h-6v6',
  unfold: 'M10 10 4 4m0 6V4h6m4 10 6 6m0-6v6h-6',
  close: 'M6 6l12 12M6 18 18 6', check: 'M4 12l5 5L20 6',
  arrow: 'M5 12h14m-6-6 6 6-6 6', back: 'M19 12H5m6-6-6 6 6 6',
  arrowUpRight: 'M7 17 17 7M8 7h9v9',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
  folder: 'M3 6h7l2 2h9v11H3z',
  copy: 'M8 8V4h12v13h-4M4 8h12v12H4z',
  share: 'M12 16V3m-5 5 5-5 5 5M5 14v6h14v-6',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zm4 0h3v7h-3m-4-3h3',
  seal: 'm12 2 2.2 1.5 2.7-.1 1.2 2.4 2.4 1.2-.1 2.7L22 12l-1.6 2.2.1 2.7-2.4 1.2-1.2 2.4-2.7-.1L12 22l-2.2-1.6-2.7.1-1.2-2.4-2.4-1.2.1-2.7L2 12l1.6-2.2-.1-2.7 2.4-1.2 1.2-2.4 2.7.1zM8 12l2.5 2.5L16 9',
  warning: 'M12 3 22 21H2L12 3Zm0 6v5m0 3v.1',
  eye: 'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  walk: 'M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 13l2-4 5-2 4 5 4 1M12 7l-2 7 5 3 1 5M10 14 8 19 4 22',
  wifi: 'M2 8q10-9 20 0M5 12q7-7 14 0M8 16q4-4 8 0M12 20h.1',
  privacy: 'M6 14V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 1 1 3 0v8-9a1.5 1.5 0 1 1 3 0v10-8a1.5 1.5 0 0 1 3 0v10l2-3q2-2 2 1l-4 7q-1 2-5 2-7 0-7-8Z',
  about: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.1',
  down: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  battery: 'M4 7h13q3 0 3 3v4q0 3-3 3H4q-3 0-3-3v-4q0-3 3-3ZM22 11v2M4 10h13v4H4z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  bluetooth: 'M6 6l12 12-6 4V2l6 4L6 18',
  control: 'M4 3h16a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6Zm0 12h16a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6ZM7 6h.01M17 18h.01',
  pauseCircle: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8v8m4-8v8',
  statusLeaf: 'M2 3C8 8 16 3 20 10c1 1.8 1.3 4.5.8 6.5C16 11 9 14 6 8.5c2.2 7.3 12.2 3.2 16.4 12l-2 1c-.7-1.6-1.9-3-3.2-3.9C9 21 1 16 2 3Z',
  chevron: 'm9 6 6 6-6 6',
  sidebar:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM9 4v16M5 7h1m-1 3h1m-1 3h1',
  gear: 'M10 3h4l.5 2.7 2 .9 2.3-1.6 2.2 2.7-1.8 2.2.3 2.3 2.5 1.3-.9 3.4-2.9-.2-1.6 1.6.1 2.8-3.5.8-1.2-2.5-2.2-.5-2.3 1.7L5 18l1.5-2.4-.9-2.1L3 13v-3l2.7-.7.8-2L5 5.2 7.8 3l2.2 1zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  info: 'M12 11v6m0-10v.1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  refresh: 'M21 8a9 9 0 0 0-16-2L2 9m0-5v5h5m-4 7a9 9 0 0 0 16 2l3-3m0 5v-5h-5',
  power: 'M12 3v9m6.4-6.4a9 9 0 1 1-12.8 0',
};
export const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
export const time = n => {
  if (!Number.isFinite(n)) return '—';
  const seconds = Math.max(0, Math.ceil(n));
  // Match Tick Rest's menu clock, including intervals of 60 minutes and longer.
  const components = [Math.floor(seconds / 60), seconds % 60];
  return components.map(x => String(x).padStart(2, '0')).join(':');
};

export const escape = value => String(value).replace(/[&<>"']/g, ch =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
export const button = (action, label, attrs = '') => `<button data-act="${action}" ${attrs}>${label}</button>`;
const row = (label, value) => `<div class="row"><span>${label}</span><b>${value}</b></div>`;
const section = (body,title = '',footer = '') => `<section class="native-section">
  ${title ? `<h3>${title}</h3>` : ''}<div class="native-card">${body}</div>
  ${footer ? `<p class="native-footer">${footer}</p>` : ''}</section>`;
const copy = (text,style='caption') => `<p class="${style}">${text}</p>`;
const line = body => `<div class="control-line">${body}</div>`;
const nativeRow = (title,description,control) => `<div class="native-row">
  <div class="native-row-copy"><b>${title}</b>${description ? `<span>${description}</span>` : ''}</div>
  <div class="native-row-control">${control}</div></div>`;
const action = (name,label,attrs='') => button(name,label,`class="native-button" ${attrs}`);
function toggle(title,checked,key,namespace='key') {
  return key ? `<input type="checkbox" role="switch" aria-label="${title}" data-${namespace}="${key}" ${checked?'checked':''}>` :
    button('nativeUnavailable','',`role="switch" aria-label="${title}" aria-checked="${checked}"`);
}
function picker(key,title,values,labels,active,namespace='key') {
  return `<span class="picker"><select data-${namespace}="${key}" aria-label="${title}">${values.map((value,i)=>
    `<option value="${escape(value)}" ${active===value?'selected':''}>${labels[i]}</option>`).join('')}</select>
    <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M5 6l3-3 3 3M5 10l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
}
function select(key,title,...args) {
  return nativeRow(title,'',picker(key,title,...args));
}
function field(key,title,type,value,{min,max,namespace='key',disabled}={}) {
  return `<label><span>${title}</span><input type="${type}" data-${namespace}="${key}" value="${escape(value)}"
    ${min!==undefined?`min="${min}" max="${max}"`:''} ${disabled?'disabled':''}></label>`;
}
function stepper(key,label,value,disabled=false,maximum) {
  const [min,max]=ranges[key];
  const step=key==='duration'?5:1;
  const namespace=key==='idleMinutes'?'key':'draft';
  return `<label class="stepper"><span>${label}</span><input type="number" data-${namespace}="${key}" value="${value}"
    min="${min}" max="${maximum??max}" step="${step}" ${disabled?'disabled':''}></label>`;
}
function colorEditor(key,title,value,namespace='appearance') {
  return `<div class="background-color-editor">${field(key,title,'color',value,{namespace})}
    <input type="text" data-hex-${namespace}="${key}" value="${escape(value.toUpperCase())}" maxlength="7" pattern="#[0-9a-fA-F]{6}" aria-label="${title} HEX"></div>`;
}

export function createUI(language, s) {
  const locale = resolveLanguage(s.locale,language);
  const pauseTime = new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit'});
  const t = translator(locale);
  const n = nativeText(locale);
  const home = language === 'zh-CN' ? '/zh-CN/' : '/';
  const alternate = language === 'zh-CN' ? '/demo/' : '/zh-CN/demo/';
  const alternateLabel = language === 'zh-CN' ? 'English' : '简体中文';
  const install = `<a class="install" href="${home}#download">${icon('down')}${t('Install for Mac','安装 Mac 版')}</a>`;
  const tabs = {
    general:n('settings.general'), plan:n('settings.rhythm'), schedule:n('settings.schedule'),
    style:n('settings.appearance'), mac:n('settings.displays'), stats:n('settings.overview'),
    privacy:n('settings.privacy'), about:n('settings.about'),
  };
  const choices = (prefix,values) => values.map(value=>n(prefix+'.'+value));
  const labels = {
    plan:choices('plan',options.plan), model:choices('timing',options.model),
    style:choices('style',options.style), theme:choices('theme',options.theme),
    tone:choices('sound',options.tone), size:choices('reminder.size',options.size),
    background:choices('background.type',options.background),
    position:choices('reminder.position',['topLeft','topCenter','topRight','middleLeft','center','middleRight','bottomLeft','bottomCenter','bottomRight']),
  };
  function duration(value) {
    const seconds=Math.max(0,Math.floor(value)), minutes=Math.floor(seconds/60);
    if (minutes>=60) return n('duration.hours_minutes',Math.floor(minutes/60),minutes%60);
    if (!minutes) return n('duration.seconds',seconds);
    return seconds%60 ? n('duration.minutes_seconds',minutes,seconds%60) : n('duration.minutes',minutes);
  }
  const setting = (key,title,help='') => nativeRow(title,help,picker(key,title,options[key],labels[key],s[key]));
  const check = (key,title,help='') => nativeRow(title,help,toggle(title,s[key],key));
  const unavailable = (title,help,on=false) => nativeRow(title,help,toggle(title,on));
  function kindTitle(p,kind) {
    if (p.model==='rounds') return n(kind==='short'?'plan.short_break':'plan.long_break');
    if (p.model==='single' && p.id!=='eye202020' && p.base!=='eye202020') return n('plan.break');
    return n('break.'+kind);
  }
  const planTitle = draft => draft.plan==='custom' && draft.basePlan ?
    n('plan.based_on',n('plan.'+draft.basePlan)) : n('plan.'+draft.plan);

  function plan({ draft, reference, pending }) {
    const p = routine(draft);
    const focus = p.model==='rounds', dual = p.model==='dual';
    const edit = (key,format,disabled=false) => stepper(key,n(format,key==='duration'?duration(draft[key]):draft[key]),
      draft[key],disabled,dual && key==='duration'?300:undefined);
    const source = draft.basePlan || draft.plan;
    const documentation = {
      eye202020:'https://www.aao.org/eye-health/tips-prevention/computer-usage',
      pomodoro:'https://www.pomodorotechnique.com/',
    }[source];
    const changed = JSON.stringify(draft)!==JSON.stringify(reference);
    const valid = validRoutine({ ...s, ...draft });
    const preset = row(n('plan.active'),planTitle(s)) +
      (pending ? copy(n('plan.pending',planTitle(pending)),'callout') + line(action('cancelPending',n('plan.cancel_pending'))) : '') +
      select('plan',n('plan.choose'),options.plan,labels.plan,draft.plan,'draft') +
      copy(n('plan.preset_help')) + line(`<strong>${planTitle(draft)}</strong>`) + copy(n('plan.reference')) +
      copy(n('plan.'+source+'.description'),'callout muted') +
      (documentation ? line(`<a class="native-link" href="${documentation}" target="_blank" rel="noopener">${n('plan.learn_more')}</a>`) : '') +
      copy(n('plan.health_note'));
    const enabled = (key,title) => nativeRow(title,'',toggle(title,draft[key],key,'draft'));
    const timing = (draft.plan==='custom' ?
      select('model',n('plan.model'),options.model,labels.model,draft.model,'draft') + copy(n('plan.custom_edit_help')) :
      row(n('plan.model'),n('timing.'+p.model)) + copy(n('plan.preset_edit_help'))) +
      (dual ? enabled('shortEnabled',n('break.short')) +
        edit('interval','rhythm.interval_minutes',!p.shortEnabled) + edit('duration','plan.break_duration',!p.shortEnabled) +
        enabled('longEnabled',n('break.long')) + edit('longInterval','rhythm.interval_minutes',!p.longEnabled) +
        edit('longDuration','rhythm.duration_minutes',!p.longEnabled) + copy(n('rhythm.merge_help')) :
        edit('interval',focus?'plan.focus_minutes':'plan.work_minutes') +
        edit('duration',focus?'plan.short_duration':'plan.break_duration') +
        (focus ? edit('longDuration','plan.long_minutes') + edit('rounds','plan.rounds') + copy(n('plan.rounds_help')) : ''));
    const behavior = copy(n('rhythm.help'),'callout') + copy(n('plan.actions_help')) +
      copy(n(focus?'plan.rounds_away':'plan.away_help')) + copy(n('plan.switch_help')) +
      `<details class="advanced"><summary>${n('plan.advanced')}</summary>${p.model==='single' ?
        edit('singleDelay','plan.postpone_minutes') : edit('delay','plan.postpone_short') + edit('longDelay','plan.postpone_long')}
        ${edit('limit','plan.postpone_limit')}${copy(n('plan.postpone_help'))}</details>`;
    const error = dual && p.interval>p.longInterval ? 'interval' : p.model!=='single' && p.duration>p.longDuration ?
      (focus?'round_duration':'duration') : 'prewarning';
    return section(preset) + section(timing) + section(behavior) + section(
      (!valid ? `<p class="validation" role="alert">${n('validation.'+error)}</p>` : '') +
      line(action('restorePlan',n('plan.restore')) + action('cancelPlan',n('common.cancel'),changed?'':'disabled') +
        action('applyPlan',n('plan.apply'),changed && valid?'':'disabled')));
  }

  function backgroundControls(a,wallpapers,selectedStop) {
    const control = (key,title,min=0,max=100) => {
      const stop = key.endsWith('.at');
      const value = stop ? a.stops[selectedStop].at : a[key];
      return `<label class="slider"><span>${title}</span><output>${value}</output>${key==='angle'?'°':'%'}
        <input type="range" style="--progress:${100*(value-min)/(max-min)}%" data-${stop?'stop':'appearance'}="${key}" min="${min}" max="${max}" value="${value}" aria-label="${title}"></label>`;
    };
    function swatches(name,colors,names,active) {
      return `<div class="named-swatches">${colors.map((color,i)=>{
        const background = Array.isArray(color) ? (i===5?'radial-gradient(circle,':'linear-gradient(135deg,')+color.join(',')+')' : color;
        return button(name,`<span style="background:${background}">${i===active?icon('check'):''}</span>${names[i]}`,
          `data-index="${i}" aria-pressed="${i===active}"`);
      }).join('')}</div>`;
    }
    const type = setting('background',n('background.type'));
    if (s.background==='solid') return section(type +
      swatches('solidPreset',solidPresets,choices('background.preset',['forest','ocean','twilight','graphite','sage','cream']),solidPresets.indexOf(s.color)) +
      colorEditor('color',n('background.custom_color'),s.color,'key'));
    const gradient = s.background==='gradient';
    const sources = choices('background.source',['desktop','system','custom']);
    const sourceKeys = ['desktop','builtIn','custom'];
    const scope = gradient ? n('background.type.gradient') : sources[sourceKeys.indexOf(a.source)];
    const protection = `<div class="protection">${control(gradient?'gradientShield':a.source+'Shield',n('background.protection_scope',scope))}
      ${action('protectionPreview',icon('search')+n('background.protection_preview'))}</div>`;
    if (gradient) {
      const names = choices('background.gradient_preset',['forest','ocean','twilight','sunset','mint','night']);
      const match = gradientPresets.findIndex((colors,i)=>a.stops.length===2 && (i===5)===(a.kind==='radial') &&
        colors.every((color,j)=>color===a.stops[j].color && a.stops[j].at===j*100));
      const geometry = a.kind==='linear' ? control('angle',n('background.angle'),0,359) +
        `<div class="angle-presets">${[0,45,90,135,180,270].map(deg=>action('anglePreset',deg+'°',`data-value="${deg}" aria-pressed="${a.angle===deg}"`)).join('')}</div>` :
        control('centerX',n('background.center_x')) + control('centerY',n('background.center_y')) +
        control('radius',n('background.radius'),10,200) + action('centerGradient',n('background.center'));
      const stops = a.stops.map((stop,i)=>button('selectStop','',`class="color-stop" style="left:${stop.at}%;background:${stop.color}"
        aria-label="${n('background.stop_accessibility',stop.at)}" aria-pressed="${selectedStop===i}" data-index="${i}"`)).join('');
      const rail = `<div class="gradient-rail" style="--stops:${[...a.stops].sort((x,y)=>x.at-y.at).map(stop=>`${stop.color} ${stop.at}%`).join(',')}">${stops}</div>`;
      return section(type + protection + swatches('gradientPreset',gradientPresets,names,match) +
        (match<0?copy(n('background.custom_gradient')):'') +
        select('kind',n('background.gradient_type'),['linear','radial'],choices('background.gradient',['linear','radial']),a.kind,'appearance') +
        `<div class="stop-editor">${rail}${line(action('addStop',n('background.add_stop'),a.stops.length>=5?'disabled':'') +
          action('removeStop',n('background.remove_stop'),`data-index="${selectedStop}" ${a.stops.length<=2?'disabled':''}`) +
          action('reverseStops',n('background.reverse')))}${copy(n('background.stops_help'))}</div>` +
        `<div>${colorEditor(selectedStop+'.color',n('background.stop_color'),a.stops[selectedStop].color,'stop')}
        ${control(selectedStop+'.at',n('background.stop_position'))}</div><div class="gradient-geometry">${geometry}</div>`);
    }
    const source = select('source',n('background.wallpaper_source'),sourceKeys,sources,a.source,'appearance');
    let library;
    if (a.source==='custom') {
      library = line(`<label class="native-button file-button">${n('background.add')}<input type="file" id="wallpaper-file"
        accept="image/png,image/jpeg,image/webp,image/avif" ${wallpapers.length>=wallpaperLimit?'disabled':''}></label>` +
        (a.custom?action('removeWallpaper',n('background.remove')):'')) +
        (wallpapers.length ? `<div class="wallpapers">${wallpapers.map(w=>
          button('chooseWallpaper',`<img src="${escape(w.url)}" alt=""><span>${escape(w.name)}</span>`,
            `aria-pressed="${a.custom===w.id}" data-id="${w.id}"`)).join('')}</div>` : copy(n('background.custom_empty')));
    } else if (a.source==='builtIn') {
      library = line(action('nativeUnavailable',n('background.sync')) + copy(t('System wallpaper sync is available in the macOS app.','系统壁纸同步仅在 macOS 应用中可用。'))) +
        `<div class="wallpapers">${['lake','dusk','forest'].map((id,i)=>button('builtInWallpaper',
          `<img src="/demo/lake.webp" alt="" class="${id}"><span>${t(['Lake','Dusk','Forest'],['湖畔','暮色','森林'])[i]}</span>`,
          `data-value="${id}" aria-pressed="${a.builtIn===id}"`)).join('')}</div>`;
    } else {
      library = line(action('nativeUnavailable',n('background.refresh')) + copy(t('The browser cannot read the macOS desktop wallpaper.','浏览器无法读取 macOS 桌面壁纸。')));
    }
    return section(type + protection + source + library +
      select('fit',n('background.fit'),['fill','fit','stretch'],choices('background.fit',['fill','fit','stretch']),a.fit,'appearance') +
      colorEditor('base',n('background.base_color'),a.base) +
      (a.fit==='fill' ? `<div class="gradient-geometry">${control('positionX',n('background.position_x'))}
        ${control('positionY',n('background.position_y'))}${action('centerWallpaper',n('background.center'))}</div>` : '') +
      (a.fit==='stretch' ? copy(n('background.stretch_help')) : ''));
  }

  function style({ appearance:a, wallpapers, hasBreak, selectedStop=0 }) {
    const overlay = s.style==='overlay';
    const positions = options.position.map((pos,i)=>button('position','<i></i>',
      `data-position="${pos}" aria-label="${labels.position[i]}" title="${labels.position[i]}" aria-pressed="${pos===s.position}"`)).join('');
    const warnings = [...new Set([0,10,30,60,s.warning])];
    const preview = action('preview',n(overlay?'background.full_preview':'reminder.preview'),hasBreak?'disabled':'');
    const drag = s.background==='wallpaper' && a.fit==='fill' ? 'image' : s.background==='gradient' && a.kind==='radial' ? 'center' : '';
    const p = routine(s);
    const card = `<div class="center">${icon(p.shortEnabled?'leaf':'walk')}<span>${kindTitle(p,p.shortEnabled?'short':'long')}</span>
      <b>00:05</b><span>${n('rest.preview')}</span><span>${n('common.close')}</span></div>`;
    const header = `<div class="style-preview-sticky">${section(
      `<div class="native-preview-heading"><b>${n('background.title')}</b><span class="native-button-pair">${preview}${action('resetBackground',n('background.reset'))}</span></div>
      <div class="preview-body"><div class="preview-frame"><div class="preview ${s.background}" ${drag?`data-adjust="${drag}"`:''}>${card}</div></div>
      ${drag?copy(n('background.drag_'+drag)):''}</div>`)}</div>`;
    const enlarged = `<dialog id="protection-preview" class="protection-popover">
      <div class="native-preview-heading"><b>${n('background.protection_preview')}</b>${action('closeProtectionPreview',n('common.close'))}</div>
      <div class="preview ${s.background}"><div class="center">${n('background.protection_sample')}</div></div>${copy(n('background.protection_help'))}</dialog>`;
    return section(`<div class="style-selection">${setting('style',n('reminder.style'))}${copy(n('reminder.style_help'))}</div>`) +
      (overlay ? header + backgroundControls(a,wallpapers,selectedStop) + enlarged : '') +
      section((overlay?'':setting('size',n('reminder.size'),n('reminder.size_help')) +
        nativeRow(n('reminder.position'),labels.position[options.position.indexOf(s.position)]+'<br>'+n('reminder.position_help'),
          `<div class="position-picker" role="group" aria-label="${n('reminder.position')}">${positions}</div>`)) +
        nativeRow(n('reminder.start_mode'),n('reminder.start_mode_help'),picker('manual',n('reminder.start_mode'),['auto','manual'],
          [n('start_mode.automatic'),n('start_mode.manual')],s.manual?'manual':'auto')) + (overlay?'':line(preview))) +
      section(select('warning',n('reminder.prewarning'),warnings,warnings.map(v=>v?n('duration.seconds',v):n('common.off')),s.warning) +
        check('sound',n('reminder.sound'),n('reminder.sound_help')) + setting('tone',n('reminder.sound_type')) +
        line(action('testSound',n('reminder.test_sound'))) + copy(n('plan.actions_help')));
  }

  function general({ permission, sampler }) {
    const dots = Object.keys(dotColors);
    const colors = `<fieldset class="status-color-list" ${s.showDot?'':'disabled'}>
      ${copy(n('general.status_dot_colors'))}${dots.map(key=>field(key,n('status_dot.'+key),'color',s[key])).join('')}
      ${line(action('resetDots',n('general.status_dot_reset')))}</fieldset>`;
    const preferences = setting('theme',n('general.theme')) +
      nativeRow(n('general.language'),n('general.language_help'),picker('locale',n('general.language'),languageChoices.slice(1),
        [n('language.system'),...languageChoices.slice(2).map(id=>nativeText(id)('language.native_name'))],s.locale==='site'?language:s.locale));
    const status = {granted:n('permission.allowed'),denied:n('permission.denied'),
      default:n('permission.unknown'),unsupported:t('Unavailable','不支持')}[permission];
    const notifications = nativeRow(n('general.notifications'),n('general.notifications_help'),`<span class="muted">${status}</span>`) +
      (permission==='granted' ? check('notifications',t('Send advance warnings','发送休息预告')) :
        line(permission==='default' ? action('notifications',n('general.request_notifications')) :
          action('nativeUnavailable',n('general.notification_settings'))));
    return section(unavailable(n('general.login'),n('general.login_help'))) +
      section(check('showCountdown',n('general.countdown'),n('general.countdown_help')) +
        check('showDot',n('general.status_dot'),n('general.status_dot_help')) + colors,n('general.menu_bar')) +
      section(preferences) + section(notifications) + sampler();
  }

  function schedule() {
    const weekday = new Intl.DateTimeFormat(locale,{weekday:'short'});
    const full = new Intl.DateTimeFormat(locale,{weekday:'long'});
    const days = Array.from({length:7},(_,i)=>{
      const date=new Date(2024,8,1+i);
      return `<button data-day="${i}" aria-label="${full.format(date)}" aria-pressed="${s.days.includes(i)}">${weekday.format(date)}</button>`;
    }).join('');
    return section(check('schedule',n('schedule.enabled'),n('schedule.help')) +
      `<fieldset class="work-hours" ${s.schedule?'':'disabled'}><div class="days">${days}</div>
      <div class="schedule-times">${field('start',n('schedule.start'),'time',s.start)}${field('end',n('schedule.end'),'time',s.end)}</div></fieldset>` +
      copy(n('schedule.overnight'))) +
      section(check('idle',n('schedule.idle'),n('schedule.idle_help')) +
        stepper('idleMinutes',n('schedule.idle_minutes',s.idleMinutes),s.idleMinutes,!s.idle) +
        unavailable(n('schedule.fullscreen'),n('schedule.fullscreen_help'),true));
  }

  function stats({ history,period,customStart,customEnd,sample }) {
    const range = dateRange(period,Date.now(),customStart,customEnd);
    const metrics = sample ? { usage:18520,rest:850,completed:8,skipped:3,focusCompleted:4,ended:2,natural:725,postponed:2 } : history.summary(range);
    const dateLabel = day => new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(day+'T12:00:00'));
    const tiles = [['overview.usage',duration(metrics.usage)],['overview.completed',n('overview.count',metrics.completed)],
      ['overview.rest',duration(metrics.rest)],['overview.skipped',n('overview.count',metrics.skipped)],
      ['plan.focus_completed',n('overview.count',metrics.focusCompleted)],['plan.ended_count',n('overview.count',metrics.ended)]];
    const dates = {min:range.min,max:range.max,namespace:'stats'};
    return section(`<div class="overview">${select('period',n('overview.period'),periods,choices('overview.period',periods),period,'stats')}
      ${period==='custom'?`<div>${field('start',n('overview.start_date'),'date',range.start,dates)}
        ${field('end',n('overview.end_date'),'date',range.end,dates)}</div>`:''}
      ${copy(n('overview.dates',dateLabel(range.start),dateLabel(range.end)),'callout')}
      ${copy(n('overview.help'),'callout muted')}
      ${sample ? copy(t('Showing example data.','当前为示例数据。')) : !Object.values(metrics).some(Boolean)?copy(n('overview.empty'),'callout muted'):''}
      <div class="metrics">${tiles.map(([title,metric])=>`<div><span>${n(title)}</span><b>${metric}</b></div>`).join('')}</div>
      ${copy(n('overview.natural',duration(metrics.natural)),'callout')}
      <div>${copy(n('overview.retention'))}${copy(n('overview.disclaimer'))}</div></div>`) +
      line(action('sample',sample?t('My statistics','我的统计'):t('Example data','示例数据')));
  }

  function mac({ displays,availableDisplays }) {
    const connected = displays.connected;
    const current = t('This browser window','当前浏览器窗口');
    const label = (item,i) => escape(item.screen.label || (t('Display','显示器')+' '+(i+1)));
    const identify = (item,i) => item.current ? action('identify',n('displays.identify')) :
      item.companion ? action('identifyDisplay',n('displays.identify'),`data-index="${i}"`) :
        action('openDisplay',t('Open reminder window','打开提醒窗口'),`data-index="${i}"`);
    const target = connected.findIndex(item=>item.key===displays.selected);
    const scopes = ['all','current','selected'];
    const scope = select('scope',n('displays.scope'),scopes,choices('display',scopes),displays.scope,'display');
    const selection = displays.scope==='selected' ?
      nativeRow(n('displays.selected'),'',picker('selection',n('displays.selected'),connected.length?connected.map(item=>item.key):[''],
        connected.length?connected.map(label):[current],displays.selected,'display') +
        (target>=0?identify(connected[target],target):action('identify',n('displays.identify')))) + copy(n('displays.selected_help')) : '';
    const screens = connected.length ? connected.map((item,i)=>line(icon('mac')+label(item,i)+identify(item,i))).join('') :
      line(icon('mac')+current+action('identify',n('displays.identify')));
    return section(scope+selection+copy(n('displays.help'))) +
      section(copy(n('displays.connected',connected.length||1),'callout') + screens) + section(copy(n('displays.limitations'))) +
      copy(t('Open a reminder window on each additional display you want to use. Keep those windows open. If a selected window is closed, reminders return here.',
        '请为每个需要显示提醒的额外显示器打开一个提醒窗口并保持打开。如果指定窗口关闭，提醒将回到这里。')) +
      line((availableDisplays && !connected.length?action('detectDisplays',t('Detect connected displays','检测连接的显示器')):'') +
        action('fullscreen',t('Toggle browser full screen','切换浏览器全屏')));
  }

  function privacy({ storageNotice }) {
    return section(line(icon('shield')+`<strong>${n('data.local')}</strong>`) +
      copy(n('data.help'),'callout muted') + copy(n('data.retention'))) +
      section(copy(n('data.directory'),'callout') + line('<code class="native-path">~/Library/Application Support/Tick Rest</code>') +
        line(action('nativeUnavailable',n('data.open_directory'))) + line(action('confirmClear',n('data.clear'))) +
        (storageNotice?`<p class="native-inline-success">${icon('check')}${storageNotice}</p>`:''));
  }

  function about() {
    const repo = 'https://github.com/fthux/tick-rest-macos';
    const email = 'penleymcleod@gmail.com';
    const website = 'https://tick-rest.fthux.com';
    const link = (url,label,style='native-link') => `<a class="${style}" href="${url}" target="_blank" rel="noopener">${label}</a>`;
    const application = row(n('about.package'),t('Browser preview · Web edition','浏览器预览 · Web 版'));
    const update = `<div class="update-panel">${nativeRow(n('update.idle'),'',action('nativeUnavailable',n('update.check')))}
      ${link(repo+'/releases',n('update.history'),'native-button')}</div>` +
      unavailable(n('update.automatic_install'),'');
    const star = n('about.star_message').replace('Star',link(repo,'Star'));
    const source = nativeRow(n('about.source'),n('about.source_description'),link(repo,n('about.view_github')));
    const feedback = nativeRow(n('about.website'),website,link(website,n('about.open_website'))) +
      nativeRow(n('about.report_bug'),n('about.feedback_description'),link(repo+'/issues',n('about.open_issue'))) +
      nativeRow(n('about.email'),email,`<span class="native-button-pair">${action('copyEmail',icon('copy')+n('about.copy_email'))}
        <a class="native-button" href="mailto:${email}">${n('about.send_email')}</a></span>`);
    const share = nativeRow(n('about.share_app'),n('about.share_description'),
      `<div class="native-share">${button('shareMenu',icon('share')+n('about.share')+icon('chevron'),'aria-expanded="false"')}
        <div class="native-share-menu" hidden>
          ${action('share',icon('share')+n('about.share'))}
          ${action('copyShareLink',icon('copy')+n('about.copy_link'))}
          ${action('nativeUnavailable',icon('qr')+n('about.qr_code'))}
        </div></div>`);
    return `<header class="native-about-header">
      <img src="/images/app-icon.png" width="88" height="88" alt="">
      <h1>Tick Rest</h1>
      <p>${n('about.version_short','1.0.3','4')}</p>
      <p>${n('about.description')}</p>
    </header>` +
      section(application,n('about.group.application'),n('about.health')) +
      section(update,n('update.title'),n('update.auto_help')) + section(source,n('about.group.open_source'),star) +
      section(feedback,n('about.group.feedback')) + section(share,n('about.group.sharing')) +
      section(row(n('about.created_by'),'fthux'),n('about.group.credits')) +
      `<p class="native-copyright">© ${new Date().getFullYear()} fthux. ${t('All rights reserved.','保留所有权利。')}</p>
      <div class="form-actions native-about-actions">${install}<a class="language" href="${alternate}">${alternateLabel}</a></div>`;
  }
  return { t,n,home,alternate,alternateLabel,locale,pauseTime,install,tabs,duration,kindTitle,planTitle,labels,
    views:{plan,general,style,schedule,stats,mac,privacy,about} };
}
