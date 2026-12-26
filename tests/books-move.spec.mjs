// Folders inside folders, moving them and putting them in order: by dragging, with the menu, with a finger, and undoing it.
import { test, expect } from '@playwright/test';
import { start, closeWindows, newWindow } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const seed = (page) => page.evaluate(() => {
  const S = __kerno.S();
  S.folders.push('Biology', 'Home', 'Trips', 'Work', 'Work/Clients');
  for (const [t, f] of [['Mitosis', 'Biology'], ['Budget', 'Work'], ['Acme', 'Work/Clients'], ['Rome', 'Trips']]) __kerno.mkNote([t, 'text of ' + t], { folder: f });
  __kerno.save();
  __kerno.openView('books');
});
const where = (page, t) => page.evaluate((t) => Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === t)?.folder, t);
const names = (page) => page.locator('#vw .bks [data-bk] > b').allInnerTexts();
const all = (page) => page.evaluate(() => __kerno.S().folders.slice().sort());
const tile = (f) => `#vw .bks [data-bk="${f}"]`;
const row = (f) => `#sb [data-folder="${f}"]`;
/** Takes one and lets go of it at a part of another: 0 is its left or top side, 1 the other. */
async function carry(page, from, to, px = 0.5, py = 0.4, wait = 700) {
  const a = await page.locator(from).boundingBox();
  await page.mouse.move(a.x + a.width * 0.4, a.y + a.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width * 0.4 + 9, a.y + a.height * 0.4 + 2, { steps: 3 });
  const b = await page.locator(to).boundingBox();
  await page.mouse.move(b.x + b.width * px, b.y + b.height * py, { steps: 8 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await page.waitForTimeout(wait);
}

test('dropping a folder on another puts it inside with everything it has, and it can be undone', async ({ page }) => {
  await start(page);
  await seed(page);
  await carry(page, tile('Work'), tile('Home'));
  expect(await names(page)).toEqual(['Biology', 'Home', 'Trips']);
  await expect(page.locator('#toast')).toContainText('Work, inside Home');
  expect(await all(page)).toEqual(['Biology', 'Home', 'Home/Work', 'Home/Work/Clients', 'Trips']);
  expect([await where(page, 'Budget'), await where(page, 'Acme')]).toEqual(['Home/Work', 'Home/Work/Clients']);
  // going in, three folders deep, and back one at a time
  for (const f of ['Home', 'Home/Work', 'Home/Work/Clients']) { await page.click(tile(f)); await page.waitForTimeout(700); }
  await expect(page.locator('#vw h1')).toHaveText('Clients');
  await expect(page.locator('#vw .bk-h p')).toContainText('Inside Home › Work');
  await page.click('[data-bkback]');
  await expect(page.locator('#vw h1')).toHaveText('Work');
  await page.click('[data-bkback]');
  await page.click('[data-bkback]');
  await expect(page.locator('#vw h1')).toHaveText('All notes');
  await page.locator('#toast button').click();
  expect(await all(page)).toEqual(['Biology', 'Home', 'Trips', 'Work', 'Work/Clients']);
  expect(await where(page, 'Acme')).toBe('Work/Clients');
});

test('at the sides of another it stays next to it, the order is kept, and it can go back to A to Z', async ({ page }) => {
  await start(page);
  await seed(page);
  await carry(page, tile('Work'), tile('Biology'), 0.06);
  expect(await names(page)).toEqual(['Work', 'Biology', 'Home', 'Trips']);
  await carry(page, tile('Biology'), tile('Trips'), 0.95);
  expect(await names(page)).toEqual(['Work', 'Home', 'Trips', 'Biology']);
  await expect(page.locator('#sb .row.f[style*="--d:1"] .nm')).toHaveText(['Work', 'Home', 'Trips', 'Biology']);
  expect(await all(page)).toHaveLength(5);
  // a new one goes last
  await page.click('#vw [data-bknew=""]');
  await page.fill('#fn', 'Art');
  await page.click('.bkd .btn.pri');
  expect(await names(page)).toEqual(['Work', 'Home', 'Trips', 'Biology', 'Art']);
  await page.locator(tile('Home')).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Sort from A to Z' }).click();
  await expect.poll(() => names(page)).toEqual(['Art', 'Biology', 'Home', 'Trips', 'Work']);
  // letting go in its own place, or nowhere, changes nothing
  const was = await page.evaluate(() => JSON.stringify(__kerno.S().fic));
  await carry(page, tile('Home'), '#vw h1');
  expect(await names(page)).toEqual(['Art', 'Biology', 'Home', 'Trips', 'Work']);
  expect(await page.evaluate(() => JSON.stringify(__kerno.S().fic))).toBe(was);
  await expect(page.locator('#fdg')).toHaveCount(0);
  await expect(page.locator('#vw h1')).toHaveText('All notes');
});

test('in the sidebar: between two, inside one, and out of all of them', async ({ page }) => {
  await start(page);
  await seed(page);
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) await page.keyboard.press('Control+.');
  await page.waitForTimeout(300);
  await carry(page, row('Trips'), row('Work'), 0.5, 0.5);
  expect(await where(page, 'Rome')).toBe('Work/Trips');
  await carry(page, row('Work/Trips'), row('Work/Clients'), 0.5, 0.08);
  await expect(page.locator('#sb .row.f[style*="--d:2"] .nm')).toHaveText(['Trips', 'Clients']);
  await carry(page, row('Work/Clients'), row('Biology'), 0.5, 0.92);
  expect(await where(page, 'Acme')).toBe('Clients');
  await expect(page.locator('#sb .row.f[style*="--d:1"] .nm')).toHaveText(['Biology', 'Clients', 'Home', 'Work']);
  await carry(page, row('Work/Trips'), '#sb [data-nav=all]');
  expect(await where(page, 'Rome')).toBe('Trips');
  // never inside itself
  await carry(page, row('Home'), row('Work'), 0.5, 0.5);
  await carry(page, row('Work'), row('Work/Home'), 0.5, 0.5);
  expect(await all(page)).toContain('Work/Home');
  // from the page to the sidebar
  await carry(page, tile('Biology'), row('Trips'), 0.5, 0.5);
  expect(await where(page, 'Mitosis')).toBe('Trips/Biology');
});

test('the same name twice keeps both, Escape lets go, and the way out is the arrow of the folder', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => { __kerno.S().folders.push('Clients'); __kerno.openView('books'); });
  await carry(page, tile('Clients'), tile('Work'));
  expect(await all(page)).toEqual(['Biology', 'Home', 'Trips', 'Work', 'Work/Clients', 'Work/Clients 2']);
  await page.click(tile('Work'));
  await page.waitForTimeout(700);
  await carry(page, tile('Work/Clients 2'), '[data-bkback]');
  expect(await all(page)).toContain('Clients 2');
  await expect(page.locator('#vw h1')).toHaveText('Work'); // letting go is not a click
  const a = await page.locator(tile('Work/Clients')).boundingBox();
  await page.mouse.move(a.x + 40, a.y + 40); await page.mouse.down(); await page.mouse.move(a.x + 300, a.y + 60, { steps: 5 });
  await expect(page.locator('#fdg')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#fdg')).toHaveCount(0);
  await page.mouse.up();
  expect(await all(page)).toContain('Work/Clients');
});

