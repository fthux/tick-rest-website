import { icon, time, escape } from './ui.js';

export function menuPresentation(engine, ui, introduced, exited) {
  const { t, n, kindTitle, pauseTime } = ui;
  const { plan, phase, paused, pauseUntil, kind, next, quick } = engine;
  const ready = phase === 'ready', resting = phase === 'rest';
  const dual = plan.model === 'dual' && !quick, rounds = plan.model === 'rounds' && !quick;
  const inactive = paused || engine.awayAt !== null || engine.blocked;
  const later = n('menu.later_short'), due = n('menu.due_state');
  const label = k => kindTitle(plan,k);
  const dueFor = k => n('menu.due',label(k));
  const postponed = (k,seconds) => n('state.deferred',label(k),time(seconds));
  const menuClock = exited ? '' : resting ? time(engine.remaining) : inactive ? n('menu.paused_short') :
    phase === 'waiting' && kind ? (dual ? kind === 'long' ? n('menu.due_long') :
      n('menu.due_short') : dueFor(kind)) :
    phase === 'deferred' || engine.suppressed && engine.due <= 0 ? later : ready ?
      t('Ready','准备就绪') : next ? time(engine.due) : '';
  let state = null;
  if (exited) state = t('Tick Rest is closed','Tick Rest 已退出');
  else if (paused) state = pauseUntil !== null
    ? n('state.pause_until',pauseTime.format(pauseUntil)) : n('state.paused');
  else if (engine.awayAt !== null) state = n('state.away');
  else if (engine.blocked && !resting) state = n('state.outside');
  else if (engine.suppressed && !resting) state = t('Tab hidden','标签页在后台');
  else if (resting) state = n('state.resting',label(kind),time(engine.remaining));
  else if (phase === 'waiting') state = n('menu.waiting');
  else if (phase === 'deferred') state = engine.remaining > 0 ?
    n('menu.later_countdown',time(engine.remaining)) : later;
  else if (ready) state = t('Ready','准备就绪');
  else if (!next) state = n('state.reminders_off');
  else if (engine.due <= 0) state = due;
  else if (phase === 'warning') state = n('state.break_soon',label(next),time(engine.due));
  else if (!rounds) state = n('state.running');

  const rows = [], commands = [];
  if (exited) {
    rows.push(state);
    commands.push([{ action:'launch', label:t('Open Tick Rest','打开 Tick Rest'), symbol:'leaf' }]);
  } else {
    if (state) rows.push(state);
    if (rounds && engine.roundKind) {
      rows.push(n(engine.midFocus?'plan.rest_mid_focus':'plan.rest_after_focus',engine.focusRound,plan.rounds));
    }
    const kinds = dual ? ['short','long'].filter(k => engine.enabled(k)) : next ? [next] : [];
    if (!resting) for (const k of kinds) {
      const remaining = engine.countdown(k);
      if (phase === 'waiting' && kind === k) rows.push(dueFor(k));
      else if (phase === 'deferred' && kind === k) rows.push(remaining > 0 ? postponed(k,remaining) : dueFor(k));
      else if (rounds && !engine.roundKind) rows.push(n('plan.focus_remaining',engine.focusRound,plan.rounds,time(remaining)));
      else rows.push(remaining > 0 ? n('menu.remaining',label(k),time(remaining)) : dueFor(k));
    }
    if (!introduced && ready) commands.push([
      { action:'welcome', label:t('Continue setup','继续引导') },
      { action:'quickStart', label:t('Quick demo','快速体验') },
    ]);
    const breakActions = [];
    if (ready) breakActions.push({ action:'run', label:quick ? t('Start demo','开始体验') : t('Start timer','开始计时') });
    if (!resting && engine.awayAt === null) {
      if (dual) {
        if (engine.enabled('short')) breakActions.push({ action:'short', label:n('menu.start_short') });
        if (engine.enabled('long')) breakActions.push({ action:'long', label:n('menu.start_long') });
      } else if (next) breakActions.push({ action:'now', label:n('plan.start_now') });
    }
    if (kind) breakActions.push({ action:'skip', label:n('rest.skip') });
    if (paused) breakActions.push({ action:'resumeTimer', label:n('menu.resume') });
    else if (!ready) breakActions.push({ action:'pauseMenu', label:n('menu.pause'), children:[
      { action:'pause15', label:n('menu.pause_15') },
      { action:'pause60', label:n('menu.pause_60') },
      { action:'pauseToday', label:n('menu.pause_today') },
      { action:'pauseIndefinite', label:n('menu.pause_indefinite') },
    ] });
    if (rounds && !ready) breakActions.push({ action:'restartRound', label:n('plan.restart_round') },
      { action:'restartGroup', label:n('plan.restart_group') });
    if (breakActions.length) commands.push(breakActions);
    commands.push([
      { action:'settingsMenu', label:n('menu.settings'), symbol:'general' },
      { action:'about', label:n('menu.about'), symbol:'info' },
      { action:'checkUpdates', label:n('update.check'), symbol:'refresh' },
    ]);
    commands.push([{ action:'quit', label:n('menu.quit'), symbol:'power' }]);
  }
  return { rows, commands, clock:menuClock, symbol:paused || engine.awayAt!==null || exited ? 'pauseCircle' : 'statusLeaf' };
}

const itemMarkup = ({action,label,symbol,children}) => `<button type="button" class="mac-menu-item" role="menuitem" tabindex="-1"
    data-act="${action}"${children ? ' aria-haspopup="menu" aria-expanded="false" aria-controls="pause-submenu"' : ''}>
    ${symbol ? icon(symbol) : ''}<span>${escape(label)}</span>${children ? icon('chevron') : ''}
    ${action === 'settingsMenu' ? '<kbd>⌘ ,</kbd>' : action==='quit' ? '<kbd>⌘ Q</kbd>' : ''}</button>`;

