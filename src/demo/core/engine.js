// All times are seconds. The browser supplies elapsed time and availability.
export class Engine {
  constructor(plan, quick = true, record = () => {}) {
    this.plan = plan;
    this.quick = quick;
    this.record = record;
    this.reset();
  }

  reset() {
    this.phase = 'ready';
    this.paused = false;
    this.short = this.long = this.round = this.postponed = this.elapsed = 0;
    this.kind = null;
    this.manualBreak = false;
    this.blocked = false;
    this.shortCooldown = this.longCooldown = 0;
  }

  get untilShort() {
    return Math.max(this.shortCooldown, this.plan.interval - this.short);
  }

  get untilLong() {
    return this.plan.model === 'dual' ? Math.max(this.longCooldown, this.plan.longInterval - this.long) : Infinity;
  }

  get next() {
    const p = this.plan;
    if (p.model === 'rounds') return this.round + 1 >= p.rounds ? 'long' : 'short';
    return this.untilLong <= this.untilShort ? 'long' : 'short';
  }

  get due() {
    return this.quick ? 8 - this.short : Math.min(this.untilShort, this.untilLong);
  }

  get target() {
    if (this.quick) return 20;
    return this.kind === 'long' ? this.plan.longDuration : this.plan.duration;
  }

  get delay() {
    return this.quick ? 5 : this.kind === 'long' ? this.plan.longDelay : this.plan.delay;
  }

  get remaining() {
    if (this.phase === 'rest' || this.phase === 'waiting') return this.target - this.elapsed;
    if (this.phase === 'deferred') return this.deferLeft;
    return this.due;
  }

  start() {
    this.reset();
    this.phase = 'working';
  }

  present(kind, manual) {
    if (this.kind !== kind) this.postponed = 0;
    this.kind = kind;
    this.phase = manual ? 'waiting' : 'rest';
    this.elapsed = 0;
  }

  now(kind = this.kind || this.next) {
    if (this.phase === 'rest') return;
    this.paused = this.blocked = false;
    if (!this.kind) this.manualBreak = true;
    this.present(kind, false);
  }

  tick(seconds, { available = true, warning = 10, manual = false } = {}) {
    if (this.phase === 'ready' || this.paused) return;
    const dt = Math.max(0, seconds);
    if (this.phase === 'rest') {
      this.elapsed = Math.min(this.target, this.elapsed + dt);
      if (this.elapsed >= this.target) this.finish('completed');
      return;
    }
    const blocked = !this.quick && !available;
    if (blocked || this.blocked) {
      this.blocked = blocked;
      return;
    }
    if (this.phase === 'waiting') return;
    const p = this.plan;
    this.short = Math.min(this.quick ? 8 : p.interval, this.short + dt);
    this.shortCooldown = Math.max(0, this.shortCooldown - dt);
    this.longCooldown = Math.max(0, this.longCooldown - dt);
    if (!this.quick && p.model === 'dual') this.long = Math.min(p.longInterval, this.long + dt);
    if (this.phase === 'deferred') {
      this.deferLeft = Math.max(0, this.deferLeft - dt);
      if (this.kind === 'short' && this.untilLong === 0) this.present('long', manual);
      else if (!this.deferLeft) this.present(this.kind, manual);
      return;
    }
    if (this.due <= 0) this.present(this.next, manual);
    else this.phase = this.due <= (this.quick ? 3 : warning) ? 'warning' : 'working';
  }

  postpone() {
    if (!['rest', 'waiting'].includes(this.phase) || this.postponed >= this.plan.limit) return;
    this.record('postponed', this.elapsed, this.kind);
    this.postponed++;
    this.elapsed = 0;
    this.deferLeft = this.delay;
    this.phase = 'deferred';
  }

  finish(outcome) {
    if (!['rest', 'waiting'].includes(this.phase)) return;
    this.record(outcome, this.elapsed, this.kind);
    if (this.quick) return this.reset();
    const p = this.plan;
    if (outcome === 'ended') {
      if (p.model !== 'rounds' && this.elapsed >= p.duration) this.short = 0;
      if (this.kind === 'long' && p.model === 'dual') this.longCooldown = this.delay;
      else this.shortCooldown = this.delay;
    } else if (p.model === 'rounds') {
      if (!this.manualBreak) {
        this.round = (this.round + 1) % p.rounds;
        this.short = 0;
      }
    } else {
      this.short = this.shortCooldown = 0;
      if (this.kind === 'long') this.long = this.longCooldown = 0;
    }
    this.phase = 'working';
    this.manualBreak = false;
    this.postponed = this.elapsed = 0;
    this.kind = null;
    this.paused = false;
  }
}
