// The AI panel of the desktop app, with a stand-in for the engine: what it offers, what it sends and where it opens.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const APP = pathToFileURL(resolve('desktop-ui/index.html')).href;
const engine = () => {
  const L = {}, kv = {};
  window.__emit = (e, p) => (L[e] || []).forEach((f) => f({ payload: p }));
  const H = {
    app_info: () => ({ version: 'test', mdRoot: null, dataDir: 'C:\\Kerno' }),
    ai_status: () => ({ ram_gb: 16, gpu: null, cores: 8, models: [{ id: 'avanzado', name: 'Qwen3 4B Instruct', bytes: 2270000000, min_ram_gb: 8, installed: true, recommended: true }], running: 'avanzado', downloading: null, engine: true }),
    ai_chat: (a) => new Promise((ok, no) => { window.__ai = { ...a, ok, no, tok: (t) => window.__emit('ai-token', { req: a.req, t }) }; }),
    kv_load: ({ key }) => ({ value: kv[key] ?? null, from: null, when: null, damaged: null }),
    kv_set: ({ key, value }) => { kv[key] = value; },
    assets_load: () => ({ json: '{}', damaged: 0 }), backup_list: () => [], ai_pending: () => null,
    sync_status: () => ({ id: 'a', name: 'PC', enabled: false, peers: [] }), voice_status: () => ({ engine: true, model: false, bytes: 59700000 }),
  };
  window.__TAURI_INTERNALS__ = {};
  window.__TAURI__ = { core: { invoke: async (c, a) => (H[c] ? H[c](a || {}) : null) }, event: { listen: async (e, f) => { (L[e] ||= []).push(f); return () => {}; } }, window: { getCurrentWindow: () => ({ isFullscreen: async () => false, setFullscreen: async () => {} }) } };
};

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
});
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('the panel opens inside the window, also at the end of a long note', async ({ page }) => {
  await page.keyboard.type('Long note');
  for (let i = 0; i < 45; i++) { await page.keyboard.press('Enter'); await page.keyboard.type('Line ' + i); }
  await page.keyboard.press('Escape');
  for (const size of [{ width: 1280, height: 800 }, { width: 900, height: 600 }, { width: 420, height: 740 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(250);
    await page.click('#aiBtn');
    await page.waitForTimeout(300);
    const box = await page.locator('#kai').boundingBox();
    expect(box.y, `${size.width}: top`).toBeGreaterThanOrEqual(0);
    expect(box.x, `${size.width}: left`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${size.width}: bottom`).toBeLessThanOrEqual(size.height);
    expect(box.x + box.width, `${size.width}: right`).toBeLessThanOrEqual(size.width);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
});

test('arrows change the function and what it offers, and typing looks everywhere', async ({ page }) => {
  await page.keyboard.type('Launch');
  await page.keyboard.press('Enter');
  await page.keyboard.type('The beta opens in February for one hundred people.');
  await page.keyboard.press('Escape');
  const tab = () => page.evaluate(() => document.querySelector('.kai-tab[aria-selected=true]')?.dataset.tab);
  await page.click('#aiBtn');
  await expect(page.locator('#kaiq')).toBeFocused();
  await expect(page.locator('.kai-tab')).toHaveCount(5);
  expect(await tab()).toBe('sum');
  await page.keyboard.press('ArrowRight');
  expect(await tab()).toBe('struct');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await tab()).toBe('write');
  await expect(page.locator('#kaiq')).toBeFocused();
  await page.keyboard.type('card');
  await expect(page.locator('.kai-it.on')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#kai')).toHaveCount(0);
});

test('a summary goes to the top of the note only when it is accepted', async ({ page }) => {
  await page.keyboard.type('Launch');
  await page.keyboard.press('Enter');
  await page.keyboard.type('The beta opens in February for one hundred people. It is only for Windows and needs no account.');
  await page.keyboard.press('Escape');
  await page.click('#aiBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('.kai-think')).toBeVisible();
  await page.waitForFunction(() => window.__ai);
  await page.evaluate(() => window.__ai.ok('{"sintesis":"The beta opens to one hundred people.","puntos":["Windows only","No account"]}'));
  await expect(page.locator('#kaiacts .btn.pri')).toBeVisible();
  await expect(page.locator('#blocks')).not.toContainText('No account.');
  const before = await page.locator('#blocks > .blk').count();
  await page.click('#kaiacts .btn.pri');
  await expect.poll(() => page.locator('#blocks > .blk').count()).toBeGreaterThan(before);
  await expect(page.locator('#blocks')).toContainText('The beta opens to one hundred people.');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#blocks')).not.toContainText('The beta opens to one hundred people.');
});
