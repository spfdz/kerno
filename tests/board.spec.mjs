// A table seen as a board: moving cards with the finger, the mouse and the keyboard, new cards and columns, and nothing lost on the way.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const PHONE = { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true };
const TABLE = '| Task | Status | Who | Hours |\n| --- | --- | --- | --- |\n| Books | To do | Ana | 2 |\n| Van | To do | Luis | 1 |\n| Paint | In progress | Ana | 6 |\n| Keys | Done | Ana | 1 |\n| Total |  |  | 10 |';
async function open(browser, o, blocks) {
  const page = await newWindow(browser, { locale: 'en-GB', ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate((B) => { const S = __kerno.S(); S.settings.tips = { list: 1, review: 1, sidebar: 1, slash: 1, board: 1 }; __kerno.openNote(__kerno.mkNote(['Moving', ...B, '']).id); }, blocks || [{ text: TABLE, ct: ['text', 'status', 'select', 'number'] }]);
  await page.waitForTimeout(400);
  await page.evaluate(() => document.activeElement.blur());
  return page;
}
const cols = (page) => page.locator('.bd-c').evaluateAll((L) => L.map((x) => x.querySelector('.bd-ch b').textContent + ': ' + [...x.querySelectorAll('.bd-t')].map((y) => y.textContent).join(', ')));
const rows = (page) => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks[1].text.split('\n').slice(2).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()).join(',')));
const START = ['To do: Books, Van', 'In progress: Paint', 'Done: Keys'];
const card = (page, t) => page.locator('.bd-k', { hasText: t });

test('with a finger: hold and move, and a quick swipe only passes the columns', async ({ browser }) => {
  const page = await open(browser, PHONE);
  await page.locator('[data-bdv="1"]').tap();
  expect(await cols(page)).toEqual(START);
  const c = await page.context().newCDPSession(page), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] });
  let r = await card(page, 'Books').boundingBox();
  await touch('touchStart', r.x + 80, r.y + 15);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', r.x + 80 - i * 12, r.y + 15); await page.waitForTimeout(16); }
  await touch('touchEnd');
  expect(await cols(page)).toEqual(START);
  await page.waitForTimeout(700); // the swipe carries on for a moment
  await expect.poll(() => page.locator('.bd-x').evaluate((x) => { x.scrollLeft = 0; return x.scrollLeft; })).toBe(0);
  await page.waitForTimeout(400);
  r = await card(page, 'Books').boundingBox();
  await touch('touchStart', r.x + 80, r.y + 15);
  await page.waitForTimeout(380);
  await expect(page.locator('.bd-gh')).toBeVisible();
  for (let i = 1; i <= 10; i++) { await touch('touchMove', r.x + 80 + (372 - r.x - 80) * i / 10, r.y + 15 + i * 9); await page.waitForTimeout(20); } // to the edge: the next column comes
  await expect.poll(() => page.locator('.bd-x').evaluate((x) => x.scrollLeft)).toBeGreaterThan(200);
  await page.waitForTimeout(350);
  await touch('touchMove', 190, r.y + 110);
  await page.waitForTimeout(60);
  await touch('touchEnd');
  await expect(page.locator('.bd-gh')).toHaveCount(0);
  expect(await cols(page)).toEqual(['To do: Van', 'In progress: Paint, Books', 'Done: Keys']);
  expect(await rows(page)).toEqual(['Van,To do,Luis,1', 'Paint,In progress,Ana,6', 'Books,In progress,Ana,2', 'Keys,Done,Ana,1', 'Total,,,10']); // the total stays last
  expect(page.errors).toEqual([]);
});

test('a card opens, everything in it can be changed, and going back closes it', async ({ browser }) => {
  const page = await open(browser, PHONE);
  await page.locator('[data-bdv="1"]').tap();
  await card(page, 'Books').tap();
  await expect(page.locator('.bdm')).toBeVisible();
  expect(await page.evaluate(() => /TEXTAREA|INPUT/.test(document.activeElement.tagName))).toBe(false); // no keyboard until it is needed
  await page.locator('.bs-mv button', { hasText: 'Done' }).tap();
  await page.locator('.bs-r', { hasText: 'Who' }).locator('button').tap();
  await page.locator('#pop [data-v=Luis]').tap();
  await page.locator('.bs-r', { hasText: 'Hours' }).locator('input').fill('3');
  await page.locator('.bs-t').fill('Pack the books');
  await page.goBack();
  await expect(page.locator('.bdm')).toHaveCount(0);
  expect((await rows(page))[0]).toBe('Pack the books,Done,Luis,3');
  expect(await cols(page)).toEqual(['To do: Van', 'In progress: Paint', 'Done: Pack the books, Keys']);
  await card(page, 'Van').tap();
  await page.locator('[data-bs=del]').tap();
  expect((await cols(page))[0]).toBe('To do: ');
  await page.locator('#toast button').tap();
  expect((await cols(page))[0]).toBe('To do: Van');
  expect(page.errors).toEqual([]);
});

