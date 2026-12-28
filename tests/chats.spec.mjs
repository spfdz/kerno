// The chats that are kept: the list, their names, pinning, archiving, deleting and searching, on a computer and on a phone.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const PHONE = { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true };
async function open(browser, o = {}, none = false) {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 1280, height: 800 }, ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate((none) => {
    const S = __kerno.S(), D = 864e5, now = Date.now(), today = Math.min(2 * 36e5, (now - new Date().setHours(0, 0, 0, 0)) / 2), // also just after midnight
       c = (id, ago, title, u, a, o = {}) => ({ id, t: now - ago, title, notes: [], folders: [], msgs: [{ r: 'u', x: u }, { r: 'a', x: a }], ...o });
    __kerno.mkNote(['Garden', 'Tomatoes are planted in april']);
    if (!none) S.chats = [c('a', today, 'Tomatoes', 'When do I plant them?', 'In **April**, near the wall.'), c('b', D, 'Trip to Rome', 'What is left?', 'Book the hotel by the station.'), c('d', 60 * D, 'Old recipes', 'A soup', 'Lentil soup.')];
    __kerno.save();
  }, none);
  if (o.isMobile) { await page.tap('#pt [data-pt=back]'); await page.locator('#pb [data-pb=chat]').tap(); } else await page.evaluate(() => document.querySelector('#sb [data-nav=chat]').click());
  await expect(page.locator('.cx')).toBeVisible();
  return page;
}
const titles = (page) => page.locator('.cxl-r b').allInnerTexts();
const heads = (page) => page.locator('.cxl-l h3').allInnerTexts();
const kept = (page) => page.evaluate(() => __kerno.S().chats.map((c) => [c.id, !!c.pin, !!c.arch]));
const send = async (page, q) => { await page.fill('.cx textarea', q); await page.click('.cx-go'); };
const reply = async (page, text) => { await page.waitForFunction(() => window.__ai); await page.evaluate((x) => { const a = window.__ai; window.__ai = null; a.ok(x); }, text); };

test('on a computer: the list beside the conversation, by dates, and it can be put away', async ({ browser }) => {
  const page = await open(browser);
  await expect(page.locator('#cx .cxl')).toBeVisible();
  expect(await titles(page)).toEqual(['Tomatoes', 'Trip to Rome', 'Old recipes']);
  expect((await heads(page)).slice(0, 2)).toEqual(['Today', 'Yesterday']);
  await page.click('[data-cl=b] .cxl-b');
  await expect(page.locator('.cx-tt')).toHaveText('Trip to Rome');
  await expect(page.locator('.cx-m.a')).toContainText('Book the hotel');
  await expect(page.locator('[data-cl=b]')).toHaveClass(/\bon\b/);
  await page.click('#tbChats');
  await expect(page.locator('#cx .cxl')).toBeHidden();
  await page.click('[data-cx=close]');
  await page.evaluate(() => document.querySelector('#sb [data-nav=chat]').click());
  // opening KernoAI always shows the chats
  await expect(page.locator('#cx .cxl')).toBeVisible();
  await page.setViewportSize({ width: 640, height: 700 }); // there is no room for both: it becomes a page
  await expect(page.locator('#cx .cxl')).toBeHidden();
  await page.click('#tbChats');
  await expect(page.locator('#cx .cxl')).toBeVisible();
  await expect(page.locator('#cx textarea')).toBeHidden();
  await page.locator('.cxl-b').first().click();
  await expect(page.locator('#cx textarea')).toBeVisible();
  await expect(page.locator('.cx')).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('pin, archive, delete and undo, and nothing is lost', async ({ browser }) => {
  const page = await open(browser);
  const menu = async (id, t) => { await page.locator(`[data-cl=${id}]`).click({ button: 'right' }); await page.getByRole('menuitem', { name: t, exact: true }).click(); };
  await menu('d', 'Pin to the top');
  expect(await titles(page)).toEqual(['Old recipes', 'Tomatoes', 'Trip to Rome']);
  expect((await heads(page))[0]).toBe('Pinned');
  await menu('b', 'Archive');
  expect(await titles(page)).toEqual(['Old recipes', 'Tomatoes']);
  await expect(page.locator('[data-cla]')).toContainText('1');
  await page.click('[data-cla]');
  await expect(page.locator('.cxl-h h2')).toHaveText('Archived');
  expect(await titles(page)).toEqual(['Trip to Rome']);
  await page.click('.cxl-h [data-cx=lback]');
  await page.fill('.cxl-q input', 'rome'); // searching finds it, and says where it is
  await expect(page.locator('.cxl-r')).toContainText('Archived');
  await page.fill('.cxl-q input', '');
  await page.click('[data-cl=a] .cxl-b');
  await menu('a', 'Delete');
  await expect(page.locator('.cx-0')).toBeVisible(); // it was the one open
  expect((await kept(page)).map((x) => x[0])).toEqual(['b', 'd']);
  await page.locator('#toast button').click();
  await expect(page.locator('.cx-tt')).toHaveText('Tomatoes');
  expect(await kept(page)).toEqual([['a', false, false], ['b', false, true], ['d', true, false]]);
  // writing in an archived one takes it out
  await page.click('[data-cla]');
  await page.click('[data-cl=b] .cxl-b');
  await send(page, 'And the train?');
  await reply(page, 'Not booked yet.');
  await expect(page.locator('.cx-m.a:not(.run)')).toHaveCount(2);
  expect((await kept(page)).find((x) => x[0] === 'b')).toEqual(['b', false, false]);
  expect(page.errors).toEqual([]);
});

test('the name: the first words, then the one KernoAI gives, and yours always wins', async ({ browser }) => {
  const page = await open(browser, {}, true);
  await expect(page.locator('#cx .cxl-0')).toBeVisible(); // nothing to list yet
  await page.evaluate(() => { window.__name = '"Planting the garden".'; });
  await send(page, '¿what should I plant in the garden this spring, and where should each thing go so that it gets enough sun?');
  await expect(page.locator('.cx-tt')).toHaveText('What should I plant in the garden this spring, and…');
  await reply(page, 'Tomatoes, near the wall.');
  await expect(page.locator('.cx-tt')).toHaveText('Planting the garden');
  await expect(page.locator('.cxl-r b')).toHaveText('Planting the garden');
  // only once
  await send(page, 'And peppers?');
  await reply(page, 'Yes, beside them.');
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => window.__names)).toBe(1);
  await page.click('.cx-tt');
  await page.getByRole('menuitem', { name: 'Rename…' }).click();
  await page.fill('#clN', 'My garden');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cx-tt')).toHaveText('My garden');
  await expect(page.locator('#cx textarea')).toBeFocused(); // not in the note behind
  await page.keyboard.press('Control+.');
  await page.keyboard.press('Control+.');
  await expect(page.locator('#cx textarea')).toBeFocused();
  await send(page, 'And onions?');
  await reply(page, 'Too.');
  await page.waitForTimeout(900);
  await expect(page.locator('.cx-tt')).toHaveText('My garden');
  // empty: KernoAI again
  await page.click('.cx-tt');
  await page.getByRole('menuitem', { name: 'Rename…' }).click();
  await page.fill('#clN', '');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cx-tt')).toHaveText('Planting the garden');
  // a name that is no use is not used
  await page.click('.cxl-h [data-cx=new]');
  await page.evaluate(() => { window.__name = 'Title'; });
  await send(page, 'Which flowers last longest?');
  await reply(page, 'Lavender.');
  await page.waitForTimeout(900);
  await expect(page.locator('.cx-tt')).toHaveText('Which flowers last longest');
  expect(page.errors).toEqual([]);
});

