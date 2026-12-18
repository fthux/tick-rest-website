import { dotColors, options, ranges, routine, validRoutine } from './core/settings.js';

import { dateRange, periods } from './core/history.js';
import { gradientPresets, solidPresets } from './core/background.js';
import { languageChoices, resolveLanguage, translator } from './i18n.js';
import { wallpaperLimit } from './wallpapers.js';

const paths = {
  leaf: 'M20 4C9 1 2 6 5 14c3 8 15 5 15-10Z M5 20l10-10M9 15v-5',
  general: 'M3 7h4m5 0h9M3 17h10m5 0h3M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  plan: 'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 14l4-4M10 2h4M12 2v4M18 8l2-2',
  schedule: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
  style: 'M3 4h18v16H3zM3 9h18M6 6.5h.2m3 0h.2M14 13h4v4h-4z',
  stats: 'M4 20V11h3v9zM11 20V4h3v16zM18 20V8h3v12z',
  mac: 'M3 4h18v13H3zM12 17v4m-4 0h8',
  play: 'M7 4v16l13-8z', pause: 'M8 5v14M16 5v14',
  expand: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  collapse: 'M4 4l6 6M4 10h6V4m10 16-6-6m6 0h-6v6',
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
  privacy: 'M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6zM9 12l2 2 4-4',
  about: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.1',
  down: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  battery: 'M4 7h13q3 0 3 3v4q0 3-3 3H4q-3 0-3-3v-4q0-3 3-3ZM22 11v2M4 10h13v4H4z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  bluetooth: 'M6 6l12 12-6 4V2l6 4L6 18',
  control: 'M4 3h16a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6Zm0 12h16a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6ZM7 6h.01M17 18h.01',
  pauseCircle: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8v8m4-8v8',
  statusLeaf: 'M2 3C8 8 16 3 20 10c1 1.8 1.3 4.5.8 6.5C16 11 9 14 6 8.5c2.2 7.3 12.2 3.2 16.4 12l-2 1c-.7-1.6-1.9-3-3.2-3.9C9 21 1 16 2 3Z',
  chevron: 'm9 6 6 6-6 6',
  sidebar: 'M3 5h18v14H3zM9 5v14M5 8h2m-2 3h2',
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
const group = content => `<div class="group">${content}</div>`;
const row = (label, value) => `<div class="row"><span>${label}</span><b>${value}</b></div>`;
const heading = title => `<h3 class="group-title">${title}</h3>`;
const nativeSection = (title, body, footer = '') => `<section class="native-section">
  <h3>${title}</h3><div class="native-card">${body}</div>${footer ? `<p class="native-footer">${footer}</p>` : ''}
  </section>`;
const nativeRow = (title, description, control) => `<div class="native-row">
  <div class="native-row-copy"><b>${title}</b>${description ? `<span>${description}</span>` : ''}</div>
  <div class="native-row-control">${control}</div></div>`;
const nativeAction = (label, action = 'nativeUnavailable', attrs = '') => {
  const extraClass = attrs.match(/class="([^"]*)"/)?.[1] || '';
  const rest = attrs.replace(/class="[^"]*"/,'');
  return `<button type="button" class="native-button ${extraClass}" data-act="${action}" ${rest}>${label}</button>`;
};
const nativeToggle = (label, checked = false, attrs = '') =>
  `<button type="button" class="native-toggle" role="switch" aria-label="${label}" aria-checked="${checked}" data-act="nativeUnavailable" ${attrs}><i></i></button>`;
function select(key, title, values, labels, active, namespace = 'key') {
  return `<label><span>${title}</span><select data-${namespace}="${key}">${values.map((value,i) =>
    `<option value="${value}" ${active === value ? 'selected' : ''}>${labels[i]}</option>`).join('')}</select></label>`;
}
function field(key, title, type, value, { min, max, step, unit = '', disabled, namespace = 'key' } = {}) {
  const attrs = type === 'checkbox' ? `role="switch" ${value ? 'checked' : ''}` : `value="${value}"`;
  return `<label><span>${title}</span><span class="input-unit"><input type="${type}" data-${namespace}="${key}" ${attrs}
    ${min !== undefined ? `min="${min}"` : ''} ${max !== undefined ? `max="${max}"` : ''}
    ${step ? `step="${step}"` : ''} ${disabled ? 'disabled' : ''}>${unit}</span></label>`;
}
function colorEditor(key, title, value, namespace = 'appearance') {
  return `<div class="background-color-editor"><label><span>${title}</span><input type="color" data-${namespace}="${key}" value="${escape(value)}"></label>
    <label class="hex-color"><span>HEX</span><input type="text" data-hex-${namespace}="${key}" value="${escape(value)}" maxlength="7" pattern="#[0-9a-fA-F]{6}" aria-label="${title} HEX"></label></div>`;
}

