// The editor: undo and redo give back exactly what was there, long notes only
// redraw what changes, and Markdown goes in without losing its structure.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const APP = pathToFileURL(resolve('dist/index.html')).href;
// what the note says, once nothing is being edited
async function text(page) {
  for (let i = 0; i < 2; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(60);
  return page.locator('#blocks').innerText();
}

async function open(page, name, md) {
  await page.setInputFiles('#mdIn', { name: `${name}.md`, mimeType: 'text/markdown', buffer: Buffer.from(md) });
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type(name);
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks .blk').first()).toContainText(name);
  // a note opens ready to write: leave the editor so that every line is drawn
  await page.waitForTimeout(300);
  await text(page);
}

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
});
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('undo and redo: tick a task, edit a cell, delete several blocks', async ({ page }) => {
  await open(page, 'Deshacer', '# Deshacer\n\nUno\n\n- [ ] tarea\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nfin\n');
  const start = await text(page);
  await page.click('#blocks .t-task .ck, #blocks .t-task [role=checkbox]');
  await page.click('#blocks .t-table td >> nth=0');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('99');
  await page.keyboard.press('Escape');
  await page.click('#blocks .blk:nth-child(2) .c');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Delete');
  await page.waitForTimeout(200);
  const end = await text(page);
  expect(end).not.toBe(start);
  for (let i = 0; i < 12 && (await text(page)) !== start; i++) {
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(80);
  }
  expect(await text(page)).toBe(start);
  for (let i = 0; i < 12 && (await text(page)) !== end; i++) {
    await page.keyboard.press('Control+Shift+z');
    await page.waitForTimeout(80);
  }
  expect(await text(page)).toBe(end);
});

test('a long note only redraws the lines that change', async ({ page }) => {
  await open(page, 'Larga', '# Larga\n\n' + Array.from({ length: 600 }, (_, i) => `Línea ${i}`).join('\n\n'));
  await page.evaluate(() => document.querySelectorAll('#blocks .blk').forEach((e) => { e.same = true; }));
  await page.click('#blocks .blk:nth-child(3) .c');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('nueva');
  await page.keyboard.press('Escape');
  const [all, same] = await page.evaluate(() => {
    const e = [...document.querySelectorAll('#blocks .blk')];
    return [e.length, e.filter((x) => x.same).length];
  });
  expect(all).toBe(602);
  expect(same).toBeGreaterThan(595);
});

test('Markdown keeps nested lists, foldable sections and boxes', async ({ page }) => {
  await open(page, 'Importada', '# Importada\n\n- a\n\t- b\n\t\t- c\n\n<details>\n<summary>Plegable</summary>\n\ndentro\n\n</details>\n\n> [!tip] idea\n> segunda línea\n');
  const ind = await page.evaluate(() => [...document.querySelectorAll('#blocks .blk')].slice(1).map((e) => e.style.getPropertyValue('--ind').trim()));
  expect(ind.slice(0, 5)).toEqual(['0', '1', '2', '0', '1']);
  await expect(page.locator('#blocks .is-toggle')).toContainText('Plegable');
  await expect(page.locator('#blocks .t-callout')).toContainText('segunda línea');
});

test('a coloured box is written inside its box, and its mark is never seen', async ({ page }) => {
  await page.keyboard.type('Boxes');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/tip');
  await page.keyboard.press('Enter');
  const ta = page.locator('#blocks .coed textarea.ed'), at = () => ta.evaluate((e) => [e.value, e.selectionStart]);
  await expect(page.locator('.coed.mt')).toBeVisible();
  await page.keyboard.type('Bring water');
  await expect(page.locator('.coed.mt')).toHaveCount(0);
  // neither going to the start nor selecting everything reaches the mark
  await page.keyboard.press('Home');
  await page.waitForTimeout(80);
  expect(await at()).toEqual(['> [!tip] Bring water', 9]);
  await page.keyboard.press('Control+a');
  await page.waitForTimeout(80);
  await page.keyboard.type('Water');
  expect((await at())[0]).toBe('> [!tip] Water');
  // Backspace at the start takes the box away and keeps the text
  await page.keyboard.press('Home');
  await page.waitForTimeout(80);
  await page.keyboard.press('Backspace');
  await expect(page.locator('#blocks .t-callout')).toHaveCount(0);
  await expect(page.locator('#blocks textarea.ed')).toHaveValue('Water');
});

test('a line looks the same while it is written: its mark never shows, and another mark changes it', async ({ page }) => {
  await page.keyboard.type('Marks');
  await page.keyboard.press('Enter');
  const ta = page.locator('#blocks textarea.ed'), v = () => ta.evaluate((e) => [e.value, e.selectionStart]);
  await page.keyboard.type('- ');
  await expect(page.locator('.blk.editing .mk')).toHaveText('•');
  await expect(page.locator('.blk.editing .edp')).toBeVisible(); // empty: it says what it is
  await page.keyboard.type('[] ');
  await expect(page.locator('.blk.editing .cb')).toBeVisible();
  await page.keyboard.type('Buy bread');
  await expect(page.locator('.blk.editing .edp')).toBeHidden();
  expect(await v()).toEqual(['- [ ] Buy bread', 15]);
  await page.keyboard.press('Home');
  await page.waitForTimeout(80);
  expect((await v())[1]).toBe(6);
  await page.keyboard.type('## ');
  expect(await v()).toEqual(['## Buy bread', 3]);
  await page.keyboard.press('Backspace');
  await expect(ta).toHaveValue('Buy bread');
  // the text does not move by a single pixel when the cursor comes in
  await page.keyboard.press('Home');
  await page.keyboard.type('1. ');
  await page.keyboard.press('Escape');
  const at = () => page.evaluate(() => { const b = document.querySelectorAll('#blocks>.blk')[1], r = b.getBoundingClientRect(), t = b.querySelector('textarea'), c = (t || b.querySelector('.c')).getBoundingClientRect(); return [r.y, r.height, c.x + (t ? parseFloat(getComputedStyle(t).paddingLeft) : 0)].map(Math.round); });
  const read = await at();
  await page.locator('#blocks>.blk .c').nth(1).click();
  await expect(ta).toBeFocused();
  expect(await at()).toEqual(read);
});

test('the divider keeps what was written, and a format from the menu goes to it', async ({ page }) => {
  await page.keyboard.type('Menu');
  await page.keyboard.press('Enter');
  await page.keyboard.type('hello world /divider');
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks .t-hr')).toHaveCount(1);
  await expect(page.locator('#blocks')).toContainText('Hello world');
  await page.keyboard.type('one two /bold');
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks textarea.ed')).toHaveValue('**One two** ');
  await page.keyboard.type('and more');
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks strong, #blocks b').filter({ hasText: 'One two' })).toHaveCount(1);
});
