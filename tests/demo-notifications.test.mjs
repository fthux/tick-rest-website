import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Warnings } from '../src/demo/notifications.js';

test('a warning cleared while worker registration is pending does not arrive late', async () => {
  let ready, latest;
  const pending = new Promise(resolve=>{ ready = resolve; });
  const reg = {
    async showNotification(_title, options) { latest = options; },
    async getNotifications({tag}) {
      return latest?.tag === tag ? [{ close() { latest = null; } }] : [];
    },
  };
  const notifications = class {
    static permission = 'granted';
    constructor() { throw new Error('Requires worker'); }
  };
  const globals = { Notification:notifications, navigator:{serviceWorker:{register:()=>pending}}, location:{href:'https://example.test/zh-CN/demo/'} };
  const previous = new Map();
  for (const [key,value] of Object.entries(globals)) {
    previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    Object.defineProperty(globalThis,key,{ configurable:true,value });
  }
  try {
    const warnings = new Warnings();
    const before = warnings.show('Tick Rest','Break soon');
    await Promise.resolve();
    await warnings.close();
    ready(reg);
    await before;
    assert.equal(latest,undefined);
    await warnings.show('Tick Rest','New warning');
    assert.equal(latest.body,'New warning');
    assert.equal(latest.data.url,globals.location.href);
    await warnings.close();
    assert.equal(latest,null);
  } finally {
    for (const [key,descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  }
});
