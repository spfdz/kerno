// Images: several at once, their size and layout, cropping, order, the large view, and what goes out of Kerno.
import { test, expect } from '@playwright/test';
import { start, lines, newWindow, closeWindows, engine, DESK } from './helper.mjs';

// fotos de colores lisos, cada una con su forma
const add = (page, sizes, sel = '#imgIn') => page.evaluate(async ([sizes, sel]) => {
  const dt = new DataTransfer();
  for (const [w, h, c] of sizes) {
    const k = document.createElement('canvas');
    k.width = w; k.height = h;
    const x = k.getContext('2d');
    x.fillStyle = c; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.fillRect(0, 0, w / 2, h / 2); // un cuarto blanco: se ve si gira o se recorta
    dt.items.add(new File([await new Promise((r) => k.toBlob(r, 'image/png'))], `${c}.png`, { type: 'image/png' }));
  }
  const i = document.querySelector(sel);
  i.files = dt.files;
  i.dispatchEvent(new Event('change'));
}, [sizes, sel]);
const FIVE = [[1600, 1000, 'red'], [1000, 1400, 'green'], [1200, 1200, 'blue'], [1800, 900, 'purple'], [1000, 1300, 'teal']];
const fresh = async (page) => { await page.evaluate(() => { const n = __kerno.mkNote(['Viaje', 'Texto', '']); __kerno.openNote(n.id); __kerno.S().notes[n.id].blocks.push({ id: 'zz', text: 'Final', indent: 0 }); __kerno.openNote(n.id); }); };
const five = async (page, S = FIVE) => { await fresh(page); await page.locator('#blocks .blk').nth(2).click(); await add(page, S); await expect(page.locator('#blocks .im img')).toHaveCount(S.length); await page.waitForTimeout(150); };
const img = async (page) => (await lines(page)).find((t) => t.startsWith('!['));
const pick = async (page, i = 0) => { await page.keyboard.press('Escape'); await page.locator('#blocks .im').nth(i).click(); await expect(page.locator('.im-f')).toBeVisible(); await expect(page.locator('#imt')).toBeVisible(); };
const tool = async (page, k, i = 0) => { await pick(page, i); await page.click(`#imt [data-im=${k}]`); };
const menu = async (page) => { await tool(page, 'menu'); await expect(page.locator('.im-p')).toBeVisible(); };
const pull = async (page, a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.waitForTimeout(60); await page.mouse.up(); };
const order = (page) => page.evaluate(() => [...document.querySelectorAll('#blocks .im')].sort((a, b) => a.dataset.k - b.dataset.k).map((x) => x.querySelector('img').naturalWidth + 'x' + x.querySelector('img').naturalHeight));

