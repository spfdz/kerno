// The text in photos: found when searching, put in the note, known by KernoAI, kept with the photo. One test uses the real reader.
import { test, expect } from '@playwright/test';
import { start, note, lines, engine, serve } from './helper.mjs';

const TICKET = [['CORNER SHOP'], ['Date: 14/11/2024 18:42'], ['Whole milk', '1.15'], ['Bread', '1.89'], ['Shampoo', '4.99'], ['TOTAL', '8.03'], ['Next visit: 3 January 2031']];
/* a stand-in for the reader: gives those lines and counts how many times it is asked */
const stub = (page, rows = TICKET) => page.evaluate((R) => { window.__n = 0; window.__ocr = async () => { __n++; return R.map((r, i) => ({ t: r.join('  '), s: 99, b: r.map((_, k) => [100 + k * 500, 50 + i * 120, 300, 80]) })); }; }, rows);
/* the letter always comes with Kerno, so the photo is the same on every computer */
const pic = (page, w = 400, h = 300, text = '', font = '34px "Inter Variable", sans-serif') => page.evaluate(async ([w, h, text, font]) => { await document.fonts.load(font); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = font; text.split('\n').forEach((t, i) => g.fillText(t, 40, 70 + i * 60)); return { d: c.toDataURL('image/jpeg', 0.9), w, h }; }, [w, h, text, font]);
const open = async (page) => { await page.locator('#blocks .im').first().click(); await page.click('#imt [data-im=ocr]'); await expect(page.locator('.oc-t')).toBeVisible(); };

