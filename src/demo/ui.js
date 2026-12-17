import { options, ranges, routine } from './core/settings.js';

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
  down: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
};
export const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
export const time = n => {
  const seconds = Math.max(0, Math.ceil(n));
  return [Math.floor(seconds / 60), seconds % 60].map(x => String(x).padStart(2, '0')).join(':');
};

export function createUI(language, s) {
  const zh = language === 'zh-CN';
  const t = (en, cn) => zh ? cn : en;
  const home = zh ? '/zh-CN/' : '/';
  const install = `<a class="install" href="${home}#download">${icon('down')}${t('Install for Mac','安装 Mac 版')}</a>`;
  const tabs = {
    general: t('General','通用设置'), plan: t('Breaks','休息方案'), schedule: t('Schedule','工作时段'),
    style: t('Style','提醒设置'), stats: t('Overview','休息统计'), mac: t('Displays','显示器'),
  };
  const labels = {
    plan: t(['Tick Rest default','Eye care','50 / 10','Pomodoro','Custom'],['Tick Rest 默认','护眼','50 / 10','番茄工作法','自定义']),
    model: t(['Two intervals','Single interval','Rounds'],['双计时','单计时','轮次计时']),
    style: t(['Full screen','Small window'],['全屏提醒','小窗提醒']),
    theme: t(['System','Light','Dark'],['跟随系统','浅色','深色']),
    tone: t(['Glass','Bell','Drop'],['玻璃','钟声','水滴']),
    size: t(['Standard','Small','Mini'],['标准','小号','迷你']),
    background: t(['Wallpaper','Gradient','Solid color'],['壁纸','渐变','纯色']),
    position: t(['Top left','Top center','Top right','Middle left','Center','Middle right','Bottom left','Bottom center','Bottom right'],
      ['左上','顶部居中','右上','左侧居中','居中','右侧居中','左下','底部居中','右下']),
  };
  const min = t(' min',' 分钟'), sec = t(' sec',' 秒');
  const duration = n => n % 60 ? n + sec : n / 60 + min;
  const select = (key, title) => `<label>${title}<select data-key="${key}">${options[key].map((v,i) =>
    `<option value="${v}" ${s[key] === v ? 'selected' : ''}>${labels[key][i]}</option>`).join('')}</select></label>`;
  const field = (key, title, type = 'checkbox', unit = '') => {
    const attrs = type === 'checkbox' ? `role="switch" ${s[key] ? 'checked' : ''}` : `value="${s[key]}" required`;
    const range = ranges[key] ? `min="${ranges[key][0]}" max="${ranges[key][1]}"` : '';
    return `<label>${title}<span><input type="${type}" data-key="${key}" ${attrs} ${range}>${unit}</span></label>`;
  };
  const num = (key,title,unit = min) => field(key,title,'number',unit);
  const row = (label,value) => `<div class="row">${label}<b>${value}</b></div>`;
  const group = content => `<div class="group">${content}</div>`;
  const next = (p, label) => `<button class="link" data-tab="${p}">${label} ${icon('arrow')}</button>`;
  const short = t('Eye break','远眺休息'), long = t('Movement break','起身活动');
  function plan() {
    const p = routine(s);
    const focus = p.model === 'rounds';
    const custom = s.plan === 'custom';
    const shortTitle = focus ? t('Short break','短休息') : p.model === 'dual' || s.plan === 'eye202020' ? short : t('Break','休息');
    const every = (interval, seconds) => t(`Every ${interval} min · ${duration(seconds)}`,`每 ${interval} 分钟休息 ${duration(seconds)}`);
    const editor = num('interval',t('Work interval','工作间隔')) + num('duration',shortTitle,sec)
      + (p.model === 'dual' ? num('longInterval',t('Movement interval','活动间隔')) : '')
      + (focus ? num('rounds',t('Rounds per set','每组轮次'),'') : '')
      + (p.model !== 'single' ? num('longDuration',focus ? t('Long break','长休息') : long) : '')
      + num('delay',t('Snooze','延后时长')) + (p.model !== 'single' ? num('longDelay',t('Long break snooze','长休息延后')) : '')
      + num('limit',t('Snoozes per break','最多延后次数'),'');
    const summary = row(icon('eye') + shortTitle,every(p.interval/60,p.duration))
      + (p.model === 'dual' ? row(icon('walk') + long,every(p.longInterval/60,p.longDuration)) : '')
      + (focus ? row(icon('walk') + t('Long break','长休息'),t('Every 4 rounds · 15 min','每 4 轮休息 15 分钟')) : '');
    return group(select('plan',t('Routine','预设方案')) + (custom ? select('model',t('Timing','计时方式')) : ''))
      + group(custom ? editor : summary)
      + (custom ? '' : `<p>${[
        t('Eye breaks keep the movement timer running. When both are due, only the movement break appears.','远眺休息不会重置活动计时。两种提醒同时到期时，优先起身活动。'),
        t('Look away from the screen and rest your eyes on something in the distance.','把目光从屏幕移开，看看远处的景物。'),
        t('Use the longer break to stand up, stretch or take a short walk.','利用这段时间起身、伸展，或走一小段路。'),
        t('A long break replaces the short one after the fourth focus session.','专注完成第 4 轮后，长休息会替代当轮的短休息。'),
      ][options.plan.indexOf(s.plan)]}</p>`)
      + group(select('style',t('Reminder style','提醒方式'))) + next('style',t('Customize reminders','调整提醒样式'));
  }
  function style() {
    const overlay = s.style === 'overlay';
    const details = overlay ? select('background',t('Background','背景')) +
      (s.background === 'solid' ? field('color',t('Color','背景颜色'),'color') : s.background === 'gradient'
        ? field('from',t('Start color','起始色'),'color') + field('to',t('End color','结束色'),'color') : '') :
      select('size',t('Window size','小窗尺寸')) + select('position',t('Position','位置'));
    return group(select('style',t('Show as','提醒方式')) + details) +
      `<div class="preview ${overlay ? s.background : 'wallpaper'}"><div class="${overlay ? 'center' : s.position + ' ' + s.size}">${icon('leaf')} 00:20</div></div>
      <p>${overlay ? t('Full screen covers the demo desktop. Use the expand button to fill your display.','全屏提醒覆盖体验桌面。点击菜单栏的展开按钮可进入浏览器全屏。') : t('Drag a reminder by its title or collapse it to just the timer.','拖动小窗标题即可移动，点击折叠按钮只显示倒计时。')}</p>`;
  }
  function general() {
    return group(select('theme',t('Appearance','外观')) + field('manual',t('Wait for me to start a break','手动开始休息')) +
      num('warning',t('Advance warning','提前预告'),sec)) +
      group(field('sound',t('Play reminder sound','播放提示音')) + (s.sound ? select('tone',t('Sound','提示音')) : '')) +
      group(field('idle',t('Pause when inactive on this page','页面无操作时暂停')) + (s.idle ? num('idleMinutes',t('After','无操作时长')) : '')) +
      `<p>${t('Work hours, inactivity and warning settings apply in real time mode. Your preferences stay in this browser.','工作时段、离席检测和提前预告时长在正常计时下生效。设置保存在本浏览器。')}</p>`;
  }
  function schedule() {
    const days = t(['S','M','T','W','T','F','S'],[...'日一二三四五六']);
    const buttons = [1,2,3,4,5,6,0].map(i=>`<button data-day="${i}" aria-label="${new Intl.DateTimeFormat(language,{weekday:'long'}).format(new Date(2024,8,1+i))}" aria-pressed="${s.days.includes(i)}">${days[i]}</button>`).join('');
    return group(field('schedule',t('Only during work hours','仅在工作时段提醒'))) +
      `<fieldset ${s.schedule ? '' : 'disabled'}><legend>${t('Active days','工作日')}</legend><div class="days">${buttons}</div>
      ${group(field('start',t('From','开始时间'),'time') + field('end',t('To','结束时间'),'time'))}</fieldset>
      <p>${t('Real time mode uses your local time. An earlier end time means the next day. You can always start a break manually.','正常计时按本地时间运行。结束时间早于开始时间时跨天。你随时可以手动休息。')}</p>`;
  }
  function stats(records, sample) {
    const week = Array.from({length:7},(_,i)=>{
      const date = new Date();
      date.setDate(date.getDate() - 6 + i);
      const number = sample ? [5,4,8,3,6,9,5][i] : records.filter(r =>
        r.outcome === 'completed' && new Date(r.at).toDateString() === date.toDateString()).length;
      return { label: new Intl.DateTimeFormat(language,{weekday:'short'}).format(date), number };
    });
    const max = Math.max(1,...week.map(d=>d.number));
    const total = type => records.filter(r => r.outcome === type).length;
    const bars = week.map(d=>`<div>${d.number}<i style="height:${d.number/max*76}px"></i>${d.label}</div>`).join('');
    return `<div class="row">${t('Breaks completed · 7 days','近 7 天完成休息')}<button class="link" data-act="sample">${sample ? t('My history','我的记录') : t('Sample data','示例数据')}</button></div>
      <div class="bars">${bars}</div>` + (sample ? `<p>${t('Sample data only','当前为示例数据')}</p>` :
      group(row(t('Completed','已完成'),total('completed')) + row(t('Skipped / Snoozed / Ended early','跳过 / 延后 / 提前结束'),
        ['skipped','postponed','ended'].map(total).join(' / ')) + row(t('Time on breaks','累计休息'),duration(Math.floor(records.reduce((n,r)=>n+r.seconds,0))))) +
      `<p>${t('Includes quick demos and real timers. Up to 1,000 events are kept in this browser.','包含快速体验和正常计时，仅在本浏览器保留最近 1,000 条记录。')}</p>`);
  }
  function mac() {
    return `<div class="displays">${icon('mac')}${icon('mac')}</div><h3>${t('Only on macOS','macOS 专属')}</h3>
      <p>${t('Show breaks on all displays, the current display or a selection. The Mac app stays in the menu bar across apps and can start at login, detect inactivity and defer reminders during full-screen activities.','在全部、当前或指定显示器上显示提醒。Mac 版可常驻菜单栏，跨应用提醒，支持登录时启动、系统级离席检测和全屏暂缓。')}</p>${install}`;
  }
  return { t, home, install, tabs, duration, views:{ plan, general, style, schedule, stats, mac } };
}