test.afterEach(closeWindows);
test.describe('computer', () => {
  test.beforeEach(async ({ page }) => start(page));
  test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

  test('several images go together, and each layout uses the whole width', async ({ page }) => {
    await five(page);
    expect((await lines(page)).filter((t) => t.startsWith('!['))).toHaveLength(1);
    const W = await page.evaluate(() => document.querySelector('#blocks .blk .c').getBoundingClientRect().width);
    for (const [k, cls] of [['grid', 'im-grid'], ['big', 'im-big'], ['row', 'im-row'], ['col', 'im-col'], ['mos', 'im-mos']]) {
      await menu(page);
      await page.click(`[data-imd="ly:${k}"]`);
      await page.keyboard.press('Escape');
      const f = page.locator('#blocks .img');
      await expect(f).toHaveClass(new RegExp(cls));
      expect(Math.abs((await f.boundingBox()).width - W)).toBeLessThan(40);
      for (const b of await page.locator('#blocks .im').all()) { const r = await b.boundingBox(); expect(r.width).toBeGreaterThan(60); expect(r.height).toBeGreaterThan(60); }
    }
    // en el mosaico, las de una misma fila miden lo mismo de alto
    const hs = await page.evaluate(() => [...document.querySelectorAll('.im-m')].map((r) => [...r.children].map((x) => Math.round(x.getBoundingClientRect().height))));
    for (const r of hs) expect(Math.max(...r) - Math.min(...r)).toBeLessThan(2);
  });

  test('a blue frame with a square on each corner changes the size and keeps the shape', async ({ page }) => {
    await five(page, FIVE.slice(0, 1));
    await pick(page);
    await expect(page.locator('.im-f i')).toHaveCount(4);
    const size = () => page.locator('#blocks .im').boundingBox(), A = await size();
    const at = async (h) => { const b = await page.locator(`.im-f [data-im-h=${h}]`).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const se = await at('se');
    await pull(page, se, { x: se.x - A.width / 2, y: se.y - 20 });
    const B = await size();
    expect(Math.abs(B.width / A.width - 0.5)).toBeLessThan(0.03);
    expect(Math.abs(B.width / B.height - 1.6)).toBeLessThan(0.02);
    await expect(page.locator('.im-f')).toBeVisible(); // sigue seleccionada
    // centrada, crece por los dos lados; desde arriba a la izquierda también
    await menu(page);
    await page.click('[data-imd="p:c"]');
    await page.keyboard.press('Escape');
    await pick(page);
    const nw = await at('nw');
    await pull(page, nw, { x: nw.x - 60, y: nw.y - 10 });
    expect((await size()).width - B.width).toBeGreaterThan(100);
    await page.keyboard.press('Escape');
    await expect(page.locator('.im-f')).toHaveCount(0);
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await size()).width).toBeLessThan(B.width + 3);
  });

  test('an image goes anywhere: between two lines, or beside a text, that stays in its column', async ({ page }) => {
    const long = 'We left home early and at ten we were already walking up through the old town. '.repeat(5).trim();
    await page.evaluate((T) => { const n = __kerno.mkNote(['Trip', T, '- [ ] Book dinner', T, '']); __kerno.openNote(n.id); }, long);
    await page.locator('#blocks .blk').last().click();
    await add(page, FIVE.slice(0, 1));
    await expect(page.locator('#blocks .im img')).toHaveCount(1);
    const mid = (b, x = 0.5, y = 0.5) => ({ x: b.x + b.width * x, y: b.y + b.height * y }), im = () => page.locator('#blocks .im').boundingBox(), par = (i) => page.locator('#blocks .t-p').nth(i).boundingBox();
    // a la derecha del primer párrafo
    await pull(page, mid(await im()), mid(await par(0), 0.9, 0.3));
    expect((await lines(page))[1]).toMatch(/\{.*f=2.*\}/);
    const I = await im(), P = await page.locator('#blocks .t-p .c').first().evaluate((c) => { const r = document.createRange(); r.selectNodeContents(c); return [...r.getClientRects()].map((x) => [x.right, x.top, x.bottom]); });
    const near = P.filter(([, a, b]) => b > I.y + 4 && a < I.y + I.height - 4), below = P.filter(([, a]) => a > I.y + I.height + 8);
    expect(near.length).toBeGreaterThan(2);
    for (const [r] of near) expect(r).toBeLessThan(I.x); // el texto no pasa por debajo de la imagen
    for (const [r] of below) expect(r).toBeLessThan(I.x); // tampoco cuando la imagen se acaba: es una columna
    // entre la tarea y el segundo párrafo, sola y en el centro
    const task = await page.locator('#blocks .t-task').boundingBox();
    await pull(page, mid(await im()), { x: task.x + task.width / 2, y: task.y + task.height - 3 });
    const L = await lines(page);
    expect(L.findIndex((t) => t.startsWith('!['))).toBe(3);
    expect(L[3]).not.toContain('f=');
    await page.keyboard.press('Control+z');
    expect((await lines(page))[1]).toMatch(/f=2/);
  });

  test('cropping and rotating keep the original, and it can come back', async ({ page }) => {
    await five(page, FIVE.slice(0, 1));
    await tool(page, 'crop');
    await page.click('#ic [data-r="1"]');
    const b = await page.locator('.ic-b').boundingBox();
    expect(Math.abs(b.width - b.height)).toBeLessThan(2);
    // una esquina no se sale de la foto ni rompe la proporción
    await page.mouse.move(b.x + b.width, b.y + b.height);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width + 900, b.y + b.height + 900, { steps: 5 });
    await page.mouse.up();
    const c = await page.locator('.ic-b').boundingBox(), w = await page.locator('.ic-w').boundingBox();
    expect(Math.abs(c.width - c.height)).toBeLessThan(2);
    expect(c.x + c.width).toBeLessThanOrEqual(w.x + w.width + 1);
    expect(c.y + c.height).toBeLessThanOrEqual(w.y + w.height + 1);
    await page.click('#ic [data-ic=ok]');
    await expect.poll(async () => { const [x, y] = (await order(page))[0].split('x').map(Number); return Math.abs(x - y); }).toBeLessThan(3);
    expect(await img(page)).toMatch(/\{o=img:[\w-]+ c=[\d.,]+\}$/);
    // girar: lo que era ancho pasa a ser alto, y el cuarto blanco cambia de esquina
    await tool(page, 'crop');
    await page.click('#ic [data-ic=all]');
    await page.click('#ic [data-ic=rot]');
    await page.click('#ic [data-ic=ok]');
    await expect.poll(() => order(page)).toEqual(['1000x1600']);
    const px = await page.evaluate(async () => { const i = document.querySelector('#blocks .im img'); await i.decode(); const k = new OffscreenCanvas(1000, 1600), x = k.getContext('2d'); x.drawImage(i, 0, 0); return [[100, 100], [100, 1500]].map(([a, b]) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3).map((v) => (v > 200 ? 1 : 0)).join('')); });
    expect(px).toEqual(['100', '111']);
    await tool(page, 'crop');
    await page.click('#ic [data-ic=rot]'); await page.click('#ic [data-ic=rot]'); await page.click('#ic [data-ic=rot]');
    await page.click('#ic [data-ic=ok]');
    await expect.poll(() => order(page)).toEqual(['1600x1000']);
    expect(await img(page)).not.toContain('{');
  });

  test('images change places by dragging, leave the group, join another and separate', async ({ page }) => {
    await five(page, FIVE.slice(0, 3));
    await page.keyboard.press('Escape');
    const im = (k, f = 0) => page.locator('#blocks .img').nth(f).locator(`.im[data-k="${k}"]`).boundingBox(), c = (b, x = 0.5) => ({ x: b.x + b.width * x, y: b.y + b.height / 2 });
    await pull(page, c(await im(0)), c(await im(2), 0.9));
    await expect.poll(() => order(page)).toEqual(['1000x1400', '1200x1200', '1600x1000']);
    await expect(page.locator('#iv')).toBeHidden();
    // fuera del grupo: se queda como un bloque propio
    const p = await page.locator('#blocks .t-p').first().boundingBox();
    await pull(page, c(await im(1)), { x: p.x + p.width / 2, y: p.y + 3 });
    let L = await lines(page);
    expect(L.filter((t) => t.startsWith('!['))).toHaveLength(2);
    expect(L[1]).toMatch(/^!\[/);
    // y de vuelta, soltándola sobre otra
    const to = await im(0, 1);
    await pull(page, c(await im(0)), { x: to.x + 12, y: to.y + 15 });
    L = await lines(page);
    expect(L.filter((t) => t.startsWith('!['))).toHaveLength(1);
    await expect(page.locator('#blocks .im')).toHaveCount(3);
    await menu(page);
    await page.click('[data-imd=split]');
    expect((await lines(page)).filter((t) => t.startsWith('!['))).toHaveLength(3);
    await expect.poll(() => page.evaluate(() => getSelection().toString())).toBe('');
  });

  test('the large view moves with the arrows, writes captions and can undo a removal', async ({ page }) => {
    await five(page, FIVE.slice(0, 3));
    await page.keyboard.press('Escape');
    await page.locator('#blocks .im').nth(1).dblclick();
    await expect(page.locator('#iv')).toBeVisible();
    await expect(page.locator('.iv-h span')).toHaveText('2 of 3');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.iv-h span')).toHaveText('3 of 3');
    await page.click('[data-iv=text]');
    await expect(page.locator('#mdl input')).toBeFocused();
    await page.keyboard.type('Sunset');
    await page.keyboard.press('Enter');
    await expect(page.locator('.iv-c')).toHaveText('Sunset');
    await page.click('[data-iv=del]');
    await expect(page.locator('.iv-h span')).toHaveText('2 of 2');
    await page.click('#toast button');
    await expect(page.locator('.iv-h span')).toHaveText(/of 3/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#iv')).toBeHidden();
    expect(await img(page)).toContain('![Sunset](img:');
  });

  test('the Markdown file, the PDF and a shared copy keep every image, and the layout survives the folder', async ({ page }) => {
    await five(page, FIVE.slice(0, 3));
    await menu(page);
    await page.click('[data-imd="ly:grid"]');
    await page.keyboard.press('Escape');
    const r = await page.evaluate(async () => {
      const K = __kerno, n = K.S().notes[K.cur()], md = K.md.toFile(n), p = K.md.toBlocks(md), back = K.md.merge(n, p), pdf = await (await K.pdf(n)).arrayBuffer();
      return { md, was: n.blocks.filter((b) => b.text).map((b) => [b.id, b.text]), now: back.filter((b) => b.text).map((b) => [b.id, b.text]), im: (new TextDecoder('latin1').decode(pdf).match(/\/Subtype\s*\/Image/g) || []).length };
    });
    expect(r.md.match(/!\[\]\(adjuntos\/[\w-]+\.jpg\)/g)).toHaveLength(3);
    expect(r.md).not.toContain('ly=');
    expect(r.now).toEqual(r.was);
    expect(r.im).toBe(3);
  });
});

