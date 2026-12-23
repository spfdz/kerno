// Selecting text across lines works like in any editor: delete, type, copy, format, undo.
import { test, expect } from '@playwright/test';
import { start, note, lines, spot, drag } from './helper.mjs';

const T = ['Selection', 'First line with **bold** and text', '## A section', '- one item of the list', '- two item of the list', 'Last paragraph'];
test.beforeEach(async ({ page }) => { await start(page); await note(page, T); });
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('deleting a long selection joins what is left, and undo brings it back', async ({ page }) => {
  await drag(page, await spot(page, 1, 'line'), await spot(page, 4, 'item'));
  await expect(page.locator('#selbar')).toBeVisible();
  await page.keyboard.press('Delete');
  expect(await lines(page)).toEqual(['Selection', 'First item of the list', 'Last paragraph']);
  await page.keyboard.type('new ');
  expect((await lines(page))[1]).toBe('First new item of the list');
  for (let i = 0; i < 4 && (await lines(page)).length < T.length; i++) { await page.keyboard.press('Control+z'); await page.waitForTimeout(80); }
  expect(await lines(page)).toEqual(T);
});

test('letting go outside the text, and going upwards, also works', async ({ page }) => {
  const [, y] = await spot(page, 5, 'Last');
  await drag(page, await spot(page, 1, 'with'), [1200, y + 160]);
  await page.keyboard.press('Backspace');
  expect(await lines(page)).toEqual(['Selection', 'First line ']);
  await note(page, T);
  await drag(page, await spot(page, 4, 'item'), await spot(page, 1, 'line'));
  await page.keyboard.type('X');
  expect(await lines(page)).toEqual(['Selection', 'First Xitem of the list', 'Last paragraph']);
});

test('Ctrl+A twice takes the whole note, and a format reaches every line', async ({ page }) => {
  await drag(page, await spot(page, 1, 'and'), await spot(page, 3, 'item'));
  await page.keyboard.press('Control+b');
  expect((await lines(page)).slice(1, 4)).toEqual(['First line with **bold** **and text**', '## **A section**', '- **one** item of the list']);
  await page.mouse.click(...(await spot(page, 5, 'Last')));
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  expect((await lines(page)).join('')).toBe('Selection');
});

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const A = { im: { t: 'img', d: PNG, w: 1, h: 1 }, fi: { t: 'file', d: PNG, name: 'Report.pdf', mime: 'application/pdf', size: 90 }, au: { t: 'aud', d: PNG, dur: 3 } };
for (const [name, md] of [['image', '![Photo](img:im)'], ['file', '![Report.pdf](file:fi)'], ['voice note', '![Voice](aud:au)'], ['table', '| A | B |\n| --- | --- |\n| 1 | 2 |'], ['code', '```js\nlet a=1\n```']]) {
  test(`deleting next to a ${name} selects it, never breaks it`, async ({ page }) => {
    await note(page, ['Note', 'Before', md, 'After'], A);
    await page.click('#blocks .blk >> nth=3');
    await page.keyboard.press('Home');
    await page.keyboard.press('Backspace');
    expect(await lines(page)).toEqual(['Note', 'Before', md, 'After']);
    await expect(page.locator('#blocks .blk >> nth=2')).toHaveClass(/bsel/);
    await expect(page.locator('#blocks textarea.ed')).toHaveCount(0);
    await page.keyboard.press('Backspace');
    expect(await lines(page)).toEqual(['Note', 'Before', 'After']);
    await note(page, ['Note', 'Before', md, 'After'], A);
    await page.click('#blocks .blk >> nth=1');
    await page.keyboard.press('End');
    await page.keyboard.press('Delete');
    expect(await lines(page)).toEqual(['Note', 'Before', md, 'After']);
    await expect(page.locator('#blocks .blk >> nth=2')).toHaveClass(/bsel/);
  });
}
