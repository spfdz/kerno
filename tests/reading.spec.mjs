// Reading mode: nothing changes by accident, what is for reading still works, and writing comes back with one click.
import { test, expect } from '@playwright/test';
import { start, note, lines, closeWindows, newWindow } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });
const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const L = ['Trip', 'Some words to read here', '- [ ] Buy tickets', 'The secret is {{Lisbon}}', '| City | Days |\n| --- | --- |\n| Rome | 3 |', '![](img:p1)', '```chart\ntype: bars\nA: 3\nB: 5\n```', 'See [[Other]] too'];

test('clicking, typing, dragging and pasting change nothing', async ({ page }) => {
  await start(page);
  await note(page, L, { p1: { d: PX } });
  const was = await lines(page);
  await page.click('#mR');
  await expect(page.locator('body')).toHaveClass(/reading/);
  await expect(page.locator('#mR')).toHaveAttribute('aria-pressed', 'true');
  for (const q of ['.t-title .c', '.blk:nth-child(2) .c', '.tbl td', '.chart', '#ncov']) { const e = page.locator(`#ed ${q}`).first(); if (await e.count() && await e.isVisible()) await e.click(); }
  await page.locator('#blocks .blk').nth(1).click({ button: 'right' });
  await expect(page.locator('#pop')).toBeHidden();
  await page.keyboard.type('hello');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+z');
  await page.mouse.click(700, 760); // under the note, where a new line would begin
  await expect(page.locator('#blocks textarea, #blocks input, #blocks .sel')).toHaveCount(0);
  expect(await lines(page)).toEqual(was);
  // no tools show with the mouse over
  await page.locator('#blocks .blk').nth(1).hover();
  await expect(page.locator('#blocks .hd:visible, #blocks .ad:visible, #blocks .tadd:visible, #blocks .ch-tb:visible')).toHaveCount(0);
  // and one click writes again
  await page.click('#mW');
  await page.locator('#blocks .blk').nth(1).click();
  await expect(page.locator('#blocks textarea')).toBeFocused();
});

test('selecting and copying, ticking, uncovering, photos and links do work', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { __kerno.mkNote(['Other', 'the other one']); });
  await note(page, L, { p1: { d: PX } });
  await page.keyboard.press('Alt+l');
  await expect(page.locator('body')).toHaveClass(/reading/);
  const c = await page.locator('#blocks .blk').nth(1).locator('.c').boundingBox();
  await page.mouse.dblclick(c.x + 14, c.y + c.height / 2);
  expect(await page.evaluate(() => getSelection().toString().trim())).toBe('Some');
  await expect(page.locator('#selbar')).toBeHidden();
  await page.waitForTimeout(700); // not a triple click
  await page.mouse.move(c.x + 2, c.y + 10); await page.mouse.down(); await page.mouse.move(c.x + 200, c.y + 10, { steps: 6 }); await page.mouse.up();
  expect((await page.evaluate(() => getSelection().toString())).length).toBeGreaterThan(6);
  await expect(page.locator('#selbar')).toBeHidden();
  await page.keyboard.press('Control+a');
  const all = await page.evaluate(() => getSelection().toString());
  expect(all).toContain('Trip');
  expect(all).not.toContain('New note');
  await page.click('#blocks .cb');
  expect((await lines(page))[2]).toContain('[x]');
  await page.click('#blocks .cz');
  await expect(page.locator('#blocks .cz')).toHaveClass(/open/);
  await page.locator('#blocks .img .im').click();
  await expect(page.locator('#iv')).toBeVisible();
  await expect(page.locator('#iv [data-iv=save]')).toBeVisible();
  await expect(page.locator('#iv [data-iv=del]')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.click('#blocks .wl');
  await expect(page.locator('#blocks')).toContainText('the other one');
  await expect(page.locator('body')).toHaveClass(/reading/); // it stays from one note to the next
});

test('the keyboard scrolls, a new note is for writing, and the buttons say where you are', async ({ page }) => {
  await start(page);
  await note(page, ['Long', ...Array.from({ length: 80 }, (_, i) => 'Line number ' + i)]);
  await page.keyboard.press('Alt+l');
  await page.keyboard.press('End');
  await expect.poll(() => page.evaluate(() => document.querySelector('#main').scrollTop)).toBeGreaterThan(800);
  await page.keyboard.press('Home');
  await expect.poll(() => page.evaluate(() => document.querySelector('#main').scrollTop)).toBe(0);
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) await page.keyboard.press('Control+.');
  await page.click('#sb [data-nav=queue]');
  await expect(page.locator('#rv')).toBeVisible();
  await expect(page.locator('.cap [aria-pressed=true]')).toHaveCount(0);
  await page.click('#mR');
  await expect(page.locator('#rv')).toBeHidden();
  await expect(page.locator('#mR')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#sb [data-nav=today]');
  await expect(page.locator('.cap [aria-pressed=true]')).toHaveCount(0);
  await page.click('#mW');
  await expect(page.locator('#blocks')).toContainText('Line number 3');
  await expect(page.locator('body')).not.toHaveClass(/reading/);
  await page.keyboard.press('Alt+l');
  await page.keyboard.press('Alt+n');
  await expect(page.locator('body')).not.toHaveClass(/reading/);
  await page.keyboard.type('Fresh');
  expect(await lines(page)).toEqual(['Fresh']);
  await page.keyboard.press('Alt+r');
  await expect(page.locator('#rv')).toBeVisible();
});
