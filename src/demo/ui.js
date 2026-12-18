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

export function createUI(language, s) {
  const locale = resolveLanguage(s.locale,language);
  const pauseTime = new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit'});
  const t = translator(locale);
  const home = language === 'zh-CN' ? '/zh-CN/' : '/';
  const alternate = language === 'zh-CN' ? '/demo/' : '/zh-CN/demo/';
  const alternateLabel = language === 'zh-CN' ? 'English' : '简体中文';
  const install = `<a class="install" href="${home}#download">${icon('down')}${t('Install for Mac','安装 Mac 版')}</a>`;
  const tabs = {
    general: t('General','通用设置'), plan: t('Break plans','休息方案'), schedule: t('Work schedule','工作时段'),
    style: t('Reminders','提醒设置'), mac: t('Displays','显示器'), stats: t('Statistics','休息统计'),
    privacy: t('Privacy and data','隐私与数据'), about: t('About','关于'),
  };
  const labels = {
    plan: t(['Tick Rest','20-20-20 eye care','50 / 10','Pomodoro','Custom'],['Tick Rest 默认','20-20-20 护眼','50 / 10','番茄工作法','自定义']),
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
    'Rest your eyes every 20 minutes and stand up every hour.',
    'Every 20 minutes, look at something about 20 feet away for 20 seconds.',
    'Spend 50 minutes working and 10 minutes away from your desk.',
    'Focus for 25 minutes at a time. Take three short breaks and a longer break after the fourth round.',
  ], [
    '每 20 分钟远眺，每小时起身活动。',
    '每 20 分钟，远眺约 6 米外的物体 20 秒。',
    '工作 50 分钟后，离开座位休息 10 分钟。',
    '每轮专注 25 分钟。前三轮短休息，第四轮结束后长休息。',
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
    const documentation = { eye202020: 'https://www.aao.org/eye-health/tips-prevention/computer-usage',
      pomodoro: 'https://www.pomodorotechnique.com/' }[source];
    const changed = JSON.stringify(draft) !== JSON.stringify(reference);
    const valid = validRoutine({ ...s, ...draft });
    return group(row(t('Active plan','当前方案'),planTitle(s)) +
      (pending ? row(t('Applies after this break','本次休息后生效'),planTitle(pending)) + button('cancelPending',t('Cancel pending plan','取消待应用方案'),'class="link"') : '') +
      select('plan',t('Choose a plan','选择方案'),options.plan,labels.plan,draft.plan,'draft')) +
      (description ? `<p>${description} ${documentation ? `<a class="link" href="${documentation}" target="_blank" rel="noopener">${t('Learn more','了解更多')}</a>` : ''}</p>` : '') +
      group((draft.plan === 'custom' ? select('model',t('Timing model','计时方式'),options.model,labels.model,draft.model,'draft')
        : row(t('Timing model','计时方式'),labels.model[options.model.indexOf(p.model)])) +
      (dual ? field('shortEnabled',short,'checkbox',draft.shortEnabled,{namespace:'draft'}) : '') +
      edit('interval',focus ? t('Focus interval','专注时长') : t('Work interval','工作间隔'),min,dual && !p.shortEnabled) +
      edit('duration',kindTitle(p,'short'),sec,dual && !p.shortEnabled,dual ? 300 : undefined) +
      (dual ? field('longEnabled',long,'checkbox',draft.longEnabled,{namespace:'draft'}) +
        edit('longInterval',t('Movement interval','活动间隔'),min,!p.longEnabled) : '') +
      (p.model === 'single' ? '' : edit('longDuration',kindTitle(p,'long'),min,dual && !p.longEnabled)) +
      (focus ? edit('rounds',t('Rounds per group','每组轮次'),'') : '')) +
      `<details class="advanced"><summary>${t('Snooze settings','延后设置')}</summary>${group(
        (p.model === 'single' ? edit('singleDelay',t('Snooze duration','延后时长')) :
          edit('delay',t('Short break snooze','短休息延后')) + edit('longDelay',t('Long break snooze','长休息延后'))) +
        edit('limit',t('Snoozes per break','每次休息最多延后次数'),''))}</details>
      ${!valid ? `<p class="validation" role="alert">${t('Check the timing ranges. A long break cannot be shorter than a short break. Advance warning must be shorter than the work interval.','请检查取值范围。长休息不能短于短休息，提前预告须短于工作间隔。')}</p>` : ''}
      <div class="form-actions">${button('restorePlan',t('Restore preset','恢复预设'))}
      ${button('cancelPlan',t('Cancel','取消'),changed ? '' : 'disabled')}
      ${button('applyPlan',t('Apply plan','应用方案'),`class="primary" ${changed && valid ? '' : 'disabled'}`)}</div>
      <p>${t('Editing a preset creates a custom plan. Applying a plan starts a fresh cycle once the current break is settled.','修改预设会生成自定义方案。应用方案会在本次休息处理完毕后开启新的计时周期。')}</p>`;
  }

  function backgroundControls(a, wallpapers) {
    const value = (key, title, type = 'range', opts = {}) => field(key, title, type, a[key],
      { min: 0, max: 100, ...opts, namespace: 'appearance' });
    const swatches = (action, colors, label) => `<div class="swatches" role="group" aria-label="${label}">${colors.map((color,i) =>
      button(action,`<span style="background:${Array.isArray(color) ? `linear-gradient(135deg,${color.join(',')})` : color}"></span>`,
        `data-index="${i}" aria-label="${label} ${i+1}"`)).join('')}</div>`;
    if (s.background === 'solid') return group(field('color',t('Background color','背景颜色'),'color',s.color) +
      swatches('solidPreset',solidPresets,t('Color preset','纯色预设')));
    if (s.background === 'gradient') {
      const gradient = select('kind',t('Gradient type','渐变类型'),['linear','radial'],t(['Linear','Radial'],['线性','径向']),a.kind,'appearance');
      const geometry = a.kind === 'linear' ? value('angle',t('Angle','角度'),'range',{max:359,unit:'°'}) :
        value('centerX',t('Center X','中心横向位置')) + value('centerY',t('Center Y','中心纵向位置')) +
        value('radius',t('Radius','半径'),'range',{min:10,max:200});
      const stops = a.stops.map((stop, index) => `<div class="color-stop">${field(index+'.color',t('Stop {n}','色标 {n}').replace('{n}',index+1),'color',stop.color,{namespace:'stop'})}
        ${field(index+'.at',t('Position','位置'),'number',stop.at,{min:0,max:100,unit:'%',namespace:'stop'})}
        ${button('removeStop','×',`data-index="${index}" aria-label="${t('Remove color stop','删除色标')} ${index+1}" ${a.stops.length <= 2 ? 'disabled' : ''}`)}</div>`).join('');
      return group(gradient + geometry + value('gradientShield',t('Text protection','文字保护')) +
        swatches('gradientPreset',gradientPresets,t('Gradient preset','渐变预设'))) + group(stops +
        `<div class="form-actions">${button('addStop',t('Add a color stop','添加色标'),a.stops.length >= 5 ? 'disabled' : '')}
        ${button('reverseStops',t('Reverse colors','反转色标'))}</div>`);
    }
    const chooseSource = select('source',t('Image source','图片来源'),['desktop','builtIn','custom'],
      t(['Web desktop','Built-in wallpapers','Custom images'],['网页桌面','内置壁纸','自定义图片']),a.source,'appearance');
    const library = a.source === 'custom' ? `<div class="wallpapers">${wallpapers.map(w =>
        button('chooseWallpaper',`<img src="${escape(w.url)}" alt=""><span>${escape(w.name)}</span>`,
          `aria-pressed="${a.custom === w.id}" data-id="${w.id}"`)).join('')}</div>
      <label>${t('Import image','导入图片')}<input type="file" id="wallpaper-file" accept="image/png,image/jpeg,image/webp,image/avif"
        ${wallpapers.length >= wallpaperLimit ? 'disabled' : ''}></label>
      ${a.custom ? button('removeWallpaper',t('Remove selected image','删除所选图片'),'class="link"') : ''}`
      : a.source === 'builtIn' ? select('builtIn',t('Wallpaper','壁纸'),['lake','dusk','forest'],
        t(['Lake','Dusk','Forest'],['湖畔','暮色','森林']),a.builtIn,'appearance') : '';
    return group(chooseSource + library +
      select('fit',t('Image sizing','图片缩放'),['fill','fit','stretch'],t(['Fill','Fit','Stretch'],['填充','适应','拉伸']),a.fit,'appearance') +
      value('positionX',t('Horizontal position','水平位置')) + value('positionY',t('Vertical position','垂直位置')) +
      value('base',t('Base color','底色'),'color') + value(a.source+'Shield',t('Text protection','文字保护')));
  }

  function style({ appearance, wallpapers, hasBreak }) {
    const overlay = s.style === 'overlay';
    const positions = options.position.map((pos, i) => button('position','<i></i>',
      `data-position="${pos}" aria-label="${labels.position[i]}" title="${labels.position[i]}" aria-pressed="${pos === s.position}"`)).join('');
    const warnings = [0, 10, 30, 60, ...([0,10,30,60].includes(s.warning) ? [] : [s.warning])];
    return group(setting('style',t('Reminder style','提醒方式')) +
      (overlay ? setting('background',t('Background','背景')) : setting('size',t('Window size','小窗尺寸')) +
      `<div class="position-row"><span>${t('Window position','小窗位置')}</span><div class="position-picker" role="group" aria-label="${t('Window position','小窗位置')}">${positions}</div></div>`)) +
      `<div class="preview ${overlay ? s.background : 'web-desktop'}"><div class="${overlay ? 'center' : s.position + ' ' + s.size}">${icon('leaf')} 00:05</div></div>` +
      button('preview',t('Preview reminder','预览提醒'),`class="link preview-button" ${hasBreak ? 'disabled' : ''}`) +
      (overlay ? backgroundControls(appearance,wallpapers) : '') +
      group(select('manual',t('Break starts','休息开始方式'),['auto','manual'],t(['Automatically','Manually'],['自动开始','手动开始']),s.manual ? 'manual' : 'auto') +
        select('warning',t('Advance warning','提前预告'),warnings,warnings.map(n => n ? duration(n) : t('Off','关闭')),s.warning) +
        check('sound',t('Play reminder sound','播放提示音')) + setting('tone',t('Sound','提示音')) +
        button('testSound',t('Test sound','试听'),'class="link"'));
  }

  function general({ permission, sampler }) {
    const dots = Object.keys(dotColors);
    const dotLabels = t(['Focusing','On break','Attention','Snoozed','Inactive'],['专注中','休息中','需要注意','已延后','未运行']);
    return sampler() + heading(t('Menu bar','菜单栏')) + group(check('showCountdown',t('Show countdown','显示倒计时')) +
      check('showDot',t('Show status dot','显示状态圆点')) + (s.showDot ?
        dots.map((key,i) => field(key,dotLabels[i],'color',s[key])).join('') + button('resetDots',t('Reset status colors','恢复状态颜色'),'class="link"') : '')) +
      group(setting('theme',t('Appearance','外观')) +
        select('locale',t('App language','应用语言'),languageChoices,
          [t('Website language','网站语言'),t('Browser language','浏览器语言'),'English','简体中文','繁體中文','日本語','한국어'],s.locale)) +
      heading(t('Browser notifications','浏览器通知')) +
      group(row(t('Permission','权限'),{granted:t('Allowed','已允许'), denied:t('Blocked','已阻止'),
        default:t('Not requested','尚未授权'),unsupported:t('Unavailable','不支持')}[permission]) +
        (permission === 'granted' ? check('notifications',t('Send advance warnings','发送休息预告')) :
        permission === 'default' ? button('notifications',t('Allow notifications','允许通知'),'class="link"') : '')) +
      `<p>${t('Browser notifications work while this page is open. Manage blocked permissions in your browser settings. Login at startup is available in the macOS app.','浏览器通知需要此页面保持打开。被阻止的权限可在浏览器设置中修改。开机启动由 macOS 应用提供。')}</p>`;
  }

  function schedule() {
    const days = Array.from({length:7},(_,i)=>new Date(2024,8,1+i));
    const buttons = [1,2,3,4,5,6,0].map(i=>`<button data-day="${i}" aria-label="${new Intl.DateTimeFormat(locale,{weekday:'long'}).format(days[i])}" aria-pressed="${s.days.includes(i)}">${new Intl.DateTimeFormat(locale,{weekday:'narrow'}).format(days[i])}</button>`).join('');
    return group(check('schedule',t('Only during work hours','仅在工作时段提醒'))) +
      `<fieldset ${s.schedule ? '' : 'disabled'}><legend>${t('Workdays','工作日')}</legend><div class="days">${buttons}</div>
      ${group(field('start',t('From','开始时间'),'time',s.start) + field('end',t('To','结束时间'),'time',s.end))}</fieldset>` +
      group(check('idle',t('Detect inactivity on this page','检测页面离席')) +
        (s.idle ? number('idleMinutes',t('Idle threshold','离席判定时长'),min) : '') +
        check('deferHidden',t('Defer reminders while this tab is hidden','标签页在后台时暂缓提醒'))) +
      `<p>${t('An overnight work period belongs to the day it starts. Inactivity can count as natural rest. The browser cannot detect activity or full-screen apps outside this tab.','跨夜工作时段归属于开始当天。离席时间可计为自然休息。浏览器无法检测本标签页以外的操作或全屏应用。')}</p>`;
  }

  function stats({ history, period, customStart, customEnd, sample }) {
    const range = dateRange(period,Date.now(),customStart,customEnd);
    const metrics = sample ? { usage: 18520, rest: 850, completed: 8, skipped: 3, focusCompleted: 4, ended: 2, natural: 725, postponed: 2 } : history.summary(range);
    const dateLabel = day => new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(day + 'T12:00:00'));
    const tiles = [[t('Active usage','活动用时'),duration(metrics.usage)],[t('Completed breaks','完成休息'),metrics.completed],
      [t('Time on breaks','休息用时'),duration(metrics.rest)],[t('Skipped breaks','跳过休息'),metrics.skipped],
      [t('Completed focus rounds','完成专注轮次'),metrics.focusCompleted],[t('Ended early','提前结束'),metrics.ended]];
    return group(select('period',t('Date range','统计范围'),periods,
      t(['Today','Yesterday','Last 7 days','Last 30 days','Custom range'],['今天','昨天','最近 7 天','最近 30 天','自定义范围']),period,'stats') +
      (period === 'custom' ? field('start',t('Start date','开始日期'),'date',range.start,{min:range.min,max:range.max,namespace:'stats'}) +
        field('end',t('End date','结束日期'),'date',range.end,{min:range.min,max:range.max,namespace:'stats'}) : '')) +
      row(dateLabel(range.start) + ' – ' + dateLabel(range.end),button('sample',sample ? t('My statistics','我的统计') : t('Example data','示例数据'),'class="link"')) +
      (sample ? `<p>${t('Showing example data.','当前为示例数据。')}</p>` : !Object.values(metrics).some(Boolean) ?
        `<p>${t('No records in this period.','这段时间暂无记录。')}</p>` : '') +
      `<div class="metrics">${tiles.map(([title, metric]) => `<div><span>${title}</span><b>${metric}</b></div>`).join('')}</div>` +
      row(t('Natural rest','自然休息'),duration(metrics.natural)) + row(t('Snoozed','已延后'),metrics.postponed) +
      `<p>${t('Statistics include real timers and quick demos. Data is kept locally for 90 days.','统计包含正常计时和快速体验。数据在本地保留 90 天。')}</p>`;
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
    return heading(t('Local data','本地数据')) +
      `<p>${t('Plans, preferences, statistics and imported images stay in this browser. No account is required. Clearing this site’s browser data removes them.','方案、偏好、统计和导入图片保存在本浏览器，无需账号。清除该网站的浏览器数据会移除这些内容。')}</p>` +
      group(button('confirmClear',t('Clear break statistics','清除休息统计'),'class="link danger"')) +
      (storageNotice ? `<p role="status">${storageNotice}</p>` : '');
  }
  function about() {
    const repo = 'https://github.com/fthux/tick-rest-macos';
    return `<div class="about-app"><img src="/images/app-icon.png" width="64" height="64" alt=""><h3>Tick Rest</h3>
      <p>${t('Web edition · modeled on Tick Rest for macOS 1.0.3','Web 版 · 以 Tick Rest macOS 1.0.3 为参照')}</p></div>
      ${group([
        [home,t('Product website','产品官网')],[repo,t('macOS source code','macOS 源码')],
        [repo+'/releases/latest',t('macOS releases','macOS 版本发布')],[repo+'/issues',t('Send feedback','反馈问题')],
      ].map(([href,label]) => `<a class="external-row" href="${href}">${label} ${icon('arrow')}</a>`).join(''))}
      <div class="form-actions"><a class="install" href="${home}#download">${t('Install for Mac','安装 Mac 版')}</a>
      <a class="language" href="${alternate}">${alternateLabel}</a>${button('checkUpdates',t('Check for updates…','检查更新…'))}
      ${button('share',t('Share Tick Rest','分享 Tick Rest'))}${button('welcome',t('Show setup guide','查看设置向导'))}</div>`;
  }
  return { t, home, alternate, alternateLabel, locale, pauseTime, install, tabs, duration, kindTitle, planTitle, labels, descriptions,
    views:{ plan, general, style, schedule, stats, mac, privacy, about } };
}
