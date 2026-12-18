import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/demo/core/engine.js';
import { defaults, routine } from '../src/demo/core/settings.js';
import { menuPresentation } from '../src/demo/status-menu.js';
import { createUI } from '../src/demo/ui.js';

const ui = createUI('en',defaults);
const menu = engine => menuPresentation(engine,ui,true,false);
const actions = engine => menu(engine).commands.flat().map(item => item.action);

test('the two timer rows distinguish a due, deferred or active break', () => {
  const engine = new Engine(routine(defaults),false);
  engine.start();
  assert.deepEqual(menu(engine).rows,['Reminders active','Eye break: 20:00 remaining','Movement break: 60:00 remaining']);
  engine.tick(1200,{manual:true});
  assert.equal(menu(engine).clock,'Eye break due');
  assert.deepEqual(menu(engine).rows,['Waiting to start a break','Eye break is due','Movement break: 40:00 remaining']);
  engine.postpone();
  assert.deepEqual(menu(engine).rows,['Remind later (02:00)','Eye break postponed · 02:00 remaining','Movement break: 40:00 remaining']);
  engine.now();
  assert.deepEqual(menu(engine).rows,['Eye break in progress · 00:20']);
  assert.deepEqual(actions(engine).slice(0,2),['skip','pauseMenu']);
});

test('the status menu respects disabled timers and manual or scheduled pauses', () => {
  const engine = new Engine(routine({...defaults,plan:'custom',longEnabled:false}),false);
  engine.start();
  assert.equal(menu(engine).rows.length,2);
  assert.ok(!actions(engine).includes('long'));
  engine.setPause(true);
  assert.equal(menu(engine).rows[0],'Paused · Resume manually');
  assert.equal(menu(engine).symbol,'pauseCircle');
  assert.ok(actions(engine).includes('resumeTimer'));
  engine.setPause(120000);
  assert.match(menu(engine).rows[0],/^Paused · Resumes at /);
  engine.tick(1,{now:120000});
  assert.equal(menu(engine).symbol,'statusLeaf');
  assert.ok(actions(engine).includes('pauseMenu'));
});

test('Pomodoro presents one focus row and distinguishes mid-round and scheduled breaks', () => {
  const engine = new Engine(routine({...defaults,plan:'pomodoro'}),false);
  engine.start();
  assert.deepEqual(menu(engine).rows,['Focus 1/4: 25:00 remaining']);
  assert.deepEqual(actions(engine).slice(0,4),['now','pauseMenu','restartRound','restartGroup']);
  engine.now();
  assert.equal(menu(engine).rows[1],'Break during round 1 of 4');
  engine.finish('skipped');
  engine.tick(1500);
  assert.equal(menu(engine).rows[1],'Break after round 1 of 4');
});
