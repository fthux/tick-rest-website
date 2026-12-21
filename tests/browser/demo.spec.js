import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const act = (page, action) => page.locator(`[data-act="${action}"]:visible`).first();
const tab = (page, name) => page.locator(`nav [data-tab="${name}"]`).click();
const menuAct = async (page, action) => {
  await page.locator('#status').click();
  await page.locator(`#menu [data-act="${action}"]`).click();
};
const demoIcon = fileURLToPath(new URL('../../public/images/app-icon.png',import.meta.url));

test('settings, break flow, language and refresh preserve the right state', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e=>errors.push(String(e)));
  await page.goto('/demo/');
  await act(page,'welcome').click();
  await act(page,'setupNext').click();
  await act(page,'setupNext').click();
  await act(page,'setupPreview').click();
  await expect(page.locator('#screen')).toBeVisible();
  await act(page,'closePreview').click();
  await expect(page.locator('#setup-dialog')).toBeVisible();
  await act(page,'setupNext').click();
  await act(page,'setupDone').click();

  await page.locator('[data-draft=plan]').selectOption('pomodoro');
  await expect(page.locator('#settings')).toContainText(/Current routine\s*Tick Rest/);
  await act(page,'applyPlan').click();
  await expect(page.locator('#settings')).toContainText(/Current routine\s*Pomodoro/);

  await tab(page,'style');
  await page.locator('[data-key=style]').selectOption('gentle');
  await page.locator('[data-key=size]').selectOption('mini');
  await page.locator('[data-position=bl]').click();
  await act(page,'preview').click();
  await expect(page.locator('#screen.gentle.mini.bl')).toBeVisible();
  await act(page,'closePreview').click();

  await tab(page,'general');
  await page.locator('[data-key=showCountdown]').uncheck();
  await expect(page.locator('#status-caption')).toBeHidden();
  await expect(page.locator('#status-symbol')).toBeVisible();
  await page.locator('[data-key=showCountdown]').check();
  await act(page,'real').click();
  await act(page,'run').click();
  await act(page,'menu').click();
  await act(page,'pauseMenu').click();
  await act(page,'pause15').click();
  await expect(page.locator('#phase')).toHaveText('Paused');
  await menuAct(page,'about');
  await page.locator('.language').click();
  await expect(page.locator('#phase')).toHaveText('已暂停');
  await page.reload();
  await expect(page.locator('#phase')).toHaveText('已暂停');
  await menuAct(page,'resumeTimer');
  await menuAct(page,'now');
  await expect(page.locator('#screen.gentle.mini.bl')).toBeVisible();
  await page.keyboard.press('Escape');
  await tab(page,'stats');
  await expect(page.locator('#settings')).toContainText(/提前结束休息\s*1/);
  await page.locator('[data-stats=period]').selectOption('custom');
  await expect(page.locator('[data-stats=start]')).toBeVisible();

  await tab(page,'privacy');
  await act(page,'confirmClear').click();
  await act(page,'clearStats').click();
  await expect(page.locator('#settings')).toContainText('统计记录已清除');
  expect(errors).toEqual([]);
});

test('gradient and local wallpaper controls drive the actual reminder', async ({ page }) => {
  await page.goto('/demo/');
  await tab(page,'style');
  await page.locator('[data-key=background]').selectOption('gradient');
  await page.locator('[data-appearance=kind]').selectOption('radial');
  await act(page,'addStop').click();
  await expect(page.locator('.color-stop')).toHaveCount(3);
  await act(page,'preview').click();
  await expect(page.locator('#screen.gradient')).toBeVisible();
  const gradient = await page.locator('#desktop').evaluate(el=>el.style.getPropertyValue('--gradient'));
  expect(gradient).toContain('radial-gradient');
  await act(page,'closePreview').click();
  await page.locator('[data-key=background]').selectOption('wallpaper');
  await page.locator('[data-appearance=source]').selectOption('custom');
  await page.locator('#wallpaper-file').setInputFiles(demoIcon);
  await expect(page.locator('.wallpapers [aria-pressed=true]')).toBeVisible();
  await page.reload();
  await tab(page,'style');
  await expect(page.locator('.wallpapers [aria-pressed=true]')).toBeVisible();
  await act(page,'removeWallpaper').click();
  await expect(page.locator('.wallpapers button')).toHaveCount(0);
});

