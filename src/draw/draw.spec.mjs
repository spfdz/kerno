// Drawing by hand: strokes, shapes that straighten, the eraser, moving a piece, editing it later, on top of a photo, and what goes out of Kerno.
import { test, expect } from '@playwright/test';
import { start, note, lines, newWindow, closeWindows } from './helper.mjs';

test.beforeEach(async ({ page }) => { page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); await start(page); });
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); await closeWindows(); });

const pull = async (page, L, hold = 0) => { await page.mouse.move(...L[0]); await page.mouse.down(); for (const p of L.slice(1)) await page.mouse.move(...p); if (hold) await page.waitForTimeout(hold); await page.mouse.up(); };
const line = (x0, y0, x1, y1, n = 20, j = 1.2) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + j * Math.sin(i * 1.9), y0 + ((y1 - y0) * i) / n + j * Math.cos(i * 1.3)]);
const ring = (x, y, r) => Array.from({ length: 41 }, (_, i) => [x + r * Math.cos((i / 40) * 6.35) + 1.5 * Math.sin(i), y + r * Math.sin((i / 40) * 6.35)]);
const now = (page) => page.evaluate(() => { const d = __kerno.draw.now; return d && { n: d.L.length, sel: d.sel.size, s: d.L.map((s) => ({ t: s.t, c: s.c, w: s.w, p: s.p.length / 3 })) }; });
const box = (page, i) => page.evaluate((i) => { const p = __kerno.draw.now.L.at(i).p, X = p.filter((_, k) => k % 3 === 0), Y = p.filter((_, k) => k % 3 === 1); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)].map(Math.round); }, i);
const open = async (page) => { await note(page, ['Trip', 'Before', '', 'After']); await page.locator('#blocks > .blk').nth(2).click(); await page.keyboard.type('/draw'); await page.keyboard.press('Enter'); await expect(page.locator('#dw')).toBeVisible(); await page.waitForTimeout(350); };
const ink = (page) => page.evaluate(() => { const S = __kerno.S(), t = S.notes[__kerno.cur()].blocks.map((b) => b.text).find((x) => x.startsWith('![')), a = t && S.assets[t.match(/img:(\w+)/)[1]]; return a && { t, w: a.w, h: a.h, jpg: a.d.startsWith('data:image/jpeg'), n: a.ink?.s.length, bg: a.ink?.bg }; });

test('a drawing goes into its line, keeps its strokes and can be changed later', async ({ page }) => {
  await open(page);
  await pull(page, line(300, 200, 500, 260));
  await page.click('[data-c=red]');
  await page.click('[data-t=m]');
  await pull(page, line(300, 300, 520, 300));
  expect((await now(page)).s.map((s) => [s.t, s.c])).toEqual([['p', ''], ['m', 'yellow']]);
  await page.keyboard.press('Control+z');
  expect((await now(page)).n).toBe(1);
  await page.keyboard.press('Control+Shift+z');
  expect((await now(page)).n).toBe(2);
  await page.click('[data-dw=ok]');
  await expect(page.locator('#dw')).toBeHidden();
  const L = await lines(page), a = await ink(page);
  expect(L[0]).toBe('Trip'); expect(L[1]).toBe('Before'); expect(L[2]).toMatch(/^!\[\]\(img:\w+\)$/); expect(L[3]).toBe('After');
  expect(a).toMatchObject({ jpg: true, n: 2 });
  expect(a.w).toBeGreaterThan(210); expect(a.w).toBeLessThan(260);
  await expect(page.locator('#blocks .im.dr svg.ik path')).toHaveCount(2);
  // the first click selects it and the second one opens it
  await page.locator('.im.dr').click();
  await expect(page.locator('#imt [data-im=draw]')).toBeVisible();
  await expect(page.locator('#imt [data-im=crop]')).toHaveCount(0);
  await page.locator('.im.dr').click();
  await expect(page.locator('#dw')).toBeVisible();
  expect((await now(page)).n).toBe(2);
  await page.waitForTimeout(350);
  await pull(page, line(300, 420, 420, 430));
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  expect((await ink(page)).n).toBe(3);
  // undo in the note goes back to the drawing before
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await ink(page)).n).toBe(2);
});

