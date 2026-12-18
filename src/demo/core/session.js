const numbers = ['short', 'long', 'round', 'postponed', 'elapsed', 'shortCooldown', 'longCooldown', 'deferLeft', 'idea'];
const fields = ['phase', 'kind', 'roundKind', 'paused', 'pauseUntil', ...numbers];
const validPhase = ['working', 'warning', 'waiting', 'rest', 'deferred'];

export function snapshot(engine, session) {
  if (engine.quick || engine.phase === 'ready') return null;
  return { plan: engine.plan, session, ...Object.fromEntries(fields.map(key => [key, engine[key]])) };
}

export function restore(engine, saved, session, warning, now = Date.now()) {
  if (!saved || !validPhase.includes(saved.phase) ||
      Object.entries(engine.plan).some(([key, value]) => saved.plan?.[key] !== value)) return false;
  const { plan } = engine;
  engine.quick = false;
  engine.start();
  engine.paused = saved.paused === true && (saved.pauseUntil === null || saved.pauseUntil > now);
  engine.pauseUntil = engine.paused && Number.isFinite(saved.pauseUntil) ? saved.pauseUntil : null;
  if (saved.phase === 'rest' && ['short', 'long'].includes(saved.kind)) engine.record('interrupted', 0, saved.kind, now);
  if (saved.session === session) {
    const bounds = { short: plan.interval, long: plan.longInterval, round: plan.rounds, postponed: plan.limit,
      elapsed: Math.max(plan.duration, plan.longDuration), shortCooldown: 1800, longCooldown: 1800, deferLeft: 1800,
      idea: Number.MAX_SAFE_INTEGER };
    for (const key of numbers) {
      if (Number.isFinite(saved[key]) && saved[key] >= 0 && saved[key] <= bounds[key]) engine[key] = saved[key];
    }
    for (const key of ['kind', 'roundKind']) {
      if (['short', 'long'].includes(saved[key]) && engine.enabled(saved[key])) engine[key] = saved[key];
    }
    if (engine.kind && (saved.phase === 'deferred' || saved.phase === 'waiting')) {
      engine.phase = 'deferred';
      engine.elapsed = Math.min(engine.target, engine.elapsed);
    } else {
      if (saved.phase === 'rest' && plan.model !== 'rounds' && engine.elapsed >= plan.duration) engine.short = 0;
      engine.kind = null;
      engine.elapsed = engine.postponed = 0;
    }
  }
  engine.grace = Math.max(30, warning);
  return true;
}
