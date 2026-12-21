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
    const demoLinks = home.match(/<a\b[^>]*\bdata-demo\b[^>]*>/g) ?? [];
    assert.equal(demoLinks.length,2);
    for (const link of demoLinks) {
      assert.ok(link.includes(`href="/${prefix}demo/"`));
      assert.match(link, /target="_blank"/);
      assert.match(link, /rel="noopener"/);
    }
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

test('disabled reminder kinds do not warn or offer manual breaks', () => {
  const plan = routine({ ...defaults, plan:'custom', shortEnabled:false, longEnabled:false });
  const e = new Engine(plan,false);
  e.start();
  e.tick(4000);
  assert.equal(e.next,null);
  assert.equal(e.remaining,Infinity);
  e.now('short');
  assert.equal(e.phase,'working');
  const onlyLong = new Engine({ ...plan, longEnabled:true },false);
  onlyLong.start();
  onlyLong.tick(3600);
  assert.equal(onlyLong.kind,'long');
});

test('waiting eye breaks can be replaced by movement breaks', () => {
  const {engine:e} = timer();
  e.tick(1200,{manual:true});
  assert.equal(e.phase,'waiting');
  assert.equal(e.kind,'short');
  e.tick(2400,{manual:true});
  assert.equal(e.kind,'long');
  assert.equal(e.remaining,300);
});

test('timed pause freezes both counters and delays warning on expiration', () => {
  const {engine:e,events} = timer();
  e.tick(1200);
  e.tick(7);
  e.setPause(15000,1000);
  assert.equal(e.phase,'deferred');
  assert.equal(e.elapsed,7);
  assert.deepEqual(events,[['interrupted',7,'short',1000]]);
  e.tick(12,{ now:13000 });
  assert.equal(e.elapsed,7);
  e.tick(2,{ now:15000 });
  assert.equal(e.paused,false);
  assert.equal(e.remaining,30);
  e.tick(30,{ now:45000 });
  assert.equal(e.phase,'rest');
  assert.equal(e.remaining,13);
});

test('idle resets an eligible break and a new work session starts fresh', () => {
  const {engine:e} = timer();
  e.tick(500,{ session:1, now:500000 });
  e.tick(60,{ session:1, away:true, awaySince:500000, now:560000 });
  e.tick(10,{ session:1, now:570000 });
  assert.equal(e.short,0);
  assert.equal(e.long,500);
  assert.equal(e.grace,30);
  e.tick(200,{ session:1, now:770000 });
  e.tick(0,{ session:null, now:770000 });
  e.tick(0,{ session:2, now:800000 });
  assert.equal(e.short,0);
  assert.equal(e.long,0);
});

test('round and group restarts reset the intended progress', () => {
  const {engine:e,events} = timer('pomodoro');
  e.tick(1500);
  e.finish('skipped');
  e.tick(150);
  e.restart(false);
  assert.equal(e.short,0);
  assert.equal(e.round,1);
  e.restart(true);
  assert.equal(e.round,0);
  assert.deepEqual(events.map(([type])=>type),['focusCompleted','skipped','restarted','restarted']);
});
