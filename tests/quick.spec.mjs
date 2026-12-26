// Jotting something down from any program: the settings, the small window and the note it makes.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { start, closeWindows } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });
const spy = (page) => page.evaluate(() => { const was = window.__TAURI__.core.invoke; window.__calls = []; window.__TAURI__.core.invoke = async (c, a) => { if (/^(quick|background)/.test(c)) { window.__calls.push([c, a]); if (window.__taken && a.on) throw 'taken'; return null; } return was(c, a); }; });
const titles = (page) => page.evaluate(() => Object.values(__kerno.S().notes).map((n) => n.blocks.map((b) => b.text)));

test('it is off until it is turned on, and says so if the shortcut is taken', async ({ page }) => {
  await start(page);
  await spy(page);
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.__calls)).toEqual([]);
  await page.keyboard.press('Control+,');
  await page.click('.setn [data-tab=rapida]');
  await page.evaluate(() => { window.__taken = 1; });
  await page.locator('label.sw:has([data-qk=on])').click();
  await expect(page.locator('#toast')).toContainText('Another program already uses');
  await expect(page.locator('[data-qk=on]')).not.toBeChecked();
  await page.evaluate(() => { window.__taken = 0; });
  await page.locator('label.sw:has([data-qk=on])').click();
  await expect(page.locator('[data-qk=k]')).toBeVisible();
  await page.selectOption('[data-qk=k]', 'Alt+Shift+K');
  await expect.poll(() => page.evaluate(() => { const [q, b] = window.__calls.slice(-2).map((x) => x[1]); return [q.on, q.keys, b.on, b.jot, b.startup]; })).toEqual([true, 'Alt+Shift+K', true, true, false]);
  await page.locator('label.sw:has([data-qk=on])').click();
  await expect.poll(() => page.evaluate(() => window.__calls.at(-1)[1].on)).toBe(false);
});

test('what is sent becomes a new note, with a short title', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { __emit('kerno-quick', 'Call the plumber'); __emit('kerno-quick', 'Ideas for the trip\n- Porto\n- Braga'); __emit('kerno-quick', 'This is a long thought that somebody writes in one go without thinking about a title at all, and it has to be readable in the list'); __emit('kerno-quick', '  \n '); });
  const L = await titles(page);
  expect(L).toContainEqual(['Call the plumber', '']);
  expect(L).toContainEqual(['Ideas for the trip', '- Porto', '- Braga']);
  const long = L.find((t) => t[0].startsWith('This is a long thought'));
  expect(long[0].length).toBeLessThan(56);
  expect(long[1]).toContain('readable in the list');
});

test('the small window saves with Enter and closes with Escape', async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(() => { window.__calls = []; window.__TAURI__ = { core: { invoke: async (c, a) => { window.__calls.push([c, a]); } }, event: { listen: async () => {} } }; });
  await page.goto(pathToFileURL(resolve('desktop-ui/quick.html')).href + '?l=en&d=1');
  await expect(page.locator('#b')).toBeDisabled();
  await page.keyboard.type('First');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('Second');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__calls.map((c) => c[0]))).toEqual(['quick_send', 'quick_hide']);
  expect(await page.evaluate(() => window.__calls[0][1].text)).toBe('First\nSecond');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.__calls.at(-1)[0])).toBe('quick_hide');
});
