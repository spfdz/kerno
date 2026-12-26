// Studying with notebooks and drawings: tape in the review, the recorded class, the notes next to a notebook, and the board
// without limits.
import { test, expect } from '@playwright/test';
import { start, closeWindows } from './helper.mjs';

test.use({ viewport: { width: 1280, height: 800 } });
test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });
const drag = async (page, a, b, c, d) => { await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move((a + c) / 2, (b + d) / 2 + 6, { steps: 4 }); await page.mouse.move(c, d, { steps: 4 }); await page.mouse.up(); };
const book = async (page, pages = 2) => { await page.evaluate((k) => { const n = __kerno.mkNote(['Biology', ...Array.from({ length: k }, () => ({ text: '', pg: { p: 'lines' } }))]); n.nb = { c: 'green', p: 'lines', f: 'v' }; __kerno.openNote(n.id); }, pages); await expect(page.locator('#dw')).toBeVisible(); };
test('tape can go to the review: the page with it covered, and then without it', async ({ page }) => {
  await start(page);
  await book(page);
  await page.click('#dw [data-t=x]');
  await page.mouse.click(520, 300);
  await page.keyboard.type('Mitosis has four phases');
  await page.keyboard.press('Escape');
  await page.click('#dw [data-t="+"]');
  await page.click('[data-oa=tape]');
  await drag(page, 520, 290, 700, 320);
  expect(await page.evaluate(() => __kerno.cards().length)).toBe(0); // nothing is added by itself
  await page.locator('#toast button').click();
  await page.click('[data-dw=ok]');
  await expect.poll(() => page.evaluate(() => __kerno.cards().map((c) => c.kind))).toEqual(['tape']);
  await page.evaluate(() => { __kerno.openNote(__kerno.mkNote(['x']).id); });
  await page.keyboard.press('Alt+r');
  await page.click('#rv [data-a=start], #rv [data-deck]');
  await expect(page.locator('.tpc canvas')).toBeVisible();
  const pic = () => page.evaluate(() => document.querySelector('.tpc canvas').toDataURL().length), shut = await pic();
  await page.click('#rv [data-a=show]');
  await expect(page.locator('.tpc canvas')).toHaveAttribute('aria-label', 'What was under it');
  expect(await pic()).not.toBe(shut);
});

test('a recorded class: each stroke keeps its moment and touching it goes there', async ({ page }) => {
  await page.addInitScript(() => { const c = () => { const a = new AudioContext(), o = a.createOscillator(), d = a.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; }; const m = navigator.mediaDevices || {}; m.getUserMedia = async () => c(); if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: m }); });
  await start(page);
  await book(page);
  await page.click('[data-dw=rec]');
  await expect(page.locator('.lc b')).toBeVisible();
  await drag(page, 500, 260, 640, 262);
  await page.waitForTimeout(2600);
  await drag(page, 500, 340, 640, 342);
  await page.click('[data-lc=end]');
  await expect(page.locator('#toast')).toContainText('Class saved');
  const L = await page.evaluate(() => __kerno.draw.now.L.map((s) => s.k));
  expect(L[1] - L[0]).toBeGreaterThan(2);
  await page.locator('#toast button').click();
  await expect.poll(() => page.evaluate(() => __kerno.draw.now.lis?.t > 0.2)).toBe(true);
  await page.click('[data-lc=x]');
  await page.click('[data-dw=ok]');
  const o = await page.evaluate(() => { const S = __kerno.S(), n = Object.values(S.notes).find((x) => x.nb), b = n.blocks.at(-1); return { b: b.text, rc: !!b.rc.t, a: Object.values(S.assets).filter((a) => a.t === 'aud').length, cards: __kerno.cards().length }; });
  expect(o).toMatchObject({ rc: true, a: 1, cards: 0 });
  expect(o.b).toMatch(/^!\[Class · 0:0\d\]\(aud:/);
});

test('the notes next to the notebook: written as always, and the notebook does not take the keys', async ({ page }) => {
  await start(page);
  await book(page);
  await page.click('[data-dw=split]');
  await page.locator('#pop button').first().click();
  await expect(page.locator('body')).toHaveClass(/dws/);
  await page.keyboard.type('p is not the pen here');
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text))).toEqual(['Notes on Biology', 'P is not the pen here']);
  await expect.poll(() => page.evaluate(() => [document.querySelector('#dw').offsetWidth, document.querySelector('#main').getBoundingClientRect().left])).toEqual([640, 640]);
  // a drawing goes to the note as a picture
  await page.click('#dw [data-t=p]');
  await drag(page, 200, 300, 330, 340);
  await page.click('#dw [data-t=s]');
  await drag(page, 180, 280, 180, 281);
  await page.mouse.move(170, 270); await page.mouse.down(); for (const [a, b] of [[350, 270], [350, 360], [170, 360], [170, 275]]) await page.mouse.move(a, b, { steps: 5 }); await page.mouse.up();
  await page.click('[data-dw=clip]');
  await expect(page.locator('#blocks .img img')).toBeVisible();
  await page.click('[data-dw=split]');
  await expect(page.locator('body')).not.toHaveClass(/dws/);
  await page.click('[data-dw=ok]');
  await expect(page.locator('#blocks h1')).toHaveText('Notes on Biology');
});

test('a board without limits: opened with one tap, kept empty or full, and where you left it', async ({ page }) => {
  await start(page);
  await page.evaluate(() => __kerno.openNote(__kerno.mkNote(['Project', '']).id));
  await page.locator('#blocks .blk').nth(1).click();
  await page.keyboard.type('/whiteboard');
  await page.keyboard.press('Enter');
  await expect(page.locator('#dw')).toBeVisible();
  await page.click('#dw [data-dw=ok]');
  await expect(page.locator('.wbd')).toContainText('Tap to start');
  await page.locator('.wbd').click();
  await page.click('#dw [data-t=o]');
  await page.click('[data-ok=e]');
  await drag(page, 400, 300, 560, 420);
  await page.evaluate(() => { const D = __kerno.draw.now; D.z = 0.5; D.x = -300; D.y = -200; });
  await page.keyboard.press('Escape');
  await page.click('#dw [data-dw=ok]');
  await expect(page.locator('.wbd ellipse')).toHaveCount(1);
  await page.locator('.wbd').click();
  expect(await page.evaluate(() => { const D = __kerno.draw.now; return [D.z, Math.round(D.x), Math.round(D.y), D.L.length]; })).toEqual([0.5, -300, -200, 1]);
  await page.click('#dw [data-dw=fit]');
  await expect(page.locator('#dw .zm')).toHaveText('100 %');
  await page.click('#dw [data-dw=ok]');
  await page.locator('.wbd').hover();
  await page.click('[data-bdm]');
  await expect(page.locator('#imt')).toBeVisible(); // its options, without opening it
  await expect(page.locator('#dw')).toBeHidden();
});
