import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const act = (page, action) => page.locator(`[data-act="${action}"]:visible`).first();
const tab = (page, name) => page.locator(`nav [data-tab="${name}"]`).click();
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
  await expect(page.locator('#settings')).toContainText(/Active plan\s*Tick Rest/);
  await act(page,'applyPlan').click();
  await expect(page.locator('#settings')).toContainText(/Active plan\s*Pomodoro/);

  await tab(page,'style');
  await page.locator('[data-key=style]').selectOption('gentle');
  await page.locator('[data-key=size]').selectOption('mini');
  await page.locator('[data-position=bl]').click();
  await act(page,'preview').click();
  await expect(page.locator('#screen.gentle.mini.bl')).toBeVisible();
  await act(page,'closePreview').click();

  await tab(page,'general');
  await page.locator('[data-key=showCountdown]').uncheck();
  await expect(page.locator('#status [data-time]')).toBeHidden();
  await page.locator('[data-key=showCountdown]').check();
  await act(page,'real').click();
  await act(page,'run').click();
  await act(page,'menu').click();
  await page.locator('#menu summary').click();
  await act(page,'pause15').click();
  await expect(page.locator('#phase')).toHaveText('Paused');
  await page.locator('.language').click();
  await expect(page.locator('#phase')).toHaveText('已暂停');
  await page.reload();
  await expect(page.locator('#phase')).toHaveText('已暂停');
  await act(page,'run').click();
  await act(page,'now').click();
  await expect(page.locator('#screen.gentle.mini.bl')).toBeVisible();
  await page.locator('#actions [data-act=end]').click();
  await tab(page,'stats');
  await expect(page.locator('#settings')).toContainText(/提前结束\s*1/);
  await page.locator('[data-stats=period]').selectOption('custom');
  await expect(page.locator('[data-stats=start]')).toBeVisible();

  await tab(page,'privacy');
  await act(page,'confirmClear').click();
  await act(page,'clearStats').click();
  await expect(page.locator('#settings')).toContainText('已清除休息统计');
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
  for (const [language,plan] of [['ja','休憩プラン'],['ko','휴식 플랜'],['zh-TW','休息方案']]) {
    await page.locator('[data-key=locale]').selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('lang',language);
    await expect(page.locator('nav [data-tab=plan]')).toContainText(plan);
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','zh-TW');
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
    await act(page,'now').click();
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
  await page.locator('[data-draft=plan]').selectOption('eye202020');
  await page.locator('[data-draft=interval]').fill('1');
  await page.locator('[data-draft=interval]').press('Tab');
  await act(page,'applyPlan').click();
  await tab(page,'style');
  await page.locator('[data-key=manual]').selectOption('manual');
  await act(page,'real').click();
  await act(page,'run').click();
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
