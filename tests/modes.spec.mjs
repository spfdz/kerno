// Full and Simple: what each one shows, each piece on its own, and nothing lost by turning something off.
import { test, expect } from '@playwright/test';
import { start, note, newWindow, closeWindows, engine, DESK } from './helper.mjs';

test.beforeEach(async ({ page }) => { page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); await start(page); });
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); await closeWindows(); });
const settings = async (page) => { await page.keyboard.press('Control+,'); await page.locator('#setp [data-tab=modo]').click(); };

test('Simple leaves the essentials, and Full brings everything back', async ({ page }) => {
  await note(page, ['Plan', 'Idea: a trip', '#travel', '']);
  await settings(page);
  await page.click('[data-mode=simple]');
  await expect(page.locator('[data-mode=simple]')).toHaveAttribute('aria-checked', 'true');
  for (const k of ['ai', 'more', 'ideas', 'tags']) await expect(page.locator(`[data-pc=${k}]`)).not.toBeChecked();
  for (const k of ['home', 'rev', 'tpl', 'voice']) await expect(page.locator(`[data-pc=${k}]`)).toBeChecked();
  await expect(page.locator('#setp [data-tab=ia]')).toBeHidden();
  await page.click('#setx');
  await expect(page.locator('#lp .sm-h')).toBeVisible(); // one column: the notes
  await expect(page.locator('#sb')).toBeHidden();
  await page.locator('#lp .li').filter({ hasText: 'Plan' }).click();
  await expect(page.locator('#aiBtn')).toBeHidden();
  await page.locator('#blocks > .blk').nth(3).click();
  await page.keyboard.type('/');
  await expect(page.locator('#menu .mi').filter({ hasText: 'Task' }).first()).toBeVisible();
  await expect(page.locator('#menu .mi').filter({ hasText: 'Bars, columns' })).toHaveCount(0);
  // written by its name, it is still there: nothing is lost
  await page.keyboard.type('chart');
  await expect(page.locator('#menu .mi').filter({ hasText: 'Bars, columns' }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await settings(page);
  await page.click('[data-mode=full]');
  await page.click('#setx');
  await expect(page.locator('#sb [data-nav=chat]')).toBeVisible();
  await expect(page.locator('#sb #tagT')).toBeVisible();
});

test('one piece at a time, and back to how the mode came', async ({ page }) => {
  await settings(page);
  await page.locator('label.pc').filter({ hasText: 'Review' }).click();
  await expect(page.locator('[data-pc=rev]')).not.toBeChecked();
  await expect(page.locator('#sb [data-nav=queue]')).toBeHidden();
  expect(await page.evaluate(() => __kerno.S().settings.pc)).toEqual({ rev: 0 });
  await page.click('[data-act=pcreset]');
  await expect(page.locator('[data-pc=rev]')).toBeChecked();
  expect(await page.evaluate(() => __kerno.S().settings.pc)).toBeUndefined();
});

test('on a phone the bar has only what is on, and the notes are the start without Home', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 390, height: 780 }, screen: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=skip]');
  const tabs = () => page.locator('#pb [data-pb]').evaluateAll((L) => L.map((b) => b.dataset.pb));
  await expect.poll(tabs).toEqual(['home', 'notes', 'new', 'review', 'chat']);
  const set = (pc) => page.evaluate((pc) => { __kerno.modes.set(pc); }, pc);
  await set({ ai: false });
  expect(await tabs()).toEqual(['home', 'notes', 'new', 'review', 'search']);
  await set({ home: false });
  expect(await tabs()).toEqual(['notes', 'new', 'review', 'search']);
  await note(page, ['One', 'text']);
  await page.click('#pt [data-pt=back]');
  await expect(page.locator('#lp')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'notes');
});

test('the welcome asks how you want it', async ({ page }) => {
  await page.waitForTimeout(500);
  await page.evaluate(() => __kerno.modes.intro());
  await page.click('#onb [data-ob=next]');
  await page.click('#onb [data-mode=simple]');
  await page.click('#onb [data-ob=next]');
  await page.click('#onb [data-ob=later]');
  await expect(page.locator('#onb')).toBeHidden();
  expect(await page.evaluate(() => __kerno.S().settings.mode)).toBe('simple');
});

test('Study is not offered, and somebody who had it is in Full with everything there', async ({ page }) => {
  await note(page, ['Plan', 'text']);
  await settings(page);
  expect(await page.locator('#setp [data-mode]').evaluateAll((L) => L.map((b) => b.dataset.mode))).toEqual(['full', 'simple']);
  await page.click('#setx');
  await page.evaluate(() => { const S = __kerno.S(); S.folders.push('Biology'); S.fic = { Biology: { i: '', s: 1, c: 'green', x: '2030-01-01', t: 1 } }; __kerno.mkNote(['Mitosis', 'a :: b'], { folder: 'Biology' }); __kerno.modes.set({ mode: 'study' }); __kerno.openView(); });
  await expect(page.locator('#vw h1')).toHaveText('Home');
  await expect(page.locator('#sb')).toContainText('Biology');
  await expect(page.locator('body')).toHaveAttribute('data-kmode', 'full');
});
