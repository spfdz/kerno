// Tables, charts and personal templates.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';

const APP = pathToFileURL(resolve('dist/index.html')).href;
const MD = `# Work

| Task | Status | Hours |
| --- | --- | --- |
| Zoo | Done | 10 |
| apple | To do | 2.5 |
| Boat | In progress | 1,200 |
| Total |  | 1,212.5 |

end
`;
const names = (page) => page.locator('#blocks .tbl tbody tr td:first-child').allInnerTexts();
const tools = async (page) => {
  await page.hover('#blocks .tbl');
  await page.click('#blocks .tblb');
};

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.setInputFiles('#mdIn', { name: 'Work.md', mimeType: 'text/markdown', buffer: Buffer.from(MD) });
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Work');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks .tbl')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
});
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('sorts by what each column is, and keeps the total last', async ({ page }) => {
  await tools(page);
  await page.click('#pop [data-so="1"]');
  expect(await names(page)).toEqual(['apple', 'Boat', 'Zoo', 'Total']);
  await tools(page);
  await page.selectOption('#pop [data-tc]', '2');
  await page.click('#pop [data-so="-1"]');
  expect(await names(page)).toEqual(['Boat', 'Zoo', 'apple', 'Total']);
});

test('a filter hides rows without touching the data', async ({ page }) => {
  await tools(page);
  await page.selectOption('#pop [data-tc]', '1');
  for (const s of ['Done', 'In progress', 'Empty']) await page.locator('#pop .ttf-v label', { hasText: s }).click();
  await page.keyboard.press('Escape');
  expect(await names(page)).toEqual(['apple']);
  await page.click('.tbf [data-fx]');
  expect(await names(page)).toEqual(['Zoo', 'apple', 'Boat', 'Total']);
});

test('a linked chart follows its table and survives without it', async ({ page }) => {
  await page.click('#blocks .tbl td >> nth=0');
  await page.click('.tbt [data-t=chart]');
  await page.locator('#pop button').first().click();
  await expect(page.locator('#blocks .chart')).toContainText('Zoo');
  await page.click('#blocks .tbl td >> nth=0');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('Aquarium');
  await expect(page.locator('#blocks .chart')).toContainText('Aquarium');
  await page.click('.tbt [data-t=more]');
  await page.locator('#pop').getByText('Delete table').click();
  await expect(page.locator('#blocks .tbl')).toHaveCount(0);
  await expect(page.locator('#blocks .chart')).toContainText('Aquarium');
});

test('a note becomes a template and comes back the same', async ({ page }) => {
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Save as template');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.fill('#tn', 'My week');
  await page.click('#tok');
  await page.click('#toast button');
  await expect(page.locator('.tg-dhd')).toContainText('My week');
  await page.click('#tguse');
  await expect(page.locator('#blocks .tbl')).toContainText('apple');
});

test('a table lines up with the text, also with checkboxes, and pasted cells become one', async ({ page }) => {
  await page.keyboard.press('Alt+n');
  await page.keyboard.type('Paste');
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    const d = new DataTransfer();
    d.setData('text/plain', 'Task\tDone\nOne\tyes\nTwo\tno');
    document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#blocks table')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks .tbl tbody tr')).toHaveCount(2);
  await page.setInputFiles('#mdIn', { name: 'Ticks.md', mimeType: 'text/markdown', buffer: Buffer.from('# Ticks\n\n| Task | Done |\n| --- | --- |\n| One | ✓ |\n| Two |  |\n') });
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Ticks');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks .blk').first()).toContainText('Ticks');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const w = await page.evaluate(() => { const t = document.querySelector('#blocks .tbl table').getBoundingClientRect(), b = document.querySelector('#blocks').getBoundingClientRect(); return [b.left - t.left, t.right - b.right].map(Math.round); });
  expect(w).toEqual([12, 12]);
});

test('the PDF writes every language, arrows and emoji', async ({ page }) => {
  await page.setInputFiles('#mdIn', { name: 'L.md', mimeType: 'text/markdown', buffer: Buffer.from('# Idiomas → 日本語\n\nСегодня 今日は مرحبا 🎉 “œuvre”\n') });
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Idiomas');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+p')]);
  const pdf = (await readFile(await file.path())).toString('latin1');
  expect(pdf).toContain('/SMask');
  expect(pdf).toContain('/Title <FEFF');
  expect(pdf).not.toMatch(/\(\?+\) Tj/);
});

test('the names in the first column are not broken word by word', async ({ page }) => {
  await page.setInputFiles('#mdIn', { name: 'Books.md', mimeType: 'text/markdown', buffer: Buffer.from('# Books\n\n| Book | Author | State | Pages |\n| --- | --- | --- | --- |\n| Cien años de soledad | Gabriel García Márquez | Read | 471 |\n| Sapiens | Yuval Noah Harari | Later | 496 |\n') });
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Books');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks .blk').first()).toContainText('Books');
  for (const [width, lines] of [[1280, 1], [360, 2]]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(300);
    const rows = await page.locator('#blocks tbody td').first().evaluate((td) => { const r = document.createRange(); r.selectNodeContents(td); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; });
    expect(rows, `${width} px`).toBeLessThanOrEqual(lines);
  }
});
