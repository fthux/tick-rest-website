// The adapter supplies elapsed seconds, the local work session, and browser availability.
export class Engine {
  constructor(plan, quick = true, record = () => {}, measure = () => {}) {
    Object.assign(this, { plan, quick, measure });
    this.record = (outcome, elapsed, kind, at) => at === undefined ? record(outcome, elapsed, kind) : record(outcome, elapsed, kind, at);
    this.reset();
  }

  reset() {
    this.phase = 'ready';
    this.paused = this.blocked = this.suppressed = false;
    this.short = this.long = this.round = this.postponed = this.elapsed = 0;
    this.shortCooldown = this.longCooldown = this.grace = this.deferLeft = 0;
    this.kind = this.roundKind = this.pauseUntil = this.awayAt = this.session = null;
    this.sessionKnown = false;
    this.idea = 0;
  }

  start() {
    this.reset();
    this.phase = 'working';
  }

  enabled(kind) {
    return this.plan[kind + 'Enabled'];
  }

  get untilShort() {
    if (this.quick) return 8 - this.short;
    if (!this.enabled('short')) return Infinity;
    const interval = this.plan.model === 'rounds' && this.roundKind ? 0 : this.plan.interval - this.short;
    return Math.max(this.roundKind === 'long' ? this.longCooldown : this.shortCooldown, interval);
  }

  get untilLong() {
    if (this.quick || !this.enabled('long')) return Infinity;
    if (this.plan.model === 'rounds') return this.roundKind === 'long' ? this.longCooldown : Infinity;
    return Math.max(this.longCooldown, this.plan.longInterval - this.long);
  }

  countdown(kind) {
    if (this.kind === kind && ['waiting', 'rest', 'deferred'].includes(this.phase)) return this.remaining;
    if (this.plan.model === 'rounds') return this.due;
    return Math.max(this.grace, kind === 'long' ? this.untilLong : this.untilShort);
  }

  get next() {
    if (this.quick) return this.enabled('short') || !this.enabled('long') ? 'short' : 'long';
    if (this.plan.model === 'rounds') return this.roundKind || (this.round + 1 >= this.plan.rounds ? 'long' : 'short');
    if (this.untilShort === Infinity && this.untilLong === Infinity) return null;
    return this.untilLong <= this.untilShort ? 'long' : 'short';
  }

  get due() {
    const next = this.next;
    const wait = this.plan.model === 'rounds' && !this.quick && !this.roundKind
      ? this.untilShort : next === 'long' && !this.quick ? this.untilLong : this.untilShort;
    return Math.max(wait, this.grace);
  }

  get target() {
    if (this.quick) return 20;
    return this.kind === 'long' ? this.plan.longDuration : this.plan.duration;
  }

  get delay() {
    if (this.quick) return 5;
    if (this.plan.model === 'single') return this.plan.singleDelay;
    return this.kind === 'long' ? this.plan.longDelay : this.plan.delay;
  }

  get limit() { return this.quick ? 2 : this.plan.limit; }
  get focusRound() { return Math.min(this.plan.rounds, this.round + (this.roundKind && this.short >= this.plan.interval ? 0 : 1)); }
  get midFocus() { return this.plan.model === 'rounds' && this.roundKind && this.short < this.plan.interval; }

  get remaining() {
    if (this.phase === 'rest' || this.phase === 'waiting') return this.target - this.elapsed;
    if (this.phase === 'deferred') return Math.max(this.deferLeft, this.grace);
    return this.due;
  }

  present(kind, manual, retain = false) {
    if (!kind) return;
    if (!retain) {
      this.postponed = this.elapsed = 0;
      this.idea++;
    }
    this.kind = kind;
    this.phase = manual ? 'waiting' : 'rest';
  }

  now(kind = this.kind || this.next, at = Date.now()) {
    if (this.phase === 'rest' || this.awayAt !== null || !kind || !this.quick && !this.enabled(kind)) return;
    if (this.phase === 'waiting' && this.kind === kind) {
      this.phase = 'rest';
      return;
    }
    if (!this.quick && this.plan.model === 'rounds') {
      if (this.roundKind && this.roundKind !== kind) return;
      this.roundKind = kind;
    }
    this.setPause(false, at);
    this.present(kind, false, this.phase === 'deferred' && this.kind === kind);
  }

  setPause(mode, at = Date.now()) {
    if (mode && this.phase === 'rest' && !this.quick) {
      this.record('interrupted', this.elapsed, this.kind, at);
      this.phase = 'deferred';
      this.deferLeft = 0;
    } else if (mode && this.phase === 'waiting') {
      this.phase = 'deferred';
      this.deferLeft = 0;
    }
    this.paused = Boolean(mode);
    this.pauseUntil = typeof mode === 'number' ? mode : null;
    if (this.phase === 'warning') this.phase = 'working';
  }

  restart(group, at = Date.now()) {
    if (this.plan.model !== 'rounds' || this.quick) return;
    if (this.kind) this.record('interrupted', this.elapsed, this.kind, at);
    this.record('restarted', 0, null, at);
    if (group || this.round >= this.plan.rounds) this.round = 0;
    this.clearBreak();
    this.short = this.shortCooldown = this.longCooldown = this.grace = 0;
    this.roundKind = null;
  }

  clearBreak() {
    this.phase = 'working';
    this.kind = null;
    this.postponed = this.elapsed = this.deferLeft = 0;
  }

