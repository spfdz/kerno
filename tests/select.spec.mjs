// Several notes at once: choosing them with a finger and with the mouse, and doing the same to all of them.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const PHONE = { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true }, T = ['Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One'];
async function open(browser, o) {
  const page = await newWindow(browser, { locale: 'en-GB', ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate((T) => { const S = __kerno.S(); S.folders.push('Work'); S.settings.tips = { list: 1, review: 1, sidebar: 1, slash: 1 }; T.forEach((t, i) => { const n = __kerno.mkNote([t, 'Text of ' + t]); n.updated = n.created = Date.now() - 1e6 - i * 6e4; }); __kerno.save(); }, T);
  return page;
}
const li = (page, t) => page.locator('#lp .li[data-id]', { hasText: 'Text of ' + t });
const picked = async (page) => (await page.locator('#lp .li.pk .lit b, #lp .li.pk > b').allTextContents()).map((x) => x.trim());
const state = (page) => page.evaluate((T) => { const S = __kerno.S(); return Object.fromEntries(T.map((t) => { const n = Object.values(S.notes).find((n) => n.blocks[0].text === t); return [t, n ? (n.pinned ? 'pin ' : '') + (n.arch ? 'arch ' : '') + n.folder : 'trash']; })); }, T);
const start = async (page) => { await page.locator('#lp [data-phm]').tap(); await page.locator('#pop button', { hasText: 'Select notes' }).tap(); await expect(page.locator('#selb')).toBeVisible(); };

test('on a phone: tap, drag along the circles, change folder, and everything can be undone', async ({ browser }) => {
  const page = await open(browser, PHONE);
  await page.tap('#pt [data-pt=back]');
  await page.tap('#pb [data-pb=notes]');
  await start(page);
  await expect(page.locator('#selb button').first()).toBeDisabled();
  await li(page, 'Seven').tap();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'notes'); // it is chosen, not opened
  const c = await page.context().newCDPSession(page), a = await li(page, 'Six').locator('.lck').boundingBox(), z = await li(page, 'Four').locator('.lck').boundingBox();
  const touch = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x: a.x + 10, y }] });
  await touch('touchStart', a.y + 10);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', a.y + 10 + (z.y - a.y) * i / 8); await page.waitForTimeout(16); }
  await touch('touchEnd');
  await page.waitForTimeout(150);
  expect(await picked(page)).toEqual(['Seven', 'Six', 'Five', 'Four']);
  await expect(page.locator('#selT')).toHaveText('4 selected');
  await page.locator('[data-sel=move]').tap();
  await page.locator('.opt', { hasText: 'Work' }).tap();
  await expect(page.locator('#toast')).toContainText('4 notes added to Work');
  await expect(page.locator('#selb')).toBeHidden();
  expect(await state(page)).toMatchObject({ Eight: '', Seven: 'Work', Four: 'Work', Three: '' });
  await page.locator('#toast button').tap();
  expect(await state(page)).toMatchObject({ Seven: '', Four: '' });
  await start(page);
  await li(page, 'Eight').tap();
  await li(page, 'Three').tap();
  await page.locator('[data-sel=bin]').tap();
  await expect(page.locator('#toast')).toContainText('2 in the trash');
  expect(await state(page)).toMatchObject({ Eight: 'trash', Three: 'trash', Two: '' });
  await page.locator('#toast button').tap();
  expect(await state(page)).toMatchObject({ Eight: '', Three: '' });
  expect((await page.locator('#lp .li .lit b').allTextContents()).filter((x) => T.includes(x))).toEqual(T); // each one back in its place
  expect(page.errors).toEqual([]);
});

test('from a note, all of them, and going back only stops selecting', async ({ browser }) => {
  const page = await open(browser, PHONE);
  await page.tap('#pt [data-pt=back]');
  await page.tap('#pb [data-pb=notes]');
  await start(page);
  await page.locator('#selA').tap();
  expect((await picked(page)).length).toBe(await page.locator('#lp .li[data-id]').count());
  await page.locator('#selA').tap();
  expect(await picked(page)).toEqual([]);
  await li(page, 'One').tap();
  await page.goBack();
  await expect(page.locator('#selb')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'notes');
  await li(page, 'One').tap();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'note'); // and a tap opens again
  await page.goBack();
  const c = await page.context().newCDPSession(page), r = await li(page, 'Five').boundingBox();
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + 150, y: r.y + 30 }] });
  await page.waitForTimeout(650); // holding a note
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.locator('#pop button', { hasText: 'Select notes' }).tap();
  expect(await picked(page)).toEqual(['Five']);
  expect(page.errors).toEqual([]);
});

test('with the mouse: Ctrl, Shift, Escape and Delete; and a chat about them', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 1280, height: 800 } });
  await page.keyboard.press('Control+Period');
  await page.evaluate(() => __kerno.list({ kind: 'all' }));
  await li(page, 'Seven').click({ modifiers: ['Control'] });
  await li(page, 'Four').click({ modifiers: ['Shift'] });
  expect(await picked(page)).toEqual(['Seven', 'Six', 'Five', 'Four']);
  await li(page, 'Six').click();
  expect(await picked(page)).toEqual(['Seven', 'Five', 'Four']);
  await page.click('[data-sel=pin]');
  expect(await state(page)).toMatchObject({ Seven: 'pin ', Six: '', Five: 'pin ' });
  await li(page, 'One').click({ modifiers: ['Control'] });
  await page.keyboard.press('Escape');
  await expect(page.locator('#selb')).toBeHidden();
  await li(page, 'One').click({ modifiers: ['Control'] });
  await li(page, 'Two').click();
  await page.keyboard.press('Delete');
  await expect(page.locator('#toast')).toContainText('2 in the trash');
  expect(await state(page)).toMatchObject({ One: 'trash', Two: 'trash' });
  await li(page, 'Six').click({ modifiers: ['Control'] });
  await li(page, 'Five').click();
  await page.click('[data-sel=chat]');
  await expect(page.locator('.cx-c')).toHaveText(['Six', 'Five']);
  expect(page.errors).toEqual([]);
});
