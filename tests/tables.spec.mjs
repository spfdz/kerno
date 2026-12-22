// Tables, charts and personal templates.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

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
  await page.locator('#mdl .btn.pri').click();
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