test('a new board: cards one after another, columns added, renamed, moved and removed', async ({ browser }) => {
  const page = await open(browser, PHONE, ['']);
  await page.locator('#blocks > .blk').nth(1).tap();
  await page.keyboard.type('/board');
  await page.locator('#menu .mi', { hasText: 'Board' }).first().tap();
  await expect(page.locator('.bd-in textarea')).toBeFocused();
  for (const t of ['One', 'Two']) { await page.keyboard.type(t); await page.keyboard.press('Enter'); }
  await page.keyboard.type('Three');
  await page.evaluate(() => document.activeElement.blur()); // what was half written is kept
  await expect.poll(() => cols(page)).toEqual(['To do: One, Two, Three', 'In progress: ', 'Done: ']);
  await page.locator('.bd-n').scrollIntoViewIfNeeded();
  await page.locator('.bd-n').tap();
  await page.keyboard.type('Done');
  await page.keyboard.press('Enter');
  await expect(page.locator('.mdl .err')).toContainText('already');
  await page.locator('#bdq').fill('Waiting');
  await page.keyboard.press('Enter');
  await expect.poll(() => cols(page)).toEqual(['To do: One, Two, Three', 'In progress: ', 'Done: ', 'Waiting: ']);
  const menu = async (n, t) => { await page.waitForTimeout(350); const h = page.locator('.bd-ch', { hasText: n }); await h.scrollIntoViewIfNeeded(); await h.tap(); await page.locator('#pop button', { hasText: t }).tap(); };
  await menu('Waiting', 'Move left');
  await menu('To do', 'Rename');
  await page.locator('#bdq').fill('Next');
  await page.keyboard.press('Enter');
  await expect.poll(() => cols(page)).toEqual(['Next: One, Two, Three', 'In progress: ', 'Waiting: ', 'Done: ']);
  await menu('Next', 'Remove');
  await expect.poll(() => cols(page)).toEqual(['No status: One, Two, Three', 'In progress: ', 'Waiting: ', 'Done: ']);
  await page.locator('#toast button').tap();
  await expect.poll(() => cols(page)).toEqual(['Next: One, Two, Three', 'In progress: ', 'Waiting: ', 'Done: ']);
  expect(page.errors).toEqual([]);
});

test('with the mouse and the keyboard, and the table is always there', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 1280, height: 860 } });
  await page.hover('.tblw');
  await page.click('[data-bdv="1"]');
  const a = await card(page, 'Van').boundingBox(), z = await card(page, 'Keys').boundingBox();
  await page.mouse.move(a.x + 40, a.y + 15);
  await page.mouse.down();
  await page.mouse.move(a.x + 60, a.y + 20, { steps: 4 });
  await page.mouse.move(z.x + 40, z.y + 2, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => cols(page)).toEqual(['To do: Books', 'In progress: Paint', 'Done: Van, Keys']);
  await expect(page.locator('.bdm')).toHaveCount(0); // letting go is not a click
  await card(page, 'Books').focus();
  await page.keyboard.press('Alt+ArrowRight');
  expect(await cols(page)).toEqual(['To do: ', 'In progress: Books, Paint', 'Done: Van, Keys']);
  await page.keyboard.press('Alt+ArrowDown');
  expect(await cols(page)).toEqual(['To do: ', 'In progress: Paint, Books', 'Done: Van, Keys']);
  expect(await page.evaluate(() => document.activeElement.querySelector('.bd-t').textContent)).toBe('Books');
  await page.mouse.move(a.x, a.y);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.locator('.bs-t')).toHaveValue('Paint');
  await page.keyboard.press('Escape');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await expect.poll(() => cols(page)).toEqual(['To do: Books', 'In progress: Paint', 'Done: Van, Keys']);
  // another column can make the columns
  await page.click('[data-bdg]');
  await page.locator('#pop button', { hasText: 'Who' }).click();
  await expect.poll(() => cols(page)).toEqual(['Ana: Books, Paint, Keys', 'Luis: Van']);
  await page.click('[data-bdv="0"]');
  await expect(page.locator('#blocks .tbl tbody tr')).toHaveCount(5);
  expect(page.errors).toEqual([]);
});

test('a table without a status gets one, and a copy is a board too', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 1280, height: 860 } }, [{ text: '| Name | Phone |\n| --- | --- |\n| Ana | 611 |\n| Luis | 622 |' }]);
  await page.hover('.blk.t-table');
  await page.locator('.blk.t-table .hd').click();
  await page.locator('#pop button', { hasText: 'See as a board' }).click();
  expect(await cols(page)).toEqual(['To do: Ana, Luis', 'In progress: ', 'Done: ']);
  const m = await page.evaluate(() => { const b = __kerno.S().notes[__kerno.cur()].blocks[1]; return [b.bd, b.ct]; });
  expect(m).toEqual([{ c: 2 }, ['text', 'number', 'status']]);
  await page.locator('.blk.t-table .hd').click();
  await page.locator('#pop button', { hasText: 'Duplicate' }).click();
  await expect(page.locator('.bdw')).toHaveCount(2);
  expect(page.errors).toEqual([]);
});