export class StatusMenu {
  constructor(root, trigger) {
    this.root = root;
    this.trigger = trigger;
    this.key = '';
    this.closeTimer = null;
    root.addEventListener('keydown', event => this.handleKeys(event));
    root.addEventListener('pointerover', event => {
      if (event.pointerType === 'touch' || !matchMedia('(hover:hover)').matches) return;
      clearTimeout(this.closeTimer);
      if (event.target.closest('[data-act=pauseMenu]')) this.submenu(true);
      else if (!event.target.closest('#pause-submenu')) this.delayClose();
    });
    root.addEventListener('pointerleave',event=>{
      if (event.pointerType !== 'touch' && matchMedia('(hover:hover)').matches) this.delayClose();
    });
  }

  get open() { return !this.root.hidden; }
  get sub() { return this.root.querySelector('#pause-submenu'); }
  get parent() { return this.root.querySelector('[data-act=pauseMenu]'); }

  render({ rows, commands }) {
    const key = JSON.stringify([rows.length,commands]);
    if (key !== this.key) {
      const focused = this.root.contains(document.activeElement) ? document.activeElement.dataset.act : '';
      const restoreSub = this.sub && !this.sub.hidden;
      this.key = key;
      const children = commands.flat().find(item=>item.children)?.children;
      this.root.innerHTML = `<div class="mac-menu-main" role="menu" aria-label="Tick Rest">
        ${rows.map(()=>'<p class="menu-status" role="presentation"></p>').join('')}
        ${commands.map((group,index)=>(index || rows.length ? '<hr role="separator">' : '') + group.map(itemMarkup).join('')).join('')}
        </div>${children ? `<div id="pause-submenu" role="menu" aria-labelledby="pause-menu-trigger" hidden>${children.map(itemMarkup).join('')}</div>` : ''}`;
      if (this.parent) this.parent.id = 'pause-menu-trigger';
      if (restoreSub && this.open) this.submenu(true);
      if (focused && this.open) (this.root.querySelector(`[data-act="${focused}"]`) || this.first())?.focus({preventScroll:true});
    }
    this.root.querySelectorAll('.menu-status').forEach((el,i) => {
      if (el.textContent !== rows[i]) el.textContent = rows[i];
    });
  }

  first(inSub = false) { return (inSub ? this.sub : this.root.querySelector('.mac-menu-main'))?.querySelector('button'); }

  show({ focus = true, last = false } = {}) {
    this.root.hidden = false;
    this.trigger.setAttribute('aria-expanded','true');
    this.position();
    if (focus) {
      const items = this.root.querySelectorAll('.mac-menu-main > button');
      (last ? items[items.length-1] : items[0])?.focus();
    }
  }

  hide(focus = false) {
    if (!this.open) return;
    clearTimeout(this.closeTimer);
    this.submenu(false);
    this.root.hidden = true;
    this.trigger.setAttribute('aria-expanded','false');
    if (focus) this.trigger.focus({preventScroll:true});
  }

  delayClose() {
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      if (!this.sub?.contains(document.activeElement)) this.submenu(false);
    },190);
  }

  submenu(open, focus = false) {
    if (!this.sub || !this.parent) return;
    clearTimeout(this.closeTimer);
    this.sub.hidden = !open;
    this.parent.setAttribute('aria-expanded',String(open));
    if (open) {
      this.positionSubmenu();
      if (focus) this.first(true)?.focus();
    }
  }

  position() {
    if (!this.open) return;
    const frame = this.root.parentElement.getBoundingClientRect();
    const anchor = this.trigger.getBoundingClientRect();
    const panel = this.root.querySelector('.mac-menu-main');
    const left = Math.max(6,Math.min(anchor.left-frame.left-2,frame.width-panel.offsetWidth-6));
    this.root.style.left = left + 'px';
    this.root.style.top = anchor.bottom-frame.top+3 + 'px';
    if (this.sub && !this.sub.hidden) this.positionSubmenu();
  }

  positionSubmenu() {
    if (matchMedia('(max-width: 700px), (max-height: 470px)').matches) {
      if (this.sub.previousElementSibling !== this.parent) this.parent.after(this.sub);
      return;
    }
    if (this.sub.parentElement !== this.root) this.root.append(this.sub);
    const frame = this.root.parentElement.getBoundingClientRect(), main = this.root.getBoundingClientRect();
    const parent = this.parent.getBoundingClientRect();
    this.sub.dataset.side = main.right + this.sub.offsetWidth + 4 <= frame.right ? 'right' : 'left';
    const top = Math.min(parent.top-main.top,frame.bottom-main.top-this.sub.offsetHeight-6);
    this.sub.style.top = Math.max(0,top) + 'px';
  }

  handleKeys(event) {
    const current = event.target.closest('button');
    if (!current) return;
    const inSub = Boolean(this.sub?.contains(current));
    if (event.key === 'Escape' || event.key === 'ArrowLeft' && inSub) {
      event.preventDefault();
      event.stopPropagation();
      if (inSub || this.sub && !this.sub.hidden) {
        this.submenu(false);
        this.parent?.focus({preventScroll:true});
      } else this.hide(true);
      return;
    }
    if (event.key === 'ArrowRight' && current === this.parent) {
      event.preventDefault();
      this.submenu(true,true);
      return;
    }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const rows = [...(inSub ? this.sub : this.root.querySelector('.mac-menu-main')).querySelectorAll(':scope > button')];
    const i = rows.indexOf(current);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 :
      (i + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows[next]?.focus();
    if (!inSub && rows[next] !== this.parent) this.submenu(false);
  }
}