  settle(kind, preserveFocus = false) {
    if (!preserveFocus) this.short = this.shortCooldown = 0;
    if (kind === 'long') {
      this.long = this.longCooldown = 0;
      if (this.plan.model === 'rounds') this.round = 0;
    }
    this.roundKind = null;
    this.clearBreak();
  }

  tick(seconds, { available = true, warning = 10, manual = false, session, away = false,
    awaySince, suppressed = false, now } = {}) {
    if (this.phase === 'ready') return;
    const dt = Math.max(0, seconds);
    const recovery = Math.max(30, warning);
    if (this.pauseUntil !== null && now >= this.pauseUntil) {
      this.setPause(false);
      this.grace = recovery;
      return;
    }
    if (!this.quick) {
      if (session !== undefined) {
        if (this.sessionKnown && this.session !== session) {
          if (session === null) {
            if (this.phase === 'rest') this.record('interrupted', this.elapsed, this.kind, now);
            this.roundKind = null;
            this.clearBreak();
          } else {
            this.short = this.long = this.shortCooldown = this.longCooldown = this.round = 0;
            if (!this.kind) this.roundKind = null;
            this.grace = recovery;
          }
        }
        this.sessionKnown = true;
        this.session = session;
      }
      if (away && this.awayAt === null && this.phase !== 'rest' && !this.paused && session !== null) {
        this.awayAt = now;
        this.awaySince = awaySince ?? now;
        if (this.phase === 'waiting') { this.phase = 'deferred'; this.deferLeft = 0; }
      } else if (!away && this.awayAt !== null) {
        const secondsAway = Math.max(0, (now - this.awayAt) / 1000);
        const qualified = (now - this.awaySince) / 1000;
        this.measure('natural', secondsAway, now);
        this.awayAt = null;
        const combined = qualified + this.elapsed;
        if (this.plan.model !== 'single' && combined >= this.plan.longDuration) this.settle('long');
        else if (this.roundKind ? combined >= this.target :
          combined >= (this.plan.model === 'dual' ? Math.max(60, this.plan.duration) : this.plan.duration)) {
          this.settle(this.roundKind || 'short');
        }
        this.grace = recovery;
        this.blocked = false;
        return;
      }
      if (suppressed && !this.suppressed) {
        if (this.phase === 'waiting') { this.phase = 'deferred'; this.deferLeft = 0; }
        if (this.phase === 'warning') this.phase = 'working';
      }
      if (!suppressed && this.suppressed) this.grace = recovery;
      this.suppressed = suppressed;
    }
    if (this.paused || this.awayAt !== null) return;
    if (this.phase === 'rest') {
      const used = Math.min(dt, this.target - this.elapsed);
      this.elapsed += used;
      this.measure('rest', used, now === undefined ? undefined : now - (dt - used) * 1000);
      if (this.elapsed >= this.target) this.finish('completed', now);
      return;
    }
    const blocked = !this.quick && (!available || session === null);
    if (blocked || this.blocked) {
      this.blocked = blocked;
      return;
    }

    const rounds = !this.quick && this.plan.model === 'rounds';
    if (!rounds || !this.roundKind) {
      this.short = Math.min(this.quick ? 8 : this.plan.interval, this.short + dt);
      if (rounds && this.short >= this.plan.interval) {
        this.round++;
        this.roundKind = this.round >= this.plan.rounds ? 'long' : 'short';
        this.record('focusCompleted', 0, null, now);
      }
    }
    if (!this.quick && this.plan.model === 'dual') this.long = Math.min(this.plan.longInterval, this.long + dt);
    if (!this.quick) this.measure('usage', dt, now);
    this.shortCooldown = Math.max(0, this.shortCooldown - dt);
    this.longCooldown = Math.max(0, this.longCooldown - dt);
    this.deferLeft = Math.max(0, this.deferLeft - dt);
    if (!this.suppressed) this.grace = Math.max(0, this.grace - dt);
    if (this.suppressed) return;

    if (this.kind === 'short' && this.plan.model === 'dual' && this.phase !== 'rest' && this.untilLong === 0 && !this.grace) {
      this.present('long', manual);
    } else if (this.phase === 'deferred') {
      if (!this.deferLeft && !this.grace) this.present(this.kind, manual, true);
    } else if (this.phase !== 'waiting') {
      if (this.due <= 0) this.present(this.next, manual);
      else this.phase = this.due <= (this.quick ? 3 : warning) ? 'warning' : 'working';
    }
  }

  postpone(at) {
    if (!['rest', 'waiting'].includes(this.phase) || this.postponed >= this.limit) return;
    this.record('postponed', this.elapsed, this.kind, at);
    this.postponed++;
    this.elapsed = 0;
    this.deferLeft = this.delay;
    this.phase = 'deferred';
  }

  finish(outcome, at) {
    if (!this.kind || !['rest', 'waiting', 'deferred'].includes(this.phase)) return;
    if (outcome === 'ended' && this.phase !== 'rest') return;
    this.record(outcome, this.elapsed, this.kind, at);
    if (this.quick) return this.reset();
    if (outcome === 'ended') {
      if (this.plan.model !== 'rounds' && this.elapsed >= this.plan.duration) this.short = 0;
      if (this.kind === 'long') this.longCooldown = this.delay;
      else this.shortCooldown = this.delay;
      this.clearBreak();
    } else {
      this.settle(this.kind, this.midFocus);
    }
  }
}
