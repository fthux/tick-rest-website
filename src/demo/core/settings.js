export const options = {
  plan: ['tickrest', 'eye202020', 'fiftyTen', 'pomodoro', 'custom'],
  model: ['dual', 'single', 'rounds'],
  style: ['gentle', 'overlay'],
  background: ['solid', 'gradient', 'wallpaper'],
  size: ['normal', 'small', 'mini'],
  theme: ['system', 'light', 'dark'],
  locale: ['site', 'system', 'en', 'zh-CN', 'zh-TW', 'ja', 'ko'],
  tone: ['glass', 'ping', 'pop', 'tink', 'purr', 'hero'],
  position: ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'],
};

// Editable values are minutes except for short breaks and advance warnings.
export const ranges = {
  interval: [1, 120], duration: [10, 1800], longInterval: [1, 240],
  longDuration: [1, 30], rounds: [2, 12], delay: [1, 30], longDelay: [1, 30],
  singleDelay: [1, 30], limit: [0, 10], warning: [0, 7199], idleMinutes: [1, 60],
};
export const dotColors = {
  working: '#34c759', resting: '#007aff', attention: '#ff9500', deferred: '#af52de', inactive: '#8e8e93',
};
export const planKeys = ['plan', 'basePlan', 'model', 'interval', 'duration', 'longInterval', 'longDuration',
  'rounds', 'delay', 'longDelay', 'singleDelay', 'limit', 'shortEnabled', 'longEnabled'];
export const defaults = {
  plan: 'tickrest', model: 'dual', interval: 20, duration: 20, longInterval: 60,
  longDuration: 5, rounds: 4, delay: 2, longDelay: 5, singleDelay: 5, limit: 2,
  basePlan: '', shortEnabled: true, longEnabled: true,
  theme: 'system', locale: 'site', style: 'overlay', background: 'gradient', color: '#1a2e26',
  from: '#16382d', to: '#6f9682', size: 'normal', position: 'tr',
  sound: true, tone: 'glass', manual: false, warning: 10, idle: false, idleMinutes: 5,
  showCountdown: true, showDot: true, ...dotColors, notifications: false, deferHidden: false,
  schedule: false, days: '12345', start: '09:00', end: '18:00', introduced: false,
};

export function settingsFrom(raw, search = '') {
  const s = { ...defaults };
  for (const key of Object.keys(s)) {
    const value = raw?.[key];
    if (key === 'basePlan') {
      if (options.plan.slice(0, -1).includes(value)) s[key] = value;
    } else if (key === 'tone' && ['bell', 'drop'].includes(value)) {
      s.tone = value === 'bell' ? 'hero' : 'pop';
    } else if (options[key]) {
      if (options[key].includes(value)) s[key] = value;
    } else if (ranges[key]) {
      const [min, max] = ranges[key];
      if (Number.isInteger(value) && value >= min && value <= max) s[key] = value;
    } else if (typeof s[key] === 'boolean') {
      if (typeof value === 'boolean') s[key] = value;
    } else if (typeof value === 'string') {
      const pattern = key === 'days' ? /^[0-6]{1,7}$/ :
        ['start', 'end'].includes(key) ? /^([01]\d|2[0-3]):[0-5]\d$/ : /^#[0-9a-f]{6}$/i;
      if (pattern.test(value)) s[key] = value;
    }
  }
  const params = new URLSearchParams(search);
  for (const key of ['plan', 'style', 'background', 'size']) {
    if (options[key].includes(params.get(key))) s[key] = params.get(key);
  }
  return s;
}

export function planFields(s) {
  return Object.fromEntries(planKeys.map(key => [key, s[key]]));
}

export function preset(plan) {
  const base = { ...planFields(defaults), plan };
  switch (plan) {
    case 'eye202020': return { ...base, model: 'single', longEnabled: false };
    case 'fiftyTen': return { ...base, model: 'single', longEnabled: false, interval: 50, duration: 600 };
    case 'pomodoro': return { ...base, model: 'rounds', interval: 25, duration: 300, longDuration: 15 };
    default: return base;
  }
}

export function routine(s) {
  const p = s.plan === 'custom' ? s : preset(s.plan);
  return {
    id: s.plan, base: s.plan === 'custom' ? s.basePlan : '', model: p.model,
    interval: p.interval * 60, duration: p.duration, longInterval: p.longInterval * 60,
    longDuration: p.longDuration * 60, rounds: p.rounds, delay: p.delay * 60,
    longDelay: p.longDelay * 60, singleDelay: p.singleDelay * 60, limit: p.limit,
    shortEnabled: p.model !== 'dual' || p.shortEnabled, longEnabled: p.model === 'rounds' || p.model === 'dual' && p.longEnabled,
  };
}

export function validRoutine(s) {
  const p = routine(s);
  if (![...planKeys, 'warning'].every(key => !ranges[key] ||
    Number.isInteger(s[key]) && s[key] >= ranges[key][0] && s[key] <= ranges[key][1])) return false;
  if (p.model === 'dual' && (p.duration > 300 || p.shortEnabled && p.longEnabled && p.interval > p.longInterval)) return false;
  if (p.model !== 'single' && p.shortEnabled && p.longEnabled && p.duration > p.longDuration) return false;
  return !(p.shortEnabled && s.warning >= p.interval ||
    p.longEnabled && s.warning >= (p.model === 'rounds' ? p.interval : p.longInterval));
}

export function scheduleSession(s, date) {
  if (!s.schedule) return '';
  if (!inSchedule(s, date)) return null;
  const day = new Date(date);
  const [hours, minutes] = s.start.split(':').map(Number);
  if (s.start > s.end && date.getHours() * 60 + date.getMinutes() < hours * 60 + minutes) {
    day.setDate(day.getDate() - 1);
  }
  day.setHours(hours, minutes, 0, 0);
  return day.getTime();
}

export function inSchedule(s, date) {
  if (!s.schedule) return true;
  if (s.start === s.end) return false;
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const now = date.getHours() * 60 + date.getMinutes();
  const start = minutes(s.start), end = minutes(s.end);
  const today = date.getDay();
  if (start < end) return s.days.includes(today) && now >= start && now < end;
  return (s.days.includes(today) && now >= start) || (s.days.includes((today + 6) % 7) && now < end);
}

export function read(key) {
  try { return JSON.parse(localStorage.getItem('tickrest.demo.' + key)); }
  catch { return null; }
}
export function write(key, value) {
  try { localStorage.setItem('tickrest.demo.' + key, JSON.stringify(value)); return true; }
  catch { return false; }
}
