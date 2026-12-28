// Simple mode: a page to write on and the list of notes; the rest shows up only when there is something.
import { test, expect } from '@playwright/test';
import { start, engine, DESK, newWindow, closeWindows } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const phone = async (browser) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 740 }, isMobile: true, hasTouch: true, locale: 'en-GB' });
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=next]');
  await page.tap('[data-mode=simple]');
  await page.tap('.ob2 [data-ob=next]');
  await page.locator('[data-ob=later]').tap();
  await expect(page.locator('#onb')).toBeHidden();
  return page;
};
const at = (page) => page.evaluate(() => document.body.dataset.ph), back = (page) => page.evaluate(() => history.back());

test('on a phone it opens ready to write, without a bar, and back goes page, list, page', async ({ browser }) => {
  const page = await phone(browser);
  expect(await at(page)).toBe('note');
  await expect(page.locator('#pb')).toBeHidden();
  await page.keyboard.type('Shopping');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Bread');
  await page.locator('#tb [data-tb=hide]').tap();
  await page.locator('[data-pt=back]').tap();
  await expect.poll(() => at(page)).toBe('notes');
  await expect(page.locator('#lp .li b').first()).toHaveText('Shopping');
  await page.locator('.sm-bar [data-sim=new]').tap();
  await expect.poll(() => at(page)).toBe('note');
  await page.keyboard.type('Second');
  await page.locator('#tb [data-tb=hide]').tap();
  await back(page);
  await expect.poll(() => at(page)).toBe('notes');
  await back(page);
  await expect.poll(() => at(page)).toBe('note');
  await expect(page.locator('#blocks h1')).toHaveText('Second');
  expect(page.errors).toEqual([]);
});

test('today and the cards only show when there is something', async ({ browser }) => {
  const page = await phone(browser);
  await page.evaluate(() => { const S = __kerno.S(); for (const id in S.notes) delete S.notes[id]; __kerno.openNote(__kerno.mkNote(['One', 'Just text']).id); });
  await page.locator('[data-pt=back]').tap();
  await expect(page.locator('.sm-r')).toHaveCount(0);
  await page.evaluate(() => { __kerno.mkNote(['Two', '- [ ] Call Ana today', 'Capital of France? :: Paris']); });
  await page.locator('#lp .li').first().tap();
  await page.locator('[data-pt=back]').tap();
  await expect(page.locator('.sm-r')).toHaveText(/For today\s*1 thing · 1 card/); // one line, and both behind it
  await page.locator('.sm-r').tap();
  await page.locator('#pop').getByText('Tasks and events').tap();
  await expect(page.locator('#vw')).toContainText('Call Ana');
  await page.locator('.sm-bk').tap();
  await expect.poll(() => at(page)).toBe('notes');
  expect(page.errors).toEqual([]);
});

test('coming back soon you are where you were; much later there is a new page', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { __kerno.modes.set({ mode: 'simple' }); __kerno.openNote(__kerno.mkNote(['Yesterday', 'text']).id); });
  const again = (h) => page.evaluate(async (h) => { const S = __kerno.S(); S.settings.simAt = Date.now() - h * 36e5; const n = S.notes[S.settings.lastOpen]; n.updated = Date.now() - h * 36e5; delete n.ed; return __kerno.simOld(); }, h);
  expect(await again(0.5)).toBe(false);
  expect(await again(3)).toBe(true);
});

test('on a computer there is one column with everything, and it can be closed', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { __kerno.S().folders.push('Work'); __kerno.mkNote(['Report', 'x'], { folder: 'Work' }); __kerno.mkNote(['Diary', 'y']); });
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>mode simple');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sm-h')).toBeVisible();
  await expect(page.locator('#sb')).toBeHidden();
  await expect(page.locator('.cap')).toBeHidden();
  await page.click('[data-sim=folder]');
  await page.locator('#pop').getByText('Work').click();
  await expect(page.locator('#lp .li b')).toHaveText(['Report']);
  await page.keyboard.press('Control+.');
  await expect.poll(() => page.evaluate(() => document.body.className.includes('lp-open'))).toBe(false);
  await page.keyboard.press('Control+.');
  await expect(page.locator('#lp .li b')).toHaveText(['Report']);
  await page.click('[data-sim=more]');
  await page.locator('#pop').getByText('Mode:').click();
  await page.locator('#pop').getByText('Full').click();
  await expect(page.locator('#sb')).toBeVisible();
  await expect(page.locator('#vw h1')).toHaveText('Home');
});

test('the list goes by dates, with pinned notes first', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const S = __kerno.S(), D = 864e5;
    const old = Object.keys(S.notes);
    [['Now', 0], ['Before', 1], ['This week', 4], ['Weeks ago', 20], ['Old', 800], ['Kept', 9]].forEach(([t, d]) => { const n = __kerno.mkNote([t, 'text']); n.updated = Date.now() - d * D; delete n.ed; if (t === 'Kept') n.pinned = true; if (!d) __kerno.openNote(n.id); });
    old.forEach((id) => delete S.notes[id]);
  });
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>mode simple');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sm-g h3')).toHaveText(['Pinned', 'Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', /^20\d\d$/]);
  await expect(page.locator('.sm-g').first().locator('.li b')).toHaveText(['Kept']);
  await expect(page.locator('.sm-c')).toHaveText('6 notes');
});
