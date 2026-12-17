export const options = {
  plan: ['tickrest', 'eye202020', 'fiftyTen', 'pomodoro', 'custom'],
  model: ['dual', 'single', 'rounds'],
  style: ['overlay', 'gentle'],
  background: ['wallpaper', 'gradient', 'solid'],
  size: ['normal', 'small', 'mini'],
  theme: ['system', 'light', 'dark'],
  tone: ['glass', 'bell', 'drop'],
  position: ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'],
};

// Editable values are minutes except for short breaks and advance warnings.
export const ranges = {
  interval: [1, 120], duration: [10, 1800], longInterval: [1, 240],
  longDuration: [1, 30], rounds: [2, 12], delay: [1, 30], longDelay: [1, 30],
  limit: [0, 10], warning: [0, 59], idleMinutes: [1, 60],
};
export const defaults = {
  plan: 'tickrest', model: 'dual', interval: 20, duration: 20, longInterval: 60,
  longDuration: 5, rounds: 4, delay: 2, longDelay: 5, limit: 2,
  theme: 'system', style: 'overlay', background: 'wallpaper', color: '#1a2e26',
  from: '#16382d', to: '#6f9682', size: 'normal', position: 'tr',
  sound: true, tone: 'glass', manual: false, warning: 10, idle: false, idleMinutes: 5,
  schedule: false, days: '12345', start: '09:00', end: '18:00', introduced: false,
};

export function settingsFrom(raw, search = '') {
  const s = { ...defaults };
  for (const key of Object.keys(s)) {
    const value = raw?.[key];
    if (options[key]) {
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

export function routine(s) {
  const base = { model: 'dual', interval: 1200, duration: 20, longInterval: 3600,
    longDuration: 300, rounds: 4, delay: 120, longDelay: 300, limit: 2 };
  switch (s.plan) {
    case 'eye202020': return { ...base, model: 'single', delay: 300 };
    case 'fiftyTen': return { ...base, model: 'single', interval: 3000, duration: 600, delay: 300 };
    case 'pomodoro': return { ...base, model: 'rounds', interval: 1500, duration: 300, longDuration: 900 };
    case 'custom': return {
      model: s.model, interval: s.interval * 60, duration: s.duration,
      longInterval: s.longInterval * 60, longDuration: s.longDuration * 60,
      rounds: s.rounds, delay: s.delay * 60, longDelay: s.longDelay * 60, limit: s.limit,
    };
    default: return base;
  }
}

export function validRoutine(s) {
  const p = routine(s);
  if (p.model === 'dual' && (p.interval > p.longInterval || p.duration > 300)) return false;
  return p.model === 'single' || p.duration <= p.longDuration;
}

export function inSchedule(s, date) {
  if (!s.schedule) return true;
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
  try { localStorage.setItem('tickrest.demo.' + key, JSON.stringify(value)); }
  catch { /* A private or full browser store can still run this session. */ }
}
