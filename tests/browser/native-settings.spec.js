import { test, expect } from '@playwright/test';

const tab = (page,id) => page.locator('nav [data-tab='+id+']').click();
async function checkSwitch(control,on) {
  const state = await control.evaluate(el=>{
    const style = getComputedStyle(el), knob = getComputedStyle(el,'::after');
    return {
      width:style.width, height:style.height, size:knob.width, left:knob.left, top:knob.top,
      colored:style.backgroundImage!=='none',
      checked:el.matches(':checked,[aria-checked=true]'),
    };
  });
  expect(state).toEqual({width:'32px',height:'18px',size:'16px',left:on?'15px':'1px',top:'1px',colored:on,checked:on});
}

test('both kinds of switches use the native inset and track color', async ({page}) => {
  await page.goto('/demo/');
  await checkSwitch(page.getByRole('switch',{name:'Launch at login'}),false);
  const dot=page.locator('[data-key=showDot]');
  await checkSwitch(dot,true);
  await dot.click();
  await checkSwitch(dot,false);
  await expect(page.locator('[data-key=working]')).toBeDisabled();
  await dot.press('Space');
  await checkSwitch(dot,true);
  await tab(page,'schedule');
  await checkSwitch(page.locator('[data-key=schedule]'),false);
  await checkSwitch(page.getByRole('switch',{name:'Hold reminders during fullscreen use'}),true);
  await page.locator('[data-key=idle]').click();
  await page.locator('[data-key=idleMinutes]').press('ArrowUp');
  await expect(page.locator('[data-key=idleMinutes]')).toHaveValue('6');
  await tab(page,'about');
  await checkSwitch(page.getByRole('switch'),false);
});

test('the settings frame and tabs match the macOS reference', async ({page},testInfo) => {
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/demo/?background=wallpaper');
  await page.locator('[data-key=theme]').selectOption('dark');
  const win=page.locator('#window');
  expect(await win.boundingBox()).toMatchObject({width:890,height:708});
  await expect(page.locator('nav button')).toHaveText(['General','Breaks','Schedule','Style','Displays','Overview','Privacy','About']);
  for (const id of ['general','plan','schedule','style','mac','stats','privacy','about']) {
    await tab(page,id);
    const first=await page.locator('.native-card').first().boundingBox();
    const frame=await win.boundingBox();
    expect(first.width).toBe(600);
    expect(first.x-frame.x).toBeCloseTo(248.5);
    if (id!=='about') expect(first.y-frame.y).toBe(72);
    if (process.env.TICK_REST_SCREENSHOTS) await win.screenshot({path:testInfo.outputPath(id+'.png')});
  }
  await tab(page,'mac');
  await expect(page.locator('[data-display=scope]')).toHaveValue('all');
  await tab(page,'style');
  await expect(page.locator('[data-key=style] option')).toHaveText(['Reminder card','Fullscreen overlay']);
  expect(await page.locator('[data-key=background] option').evaluateAll(nodes=>nodes.map(node=>node.value))).toEqual(['solid','gradient','wallpaper']);
  await tab(page,'plan');
  for (const [id,description] of [['eye202020','eye-care recommendation'],['fiftyTen','50 minutes'],['pomodoro','fourth focus session']]) {
    await page.locator('[data-draft=plan]').selectOption(id);
    await expect(page.locator('.native-card').first()).toContainText(description);
  }
});

