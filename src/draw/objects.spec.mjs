// Texts, shapes, pictures, sticky notes and tape inside drawings and notebooks: pick, move and resize them.
import { test, expect } from '@playwright/test';
import { start, engine, closeWindows } from './helper.mjs';

test.skip(({ browserName }) => browserName !== 'chromium' && engine !== 'chromium', 'one engine is enough');
test.use({ viewport: { width: 1280, height: 800 } });
test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const draw = (page) => page.evaluate(() => { __kerno.openNote(__kerno.mkNote(['Drawings', '']).id); return __kerno.draw.open({ after: __kerno.S().notes[__kerno.cur()].blocks[1].id }); });
const book = async (page) => { await page.evaluate(() => { const n = __kerno.mkNote(['Biology', ...[1, 2].map(() => ({ text: '', pg: { p: 'lines' } }))]); n.nb = { c: 'green', p: 'lines', f: 'v' }; __kerno.openNote(n.id); }); await expect(page.locator('#dw')).toBeVisible(); };
const L = (page) => page.evaluate(() => __kerno.draw.now.L.map((s) => ({ ...s, d: s.d?.slice(0, 15) })));
const tool = (page, t) => page.click(`#dw [data-t="${t}"]`);
const drag = async (page, a, b, c, d) => { await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move((a + c) / 2, (b + d) / 2, { steps: 4 }); await page.mouse.move(c, d, { steps: 4 }); await page.mouse.up(); };
const box = async (page) => { await expect(page.locator('.dw-f')).toBeVisible(); return page.locator('.dw-f').boundingBox(); };

for (const [name, open] of [['a drawing', draw], ['a notebook', book]]) test(`a text in ${name} is picked, moved, made bigger and written again`, async ({ page }) => {
  await start(page);
  await open(page);
  await tool(page, 'x');
  await page.mouse.click(500, 250);
  await page.keyboard.type('Mitosis');
  const w = await page.evaluate(() => { const t = document.querySelector('.nb-x'); return parseFloat(getComputedStyle(t).fontSize); });
  await page.mouse.click(800, 600);
  let [s] = await L(page);
  expect(await page.evaluate(() => __kerno.draw.now.z)).toBeCloseTo(w / s.w, 1); // the same size while writing and after
  await expect(page.locator('.dw-f')).toHaveClass(/k6/); // it stays picked
  let q = await box(page);
  await drag(page, q.x + q.width / 2, q.y + q.height / 2, q.x + q.width / 2 + 90, q.y + q.height / 2 + 60);
  const m = (await L(page))[0], z = await page.evaluate(() => __kerno.draw.now.z);
  expect(m.p[0] - s.p[0]).toBeCloseTo(90 / z, 0);
  expect(m.p[1] - s.p[1]).toBeCloseTo(60 / z, 0);
  expect(m.w).toBe(s.w);
  q = await box(page);
  await drag(page, q.x + q.width - 1, q.y + q.height - 1, q.x + q.width * 2, q.y + q.height * 2);
  const big = (await L(page))[0];
  expect(big.w).toBeGreaterThan(s.w * 1.7);
  expect(big.p[0]).toBeCloseTo(m.p[0], 0);
  await page.click('[data-ob=b]');
  await page.click('[data-ob=al]');
  await page.click('[data-ob=f]');
  await page.click('[data-ob=bg]');
  await page.click('[data-ob="bg:green"]');
  await expect.poll(async () => (await L(page))[0]).toMatchObject({ b: 1, al: 'c', f: 'h', bg: 'green' });
  // touching it again writes in it; the side decides where its lines break
  q = await box(page);
  await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2);
  await page.keyboard.type(' y meiosis');
  await page.keyboard.press('Escape');
  expect((await L(page))[0].s).toBe('Mitosis y meiosis');
  q = await box(page);
  await drag(page, q.x + q.width, q.y + q.height / 2, q.x + q.width * 0.6, q.y + q.height / 2);
  expect((await L(page))[0].fw).toBe(1);
  expect((await box(page)).height).toBeGreaterThan(q.height * 1.6);
  for (let i = 0; i < 8; i++) await page.keyboard.press('Control+z');
  expect((await L(page))[0]).toEqual(s);
});