export function createUI(language, s) {
  const locale = resolveLanguage(s.locale,language);
  const pauseTime = new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit'});
  const t = translator(locale);
  const home = language === 'zh-CN' ? '/zh-CN/' : '/';
  const alternate = language === 'zh-CN' ? '/demo/' : '/zh-CN/demo/';
  const alternateLabel = language === 'zh-CN' ? 'English' : '简体中文';
  const install = `<a class="install" href="${home}#download">${icon('down')}${t('Install for Mac','安装 Mac 版')}</a>`;
  const tabs = {
    general: t('General','通用'), plan: t('Break plans','休息计划'), schedule: t('Work schedule','时段'),
    style: t('Reminders','样式'), mac: t('Displays','显示器'), stats: t('Overview','概览'),
    privacy: t('Privacy','隐私'), about: t('About','关于'),
  };
  const labels = {
    plan: t(['Tick Rest','20-20-20 eye care','50 / 10','Pomodoro','Custom'],['Tick Rest 默认','20-20-20 护眼','50/10 工作节奏','番茄工作法','自定义']),
    model: t(['Two timers','Single timer','Focus rounds'],['双计时','单计时','专注轮次']),
    style: t(['Full screen','Small window'],['全屏提醒','小窗提醒']),
    theme: t(['System','Light','Dark'],['跟随系统','浅色','深色']),
    tone: ['Glass','Ping','Pop','Tink','Purr','Hero'],
    size: t(['Standard','Small','Mini'],['标准','小号','迷你']),
    background: t(['Wallpaper','Gradient','Solid color'],['壁纸','渐变','纯色']),
    position: t(['Top left','Top center','Top right','Middle left','Center','Middle right','Bottom left','Bottom center','Bottom right'],
      ['左上','顶部居中','右上','左侧居中','居中','右侧居中','左下','底部居中','右下']),
  };
  const descriptions = t([
    'Tick Rest’s own plan. By default, rest your eyes for 20 seconds every 20 minutes and move for 5 minutes every 60 minutes. Short breaks do not reset the long-break timer.',
    'Every 20 minutes, look at something about 20 feet away for 20 seconds.',
    'A common eye-care suggestion. Every 20 minutes, look at something about 20 feet away for at least 20 seconds. Evidence for this exact timing is limited.',
    'A common work and rest schedule. Work for 50 minutes, then take 10 minutes for movement. These adjustable durations are a starting point, not a medical standard.',
    'A time-management method. Focus for 25 minutes, then take a 5-minute short break. After the fourth focus period, take a 15-minute long break.',
  ], [
    'Tick Rest 自有方案。默认每工作 20 分钟护眼休息 20 秒，每累计工作 60 分钟活动休息 5 分钟。短休息不会清空长休息计时。',
    '常见护眼建议：每工作 20 分钟，望向约 6 米外至少 20 秒。这一精确时间组合的研究证据有限。',
    '常见的工作与休息安排：工作 50 分钟，活动休息 10 分钟。具体时长可调整，并非医学标准。',
    '时间管理方法。默认专注 25 分钟，短休息 5 分钟；完成第 4 段专注后，改为长休息 15 分钟。',
  ]);
  const min = t(' min',' 分钟'), sec = t(' sec',' 秒');
  const duration = value => {
    const n = Math.max(0, Math.round(value));
    const hour = Math.floor(n / 3600), minute = Math.floor(n / 60) % 60, second = n % 60;
    return [hour && hour + t(' hr',' 小时'), minute && minute + min, (second || !n) && second + sec].filter(Boolean).join(' ');
  };
  const setting = (key, title) => select(key, title, options[key], labels[key], s[key]);
  const check = (key, title) => field(key, title, 'checkbox', s[key]);
  const number = (key, title, unit, namespace = 'key', value = s[key], disabled = false, ceiling) =>
    field(key, title, 'number', value, { min: ranges[key][0], max: ceiling ?? ranges[key][1], unit, namespace, disabled });
  const short = t('Eye break','远眺休息'), long = t('Movement break','起身活动');
  function kindTitle(p, kind) {
    if (p.model === 'rounds') return kind === 'short' ? t('Short break','短休息') : t('Long break','长休息');
    if (kind === 'long') return long;
    return p.model === 'dual' || p.id === 'eye202020' || p.base === 'eye202020' ? short : t('Break','休息');
  }
  const planTitle = draft => {
    const base = labels.plan[options.plan.indexOf(draft.basePlan)];
    return draft.plan === 'custom' && base ? t('Custom · {name}','自定义 · {name}').replace('{name}',base) :
      labels.plan[options.plan.indexOf(draft.plan)];
  };

  function plan({ draft, reference, pending }) {
    const p = routine(draft);
    const focus = p.model === 'rounds', dual = p.model === 'dual';
    const edit = (key, title, unit = min, disabled = false, ceiling) =>
      number(key, title, unit, 'draft', draft[key], disabled, ceiling);
    const source = draft.basePlan || draft.plan;
    const description = descriptions[options.plan.indexOf(source)];
    const documentation = { pomodoro: 'https://www.pomodorotechnique.com/' }[source];
    const changed = JSON.stringify(draft) !== JSON.stringify(reference);
    const valid = validRoutine({ ...s, ...draft });
    return nativeSection(t('Plan','方案'),group(row(t('Active plan','当前方案'),planTitle(s)) +
      (pending ? row(t('Applies after this break','本次休息后生效'),planTitle(pending)) + button('cancelPending',t('Cancel pending plan','取消待应用方案'),'class="link"') : '') +
      select('plan',t('Preset plan','预设方案'),options.plan,labels.plan,draft.plan,'draft') +
      `<p class="native-card-copy subdued">${t('Choosing a preset fills in its timing model, intervals, rounds and postponement rules.','选择预设会填入计时方式、间隔、轮数和延后规则。')}</p>` +
      `<b class="native-plan-name">${planTitle(draft)}</b><p class="native-card-copy subdued">${description || t('Choose a timing model and adjust its intervals and postponement rules.','选择计时方式，并调整间隔和延后规则。')}</p>` +
      (documentation ? `<a class="link" href="${documentation}" target="_blank" rel="noopener">${t('Learn more','了解更多')}</a>` : '') +
      `<p class="native-card-copy subdued">${t('These plans are different starting points, not a ranking of health benefits. A timer cannot confirm that you rested your eyes or moved around.','这些方案是不同的使用起点，不代表健康效果排名。计时器无法确认你是否真正远眺或起身活动。')}</p>`)) +
      nativeSection(t('Timing','计时'),group((draft.plan === 'custom' ? select('model',t('Timing model','计时方式'),options.model,labels.model,draft.model,'draft')
        : row(t('Timing model','计时方式'),labels.model[options.model.indexOf(p.model)])) +
      (dual ? field('shortEnabled',short,'checkbox',draft.shortEnabled,{namespace:'draft'}) : '') +
      edit('interval',focus ? t('Focus interval','专注时长') : t('Work interval','工作间隔'),min,dual && !p.shortEnabled) +
      edit('duration',kindTitle(p,'short'),sec,dual && !p.shortEnabled,dual ? 300 : undefined) +
      (dual ? field('longEnabled',long,'checkbox',draft.longEnabled,{namespace:'draft'}) +
        edit('longInterval',t('Movement interval','活动间隔'),min,!p.longEnabled) : '') +
      (p.model === 'single' ? '' : edit('longDuration',kindTitle(p,'long'),min,dual && !p.longEnabled)) +
      (focus ? edit('rounds',t('Rounds per group','每组轮次'),'') : '') +
      (!valid ? `<p class="validation" role="alert">${t('Check the timing ranges. A long break cannot be shorter than a short break. Advance warning must be shorter than the work interval.','请检查取值范围。长休息不能短于短休息，提前预告须短于工作间隔。')}</p>` : '') +
      `<p class="native-card-copy subdued">${t('Break intervals count accumulated computer use, excluding rest, pauses and time away.','休息间隔按累计电脑使用时间计算，不包含休息、暂停和离席。')}</p>`)) +
      nativeSection(t('Break behavior','休息行为'),group(`<p>${t('Postponing keeps this break and reminds you again, subject to the limit. Skipping ends it and continues work.','延后会保留本次休息并再次提醒，次数受上限限制。跳过会结束休息并继续工作。')}</p>
      <p class="native-card-copy subdued">${t('When away time is detected, a long enough absence can count toward a break. Lock and sleep also pause timers.','识别离席后，足够长的离开可以抵扣休息。锁屏和睡眠也会暂停计时。')}</p>
      <p class="native-card-copy subdued">${t('Applying a plan starts a new timing cycle. During a break, the new plan takes effect after the break is completed or skipped.','应用方案会开始新的计时周期。休息中修改方案会在本次休息完成或跳过后生效。')}</p>
      <details class="advanced"><summary>${t('Advanced plan settings','高级方案设置')}</summary>${group(
        (p.model === 'single' ? edit('singleDelay',t('Postpone duration','延后时间')) :
          edit('delay',t('Short break snooze','短休息延后')) + edit('longDelay',t('Long break snooze','长休息延后'))) +
        edit('limit',t('Snoozes per break','每次休息最多延后次数'),''))}
        <p class="native-card-copy subdued">${t('A limit of zero disables postponement. Skip remains available and resumes work.','延后次数设为 0 会禁用延后。跳过始终可用，点击后继续工作。')}</p></details></div>`)) +
      nativeSection(t('Apply plan','应用方案'),group(`<div class="form-actions">${button('restorePlan',t('Restore plan defaults','恢复方案默认值'))}
      ${button('cancelPlan',t('Cancel','取消'),changed ? '' : 'disabled')}
      ${button('applyPlan',t('Apply plan','应用方案'),`class="primary" ${changed && valid ? '' : 'disabled'}`)}</div>`));
  }

  function backgroundControls(a, wallpapers) {
    const value = (key, title, type = 'range', opts = {}) => field(key, title, type, a[key],
      { min: 0, max: 100, ...opts, namespace: 'appearance' });
    const solidNames = t(['Forest green','Deep ocean','Twilight','Graphite','Sage','Warm cream'],['森林绿','深海蓝','暮光紫','石墨灰','鼠尾草','暖米白']);
    const gradientNames = t(['Forest mist','Ocean glow','Purple twilight','Sunset','Morning mint','Night halo'],['森林晨雾','深海微光','紫色暮光','日落暖霞','清晨薄荷','夜空光晕']);
    const swatches = (action, colors, label, names = [], active = -1) => `<div class="swatches named-swatches" role="group" aria-label="${label}">${colors.map((color,i) =>
      `<button type="button" data-act="${action}" data-index="${i}" aria-pressed="${i===active}" aria-label="${names[i] || label+' '+(i+1)}" title="${names[i] || ''}"><span style="background:${Array.isArray(color) ? `linear-gradient(135deg,${color.join(',')})` : color}"></span><small>${names[i] || ''}</small></button>`).join('')}</div>`;
    const protection = value(s.background === 'gradient' ? 'gradientShield' : a.source+'Shield',t('Text protection strength','文字保护强度')) +
      `<button type="button" class="link" data-act="protectionPreview">${icon('eye')}${t('Enlarged text preview','文字区域放大预览')}</button>` +
      `<p class="native-card-copy subdued">${t('This adjusts the local dark backing behind reminder text and buttons.','只调整提醒文字和按钮后方的局部暗色遮罩。')}</p>`;
    if (s.background === 'solid') return nativeSection(t('Solid background','纯色背景'),group(
      colorEditor('color',t('Custom color','自定义颜色'),s.color,'key') +
      swatches('solidPreset',solidPresets,t('Color preset','纯色预设'),solidNames,solidPresets.indexOf(s.color))));
    if (s.background === 'gradient') {
      const gradient = select('kind',t('Gradient type','渐变类型'),['linear','radial'],t(['Linear','Radial'],['线性','径向']),a.kind,'appearance');
      const geometry = a.kind === 'linear' ? value('angle',t('Gradient angle','渐变方向'),'range',{max:360,unit:'°'}) +
        `<div class="angle-presets">${[0,45,90,135,180,270].map(deg=>button('anglePreset',deg+'°',`data-value="${deg}" aria-pressed="${a.angle===deg}"`)).join('')}</div>` :
        value('centerX',t('Center · horizontal position','中心 · 水平位置')) + value('centerY',t('Center · vertical position','中心 · 垂直位置')) +
        value('radius',t('Spread','扩散范围'),'range',{min:10,max:200,unit:'%'}) + button('centerGradient',t('Reset center','恢复居中'),'class="link"');
      const stops = a.stops.map((stop, index) => `<div class="color-stop">${colorEditor(index+'.color',t('Stop {n}','色标 {n}').replace('{n}',index+1),stop.color,'stop')}
        ${field(index+'.at',t('Position','位置'),'number',stop.at,{min:0,max:100,unit:'%',namespace:'stop'})}
        ${button('removeStop','×',`data-index="${index}" aria-label="${t('Remove color stop','删除色标')} ${index+1}" ${a.stops.length <= 2 ? 'disabled' : ''}`)}</div>`).join('');
      const rail = `<div class="gradient-rail" style="--gradient:${a.stops.slice().sort((x,y)=>x.at-y.at).map(stop=>`${stop.color} ${stop.at}%`).join(',')}">${a.stops.map((stop,index)=>`<span style="left:${stop.at}%" title="${t('Stop {n}','色标 {n}').replace('{n}',index+1)}"></span>`).join('')}</div>`;
      return nativeSection(t('Gradient background','渐变背景'),group(gradient + geometry + protection +
        swatches('gradientPreset',gradientPresets,t('Gradient preset','渐变预设'),gradientNames,gradientPresets.findIndex(colors=>a.stops.length===2&&colors[0]===a.stops[0].color&&colors[1]===a.stops[1].color))) +
        `<h3 class="native-subheading">${t('Custom gradient','自定义渐变')}</h3>` + group(
        `<p class="native-card-copy subdued">${t('Choose a stop color and position. Gradients support two to five stops.','选择色标颜色和位置，支持 2 到 5 个色标。')}</p>${rail}${stops}` +
        `<div class="form-actions">${button('addStop',t('Add a color stop','添加色标'),a.stops.length >= 5 ? 'disabled' : '')}
        ${button('reverseStops',t('Reverse colors','反转色标'))}</div>`));
    }
    const chooseSource = select('source',t('Wallpaper source','壁纸来源'),['desktop','builtIn','custom'],
      t(['Current desktop','macOS system wallpapers','Custom wallpapers'],['跟随当前桌面','macOS 系统壁纸','自定义壁纸']),a.source,'appearance');
    const library = a.source === 'custom' ? `<div class="wallpapers">${wallpapers.map(w =>
        button('chooseWallpaper',`<img src="${escape(w.url)}" alt=""><span>${escape(w.name)}</span>`,
          `aria-pressed="${a.custom === w.id}" data-id="${w.id}"`)).join('')}</div>
      <label>${t('Import image','导入图片')}<input type="file" id="wallpaper-file" accept="image/png,image/jpeg,image/webp,image/avif"
        ${wallpapers.length >= wallpaperLimit ? 'disabled' : ''}></label>
      ${a.custom ? button('removeWallpaper',t('Remove selected image','删除所选图片'),'class="link"') : ''}`
      : a.source === 'builtIn' ? select('builtIn',t('Wallpaper','壁纸'),['lake','dusk','forest'],
        t(['Lake','Dusk','Forest'],['湖畔','暮色','森林']),a.builtIn,'appearance') : '';
    const sourceContent = chooseSource + library + (a.source === 'desktop' ? `<p class="native-card-copy subdued">${t('The browser cannot read the macOS desktop wallpaper.','浏览器无法读取 macOS 桌面壁纸。')}</p>${nativeAction(t('Refresh preview','刷新预览'))}` :
      a.source === 'builtIn' ? `<p class="native-card-copy subdued">${t('System wallpaper sync is available in the macOS app.','系统壁纸同步仅在 macOS 应用中可用。')}</p>${nativeAction(t('Sync system wallpapers','同步系统壁纸'))}` : '');
    const fitGroup = select('fit',t('Image sizing','图片适配'),['fill','fit','stretch'],
      t(['Fill screen · crop','Show entire image','Stretch to fill'],['填满屏幕 · 裁剪','完整显示','拉伸铺满']),a.fit,'appearance') +
      colorEditor('base',t('Base color for margins and transparency','留边及透明区域底色'),a.base) +
      (a.fit === 'fill' ? value('positionX',t('Crop · horizontal position','取景 · 水平位置')) + value('positionY',t('Crop · vertical position','取景 · 垂直位置')) +
        `<button class="link" data-act="centerWallpaper">${t('Center image','恢复居中')}</button>` : '') +
      (a.fit === 'stretch' ? `<p class="native-card-copy subdued">${t('Stretching fills the screen without cropping and can distort the image.','拉伸可以无裁剪铺满屏幕，但可能使图片变形。')}</p>` : '');
    return nativeSection(t('Wallpaper','壁纸'),group(sourceContent)) + nativeSection(t('Image display','图片显示'),group(fitGroup + protection));
  }

  function style({ appearance, wallpapers, hasBreak }) {
    const overlay = s.style === 'overlay';
    const positions = options.position.map((pos, i) => button('position','<i></i>',
      `data-position="${pos}" aria-label="${labels.position[i]}" title="${labels.position[i]}" aria-pressed="${pos === s.position}"`)).join('');
    const warnings = [0, 10, 30, 60, ...([0,10,30,60].includes(s.warning) ? [] : [s.warning])];
    const header = `<div class="style-preview-sticky"><div class="native-preview-heading"><b>${t('Full-screen reminder preview','全屏提醒预览')}</b><span class="native-button-pair">${button('preview',t('Full-screen preview','全屏预览'),hasBreak?'disabled':'')}${button('resetBackground',t('Reset background','恢复默认背景'))}</span></div><div class="preview ${overlay ? s.background : 'web-desktop'}"><div class="${overlay ? 'center' : s.position + ' ' + s.size}">${icon('leaf')} 00:05</div></div></div>`;
    const protectionPreview = `<div id="protection-preview" class="protection-popover" hidden><div class="native-preview-heading"><b>${t('Enlarged text preview','文字区域放大预览')}</b>${button('closeProtectionPreview',t('Close','关闭'))}</div><div class="preview ${s.background}"><div class="center">${icon('leaf')} ${t('Reminder text remains readable','提醒文字清晰可读')}</div></div><p>${t('This view enlarges the text backing so you can inspect its opacity.','放大文字区域，查看局部遮罩的透明度。')}</p></div>`;
    return header + nativeSection(t('Reminder','提醒'),group(setting('style',t('Reminder style','提醒方式')) +
      (overlay ? setting('background',t('Background','背景')) : setting('size',t('Window size','小窗尺寸')) +
      `<div class="position-row"><span>${t('Window position','小窗位置')}</span><div class="position-picker" role="group" aria-label="${t('Window position','小窗位置')}">${positions}</div></div>`))) +
      (overlay ? backgroundControls(appearance,wallpapers) + protectionPreview : '') +
      nativeSection(t('When a break starts','休息开始方式'),group(select('manual',t('Break starts','休息开始方式'),['auto','manual'],t(['Automatically','Manually'],['自动开始','手动开始']),s.manual ? 'manual' : 'auto') +
        select('warning',t('Advance warning','提前预告'),warnings,warnings.map(n => n ? duration(n) : t('Off','关闭')),s.warning) +
        check('sound',t('Play reminder sound','播放提示音')) + setting('tone',t('Sound','提示音')) +
        button('testSound',t('Test sound','试听'),'class="link"')) +
      `<p class="native-card-copy subdued">${t('Postponing rest keeps the current break and reminds you again. Skipping ends it and continues the timer.','延后会保留本次休息并再次提醒。跳过会结束休息并继续计时。')}</p>`);
  }

  function general({ permission, sampler }) {
    const dots = Object.keys(dotColors);
    const dotLabels = t(['Focusing','On break','Attention','Snoozed','Inactive'],['专注中','休息中','需要注意','已延后','未运行']);
    const login = nativeRow(t('Launch at login','登录时启动'),t('Start Tick Rest automatically when you log in to this account.','登录此账户时自动启动 Tick Rest。'),nativeToggle(t('Launch at login','登录时启动')));
    const loginNotice = `<p class="native-card-copy subdued">${t('Launch at login is a macOS feature. Open System Settings to manage it.','登录时启动是 macOS 功能，请在系统设置中管理。')} ${nativeAction(t('Login item settings…','登录项设置…'))}</p>`;
    const menuBar = group(check('showCountdown',t('Show countdown','显示倒计时')) +
      check('showDot',t('Show status dot','显示状态圆点')) +
      `<div class="status-color-list ${s.showDot?'':'is-disabled'}">${dots.map((key,i) => field(key,dotLabels[i],'color',s[key])).join('')}
      ${button('resetDots',t('Reset status colors','恢复状态颜色'),'class="link"')}</div>`);
    const preferences = group(setting('theme',t('Appearance','外观')) +
      select('locale',t('App language','应用语言'),languageChoices,
        [t('Website language','网站语言'),t('Browser language','浏览器语言'),'English','简体中文','繁體中文','日本語','한국어'],s.locale));
    const status = {granted:t('Allowed','已允许'), denied:t('Blocked','已阻止'),
      default:t('Not requested','尚未授权'),unsupported:t('Unavailable','不支持')}[permission];
    const notificationControls = group(row(t('Permission','权限'),status) +
      (permission === 'granted' ? check('notifications',t('Send advance warnings','发送休息预告')) :
        permission === 'default' ? button('notifications',t('Allow notifications','允许通知'),'class="link"') : '') +
      `<p class="native-card-copy subdued">${t('Browser notifications work while this page is open. Manage blocked permissions in browser settings.','浏览器通知需要此页面保持打开。被阻止的权限可在浏览器设置中修改。')}</p>`);
    return nativeSection(t('General','通用'),login,loginNotice) +
      nativeSection(t('Menu bar','菜单栏'),menuBar) +
      nativeSection(t('Preferences','偏好设置'),preferences) +
      nativeSection(t('Notifications','通知'),notificationControls) + sampler();
  }

  function schedule() {
    const days = Array.from({length:7},(_,i)=>new Date(2024,8,1+i));
    const buttons = [0,1,2,3,4,5,6].map(i=>`<button data-day="${i}" aria-label="${new Intl.DateTimeFormat(locale,{weekday:'long'}).format(days[i])}" aria-pressed="${s.days.includes(i)}">${new Intl.DateTimeFormat(locale,{weekday:'narrow'}).format(days[i])}</button>`).join('');
    const fullscreen = nativeSection('',nativeRow(t('Avoid reminders over full-screen apps','使用全屏应用时暂缓提醒'),t('Full-screen app detection is a macOS feature.','根据当前窗口判断全屏状态是 macOS 功能。'),nativeToggle(t('Avoid reminders over full-screen apps','使用全屏应用时暂缓提醒'))));
    return group(check('schedule',t('Only during work hours','仅在工作时段提醒'))) +
      `<fieldset ${s.schedule ? '' : 'disabled'}><legend>${t('Workdays','工作日')}</legend><div class="days">${buttons}</div>
      ${group(`<div class="schedule-times">${field('start',t('From','开始时间'),'time',s.start)}${field('end',t('To','结束时间'),'time',s.end)}</div>`)}</fieldset>` +
      nativeSection('',nativeRow(t('Detect when you are away','自动识别离席'),t('Uses keyboard and mouse inactivity to estimate time away.','根据键盘和鼠标空闲时间推测离席，无法保证完全准确。'),nativeToggle(t('Detect when you are away','自动识别离席')))+
        `<div class="native-row idle-stepper"><span>${t('Idle timeout','无操作多久视为离席')}</span><span><button data-act="nativeUnavailable" aria-label="−">−</button> 5 ${t('min','分钟')} <button data-act="nativeUnavailable" aria-label="+">+</button></span></div>`) +
      `<p>${t('An overnight work period belongs to the day it starts. Inactivity can count as natural rest. The browser cannot detect activity or full-screen apps outside this tab.','跨夜工作时段归属于开始当天。离席时间可计为自然休息。浏览器无法检测本标签页以外的操作或全屏应用。')}</p>` + fullscreen;
  }

  function stats({ history, period, customStart, customEnd, sample }) {
    const range = dateRange(period,Date.now(),customStart,customEnd);
    const metrics = sample ? { usage: 18520, rest: 850, completed: 8, skipped: 3, focusCompleted: 4, ended: 2, natural: 725, postponed: 2 } : history.summary(range);
    const dateLabel = day => new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(day + 'T12:00:00'));
    const tiles = [[t('Estimated computer use','估算电脑使用'),duration(metrics.usage)],[t('Completed break timers','完成休息计时'),metrics.completed],
      [t('Time on break timers','休息计时用时'),duration(metrics.rest)],[t('Manually skipped','手动跳过'),metrics.skipped],
      [t('Completed focus sessions','完成专注会话'),metrics.focusCompleted],[t('Breaks ended early','提前结束'),metrics.ended]];
    return group(select('period',t('Date range','统计范围'),periods,
      t(['Today','Yesterday','Last 7 days','Last 30 days','Custom range'],['今天','昨天','最近 7 天','最近 30 天','自定义范围']),period,'stats') +
      (period === 'custom' ? field('start',t('Start date','开始日期'),'date',range.start,{min:range.min,max:range.max,namespace:'stats'}) +
        field('end',t('End date','结束日期'),'date',range.end,{min:range.min,max:range.max,namespace:'stats'}) : '')) +
      row(dateLabel(range.start) + ' – ' + dateLabel(range.end),button('sample',sample ? t('My statistics','我的统计') : t('Example data','示例数据'),'class="link"')) +
      (sample ? `<p>${t('Showing example data.','当前为示例数据。')}</p>` : !Object.values(metrics).some(Boolean) ?
        `<p>${t('No records in this period.','这段时间暂无记录。')}</p>` : '') +
      `<div class="metrics">${tiles.map(([title, metric]) => `<div><span>${title}</span><b>${metric}</b></div>`).join('')}</div>` +
      row(t('Estimated time away from the computer','估算离开电脑时间'),duration(metrics.natural)) + row(t('Snoozed','已延后'),metrics.postponed) +
      `<p>${t('Tracks computer use and break time while the app is running.','应用运行时记录电脑使用时间和休息时间。')}</p>
      <p>${t('A completed timer does not confirm that you took a break. Time away from the computer is counted separately.','完成计时不代表你确实进行了休息。离开电脑的时间会单独统计。')}</p>
      <p>${t('Statistics include real timers and quick demos. Data is kept locally for 90 days.','统计包含正常计时和快速体验。数据在本地保留 90 天。')}</p>`;
  }

  function mac({ displays, availableDisplays }) {
    const connected = displays.connected;
    const label = (item,i) => escape(item.screen.label || (t('Display','显示器') + ' ' + (i+1)));
    const scopeHelp = t('Open a reminder window on each additional display you want to use. Keep those windows open. If a selected window is closed, reminders return here.','请为每个需要显示提醒的额外显示器打开一个提醒窗口并保持打开。如果指定窗口关闭，提醒将回到这里。');
    const info = connected.length ? select('scope',t('Reminder display','提醒显示器'),['current','all','selected'],
      t(['Current window','All open reminder windows','Selected display'],['当前窗口','所有已打开的提醒窗口','指定显示器']),displays.scope,'display') +
      (displays.scope === 'selected' ? select('selection',t('Selected display','指定显示器'),connected.map(item=>item.key),connected.map(label),displays.selected,'display') : '') +
      connected.map((item,i) => `<div class="row"><span>${label(item,i)} <small>${item.screen.width} × ${item.screen.height}</small></span>${
        item.current ? button('identify',t('Identify this display','识别当前显示器'),'class="link"') :
        item.companion ? button('identifyDisplay',t('Identify','识别'),'class="link" data-index="'+i+'"') :
          button('openDisplay',t('Open reminder window','打开提醒窗口'),'class="link" data-index="'+i+'"')}</div>`).join('') :
      row(t('Reminder display','提醒显示器'),t('This browser window','当前浏览器窗口')) +
      button('identify',t('Identify this display','识别当前显示器'),'class="link"') +
      (availableDisplays ? button('detectDisplays',t('Detect connected displays','检测连接的显示器'),'class="link"') : '');
    return group(info + button('fullscreen',t('Toggle browser full screen','切换浏览器全屏'),'class="link"')) +
      `<p>${connected.length ? scopeHelp : t('This browser can display the overlay in the current window or enter full screen after you click. Use the Mac app to cover all displays, pick a system display, or show reminders over other apps.','浏览器可覆盖当前窗口，或在你点击后进入全屏。要覆盖全部显示器、选择系统显示器或跨应用提醒，请使用 Mac 版。')}</p>` +
      (connected.length ? '' : `<div class="displays">${icon('mac')}${icon('mac')}</div>`) + install;
  }
  function privacy({ storageNotice }) {
    const help = t('No account required. No ads or online usage tracking. The app does not record what you type, window titles, mouse movements, or images of your desktop.',
      '无需账号，没有广告，也不会在线收集使用数据。不记录输入内容、窗口标题、鼠标轨迹或桌面画面。');
    const retention = t('Usage and break records are kept for 90 days. Time away from the computer is an estimate and does not confirm that you took a break.',
      '保留最近 90 天的使用和休息记录。离席时间为估算值，不代表你实际进行了休息。');
    const location = t('~/Library/Application Support/Tick Rest','~/Library/Application Support/Tick Rest');
    const first = `<div class="native-privacy-intro"><span class="native-shield">${icon('lock')}</span><b>${t('Data stays on this Mac','数据保存在本机')}</b></div>
      <p class="native-card-copy">${help}</p><p class="native-card-copy subdued">${retention}</p>`;
    const title = t('App data folder','应用数据目录');
    const clear = t('Clear statistics','清除统计记录');
    const second = `<div class="native-directory"><b>${title}</b><code class="native-path">${escape(location)}</code></div>` +
      `<div class="native-row native-folder-action">${nativeAction(icon('folder') + t('Show in Finder','在 Finder 中查看'),'nativeUnavailable')}</div>` +
      `<div class="native-row native-danger-row">${nativeAction(clear,'confirmClear','class="native-button-danger"')}</div>` +
      (storageNotice ? `<p class="native-inline-success">${icon('check')}${storageNotice}</p>` : '');
    return nativeSection('',first) + nativeSection('',second);
  }
  function about() {
    const repo = 'https://github.com/fthux/tick-rest-macos';
    const email = 'penleymcleod@gmail.com';
    const website = 'https://tick-rest.fthux.com';
    const updateStatus = t('Check for a new version of {appName}.','检查 Tick Rest 是否有新版本。').replace('{appName}','Tick Rest');
    const updateHelp = t('Checks GitHub once a day and shows available updates in the menu. Install updates yourself with Homebrew.','每天检查一次 GitHub，并在菜单中显示可用更新。请使用 Homebrew 自行安装更新。');
    const description = t('Take regular breaks from your computer to rest your eyes, relax, and move around.','帮助你在使用电脑时，定期远眺、放松和起身活动。');
    const health = t('These reminders help you build a break routine. The app does not provide medical advice or check whether you actually rested your eyes or stepped away from the screen.',
      '本应用帮助你养成定时休息的习惯，不提供医疗建议，也无法确认你是否真的远眺或离开了屏幕。');
    const site = label => `<a class="native-link" href="${website}" target="_blank" rel="noopener">${label}</a>`;
    const github = label => `<a class="native-link" href="${repo}" target="_blank" rel="noopener">${label}</a>`;
    const issue = label => `<a class="native-link" href="${repo}/issues" target="_blank" rel="noopener">${label}</a>`;
    const application = nativeRow(t('Installed package','安装包信息'),'',
      `<span class="native-value">${t('Browser preview · Web edition','浏览器预览 · Web 版')}</span>`) +
      nativeRow(t('Availability','使用说明'),
        t('Tick Rest is currently free in your country.','Tick Rest 目前在你所在的国家或地区免费。'),
        `<span class="native-seal">${icon('seal')}</span>`);
    const update = nativeRow(updateStatus,'',nativeAction(t('Check for updates…','检查更新…'))) +
      `<div class="native-row native-row-wide"><a class="native-link" href="${repo}/releases" target="_blank" rel="noopener">${t('Release history','版本历史')}</a></div>` +
      `<div class="native-divider"></div>` +
      nativeRow(t('Automatically check for updates','自动检查更新'),'',nativeToggle(t('Automatically check for updates','自动检查更新'),true)) +
      `<p class="native-card-copy subdued">${t('Automatically download and install updates','自动下载并安装更新')}</p>`;
    const star = t('If Tick Rest helps you, a Star on GitHub helps more people discover it.','如果 Tick Rest 对你有所帮助，欢迎在 GitHub 上点一个 Star，帮助更多人发现它。')
      .replace('Star',`<a class="native-link" href="${repo}" target="_blank" rel="noopener">Star</a>`);
    const source = nativeRow(t('Source Code', '项目开源地址'),t('Browse the code and releases.','浏览项目代码与发布版本。'),
      github(t('View on GitHub','在 GitHub 查看'))) + `<p class="native-card-copy native-star-copy">${star}</p>`;
    const feedback = nativeRow(t('Visit Website','访问网站'),website,site(t('Open Website','访问网站'))) +
      nativeRow(t('Report a Bug','报告 Bug'),t('Report a bug or suggest a feature.','报告问题或提出功能建议。'),issue(t('Open an Issue','打开问题'))) +
      nativeRow(t('Email Me','给我发邮件'),email,
        `<span class="native-button-pair"><button type="button" class="native-button" data-act="copyEmail">${icon('copy')}${t('Copy Email','复制邮箱')}</button><a class="native-link" href="mailto:${email}">${t('Send Email','发送邮件')}</a></span>`);
    const share = nativeRow(t('Share Tick Rest','分享 Tick Rest'),
      t('Help someone build a regular break routine.','帮助朋友养成定时休息的习惯。'),
      `<div class="native-share"><button type="button" class="native-button" data-act="shareMenu" aria-expanded="false">${icon('share')}${t('Share…','分享…')}</button>
        <div class="native-share-menu" hidden>
          <button type="button" class="native-button" data-act="share">${icon('share')}${t('Share…','分享…')}</button>
          <button type="button" class="native-button" data-act="copyShareLink">${icon('copy')}${t('Copy Link','复制链接')}</button>
          ${nativeAction(icon('qr') + t('QR Code','二维码'))}
        </div></div>`);
    const credits = nativeRow(t('Created by','开发者'),'',`<span class="native-value">fthux</span>`) +
      '';
    return `<header class="native-about-header">
      <img src="/images/app-icon.png" width="72" height="72" alt="">
      <h1>Tick Rest</h1>
      <p class="native-about-version">${t('Version 1.0.3 (build 4)','版本 1.0.3（构建 4）')}</p>
      <p class="native-about-description">${description}</p>
    </header>` +
      nativeSection(t('Application','应用信息'),application,health) +
      nativeSection(t('Software updates','软件更新'),update) +
      nativeSection(t('Open Source','开源'),source) +
      nativeSection(t('Project & Feedback','项目与反馈'),feedback) +
      nativeSection(t('Sharing','分享'),share) +
      nativeSection(t('Credits','作者'),credits) + `<p class="native-copyright">© ${new Date().getFullYear()} fthux. ${t('All rights reserved.','保留所有权利。')}</p>` +
      `<div class="form-actions native-about-actions"><a class="install" href="${home}#download">${t('Install for Mac','安装 Mac 版')}</a><a class="language" href="${alternate}">${alternateLabel}</a></div>`;
  }
  return { t, home, alternate, alternateLabel, locale, pauseTime, install, tabs, duration, kindTitle, planTitle, labels, descriptions,
    views:{ plan, general, style, schedule, stats, mac, privacy, about } };
}