test('on a phone a tap shows the frame and another opens it; it passes with a swipe and closes by pulling it down', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 360, height: 692 }, screen: { width: 360, height: 780 }, hasTouch: true, isMobile: true, locale: 'en-GB' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.keyboard.type('Trip');
  await page.keyboard.press('Enter');
  await add(page, FIVE.slice(0, 3));
  await expect(page.locator('#blocks .im img')).toHaveCount(3);
  await expect(page.locator('.im-f')).toBeVisible();
  const h = await page.locator('.im-f [data-im-h=se]').boundingBox();
  expect(h.x + h.width).toBeLessThanOrEqual(360);
  await page.locator('#blocks .im').first().tap();
  await expect(page.locator('.iv-h span')).toHaveText('1 of 3');
  const cd = await page.context().newCDPSession(page);
  const swipe = async (dx, dy) => {
    const at = (k) => [{ x: 180 + dx * k, y: 340 + dy * k }];
    await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
    for (let k = 1; k <= 8; k++) await cd.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(k / 8) });
    await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(420);
  };
  await swipe(-150, 6);
  await expect(page.locator('.iv-h span')).toHaveText('2 of 3');
  await swipe(150, 0);
  await swipe(150, 0); // en la primera no hay más: rebota
  await expect(page.locator('.iv-h span')).toHaveText('1 of 3');
  await swipe(5, 170);
  await expect(page.locator('#iv')).toBeHidden();
  // el gesto de volver cierra la foto, no la nota
  await page.waitForTimeout(1200); // tras un gesto rápido, el navegador se come el primer toque
  await page.locator('#blocks .im').nth(1).tap();
  await page.waitForTimeout(400);
  if (await page.locator('#iv').isHidden()) await page.locator('#blocks .im').nth(1).tap();
  await expect(page.locator('#iv')).toBeVisible();
  await page.waitForTimeout(450);
  await page.evaluate(() => history.back());
  await expect(page.locator('#iv')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'note');
  expect(errors).toEqual([]);
});