test('waiting at the end of a stroke straightens it', async ({ page }) => {
  await open(page);
  await pull(page, line(300, 200, 560, 206, 20, 3), 700);
  let b = await box(page, -1);
  expect(b[3] - b[1]).toBe(0);
  await pull(page, ring(400, 360, 70), 700);
  b = await box(page, -1);
  expect(Math.abs(b[2] - b[0] - (b[3] - b[1]))).toBeLessThan(2);
  await pull(page, [...line(600, 250, 760, 254), ...line(760, 254, 756, 360), ...line(756, 360, 598, 356), ...line(598, 356, 602, 256)], 700);
  b = await box(page, -1);
  const p = await page.evaluate(() => __kerno.draw.now.L.at(-1).p.filter((_, k) => k % 3 < 2));
  for (let i = 0; i < p.length; i += 2) expect([b[0], b[2]].some((x) => Math.abs(x - p[i]) < 1) || [b[1], b[3]].some((y) => Math.abs(y - p[i + 1]) < 1)).toBe(true);
  // without waiting, a stroke stays as it was drawn
  await pull(page, line(300, 500, 560, 506, 20, 3));
  b = await box(page, -1);
  expect(b[3] - b[1]).toBeGreaterThan(3);
});

test('the eraser takes only what it touches, and a piece can be moved, coloured, copied and deleted', async ({ page }) => {
  await open(page);
  await pull(page, line(300, 250, 600, 250));
  await pull(page, ring(400, 420, 40));
  await page.keyboard.press('e');
  await pull(page, line(450, 200, 450, 300, 12, 0));
  expect((await now(page)).n).toBe(3); // the line is now two
  await page.keyboard.press('s');
  await pull(page, ring(400, 420, 70));
  expect((await now(page)).sel).toBe(1);
  const [a] = [await box(page, 0)];
  await pull(page, line(400, 420, 500, 440, 6, 0));
  expect(await page.evaluate(() => { const D = __kerno.draw.now, p = [...D.sel][0].p; return Math.round(Math.min(...p.filter((_, k) => k % 3 === 0))); })).toBeGreaterThan(445);
  expect(await box(page, 0)).toEqual(a);
  await page.click('[data-c=green]');
  expect((await now(page)).s.filter((s) => s.c === 'green')).toHaveLength(1);
  await page.click('[data-dw=dup]');
  expect((await now(page)).n).toBe(4);
  await page.keyboard.press('Delete');
  expect((await now(page)).n).toBe(3);
  await page.click('[data-dw=no]');
  await expect(page.locator('#dw')).toBeHidden();
  expect((await lines(page))[2]).toBe('');
  await page.click('#toast button'); // it can be brought back
  await expect(page.locator('#dw')).toBeVisible();
  expect((await now(page)).n).toBe(3);
  await page.click('[data-dw=ok]');
  await expect.poll(async () => (await ink(page))?.n).toBe(3);
});

test('an empty drawing leaves nothing, and erasing all of one removes it', async ({ page }) => {
  await open(page);
  await page.click('[data-dw=ok]');
  await expect(page.locator('#dw')).toBeHidden();
  expect(await lines(page)).toEqual(['Trip', 'Before', '', 'After']);
  await page.evaluate(() => __kerno.draw.open({ after: __kerno.S().notes[__kerno.cur()].blocks[1].id }));
  await page.waitForTimeout(350);
  await pull(page, line(300, 200, 500, 260));
  await page.click('[data-dw=ok]');
  await expect(page.locator('.im.dr')).toHaveCount(1);
  await page.locator('.im.dr').click(); await page.locator('.im.dr').click();
  await page.click('[data-dw=more]');
  await page.click('[data-dm=all]');
  await page.click('[data-dw=ok]');
  await expect(page.locator('.im.dr')).toHaveCount(0);
  expect((await lines(page)).filter((t) => t.startsWith('!['))).toEqual([]);
});