test('all five app languages keep the same website routes', async ({ page }) => {
  await page.goto('/demo/');
  await tab(page,'general');
  for (const [language,plan] of [['ja','休憩'],['ko','휴식'],['zh-TW','休息計畫']]) {
    await page.locator('[data-key=locale]').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('lang',language);
    await expect(page.locator('nav [data-tab=plan]')).toContainText(plan);
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','zh-TW');
  await tab(page,'about');
  await page.locator('.language').click();
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
  await expect(page).toHaveURL(/\/zh-CN\/demo\//);
  await page.locator('.language').click();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
});

test.describe('mobile viewport', () => {
  test.use({ viewport:{width:375,height:800}, isMobile:true, hasTouch:true, deviceScaleFactor:2 });
  test('shared URLs preserve the preset and style on a narrow screen', async ({ page }) => {
    await page.goto('/zh-CN/demo/?style=gentle&size=small&plan=fiftyTen');
    await page.locator('#mobile-tabs').selectOption('style');
    await expect(page.locator('[data-key=size]')).toHaveValue('small');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
    await act(page,'preview').click();
    await expect(page.locator('#screen.gentle.small')).toBeVisible();
  });
});

test('selected-display reminder can be postponed remotely and returns when its window closes', async ({ page, context, baseURL }) => {
  const client = await context.newCDPSession(page);
  const { targetInfo } = await client.send('Target.getTargetInfo');
  let virtualScreen;
  try {
    await client.send('Browser.grantPermissions',{
      permissions:['windowManagement'], origin:baseURL, browserContextId:targetInfo.browserContextId,
    });
    ({screenInfo:virtualScreen} = await client.send('Emulation.addScreen',{
      left:1920,top:0,width:1000,height:800,label:'Tick Rest test display',
    }));
  } catch {
    test.skip(true,'This Chromium build does not expose the virtual display test API.');
  }
  try {
    await page.goto('/demo/');
    await tab(page,'mac');
    await act(page,'detectDisplays').click();
    const [popup] = await Promise.all([page.waitForEvent('popup'),act(page,'openDisplay').click()]);
    await expect(popup.locator('.projection-idle')).toBeVisible();
    await page.locator('[data-display=scope]').selectOption('selected');
    await page.locator('[data-display=selection]').selectOption({label:'Tick Rest test display'});
    await tab(page,'general');
    await act(page,'quick').click();
    await menuAct(page,'run');
    await menuAct(page,'now');
    await expect(popup.locator('#screen')).toBeVisible();
    await expect(page.locator('.external-reminder')).toBeAttached();
    await act(popup,'later').click();
    await expect(popup.locator('#screen')).toBeHidden();
    await expect(popup.locator('#screen')).toBeVisible({timeout:10000});
    await popup.close();
    await expect(page.locator('.external-reminder')).not.toBeAttached();
    await expect(page.locator('#screen')).toBeVisible();
  } finally {
    if (virtualScreen) await client.send('Emulation.removeScreen',{screenId:virtualScreen.id}).catch(()=>{});
  }
});

test('real timer shows a single advance warning and waits for a manual start', async ({ page }) => {
  await page.clock.install();
  await page.goto('/demo/');
  await tab(page,'plan');
  await page.locator('[data-draft=plan]').selectOption('eye202020');
  await page.locator('[data-draft=interval]').fill('1');
  await page.locator('[data-draft=interval]').press('Tab');
  await act(page,'applyPlan').click();
  await tab(page,'style');
  await page.locator('[data-key=manual]').selectOption('manual');
  await menuAct(page,'run');
  await page.clock.runFor(50000);
  await expect(page.locator('#notice')).toBeVisible();
  await page.clock.runFor(10000);
  await expect(page.locator('#notice')).toBeHidden();
  await expect(page.locator('#screen')).toBeVisible();
  await expect(page.locator('#card [role=timer]')).toHaveText('00:20');
  await page.clock.runFor(5000);
  await expect(page.locator('#card [role=timer]')).toHaveText('00:20');
  await page.locator('#actions [data-act=now]').click();
  await page.clock.runFor(5000);
  await expect(page.locator('#card [role=timer]')).toHaveText('00:15');
});

test('Dock restores the settings window while the menu timer continues independently', async ({ page }) => {
  await page.clock.install();
  await page.goto('/zh-CN/demo/');
  await menuAct(page,'run');
  await tab(page,'general');
  await act(page,'minimize').click();
  await expect(page.locator('#window')).toBeHidden();
  await expect(page.locator('#foreground-app')).toHaveText('Finder');
  await expect(page.locator('#dock-minimized')).toBeVisible();
  await expect(page.locator('#dock-settings')).toHaveClass(/dock-running/);
  const before = await page.locator('#status-caption').innerText();
  await page.clock.runFor(2500);
  expect(await page.locator('#status-caption').innerText()).not.toBe(before);
  await page.locator('#dock-minimized').click();
  await expect(page.locator('#window h2')).toHaveText('通用');
  await expect(page.locator('#dock-minimized')).toBeHidden();
  await act(page,'zoom').click();
  await expect(page.locator('#window')).toHaveClass(/zoom/);
  await act(page,'zoom').click();
  await act(page,'sidebar').click();
  await expect(page.locator('nav')).toBeHidden();
  await act(page,'sidebar').click();
  await act(page,'closeSettings').click();
  await expect(page.locator('#dock-minimized')).toBeHidden();
  await expect(page.locator('#dock-settings')).not.toHaveClass(/dock-running/);
  await page.clock.runFor(3000);
  await expect(page.locator('#status-caption')).toHaveText(/19:5\d/);
  await page.locator('#dock-settings').click();
  await expect(page.locator('#window')).toBeVisible();
  await expect(page.locator('#foreground-app')).toHaveText('Tick Rest');
});

test('native status menu keeps keyboard focus through countdown updates and navigates pause options', async ({ page }) => {
  await page.clock.install();
  await page.goto('/demo/');
  const status = page.locator('#status');
  const menu = page.locator('#menu');
  await status.press('ArrowUp');
  await expect(menu.locator('[data-act=quit]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(status).toBeFocused();
  await menuAct(page,'run');
  await status.press('ArrowDown');
  await expect(menu.locator('.mac-menu-main > button > span')).toHaveText([
    'Start eye break now','Start movement break now','Pause reminders','Settings…','About','Check for updates…','Quit Tick Rest',
  ]);
  await expect(menu.locator('[data-act=settingsMenu] kbd')).toHaveText('⌘ ,');
  await expect(menu.locator('[data-act=short]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  const first = menu.locator('[data-act=pause15]');
  await expect(first).toBeFocused();
  const previous = await menu.locator('.menu-status').allTextContents();
  await page.clock.runFor(2100);
  const current = await menu.locator('.menu-status').allTextContents();
  expect(current[0]).toBe('Reminders active');
  expect(current[1]).not.toBe(previous[1]);
  expect(current[2]).not.toBe(previous[2]);
  await expect(first).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(menu.locator('[data-act=pauseMenu]')).toBeFocused();
  await expect(page.locator('#pause-submenu')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('#status-caption')).toHaveText('Paused');
  await menuAct(page,'resumeTimer');
  await status.click();
  await menu.locator('[data-act=pauseMenu]').hover();
  await expect(page.locator('#pause-submenu')).toBeVisible();
  await page.mouse.click(10,100);
  await expect(menu).toBeHidden();
});

test('menu handles gentle breaks, confirms quit and reopens without losing settings', async ({ page }) => {
  await page.goto('/demo/?style=gentle');
  await menuAct(page,'run');
  await menuAct(page,'short');
  await expect(page.locator('#screen.gentle')).toBeVisible();
  await menuAct(page,'skip');
  await expect(page.locator('#screen')).toBeHidden();
  await menuAct(page,'checkUpdates');
  await expect(page.locator('#native-toast')).toContainText('available in the macOS app');
  await menuAct(page,'long');
  await menuAct(page,'quit');
  await expect(page.locator('#desktop-dialog')).toContainText('Quit Tick Rest?');
  await act(page,'closeDesktopDialog').click();
  await expect(page.locator('#screen.gentle')).toBeVisible();
  await menuAct(page,'quit');
  await act(page,'quitConfirmed').click();
  await expect(page.locator('#screen')).toBeHidden();
  await expect(page.locator('#window')).toBeHidden();
  await menuAct(page,'launch');
  await expect(page.locator('#window')).toBeVisible();
  await expect(page.locator('#status-caption')).toHaveText('Ready');
  await tab(page,'style');
  await expect(page.locator('[data-key=style]')).toHaveValue('gentle');
});

test.describe('compact Dock and pause options', () => {
  test.use({ viewport:{width:320,height:568}, isMobile:true, hasTouch:true });
  test('minimized window and inline submenu stay inside the desktop', async ({ page }) => {
    await page.goto('/zh-CN/demo/');
    await menuAct(page,'run');
    await act(page,'minimize').tap();
    await page.locator('#status').tap();
    await act(page,'pauseMenu').tap();
    await page.waitForTimeout(300);
    await expect(page.locator('.mac-menu-main #pause-submenu')).toBeVisible();
    for (const selector of ['#dock','#menu','#pause-submenu','#system-date']) {
      const box = await page.locator(selector).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
    await act(page,'pauseIndefinite').tap();
    await expect(page.locator('#status-caption')).toHaveText('已暂停');
    await page.locator('#dock-minimized').tap();
    await expect(page.locator('#window')).toBeVisible();
  });
});

test('native settings pages keep their full macOS sections and explain unavailable controls', async ({ page }) => {
  await page.goto('/zh-CN/demo/');
  await tab(page,'privacy');
  await expect(page.locator('.native-section')).toHaveCount(2);
  await expect(page.locator('#settings')).toContainText('应用数据目录');
  await expect(page.locator('#settings')).toContainText('保留最近 90 天');
  await page.locator('[data-act=nativeUnavailable]').first().click();
  await expect(page.locator('#native-toast')).toContainText('仅在 macOS 应用中可用');
  await act(page,'confirmClear').click();
  await expect(page.locator('#clear-dialog')).toBeVisible();
  await act(page,'cancelClear').click();

  await tab(page,'about');
  for (const title of ['应用信息','软件更新','开源','项目与反馈','分享','作者']) {
    await expect(page.locator('#settings')).toContainText(title);
  }
  await expect(page.locator('#settings')).toContainText('浏览器预览 · Web 版');
  await expect(page.locator('#settings')).toContainText('penleymcleod@gmail.com');
  await page.locator('[data-act=shareMenu]').click();
  await expect(page.locator('.native-share-menu')).toBeVisible();
  await page.locator('.native-share-menu [data-act=nativeUnavailable]').first().click();
  await expect(page.locator('#native-toast')).toContainText('仅在 macOS 应用中可用');
});
