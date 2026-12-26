import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const APP = pathToFileURL(resolve('dist/index.html')).href;

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.errors = errors;
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('#onb')).toBeHidden();
  await expect(page.locator('textarea.ed')).toBeFocused();
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

test('opens on a blank note and saves what you type', async ({ page }) => {
  await page.keyboard.type('Hello Kerno');
  await page.keyboard.press('Enter');
  await page.keyboard.type('First line');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Hello Kerno');
  await expect(page.locator('#pal')).toContainText('Hello Kerno');
});

test('slash menu turns a line into a heading', async ({ page }) => {
  await page.keyboard.type('Title');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/heading 1');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Section');
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks .t-h1')).toContainText('Section');
});

test('sidebar opens with Ctrl+. and review mode shows cards', async ({ page }) => {
  await page.keyboard.press('Control+Period');
  await expect(page.locator('body')).toHaveClass(/sb-open/);
  await page.click('#sb [data-nav=queue]');
  await expect(page.locator('#rv')).toBeVisible();
});

test('Escape leaves the review and keeps the side bar where it is', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 860 });
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) await page.keyboard.press('Control+Period');
  await page.click('#sb [data-nav=queue]');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await expect(page.locator('body')).toHaveClass(/sb-open/);
});

test('a note with only a title says what to do next', async ({ page }) => {
  await page.keyboard.type('Casa');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  const said = () => page.locator('#blocks .blk').nth(1).locator('.c').evaluate((c) => getComputedStyle(c, '::before').content);
  expect(await said()).toMatch(/Start writing|Empieza a escribir/);
});