test('on top of a photo: the photo is kept and the strokes can be changed', async ({ page }) => {
  const d = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#88c'; g.fillRect(0, 0, 900, 600); return c.toDataURL('image/jpeg', 0.9); });
  await note(page, ['Photo', '![](img:ph1)', 'After'], { ph1: { d, w: 900, h: 600 } });
  await page.locator('.im').click();
  await page.click('#imt [data-im=draw]');
  await expect(page.locator('#dw')).toBeVisible();
  await page.waitForTimeout(350);
  await page.click('[data-c=red]');
  await pull(page, line(450, 250, 700, 350));
  await page.click('[data-dw=ok]');
  await expect(page.locator('#dw')).toBeHidden();
  let a = await ink(page);
  expect(a).toMatchObject({ w: 900, h: 600, n: 1, bg: 'ph1' });
  expect(a.t).toContain('o=img:ph1');
  const red = await page.evaluate(async (t) => { const im = new Image(); im.src = __kerno.S().assets[t.match(/img:(\w+)/)[1]].d; await im.decode(); const c = document.createElement('canvas'); c.width = 900; c.height = 600; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, 900, 600).data; let k = 0; for (let i = 0; i < D.length; i += 4) if (D[i] - D[i + 2] > 60) k++; return k; }, a.t);
  expect(red).toBeGreaterThan(300);
  await page.keyboard.press('Escape');
  await page.locator('.im').click();
  await page.click('#imt [data-im=draw]');
  await expect.poll(async () => (await now(page))?.n).toBe(1);
  await page.waitForTimeout(350);
  await page.keyboard.press('Control+z'); // nothing to undo yet: what was there stays
  expect((await now(page)).n).toBe(1);
  await page.click('[data-dw=more]');
  await page.click('[data-dm=all]');
  await page.click('[data-dw=ok]');
  await expect.poll(async () => (await lines(page))[1]).toBe('![](img:ph1)'); // the photo, as it was
});

test('it goes out with the note: PDF, Markdown and the shared file', async ({ page }) => {
  await open(page);
  await pull(page, ring(420, 300, 80));
  await page.click('[data-dw=ok]');
  await expect(page.locator('.im.dr')).toHaveCount(1);
  const r = await page.evaluate(async () => {
    const K = __kerno, n = K.S().notes[K.cur()], t = new TextDecoder('latin1').decode(await (await K.pdf(n)).arrayBuffer()), a = Object.values(K.S().assets).find((x) => x.ink), m = t.match(/\/Subtype \/Image \/Width (\d+) \/Height (\d+)/);
    return { size: [+m[1], +m[2]], real: [a.pw, a.ph], md: K.md.toFile(n) };
  });
  expect(r.size).toEqual(r.real);
  expect(r.md).toMatch(/!\[\]\(adjuntos\/\w+\.jpg\)/);
});

test('with a finger on the phone: draw, pinch to zoom, and the back button keeps it', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 740 }, screen: { width: 384, height: 832 }, isMobile: true, hasTouch: true, locale: 'en-US' }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);
  await page.evaluate(() => { __kerno.openNote(__kerno.mkNote(['Trip', 'Before', 'After']).id); });
  await page.waitForTimeout(300);
  await page.evaluate(() => __kerno.draw.open({ after: __kerno.S().notes[__kerno.cur()].blocks[1].id }));
  await page.waitForTimeout(400);
  const c = await page.context().newCDPSession(page), send = (type, ...P) => c.send('Input.dispatchTouchEvent', { type, touchPoints: P.map(([x, y], id) => ({ x, y, id })) });
  const L = line(80, 200, 300, 260);
  await send('touchStart', L[0]);
  for (const p of L.slice(1)) await send('touchMove', p);
  await send('touchEnd');
  expect((await now(page)).n).toBe(1);
  await send('touchStart', [150, 300]);
  await send('touchStart', [150, 300], [220, 340]);
  for (let i = 1; i < 8; i++) await send('touchMove', [150 - i * 6, 300 - i * 4], [220 + i * 6, 340 + i * 4]);
  await send('touchEnd');
  const d = await page.evaluate(() => [__kerno.draw.now.z, __kerno.draw.now.L.length]);
  expect(d[0]).toBeGreaterThan(1.8);
  expect(d[1]).toBe(1); // the pinch has not drawn
  // every button is on the screen and big enough
  const bad = await page.evaluate(() => [...document.querySelectorAll('#dw button')].filter((b) => b.offsetParent).map((b) => [b.ariaLabel || b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.left < 0 || r.right > innerWidth || r.width < 32 || r.height < 38).map(([l, r]) => `${l} ${Math.round(r.width)}×${Math.round(r.height)}`));
  expect(bad).toEqual([]);
  await page.goBack();
  await expect(page.locator('#dw')).toBeHidden();
  expect((await lines(page))[2]).toMatch(/^!\[\]\(img:/);
  await expect(page.locator('.im.dr')).toBeVisible();
  expect(errors).toEqual([]);
});
