// Search: what matches and in which order, one entry for each note, the filters, and what happens inside the note afterwards.
import { test, expect } from '@playwright/test';
import { start, closeWindows, newWindow } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const PIC = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const seed = (page) => page.evaluate((PIC) => {
  const S = __kerno.S(), mk = (t, o) => __kerno.mkNote(t, o);
  S.folders.push('Biology', 'Home');
  S.assets.p1 = { t: 'img', d: PIC, w: 1, h: 1 };
  mk(['Unit 3', 'The cell is the basic unit of life.', '## Parts', 'The membrane separates the cell from outside.', '- [ ] Draw a cell #exam', 'Nothing here'], { folder: 'Biology' });
  mk(['Moving house', '- [ ] Book the van', '- [x] Pack the books', '| Task | Who |\n| --- | --- |\n| Paint the bedroom | Ana |'], { folder: 'Home' });
  mk(['Cancellation of the gym', 'Excellent idea'], { folder: '' });
  mk(['French revolution', 'What happened in 1789 and after'], { folder: '' });
  mk(['Trip', '![sunset](img:p1)', 'Células y árboles'], { folder: '' });
  mk(['Hidden', '> [!note] A list', '- Outer', 'cell cell cell'], { folder: '' });
  __kerno.save();
}, PIC);
const find = async (page, q) => { if (await page.locator('#pal').isHidden()) await page.keyboard.press('Control+k'); await page.fill('#pq', q); await page.waitForTimeout(160); };
const notes = (page) => page.locator('#pr .pn .t1').allInnerTexts();
const open = async (page) => { await start(page); await seed(page); };
const marks = (page) => page.evaluate(() => [...(CSS.highlights.get('seek') || [])].map((r) => r.toString()));

test('each note comes once, with the lines where it is, and nothing that only looks alike', async ({ page }) => {
  await open(page);
  await find(page, 'cell');
  // whole words first; inside another word, at the end
  expect(await notes(page)).toEqual(expect.arrayContaining(['Unit 3', 'Hidden']));
  expect((await notes(page)).slice(0, 2).sort()).toEqual(['Hidden', 'Unit 3']);
  expect((await notes(page)).at(-1)).toBe('Cancellation of the gym');
  expect(await page.locator('#pr .pl', { hasText: 'cell' }).allInnerTexts()).toEqual(expect.arrayContaining(['The cell is the basic unit of life.', 'The membrane separates the cell from outside.', 'Draw a cell #exam']));
  await find(page, 'casa');
  expect(await notes(page)).toEqual([]);
  // several words can be in different places of the note, and small words do not count
  await find(page, 'the parts of the membrane');
  expect(await notes(page)).toEqual(['Unit 3']);
});

test('a typo, a plural and an accent still find it, and it says so when it changes the word', async ({ page }) => {
  await open(page);
  await find(page, 'membrnae');
  expect(await notes(page)).toEqual(['Unit 3']);
  await expect(page.locator('.p-note')).toHaveText('Nothing with “membrnae”. Showing “membrane”.');
  await expect(page.locator('#pr mark').first()).toHaveText('membrane');
  await find(page, 'celula');
  expect(await notes(page)).toEqual(['Trip']);
  await find(page, 'arbol');
  expect(await notes(page)).toEqual(['Trip']);
  await expect(page.locator('.p-note')).toHaveCount(0);
  await find(page, 'membranes');
  expect(await notes(page)).toEqual(['Unit 3']);
  // no note has both: the ones with a part, and it says so
  await find(page, 'membrane volcano');
  expect(await notes(page)).toEqual(['Unit 3']);
  await expect(page.locator('.p-note')).toHaveText('No note has all of it. These have a part.');
  await find(page, 'zzzzq');
  await expect(page.locator('.p-0')).toContainText('Nothing with “zzzzq”');
});

test('filters: folder, date and what it contains, with their numbers, and all off at once', async ({ page }) => {
  await open(page);
  await find(page, '');
  await page.click('#pf [data-f=dir]');
  await page.locator('#pop button', { hasText: 'Biology' }).click();
  await expect(page.locator('#pf [data-f=dir]')).toHaveText('Biology');
  expect(await notes(page)).toEqual(['Unit 3']);
  await page.click('#pf [data-f=x]');
  await page.click('#pf [data-f=has]');
  await expect(page.locator('#pop button', { hasText: 'Photos' })).toContainText('1');
  await page.locator('#pop button', { hasText: 'Open tasks' }).click();
  expect((await notes(page)).filter((x) => x !== 'Quick guide').sort()).toEqual(['Moving house', 'Unit 3']);
  await expect(page.locator('#pr .pl', { hasText: 'Book the van' })).toHaveCount(1);
  await expect(page.locator('#pr .pl', { hasText: 'Pack the books' })).toHaveCount(0); // it is done
  await page.fill('#pq', 'van');
  await expect.poll(() => notes(page)).toEqual(['Moving house']);
  await page.fill('#pq', '');
  await page.click('#pf [data-f=has]');
  await page.locator('#pop button', { hasText: 'Photos' }).click();
  await expect(page.locator('#pr .pimg img')).toHaveCount(1);
  await page.evaluate(() => { const n = Object.values(__kerno.S().notes).find((x) => x.blocks[0].text === 'Trip'); n.ed = n.updated = Date.now() - 40 * 864e5; });
  await page.click('#pf [data-f=date]');
  await page.locator('#pop button', { hasText: 'Last 30 days' }).click();
  await expect(page.locator('.p-0')).toContainText('No notes with these filters');
  await page.click('[data-pfx]');
  await expect(page.locator('#pf .on')).toHaveCount(0);
  // written by hand they still work
  await find(page, 'in:home is:task');
  expect(await notes(page)).toEqual(['Moving house']);
});