test('background sliders, color stops and the draggable preview stay synchronized',async ({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/demo/?background=gradient');
  await tab(page,'style');
  const slider=page.locator('[data-appearance=gradientShield]');
  await slider.press('ArrowRight');
  await expect(slider.locator('..').locator('output')).toHaveText('61');
  await page.locator('[data-act=protectionPreview]').click();
  await expect(page.locator('#protection-preview')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('[data-act=addStop]').click();
  const stop=page.locator('.color-stop[aria-pressed=true]');
  await stop.scrollIntoViewIfNeeded();
  const box=await stop.boundingBox();
  await page.mouse.move(box.x+10,box.y+10);
  await page.mouse.down();
  await page.mouse.move(box.x+56,box.y+10,{steps:4});
  await page.mouse.up();
  expect(Number(await page.locator('[data-stop$=".at"]').inputValue())).toBeGreaterThan(50);
  await page.locator('[data-key=background]').selectOption('wallpaper');
  const preview=page.locator('[data-adjust=image]');
  await preview.dragTo(preview,{sourcePosition:{x:75,y:65},targetPosition:{x:120,y:100}});
  expect(Number(await page.locator('[data-appearance=positionX]').inputValue())).toBeLessThan(50);
});

test('the desktop, preview and fullscreen reminder share the Catalina night wallpaper',async ({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/zh-CN/demo/?style=overlay&background=wallpaper&plan=pomodoro');
  await tab(page,'style');
  const image = 'url("' + new URL('/demo/catalina-night.webp',page.url()).href + '")';
  await expect(page.locator('#desktop')).toHaveCSS('background-image',image);
  await expect(page.locator('.preview-frame .preview')).toHaveCSS('background-image',image);
  const source = page.locator('[data-appearance=source]');
  await source.selectOption('builtIn');
  await expect(page.locator('.preview-frame .preview')).toHaveCSS('background-image',/lake\.webp/);
  await source.selectOption('desktop');
  await page.locator('[data-act=preview]').click();
  const screen = page.locator('#screen.wallpaper');
  await expect(screen).toBeVisible();
  await expect(screen).toHaveCSS('background-image',image);
  await expect(screen).toHaveCSS('background-size','cover');
  if (process.env.TICK_REST_SCREENSHOTS) await screen.screenshot({path:testInfo.outputPath('catalina.png')});
  await page.locator('[data-act=closePreview]').click();
  await page.locator('#status').click();
  await page.locator('#menu [data-act=now]').click();
  await expect(screen).toBeVisible();
  await expect(screen).toHaveCSS('background-image',image);
  await page.locator('#actions [data-act=skip]').click();
});

test('narrow settings fit the viewport in each language',async ({page})=>{
  await page.setViewportSize({width:375,height:800});
  await page.goto('/zh-CN/demo/');
  for (const lang of ['zh-CN','en','ko','ja','zh-TW']) {
    await page.locator('#mobile-tabs').selectOption('general');
    await page.locator('[data-key=locale]').selectOption(lang);
    for (const name of ['general','plan','schedule','style','mac','stats','privacy','about']) {
      await page.locator('#mobile-tabs').selectOption(name);
      await expect(page.locator('#settings')).toHaveAttribute('data-page',name);
      const overflow=await page.locator('.scroll').evaluate(el=>el.scrollWidth-el.clientWidth);
      expect(overflow,lang+' '+name).toBeLessThanOrEqual(1);
    }
  }
});

test('light settings and mini reminder use the native controls',async ({page},testInfo)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/demo/?style=gentle&size=mini');
  await page.locator('[data-key=theme]').selectOption('light');
  await tab(page,'schedule');
  await page.locator('[data-key=schedule]').check();
  await checkSwitch(page.locator('[data-key=schedule]'),true);
  await expect(page.locator('[data-day]')).toHaveText(['Sun','Mon','Tue','Wed','Thu','Fri','Sat']);
  await expect(page.locator('[data-key=start]')).toBeEnabled();
  if (process.env.TICK_REST_SCREENSHOTS) await page.locator('#window').screenshot({path:testInfo.outputPath('schedule-light.png')});
  await page.locator('[data-key=schedule]').uncheck();
  await tab(page,'style');
  await expect(page.locator('.position-picker button')).toHaveCount(9);
  await expect(page.locator('[data-act=preview]')).toHaveText('Preview for 5 seconds');
  if (process.env.TICK_REST_SCREENSHOTS) await page.locator('#window').screenshot({path:testInfo.outputPath('gentle-light.png')});
  await page.locator('#status').click();
  await page.locator('#menu [data-act=long]').click();
  await expect(page.locator('#screen.mini #kind')).toHaveText('Movement break');
  await expect(page.locator('#actions button')).toHaveText(['Skip','Remind in 5 min']);
  if (process.env.TICK_REST_SCREENSHOTS) await page.locator('#card').screenshot({path:testInfo.outputPath('mini-light.png')});
  await page.getByRole('button',{name:'Collapse reminder'}).click();
  await expect(page.locator('#card [role=timer]')).toHaveText(/^Resting \d\d:\d\d$/);
  expect(await page.locator('#card').boundingBox()).toMatchObject({width:240,height:56});
  if (process.env.TICK_REST_SCREENSHOTS) await page.locator('#card').screenshot({path:testInfo.outputPath('folded-light.png')});
  await page.getByRole('button',{name:'Expand reminder'}).click();
  await expect(page.locator('#card [role=timer]')).toHaveText(/^\d\d:\d\d$/);
  await page.locator('#actions [data-act=skip]').click();
  await expect(page.locator('#screen')).toBeHidden();
});