test('shapes: drag to make them, move their sides and ends, fill them', async ({ page }) => {
  await start(page);
  await draw(page);
  await tool(page, 'o');
  await page.click('[data-ok=r]');
  await drag(page, 300, 200, 460, 300);
  expect((await L(page))[0]).toMatchObject({ t: 'o', k: 'r' });
  await page.click('[data-ob=fl]');
  let q = await box(page);
  await drag(page, q.x + q.width + 2, q.y + q.height / 2, q.x + q.width + 82, q.y + q.height / 2);
  const s = (await L(page))[0];
  expect(s.fl).toBe(1);
  expect(s.p[3] - s.p[0]).toBeCloseTo(240, -1);
  await tool(page, 'o');
  await page.click('[data-ok=a]');
  await drag(page, 600, 300, 760, 220);
  await expect(page.locator('.dw-f')).toHaveClass(/k2/);
  q = await page.locator('.dw-f [data-h=b]').boundingBox();
  await drag(page, q.x + 7, q.y + 7, 800, 400);
  const a = (await L(page))[1];
  expect([a.p[3] - a.p[0], a.p[4] - a.p[1]].map((v) => Math.round(v / 10))).toEqual([20, 10]);
  await page.click('#dw [data-c=red]');
  expect((await L(page)).map((x) => x.c)).toEqual(['', 'red']); // only what is picked
  // the inside of an empty shape does not get in the way; its line does
  await page.click('#dw [data-ob=tip]');
  expect((await L(page))[1].k).toBe('l');
});

test('a picture is pasted, resized with its proportion and saved in the note', async ({ page }) => {
  await start(page);
  await draw(page);
  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 300; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 300, 150);
    const f = new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'a.png', { type: 'image/png' }), t = new DataTransfer(); t.items.add(f);
    dispatchEvent(new ClipboardEvent('paste', { clipboardData: t, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('.dw-f')).toBeVisible();
  let q = await box(page);
  await drag(page, q.x + q.width, q.y + q.height, q.x + q.width / 2, q.y + q.height / 2);
  const s = (await L(page))[0];
  expect(s.t).toBe('i');
  expect((s.p[3] - s.p[0]) / (s.p[4] - s.p[1])).toBeCloseTo(2, 1);
  // the pen goes over it, and the rubber does not take it away
  await tool(page, 'p');
  q = { x: (s.p[0] + s.p[3]) / 2, y: (s.p[1] + s.p[4]) / 2 };
  await page.evaluate(([x, y]) => { const D = __kerno.draw.now; return [(x - D.x) * D.z, (y - D.y) * D.z]; }, [q.x, q.y]).then(([x, y]) => drag(page, x - 30, y, x + 30, y));
  expect((await L(page)).map((x) => x.t)).toEqual(['i', 'p']);
  await page.click('[data-dw=ok]');
  await expect(page.locator('#blocks svg.ik image')).toHaveCount(1);
});

test('sticky notes grow with their text, and the rubber removes whole objects', async ({ page }) => {
  await start(page);
  await draw(page);
  await tool(page, '+');
  await page.click('[data-oa=note]');
  await page.keyboard.type('one two three four five six seven eight nine ten '.repeat(4));
  await page.keyboard.press('Escape');
  const q = await box(page), s = (await L(page))[0];
  expect(s.t).toBe('n');
  expect(q.height).toBeGreaterThan(q.width * 1.2);
  await page.keyboard.press('Escape');
  await tool(page, 'e');
  await drag(page, q.x + 20, q.y + 20, q.x + 60, q.y + 60);
  expect(await L(page)).toEqual([]);
  await page.keyboard.press('Control+z');
  expect(await L(page)).toEqual([s]);
});

test('tape hides what is under it until you touch it', async ({ page }) => {
  await start(page);
  await book(page);
  await tool(page, '+');
  await page.click('[data-oa=tape]');
  await drag(page, 500, 300, 640, 330);
  await drag(page, 500, 380, 640, 410);
  expect((await L(page)).map((s) => s.t)).toEqual(['c', 'c']);
  const pix = (x, y) => page.evaluate(([x, y]) => { const c = document.querySelector('.dw-c'), r = c.width / innerWidth; return [...c.getContext('2d').getImageData(x * r, y * r, 1, 1).data].slice(0, 3).join(); }, [x, y]);
  const shut = await pix(570, 316);
  await page.mouse.click(570, 315); // with the tape in hand
  await expect.poll(() => pix(570, 316)).not.toBe(shut);
  await page.click('[data-dw=read]');
  await page.mouse.click(570, 315); // and reading
  await expect.poll(() => pix(570, 316)).toBe(shut);
  await page.click('[data-dw=peel]');
  await expect(page.locator('.tp-b')).toHaveText('Cover all');
  expect(await L(page)).toHaveLength(2);
});

test('copying takes objects to another page', async ({ page }) => {
  await start(page);
  await book(page);
  await tool(page, 'o');
  await page.click('[data-ok=e]');
  await drag(page, 500, 300, 640, 400);
  await page.click('[data-dw=copy]');
  await page.keyboard.press('Escape');
  await page.keyboard.press('PageDown');
  await expect.poll(() => page.evaluate(() => __kerno.draw.now.i)).toBe(1);
  await page.waitForTimeout(400);
  await tool(page, '+');
  await page.click('[data-oa=paste]');
  expect((await L(page)).map((s) => s.k)).toEqual(['e']);
  await page.click('[data-dw=undo]');
  expect(await L(page)).toEqual([]);
});
