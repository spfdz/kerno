// The AI panel of the desktop app, with a stand-in for the engine: what it offers, what it sends and where it opens.
import { test, expect } from '@playwright/test';
import { start, note } from './helper.mjs';

test.beforeEach(async ({ page }) => start(page));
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

test('Stop answers at once, before the first word, and errors use plain words', async ({ page }) => {
  await note(page, ['Web', 'The web is due on January 12 and the cover is missing.']);
  await page.evaluate(() => { const T = window.__TAURI__.core, I = T.invoke; window.__stops = 0; T.invoke = async (c, a) => { if (c === 'ai_stop') { window.__stops++; window.__ai.ok(''); return; } return I(c, a); }; });
  await page.keyboard.press('Control+j');
  await page.click('#kai [data-tab=ask]');
  await page.keyboard.type('When is the web due?');
  await page.keyboard.press('Enter');
  // it says what it is doing from the first moment
  await expect(page.locator('#kaistop')).toBeVisible();
  await expect(page.locator('#kaist')).not.toBeEmpty();
  await page.click('#kaistop');
  await expect(page.locator('#kaiout')).toContainText(/Stopped|Detenido/);
  expect(await page.evaluate(() => window.__stops)).toBe(1);
  await page.click('#kai [data-do=retry]');
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__ai.ok('{"palabras":["web"]}'));
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__ai.no('La IA no responde.\n\nDetalle: connection refused (os error 111)'));
  await expect(page.locator('#kaiout .kai-err')).toContainText(/The AI is not responding|La IA no responde/);
  await expect(page.locator('#kaiout details')).not.toHaveAttribute('open', '');
});

test('a download is always in sight and explains what it is waiting for', async ({ page }) => {
  const emit = (o) => page.evaluate((o) => window.__emit('ai-progress', { id: 'avanzado', done: 5e8, total: 2.27e9, ...o }), o);
  await emit({});
  await expect(page.locator('#dkpill')).toContainText('22 %');
  await emit({ waiting: true });
  await expect(page.locator('#dkpill')).toContainText(/Trying again|Reintentando/);
  await emit({ checking: true });
  await expect(page.locator('#dkpill')).toContainText(/Checking|Comprobando/);
  await emit({ finished: true });
  await expect(page.locator('#dkpill')).toBeHidden();
});