test('without dragging: a folder inside from the button, and moving it from the menu', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.click(tile('Home'));
  await page.waitForTimeout(700);
  await page.click('.bk-a [data-bknew]');
  await page.fill('#fn', 'Bills');
  await page.click('.bkd .btn.pri');
  await page.click(tile('Home/Bills'));
  await page.waitForTimeout(700);
  await page.click('.bk-a [data-bknew]');
  await page.fill('#fn', '2026');
  await page.click('.bkd .btn.pri');
  expect(await all(page)).toContain('Home/Bills/2026');
  await page.click('[data-bkmenu]');
  await page.getByRole('menuitem', { name: 'Move the folder' }).click();
  await expect(page.locator('#mdl .opt')).toHaveText(['Outside the others', 'Biology', 'Home', 'Trips', 'Work', 'Clients']); // not into itself
  await page.locator('#mdl .opt', { hasText: 'Clients' }).click();
  expect(await all(page)).toContain('Work/Clients/Bills/2026');
  await expect(page.locator('#vw h1')).toHaveText('Bills');
});

test('with a finger: held and dragged it moves; held and let go, its options', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'en-US' });
  await start(page).catch(() => {});
  await seed(page);
  await page.evaluate(() => __kerno.openView());
  await page.tap('#pb [data-pb=notes]');
  await page.waitForTimeout(400);
  const cd = await page.context().newCDPSession(page), touch = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const at = async (f) => { const b = await page.locator(`#lp [data-bk="${f}"]`).boundingBox(); return [b.x + b.width / 2, b.y + 45]; };
  const [x, y] = await at('Biology');
  await touch('touchStart', x, y);
  await page.waitForTimeout(450);
  await touch('touchEnd');
  await expect(page.locator('#pop')).toContainText('Move the folder');
  await page.touchscreen.tap(200, 40);
  await expect(page.locator('#pop')).toBeHidden();
  await page.waitForTimeout(400);
  const [X, Y] = await at('Home');
  await touch('touchStart', x, y);
  await page.waitForTimeout(450);
  for (let i = 1; i < 9; i++) await touch('touchMove', x + ((X - x) * i) / 8, y + ((Y - y) * i) / 8);
  await page.waitForTimeout(150);
  await touch('touchEnd');
  await expect.poll(() => where(page, 'Mitosis')).toBe('Home/Biology');
  await expect(page.locator('#lp h1')).toHaveText('Notes');
  expect(page.errors).toEqual([]);
});

test('a folder that was moved or deleted does not come back from another device', async ({ page }) => {
  await start(page);
  await seed(page);
  const r = await page.evaluate(async () => {
    const S = __kerno.S(), before = JSON.parse(JSON.stringify({ folders: S.folders, fic: S.fic || {} }));
    __kerno.books.move('Work', 'Home');
    __kerno.books.merge(before);
    return [S.folders.slice().sort(), Object.values(S.notes).find((n) => n.blocks[0].text === 'Acme').folder];
  });
  expect(r).toEqual([['Biology', 'Home', 'Home/Work', 'Home/Work/Clients', 'Trips'], 'Home/Work/Clients']);
});