test('text beside a picture: a line to write it, the same when writing and reading, and below when it is over', async ({ browser }) => {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => { __kerno.S().assets.px = { d: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', w: 300, h: 200 }; __kerno.openNote(__kerno.mkNote(['Pictures', '![](img:px)']).id); });
  await page.locator('#blocks img').tap();
  await page.waitForTimeout(300);
  await page.locator('#imt [data-im=menu]').tap();
  await page.locator('[data-imd="p:fl"]').tap();
  const ta = page.locator('#blocks textarea.ed');
  await expect(ta).toBeFocused();
  await expect(ta).toHaveAttribute('placeholder', 'Write beside it');
  await page.keyboard.type('One two three four five six seven eight nine ten eleven twelve');
  const im = await page.locator('#blocks .im').boundingBox(), a = await ta.boundingBox();
  expect(a.x).toBeGreaterThan(im.x + im.width);
  await page.keyboard.press('Enter');
  await page.keyboard.type('Second line');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter'); // an empty line goes on below
  await page.keyboard.type('Below');
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(300);
  const c = await page.locator('#blocks>.blk').nth(2).locator('.c').boundingBox(), d = await page.locator('#blocks>.blk').nth(4).boundingBox();
  expect(Math.abs(c.x - a.x)).toBeLessThan(4);
  expect(Math.abs(c.height - a.height)).toBeLessThan(6); // it does not move when you stop writing
  expect(d.x).toBeLessThan(im.x + 4);
  expect(d.y).toBeGreaterThan(im.y + im.height);
});
