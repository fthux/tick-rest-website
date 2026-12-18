import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/demo/core/engine.js';
import { dateRange, dayKey, History } from '../src/demo/core/history.js';
import { snapshot, restore } from '../src/demo/core/session.js';
import { backgroundFrom, isLight } from '../src/demo/core/background.js';
import { defaults, preset, validRoutine, routine, scheduleSession } from '../src/demo/core/settings.js';

test('rest usage is cut at midnight and the unused end of a delayed tick is not counted', () => {
  const stats = new History();
  const first = new Date(2026,11,17,23,59,55).getTime();
  const e = new Engine(routine(defaults),false,(outcome,_,kind,at)=>stats.event(outcome,at),
    (type, seconds, at)=>stats.measure(type,seconds,at));
  e.now();
  e.tick(60,{ now:first+60000 });
  assert.equal(stats.days['2026-12-17'].rest,5);
  assert.equal(stats.days['2026-12-18'].rest,15);
  assert.equal(stats.days['2026-12-18'].completed,1);
  assert.equal(e.phase,'working');
});

test('date presets and sanitization use local calendar days', () => {
  const now = new Date(2026,11,18,10,5,0).getTime();
  assert.equal(dayKey(now),'2026-12-18');
  assert.equal(dateRange('yesterday',now).start,'2026-12-17');
  assert.equal(dateRange('last30',now).start,'2026-11-19');
  assert.equal(dateRange('custom',now,'1900-01-01','2099-01-01').end,'2026-12-18');
  const stats = new History(null,[
    { at:now, outcome:'postponed', seconds:5 },
    { at:now, outcome:'completed', seconds:20 },
    { at:0, outcome:'completed', seconds:30 },
    { at:now, outcome:'markup', seconds:0 },
  ],now);
  const result = stats.summary(dateRange('today', now));
  assert.equal(result.rest,25);
  assert.equal(result.completed,1);
  assert.equal(result.postponed,1);
  assert.equal(Object.keys(stats.days).length,1);
});

test('same-tab snapshots restore snoozes and pauses without counting closed time', () => {
  const plan = routine(defaults);
  const e = new Engine(plan,false);
  e.start();
  e.tick(1200);
  e.postpone();
  e.tick(20);
  e.setPause(900000,1);

  const stored = snapshot(e,'');
  const restored = new Engine(plan);
  assert.equal(restore(restored,stored,'',10,5000),true);
  assert.equal(restored.paused,true);
  assert.equal(restored.remaining,100);
  restored.setPause(false);
  restored.tick(100);
  assert.equal(restored.phase,'rest');
  assert.equal(restored.postponed,1);
  assert.equal(restore(new Engine(routine(preset('pomodoro'))),stored,'',10),false);
  assert.equal(snapshot(new Engine(plan,true),''),null);
});

test('expired cooldown, work session rollover and overnight session identity', () => {
  const settings = { ...defaults, schedule:true, days:'5', start:'22:00',end:'06:00' };
  const friday = new Date(2026,11,18,22,15), saturday = new Date(2026,11,19,4);
  assert.equal(scheduleSession(settings,friday),scheduleSession(settings,saturday));
  assert.equal(scheduleSession(settings,new Date(2026,11,19,6)),null);
  const e = new Engine(routine(settings),false);
  e.start();
  e.tick(700);
  e.setPause(4000,1000);
  const r = new Engine(e.plan);
  restore(r,snapshot(e,1),2,10,5000);
  assert.equal(r.short,0);
  assert.equal(r.paused,false);
  assert.equal(r.grace,30);
});

test('custom plans keep preset lineage and reject invalid warning intervals', () => {
  const base = { ...defaults,...preset('eye202020') };
  const draft = { ...base,plan:'custom',basePlan:'eye202020', interval:1, warning:60 };
  assert.equal(routine(draft).base,'eye202020');
  assert.equal(validRoutine(draft),false);
  assert.equal(validRoutine({ ...draft, warning:59 }),true);
  assert.equal(base.plan,'eye202020');
});

test('appearance rejects invalid colors and clamps geometric controls', () => {
  const result = backgroundFrom({ stops:[{ color:'url(x)',at:1 },{}],radius:999,
    builtIn:'unknown',base:'#abcdef',kind:'radial',angle:-5,custom:'invalid'},defaults);
  assert.deepEqual(result.stops,[{color:defaults.from,at:0},{color:defaults.to,at:100}]);
  assert.equal(result.radius,200);
  assert.equal(result.builtIn,'lake');
  assert.equal(result.angle,0);
  assert.equal(result.custom,'');
  assert.equal(isLight(result.base),true);
  assert.equal(isLight('#000000'),false);
});

test('web interface languages resolve site, regional browser preferences and explicit settings', async () => {
  const { resolveLanguage, translator } = await import('../src/demo/i18n.js');
  assert.equal(resolveLanguage('site','zh-CN',['ja-JP']),'zh-CN');
  assert.equal(resolveLanguage('system','en',['fr-CA','zh-Hant-HK']),'zh-TW');
  assert.equal(resolveLanguage('system','en',['ko-KR']),'ko');
  assert.equal(resolveLanguage('system','zh-CN',['pt-BR']),'zh-CN');
  assert.equal(resolveLanguage('ja','en',[]),'ja');
  assert.deepEqual(translator('ko')(['Today','Yesterday'],['今天','昨天']),['오늘','어제']);
  assert.equal(translator('zh-TW')('Settings','设置'),'設定');
  assert.equal(translator('ja')('Start timer','开始计时'),'タイマーを開始');
});
