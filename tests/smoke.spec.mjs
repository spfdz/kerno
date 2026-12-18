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
  await page.click('#mR');
  await expect(page.locator('#rv')).toBeVisible();
});
