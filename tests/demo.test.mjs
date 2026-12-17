import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Engine } from '../src/demo/core/engine.js';
import { defaults, settingsFrom, inSchedule, routine, validRoutine } from '../src/demo/core/settings.js';
import { time } from '../src/demo/ui.js';

function timer(plan = 'tickrest', quick = false) {
  const events = [];
  const engine = new Engine(routine({ ...defaults, plan }), quick, (...args) => events.push(args));
  engine.start();
  return { engine, events };
}

test('demo links, localization and separate bundles are present in the static build', async () => {
  for (const prefix of ['', 'zh-CN/']) {
    const load = file => readFile(new URL('../dist/' + prefix + file, import.meta.url),'utf8');
    const home = await load('index.html'), demo = await load('demo/index.html');
    assert.equal(home.split('data-demo href="/' + prefix + 'demo/"').length,3);
    assert.ok(home.includes('id="start-pause"'));
    assert.ok(demo.includes('<html lang="' + (prefix ? 'zh-CN' : 'en') + '"'));
    assert.ok(demo.includes('rel="canonical" href="https://tick-rest.fthux.com/' + prefix + 'demo/"'));
    assert.ok(demo.includes('hreflang="zh-CN" href="https://tick-rest.fthux.com/zh-CN/demo/"'));
    assert.ok(demo.includes('hreflang="en" href="https://tick-rest.fthux.com/demo/"'));
    assert.ok(!demo.includes('fullscreen-wallpaper.webp'));
    const entry = html => html.match(/<script [^>]*src="([^"]+)"/)[1];
    assert.notEqual(entry(home),entry(demo));
  }
});

test('validated browser settings and shared links override only supported selections', () => {
  const s = settingsFrom({plan:'eye202020',size:'small',color:'bad',limit:50,theme:'dark'},
    '?style=gentle&plan=pomodoro&background=gradient&size=huge&theme=light');
  assert.deepEqual(s,{...defaults,style:'gentle',plan:'pomodoro',size:'small',background:'gradient',theme:'dark'});
  assert.equal(validRoutine({...s,plan:'custom',longInterval:10}),false);
  assert.equal(validRoutine({...s,plan:'custom',model:'rounds',duration:600}),false);
  assert.equal(time(1199.2),'20:00');
});

test('quick preview gives a 3-second warning, snoozes twice and records a single completion', () => {
  const {engine:e,events} = timer('fiftyTen',true);
  e.tick(5,{available:false});
  assert.equal(e.phase,'warning');
  e.tick(3);
  assert.equal(e.remaining,20);
  for (let i=0; i<2; i++) {
    e.tick(1);
    e.postpone();
    assert.equal(e.remaining,5);
    e.tick(5);
  }
  e.postpone();
  assert.equal(e.phase,'rest');
  e.paused = true;
  e.tick(100);
  assert.equal(e.remaining,20);
  e.paused = false;
  e.tick(130);
  e.tick(50);
  assert.equal(e.phase,'ready');
  assert.deepEqual(events,[['postponed',1,'short'],['postponed',1,'short'],['completed',20,'short']]);
});

test('movement break wins a tie and resets both clocks', () => {
  const {engine:e} = timer();
  for (let i=0;i<2;i++) {
    e.tick(1200);
    assert.equal(e.kind,'short');
    e.tick(20);
  }
  e.tick(1200);
  assert.equal(e.kind,'long');
  e.tick(300);
  assert.equal(e.remaining,1200);
  assert.equal(e.long,0);
});

test('a long break supersedes a deferred short one, with its own cooldown', () => {
  const {engine:e} = timer();
  e.tick(1200);
  e.postpone();
  e.tick(2400);
  assert.equal(e.kind,'long');
  e.tick(21);
  e.finish('ended');
  assert.equal(e.remaining,300);
  e.tick(300);
  assert.equal(e.kind,'long');
});

test('Pomodoro repeats after three short breaks and one long break', () => {
  const {engine:e} = timer('pomodoro');
  e.tick(500);
  e.now();
  e.tick(300);
  assert.equal(e.remaining,1000);
  for (const seconds of [300,300,300,900]) {
    e.tick(e.remaining);
    assert.equal(e.remaining,seconds);
    e.tick(seconds);
  }
  assert.equal(e.round,0);
  assert.equal(e.remaining,1500);
});

test('manual start, availability, skip and early finish are distinct', () => {
  const {engine:e,events} = timer('fiftyTen');
  e.tick(150,{available:false});
  e.tick(100);
  assert.equal(e.remaining,3000);
  e.tick(2990);
  assert.equal(e.phase,'warning');
  e.tick(10,{manual:true});
  e.tick(80);
  assert.equal(e.phase,'waiting');
  e.now();
  e.tick(13);
  e.finish('ended');
  assert.equal(e.remaining,300);
  e.tick(300);
  e.finish('skipped');
  assert.deepEqual(events,[['ended',13,'short'],['skipped',0,'short']]);
});

test('work hours include the start, exclude the end and follow the start day overnight', () => {
  const s = {...defaults,schedule:true,days:'5'};
  assert.ok(inSchedule(s,new Date(2026,11,18,9)));
  assert.ok(!inSchedule(s,new Date(2026,11,18,18)));
  s.start='22:00'; s.end='06:00';
  assert.ok(!inSchedule(s,new Date(2026,11,18,2)));
  assert.ok(inSchedule(s,new Date(2026,11,19,2)));
  assert.ok(!inSchedule(s,new Date(2026,11,19,6)));
});