test('searching looks in the names and in what was said, with typos, and opens where it is', async ({ browser }) => {
  const page = await open(browser);
  await page.fill('.cxl-q input', 'station');
  expect(await titles(page)).toEqual(['Trip to Rome']);
  await expect(page.locator('.cxl-r mark')).toHaveText('station');
  await page.click('.cxl-b');
  expect(await page.evaluate(() => [...(CSS.highlights.get('seekpv') || [])].map((r) => r.toString()))).toEqual(['station']);
  await page.fill('.cxl-q input', 'tomatose');
  expect(await titles(page)).toEqual(['Tomatoes']);
  await expect(page.locator('.cxl .p-note')).toContainText('Showing “tomatoes”');
  await page.fill('.cxl-q input', 'zzzz');
  await expect(page.locator('.cxl .p-0')).toContainText('Nothing with “zzzz”');
  await page.keyboard.press('Escape');
  await expect(page.locator('.cxl-r')).toHaveCount(3); // Escape clears it first, it does not close the chat
  // with the keyboard
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F2');
  await expect(page.locator('#clN')).toHaveValue('Trip to Rome');
  await page.keyboard.press('Escape');
  expect(page.errors).toEqual([]);
});

test('keeping a chat in a note', async ({ browser }) => {
  const page = await open(browser);
  await page.click('[data-cl=a] .cxl-b');
  await page.click('.cx-tt');
  await page.getByRole('menuitem', { name: 'Keep in a note' }).click();
  await expect(page.locator('#blocks h1')).toHaveText('Tomatoes');
  expect(await page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === 'Tomatoes').blocks.map((b) => b.text))).toEqual(['Tomatoes', '## When do I plant them?', 'In **April**, near the wall.']);
  expect(page.errors).toEqual([]);
});