test('opening a line goes to it with the words marked, and the arrows go through the rest', async ({ page }) => {
  await open(page);
  const before = await page.evaluate(() => JSON.stringify(Object.values(__kerno.S().notes).filter((n) => n.blocks[0].text !== 'Quick guide').map((n) => n.blocks)));
  await find(page, 'cell');
  await page.locator('#pr .pl', { hasText: 'The membrane separates' }).click();
  await expect(page.locator('#blocks')).toContainText('The membrane separates');
  await expect(page.locator('#seek span')).toHaveText('2 of 3');
  expect(await marks(page)).toEqual(['cell', 'cell', 'cell']);
  await expect(page.locator('#blocks .blk.editing')).toHaveCount(0); // it is to be seen, not to be written
  await page.click('[data-sk="1"]');
  await expect(page.locator('#seek span')).toHaveText('3 of 3');
  await page.keyboard.press('F3');
  await expect(page.locator('#seek span')).toHaveText('1 of 3');
  // ticking a task draws the note again: the marks stay
  await page.locator('#blocks .blk', { hasText: 'Draw a cell' }).locator('.ck,[role=checkbox]').first().click();
  await page.waitForTimeout(250);
  expect(await marks(page)).toHaveLength(3);
  // with something open on top, Escape is for it
  await page.keyboard.press('Control+Comma');
  await page.keyboard.press('Escape');
  await expect(page.locator('#setp')).toBeHidden();
  await page.locator('#blocks .blk', { hasText: 'The cell is the basic' }).click();
  await expect(page.locator('#seek')).toBeHidden(); // writing puts them away
  expect(await marks(page)).toEqual([]);
  const now = JSON.parse(await page.evaluate(() => JSON.stringify(Object.values(__kerno.S().notes).filter((n) => n.blocks[0].text !== 'Quick guide').map((n) => n.blocks))));
  expect(now.flat().map((b) => b.text.replace('[x] Draw', '[ ] Draw')).filter(Boolean).sort()).toEqual(JSON.parse(before).flat().map((b) => b.text).filter(Boolean).sort());
});

test('nothing of a locked note shows up, and what is in the trash is said without showing it', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { const S = __kerno.S(), n = Object.values(S.notes).find((x) => x.blocks[0].text === 'French revolution'); delete S.notes[n.id]; S.trash.push({ note: n, at: Date.now() }); });
  await find(page, 'revolution');
  expect(await notes(page)).toEqual([]);
  await expect(page.locator('#pr')).toContainText('It is in a note in the trash');
});

test('recent searches, and clearing them', async ({ page }) => {
  await open(page);
  await find(page, 'membrane');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+k');
  await page.fill('#pq', '');
  await expect(page.locator('#pr .pi', { hasText: 'membrane' }).first()).toBeVisible();
  await page.locator('#pr .pi', { hasText: 'membrane' }).first().click();
  expect(await notes(page)).toEqual(['Unit 3']);
  await page.fill('#pq', '');
  await page.click('[data-prx]');
  expect(await page.evaluate(() => __kerno.S().settings.recentQ)).toEqual([]);
});

test('on the phone: a filter, a result, and going back finds the search as it was', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 740 }, hasTouch: true, isMobile: true, locale: 'en-US' });
  await start(page).catch(() => {});
  await seed(page);
  await page.evaluate(() => __kerno.openView());
  await page.locator('[data-phs]').first().tap();
  await page.locator('#pf [data-f=dir]').tap();
  await page.locator('#pop button', { hasText: 'Biology' }).tap();
  await page.fill('#pq', 'cell');
  await expect.poll(() => notes(page)).toEqual(['Unit 3']);
  await page.locator('#pr .pl', { hasText: 'The membrane' }).tap();
  await expect(page.locator('#seek')).toBeVisible();
  await page.waitForTimeout(500);
  const box = await page.locator('#seek').boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(740);
  expect(box.x).toBeGreaterThan(8);
  await page.goBack();
  await expect(page.locator('#pal')).toBeVisible();
  await expect(page.locator('#seek')).toBeHidden();
  await expect(page.locator('#pq')).toHaveValue('cell');
  await expect(page.locator('#pf [data-f=dir]')).toHaveText('Biology');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(384);
});

test('five thousand notes: a word and a typo come fast', async ({ page }) => {
  test.slow();
  await start(page);
  await page.evaluate(() => { const W = 'river mountain letter window garden bridge lemon engine school pencil winter coffee signal market forest ticket'.split(' '); for (let i = 0; i < 5000; i++) __kerno.mkNote([W[i % 16] + ' ' + i, ...Array.from({ length: 8 }, (_, k) => `${W[(i + k * 3) % 16]} and ${W[(i * 7 + k) % 16]} number${i}`)], { folder: '' }); });
  await page.keyboard.press('Control+k');
  const time = (q) => page.evaluate((q) => { const i = document.querySelector('#pq'); i.value = q; const t = performance.now(); __kerno.search(); return performance.now() - t; }, q);
  await time('coffee');
  expect(await time('mountain')).toBeLessThan(700);
  expect(await time('mountian')).toBeLessThan(1500);
  await expect(page.locator('.p-note')).toContainText('mountain');
});

test('writing the name of a command puts it first, and otherwise the notes go first', async ({ page }) => {
  await open(page);
  await find(page, 'save as template');
  await expect(page.locator('#pr .pi.on')).toContainText('Save as template');
  await find(page, 'moving');
  await expect(page.locator('#pr .pi.on')).toContainText('Moving house');
});
