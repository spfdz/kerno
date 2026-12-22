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