test('on a phone: the list is a page, sliding pins, archives or deletes, and going back is one step at a time', async ({ browser }) => {
  const page = await open(browser, PHONE), c = await page.context().newCDPSession(page);
  const slide = async (id, dx) => {
    const r = await page.locator(`[data-cl=${id}]`).boundingBox(), x = 192, y = r.y + 30, T = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
    await T('touchStart', x);
    for (let i = 1; i <= 10; i++) { await T('touchMove', x + (dx * i) / 10); await page.waitForTimeout(16); }
    await T('touchEnd');
    await page.waitForTimeout(500);
  };
  await page.locator('.cx-h [data-cx=hist]').tap();
  await expect(page.locator('.cxl-h h2')).toHaveText('Chats');
  await slide('b', 120);
  expect((await kept(page))[1]).toEqual(['b', true, false]);
  expect((await titles(page))[0]).toBe('Trip to Rome');
  await slide('a', -180);
  await page.locator('[data-sw=arch]').tap();
  await expect(page.locator('[data-cl=a]')).toHaveCount(0);
  await slide('d', -180);
  await page.locator('[data-sw=bin]').tap();
  await expect(page.locator('[data-cl=d]')).toHaveCount(0);
  await page.locator('#toast button').tap();
  await expect(page.locator('[data-cl=d]')).toHaveCount(1);
  await page.locator('[data-cla]').tap();
  await expect(page.locator('.cxl-h h2')).toHaveText('Archived');
  await slide('a', 130); // to the right it comes out
  expect((await kept(page))[0]).toEqual(['a', false, false]);
  await page.waitForTimeout(300);
  await expect(page.locator('.cxl-h h2')).toHaveText('Chats');
  // press and hold: the rest
  await page.locator('[data-cl=d]').dispatchEvent('contextmenu', { clientX: 90, clientY: 400 });
  await expect(page.locator('#pop')).toContainText('Rename');
  await page.goBack();
  await expect(page.locator('#pop')).toBeHidden();
  await expect(page.locator('#cx .cxl')).toBeVisible();
  await page.waitForTimeout(300);
  await page.goBack(); // to the conversation
  await expect(page.locator('#cx .cxl')).toBeHidden();
  await expect(page.locator('.cx textarea')).toBeVisible();
  await page.waitForTimeout(300);
  await page.goBack(); // and out of the chat
  await expect(page.locator('#cx')).toHaveCount(0);
  // the notes still slide as before
  await page.locator('#pb [data-pb=notes]').tap();
  await page.locator('#lp .li', { hasText: 'Garden' }).waitFor();
  expect(page.errors).toEqual([]);
});

test('more than sixty chats are all kept', async ({ browser }) => {
  const page = await open(browser);
  await page.evaluate(() => { const S = __kerno.S(); for (let i = 0; i < 150; i++) S.chats.push({ id: 'x' + i, t: Date.now() - i * 864e5, title: 'Chat ' + i, notes: [], folders: [], msgs: [{ r: 'u', x: 'question ' + i }, { r: 'a', x: 'answer' }] }); });
  await send(page, 'Something about the garden');
  await reply(page, 'Yes.');
  await expect(page.locator('.cx-m.a:not(.run)').last()).toContainText('Yes.');
  expect(await page.evaluate(() => __kerno.S().chats.length)).toBeGreaterThanOrEqual(153);
  await page.fill('.cxl-q input', 'question 149');
  await expect(page.locator('.cxl-r').first()).toContainText('Chat 149');
  expect(page.errors).toEqual([]);
});

test('the chat being held is always clear: its row is marked at once, and it is shown above its menu', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 384, height: 832 }, isMobile: true, hasTouch: true });
  await page.locator('.cx-h [data-cx=hist]').tap();
  const row = page.locator('.cxl-r[data-cl=b]'), b = await row.boundingBox(), P = { x: b.x + 80, y: b.y + 30 }, s = await page.context().newCDPSession(page);
  const finger = (type, p) => s.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  // moving the finger is going through the list: nothing stays marked
  await finger('touchStart', P);
  await expect(row).toHaveClass(/held/);
  await finger('touchMove', { x: P.x, y: P.y - 30 });
  await expect(row).not.toHaveClass(/held/);
  await finger('touchEnd');
  await page.waitForTimeout(200);
  await row.dispatchEvent('contextmenu', { clientX: P.x, clientY: P.y, bubbles: true });
  const card = page.locator('.npk-c');
  await expect(card.locator('b').first()).toHaveText('Trip to Rome');
  await expect(card).toContainText('What is left?');
  await expect(card).toContainText('Book the hotel by the station.');
  await expect(page.locator('.cxl-r.held')).toHaveCount(1);
  await expect(row).toHaveClass(/held/);
  await page.waitForTimeout(400);
  const g = await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return { gap: r('#pop').top - r('.npk-c').bottom, top: r('.npk-c').top }; });
  expect(g.gap).toBeGreaterThan(4);
  expect(g.top).toBeGreaterThanOrEqual(0);
  await page.goBack();
  await expect(page.locator('#pop')).toBeHidden();
  await expect(page.locator('.cxl-r.held')).toHaveCount(0);
  // touching the card opens it
  await row.dispatchEvent('contextmenu', { clientX: P.x, clientY: P.y, bubbles: true });
  await page.waitForTimeout(400);
  await card.tap();
  await expect(page.locator('.cx-tt b')).toHaveText('Trip to Rome');
  expect(page.errors).toEqual([]);
});

test('on a computer the row stays marked while its menu is open', async ({ browser }) => {
  const page = await open(browser);
  await page.locator('.cxl-r[data-cl=b]').click({ button: 'right' });
  await expect(page.locator('.cxl-r.held')).toHaveAttribute('data-cl', 'b');
  await page.keyboard.press('Escape');
  await expect(page.locator('.cxl-r.held')).toHaveCount(0);
});