test.describe('with a stand-in', () => {
  test.beforeEach(async ({ page }) => { page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); await start(page); await stub(page); });
  test.afterEach(({ page }) => { expect(page.errors).toEqual([]); });

  test('a receipt goes to the note as a table, with the total below, and can be undone', async ({ page }) => {
    await note(page, ['Shopping', '![](img:p1)', 'After'], { p1: await pic(page) });
    await open(page);
    await expect(page.locator('.oc-t p')).toHaveCount(7);
    await page.click('[data-oc=put]');
    const L = await lines(page);
    expect(L.slice(2, -1)).toEqual(['CORNER SHOP', 'Date: 14/11/2024 18:42', '| Item | Amount |\n| --- | --- |\n| Whole milk | 1.15 |\n| Bread | 1.89 |\n| Shampoo | 4.99 |', 'TOTAL · 8.03', 'Next visit: 3 January 2031']);
    expect(L.at(-1)).toBe('After');
    // the day of the purchase is not something to do; the next visit is
    await expect(page.locator('#blocks .kc-d')).toHaveCount(1);
    await expect(page.locator('#mdl')).toBeHidden();
    await page.keyboard.press('Control+z');
    await expect.poll(() => lines(page)).toEqual(['Shopping', '![](img:p1)', 'After']);
  });

  test('searching finds it, says that it is in a photo and shows where', async ({ page }) => {
    await note(page, ['Shopping', '![](img:p1)'], { p1: await pic(page) });
    await expect.poll(() => page.evaluate(() => __kerno.S().assets.p1.tx?.L.length), { timeout: 15000 }).toBe(7);
    await note(page, ['Another', 'text']);
    await page.keyboard.press('Control+k');
    await page.keyboard.type('shampoo');
    const r = page.locator('#pal [role=option], #pal .pi').filter({ hasText: 'In a photo' }).first();
    await expect(r).toContainText('Shampoo');
    await r.click();
    await expect(page.locator('.oc-m')).toHaveCount(2);
    expect(await page.evaluate(() => __n)).toBe(1);
  });

  test('KernoAI knows what the photo says', async ({ page }) => {
    await note(page, ['Shopping', '![](img:p1)'], { p1: await pic(page) });
    await expect.poll(() => page.evaluate(() => __kerno.S().assets.p1.tx?.L.length), { timeout: 15000 }).toBe(7);
    await page.keyboard.press('Control+k');
    await page.keyboard.type('How much was the shampoo?');
    await page.locator('#pal').getByText('Ask your notes').first().click();
    await page.waitForFunction(() => window.__ai);
    await page.evaluate(() => window.__ai.ok('{"palabras":["soap"]}'));
    await expect.poll(() => page.evaluate(() => JSON.stringify(window.__ai?.messages || ''))).toContain('Shampoo');
  });

  test('in a protected note, what the photo says is closed with it', async ({ page }) => {
    await page.evaluate(() => { const T = window.__TAURI__.core, I = T.invoke; window.__disk = {}; T.invoke = async (c, a = {}) => { if (c === 'kv_set') __disk[a.key] = a.value; if (c === 'asset_set') __disk['asset-' + a.id] = a.value; if (c === 'asset_del') delete __disk['asset-' + a.id]; return I(c, a); }; });
    await note(page, ['Shopping', '![](img:p1)'], { p1: await pic(page) });
    await expect.poll(() => page.evaluate(() => __kerno.S().assets.p1.tx?.L.length), { timeout: 15000 }).toBe(7);
    await page.evaluate(() => __kerno.lk.protect(__kerno.cur()));
    await page.fill('#p1', 'sun and moon'); await page.fill('#p2', 'sun and moon');
    await page.click('#mdl .btn.pri');
    await expect(page.locator('button.lkp')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(300);
    await page.evaluate(() => __kerno.lk.lock());
    await page.waitForTimeout(300);
    const all = await page.evaluate(async () => { __kerno.save(); await __kerno.persist(); return JSON.stringify([__kerno.S(), __disk]) + document.body.innerHTML; });
    expect(all).not.toContain('Shampoo');
    // opened again, it is still there and is not read again
    await page.fill('.lkc input', 'sun and moon'); await page.click('.lkc .btn.pri');
    await expect(page.locator('#blocks .im img')).toBeVisible();
    await page.locator('#blocks .im').first().click();
    await page.click('#imt [data-im=ocr]');
    await expect(page.locator('.oc-t')).toContainText('Shampoo');
    expect(await page.evaluate(() => __n)).toBe(1);
  });

  test('it can be turned off, and a photo without text says so', async ({ page }) => {
    await page.evaluate(() => { __kerno.S().settings.ocr = false; });
    await note(page, ['One', '![](img:p1)'], { p1: await pic(page) });
    await page.waitForTimeout(3500);
    expect(await page.evaluate(() => __n)).toBe(0);
    await stub(page, []);
    await page.locator('#blocks .im').first().click();
    await page.click('#imt [data-im=ocr]');
    await expect(page.locator('.oc-0')).toHaveText('I see no text in this photo.');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+,');
    await page.locator('#setp [data-tab=ia]').click();
    await expect(page.locator('input[data-key=ocr]')).not.toBeChecked();
  });
});

test('the real reader, inside the browser and with no internet', async ({ page }) => {
  test.setTimeout(120000);
  const app = await serve();
  const out = [];
  page.on('request', (q) => { if (/^https?:/.test(q.url()) && !q.url().startsWith('http://127.0.0.1:')) out.push(q.url()); });
  await page.addInitScript(engine);
  await page.goto(app.url);
  await page.waitForFunction(() => window.__kerno?.S());
  await page.evaluate(() => document.querySelector('#onb')?.setAttribute('hidden', ''));
  await note(page, ['Menu', '![](img:p1)'], { p1: await pic(page, 700, 330, 'Menú del día 12,50 €\nSopa de pescado\nTarta de limón\nReserva: 612 345 678') });
  await expect.poll(() => page.evaluate(() => __kerno.S().assets.p1.tx?.L.map((l) => l[0])), { timeout: 90000 }).toEqual(['Menú del día 12,50 €', 'Sopa de pescado', 'Tarta de limón', 'Reserva: 612 345 678']);
  expect(out).toEqual([]);
  app.close();
});
