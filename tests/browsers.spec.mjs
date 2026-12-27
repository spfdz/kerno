// The web version in every browser: GitHub runs this one also with Firefox and with the engine of Safari.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const APP = pathToFileURL(resolve('dist/index.html')).href;
const open = async (page) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
};
const type = async (page, lines) => { for (const [i, l] of lines.entries()) { if (i) await page.keyboard.press('Enter'); await page.keyboard.type(l, { delay: 5 }); } };
const inside = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); });

test('on a computer: write, find, plan, review and keep', async ({ page }) => {
  await open(page);
  await type(page, ['Trip to Lisbon', '[] Book the hotel tomorrow at 10:00', 'Capital of Portugal :: Lisbon']);
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks')).toContainText('Tomorrow');
  await page.keyboard.press('Control+KeyK');
  await page.keyboard.type('hotel');
  await expect(page.locator('#pal')).toContainText('Trip to Lisbon');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+Period');
  await page.click('#sb [data-nav=today]');
  await expect(page.locator('#vw')).toContainText('Book the hotel');
  await page.click('#sb [data-nav=queue]');
  await expect(page.locator('#rv')).toBeVisible();
  expect(await inside(page)).toBe(true);
  await page.waitForTimeout(900);
  await page.reload();
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.keyboard.press('Control+KeyK');
  await page.keyboard.type('Lisbon');
  await expect(page.locator('#pal')).toContainText('Trip to Lisbon');
});

test('tables, charts, templates and settings', async ({ page }) => {
  await open(page);
  await type(page, ['Expenses', '/table']);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks table')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Alt+KeyN');
  await type(page, ['Bills', '/bar chart']);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks svg, #mdl svg').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+Comma');
  await expect(page.locator('#setp')).toBeVisible();
  for (const t of ['editor', 'privacidad', 'copias', 'acerca']) { await page.click(`#setp [data-tab=${t}]`); expect(await inside(page)).toBe(true); }
});

test('on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 384, height: 832 });
  await open(page);
  await type(page, ['Shopping', 'Bread']);
  await page.waitForTimeout(400);
  expect(await inside(page)).toBe(true);
  await page.reload();
  await page.waitForTimeout(400);
  expect(await inside(page)).toBe(true);
});

test('in the dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page);
  const [r, g, b] = await page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number));
  expect(Math.max(r, g, b)).toBeLessThan(60);
});
