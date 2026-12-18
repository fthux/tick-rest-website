const dayMs = 86400000;
const empty = () => ({ usage: 0, rest: 0, natural: 0, completed: 0, skipped: 0, ended: 0,
  postponed: 0, interrupted: 0, focusCompleted: 0, restarted: 0, planChanged: 0 });
const keys = Object.keys(empty());
export const periods = ['today', 'yesterday', 'last7', 'last30', 'custom'];

export function dayKey(at) {
  const date = new Date(at);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

function relativeDay(now, offset) {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}

export function dateRange(period, now = Date.now(), start, end) {
  const max = dayKey(now), min = dayKey(now - 90 * dayMs);
  const clamp = day => /^\d{4}-\d{2}-\d{2}$/.test(day) ? [min, day, max].sort()[1] : max;
  if (period === 'custom') {
    const last = clamp(end);
    return { start: [clamp(start), last].sort()[0], end: last, min, max };
  }
  const first = period === 'last30' ? -29 : period === 'last7' ? -6 : period === 'yesterday' ? -1 : 0;
  return { start: relativeDay(now, first), end: period === 'yesterday' ? relativeDay(now, -1) : max, min, max };
}

export class History {
  constructor(saved, legacy, now = Date.now()) {
    this.days = {};
    const { min, max } = dateRange('today', now);
    if (saved && !Array.isArray(saved) && typeof saved === 'object') {
      for (const [day, values] of Object.entries(saved)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < min || day > max || !values) continue;
        for (const k of keys) this.add(day, k, values[k]);
      }
    } else if (Array.isArray(legacy)) {
      for (const r of legacy) {
        if (!r || !Number.isFinite(r.at) || r.at < now - 90 * dayMs || r.at > now) continue;
        this.event(r.outcome, r.at);
        this.measure('rest', r.seconds, r.at);
      }
    }
  }

  add(day, type, amount) {
    if (!keys.includes(type) || !Number.isFinite(amount) || amount <= 0) return;
    const values = this.days[day] ??= empty();
    values[type] += amount;
  }

  event(outcome, at = Date.now()) { this.add(dayKey(at), outcome, 1); }

  measure(type, seconds, at = Date.now()) {
    if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(at)) return;
    let cursor = Math.max(at - seconds * 1000, at - 90 * dayMs);
    while (cursor < at) {
      const tomorrow = new Date(cursor);
      tomorrow.setHours(24, 0, 0, 0);
      const boundary = Math.min(at, tomorrow.getTime());
      this.add(dayKey(cursor), type, (boundary - cursor) / 1000);
      cursor = boundary;
    }
  }

  summary({ start, end }) {
    const result = empty();
    for (const [day, values] of Object.entries(this.days)) {
      if (day >= start && day <= end) for (const key of keys) result[key] += values[key];
    }
    return result;
  }

  retained(now = Date.now()) {
    const { min } = dateRange('today', now);
    for (const day of Object.keys(this.days)) if (day < min) delete this.days[day];
    return this.days;
  }

  clear() { this.days = {}; }
}
