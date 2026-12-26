// Phone keyboards write each word half done and send most keys without a name. Here they are played through the browser itself.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { DESK, engine, newWindow, closeWindows, lines } from './helper.mjs';

test.afterEach(closeWindows);
async function phone(browser) {
  const page = await newWindow(browser, { viewport: { width: 360, height: 692 }, screen: { width: 360, height: 780 }, hasTouch: true, isMobile: true, locale: 'es-ES' });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.evaluate(() => { __kerno.S().settings.tips = { list: 1, review: 1, sidebar: 1, slash: 1 }; });
  const c = await page.context().newCDPSession(page);
  let w = '';
  const key = (type, code = 229, name = 'Unidentified', more = {}) => c.send('Input.dispatchKeyEvent', { type, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, key: name, code: code === 229 ? '' : name, ...more });
  const k = {
    async type(t) {
      for (const ch of t) {
        if (ch === '\n') { await key('keyDown', 13, 'Enter', { text: '\r' }); await key('keyUp', 13, 'Enter'); w = ''; await page.waitForTimeout(80); continue; }
        await key('rawKeyDown');
        if (/[\p{L}\p{N}]/u.test(ch)) { w += ch; await c.send('Input.imeSetComposition', { text: w, selectionStart: w.length, selectionEnd: w.length }); }
        else { await c.send('Input.insertText', { text: w + ch }); w = ''; }
        await key('keyUp');
      }
      await page.waitForTimeout(60);
    },
    // the keyboard deletes by itself: with nothing before the cursor, only a key without a name is seen
    async blind() { await key('rawKeyDown'); await key('keyUp'); await page.waitForTimeout(160); },
    async back() { await key('keyDown', 8, 'Backspace'); await key('keyUp', 8, 'Backspace'); await page.waitForTimeout(60); },
    done() { w = ''; },
  };
  return { page, k };
}

test('Enter works with the word half written, in every kind of line', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Compra\n- pan\nleche\n\nfin');
  expect(await lines(page)).toEqual(['Compra', '- pan', '- leche', 'fin']);
  expect(page.errors).toEqual([]);
});

test('shortcuts are understood: arrows, dates, tasks and the menu', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\nir -> casa \n[] pan\nver /');
  await expect(page.locator('#menu')).toBeVisible();
  await k.type('tab');
  await expect(page.locator('#menu .mi').first()).toContainText('Tabla');
  const L = await lines(page);
  expect(L[1]).toBe('ir → casa ');
  expect(L[2]).toBe('- [ ] pan');
  expect(page.errors).toEqual([]);
});

for (const blind of [false, true])
  test(`deleting at the start of a line joins it with the one before${blind ? ', also when the keyboard does not say which key it is' : ''}`, async ({ browser }) => {
    const { page, k } = await phone(browser);
    await k.type('Nota\nuno\n- [ ] dos');
    await k.type(' ');
    await page.evaluate(() => document.activeElement.setSelectionRange(0, 0));
    const del = () => (blind ? k.blind() : k.back());
    await del(); // the box goes first
    expect((await lines(page))[2]).toBe('dos ');
    await del();
    expect(await lines(page)).toEqual(['Nota', 'unodos ']);
    expect(page.errors).toEqual([]);
  });

test('bold leaves the word as it was and writing goes on after it', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\nhola');
  await page.tap('#tb [data-tb=aa]');
  await page.tap('#fmt [data-tb=bold]');
  await page.tap('#tb [data-tb=aa]'); // and the keyboard again
  await page.waitForTimeout(100);
  k.done();
  await k.type(' eh ');
  expect((await lines(page))[1]).toBe('**hola eh **');
});

test('in a table, Enter goes to the next cell and then to a new row', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\n/tabla\n');
  await page.waitForTimeout(300);
  await k.type('cosa\nprecio\npan\nuno\nleche\ndos ');
  expect((await lines(page))[1]).toContain('| cosa | precio |\n| --- | --- |\n| pan | uno |\n| leche | dos |');
  expect(page.errors).toEqual([]);
});

test('when the keyboard is closed with the back gesture, writing is over', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\nuno ');
  await page.setViewportSize({ width: 360, height: 344 });
  await page.waitForTimeout(300);
  const tb = await page.locator('#tb').boundingBox();
  expect(Math.round(tb.y + tb.height)).toBe(344); // the buttons, right on its edge
  await page.setViewportSize({ width: 360, height: 692 });
  await expect(page.locator('#tb')).toBeHidden();
  await expect(page.locator('#blocks textarea')).toHaveCount(0);
});

test('+ puts what can be added in the place of the keyboard, and the keyboard comes back', async ({ browser }) => {
  const { page, k } = await phone(browser);
  const keys = (up) => page.setViewportSize({ width: 360, height: up ? 392 : 692 });
  const box = (q) => page.locator(q).evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
  const wants = () => page.evaluate(() => document.activeElement.matches('textarea.ed') && document.activeElement.inputMode !== 'none');
  await k.type('Nota\nuno ');
  await keys(true);
  await page.waitForTimeout(300);
  await page.tap('#tb [data-tb=add]');
  expect(await wants()).toBe(false); // the phone is told to put the keyboard away…
  await keys(false);
  await page.waitForTimeout(400);
  await expect(page.locator('#menu .mi.big')).toHaveCount(6);
  expect(await box('#tb')).toEqual([349, 392]); // …and the buttons have not moved
  expect(await box('#menu')).toEqual([392, 692]);
  await page.tap('#tb [data-tb=add]');
  await expect.poll(wants).toBe(true);
  await keys(true);
  await expect(page.locator('#menu')).toBeHidden();
  k.done();
  await k.type('dos ');
  await page.tap('#tb [data-tb=add]');
  await keys(false);
  await page.waitForTimeout(300);
  await page.locator('#menu .mi', { hasText: 'Título 2' }).tap();
  await expect.poll(wants).toBe(true);
  expect(await lines(page)).toEqual(['Nota', '## uno dos ']);
  await keys(true);
  await page.waitForTimeout(300);
  await page.tap('#tb [data-tb=add]');
  await keys(false);
  await page.waitForTimeout(300);
  await page.evaluate(() => history.back()); // with the options in view, going back ends the writing
  await expect(page.locator('#tb')).toBeHidden();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#blocks textarea')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('the bar slides: the AI beside +, and more buttons to the right', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\nuno\ndos\n');
  const keys = await page.locator('#tb .tb-x [data-tb]').evaluateAll((L) => L.map((b) => b.dataset.tb));
  expect(keys.slice(0, 3)).toEqual(['add', 'ai', 'task']);
  const c = await page.context().newCDPSession(page), at = () => page.evaluate(() => document.querySelector('.tb-x').scrollLeft);
  await page.locator('#tb').evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => 0)))); // it has finished coming up
  await expect(async () => {
    const y = (await page.locator('#tb').boundingBox()).y + 20;
    const touch = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', 250);
    for (let i = 1; i < 9; i++) { await touch('touchMove', 250 - i * 25); await page.waitForTimeout(16); }
    await touch('touchEnd');
    await expect.poll(at, { timeout: 1500 }).toBeGreaterThan(120);
  }).toPass({ timeout: 15000 });
  await page.waitForTimeout(400); // it settles
  await expect(page.locator('#blocks textarea.ed')).toBeFocused(); // sliding does not press anything nor closes the keyboard
  const L = (await lines(page)).filter(Boolean);
  expect(L).toEqual(['Nota', 'uno', 'dos']);
  await page.locator('#blocks .blk').nth(2).tap();
  await page.tap('#tb [data-tb=up]');
  expect((await lines(page)).filter(Boolean)).toEqual(['Nota', 'dos', 'uno']);
  await page.tap('#tb [data-tb=delb]');
  expect((await lines(page)).filter(Boolean)).toEqual(['Nota', 'uno']);
  await page.tap('#tb [data-tb=undo]');
  expect((await lines(page)).filter(Boolean)).toEqual(['Nota', 'dos', 'uno']);
  await page.locator('#blocks .blk').nth(1).tap();
  await page.tap('#tb [data-tb=link]');
  await page.tap('#tb [data-tb=hide]'); // a link that was not chosen leaves nothing behind
  expect((await lines(page)).filter(Boolean)).toEqual(['Nota', 'dos', 'uno']);
  expect(page.errors).toEqual([]);
});

test('the AI opens over the keyboard, stays still, and its arrow brings the buttons back', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\nuno ');
  await page.setViewportSize({ width: 360, height: 392 });
  await page.waitForTimeout(300);
  await page.tap('#tb [data-tb=ai]');
  await expect(page.locator('#kaiq')).toBeFocused();
  await expect(page.locator('#kai')).not.toContainText(/nada sale|nothing leaves/);
  await page.waitForTimeout(350);
  const c = await page.context().newCDPSession(page), box = () => page.locator('#kai').boundingBox(), b = await box();
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: b.y + 30 }] });
  for (let i = 1; i < 7; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 180, y: b.y + 30 + i * 15 }] });
  expect(await box()).toEqual(b);
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.tap('#kai [data-kback]');
  await expect(page.locator('#kai')).toHaveCount(0);
  await expect(page.locator('#blocks textarea.ed')).toBeFocused(); // on its line, so the keyboard does not even move
  await expect(page.locator('#tb')).toBeVisible();
  k.done();
  await k.type('dos ');
  expect(await lines(page)).toEqual(['Nota', 'uno dos ']);
  await page.tap('#tb [data-tb=ai]');
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 360, height: 692 }); // the keyboard is closed: the AI goes with it
  await expect(page.locator('#kai')).toHaveCount(0);
  await expect(page.locator('#tb')).toBeHidden();
  expect(page.errors).toEqual([]);
});

// Inside another page nobody says that the keyboard has gone: the gesture that closes it does.
test('the buttons leave with the keyboard when it is closed with the back gesture', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 360, height: 692 }, screen: { width: 360, height: 780 }, hasTouch: true, isMobile: true, locale: 'es-ES' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(engine);
  const app = await readFile(fileURLToPath(DESK), 'utf8');
  await page.route('http://kerno.test/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: r.request().url().endsWith('/app') ? app : '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style><iframe src="/app"></iframe>' }));
  await page.goto('http://kerno.test/');
  const f = page.frameLocator('iframe');
  await f.locator('[data-ob=skip]').tap();
  await expect(f.locator('textarea.ed')).toBeFocused();
  const c = await page.context().newCDPSession(page);
  const touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchCancel' ? [] : [{ x, y }] });
  const swipe = async (x0, y0, x1, y1) => { await touch('touchStart', x0, y0); for (let i = 1; i < 5; i++) await touch('touchMove', x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * i / 4); await touch('touchCancel'); await page.waitForTimeout(200); };
  const line = f.locator('textarea.ed');
  await line.pressSequentially('Hola');
  await expect(f.locator('#tb')).toBeVisible();
  await page.waitForTimeout(400); // the buttons come up with the keyboard
  const bar = await f.locator('#tb').boundingBox();
  await swipe(180, bar.y + 20, 180, bar.y - 90); // the bar has its place: dragging does not move it
  expect(await f.locator('#tb').boundingBox()).toEqual(bar);
  await swipe(20, 200, 24, 120); // up and down, near the edge: nothing to do with going back
  await expect(f.locator('#tb')).toBeVisible();
  await swipe(4, 200, 90, 206);
  await expect(f.locator('#tb')).toBeHidden();
  await expect(f.locator('#kbf')).toBeHidden();
  await line.pressSequentially(' a'); // the gesture was not finished and the keyboard is still there
  await expect(f.locator('#tb')).toBeVisible();
  await swipe(356, 200, 280, 206);
  await page.waitForTimeout(1300);
  await expect(line).toHaveCount(0);
  await f.locator('#blocks .blk').first().tap();
  await expect(f.locator('#tb')).toBeVisible();
  await page.touchscreen.tap(180, 600); // where the keyboard was
  await expect(f.locator('#tb')).toBeHidden();
  await expect(f.locator('#blocks')).toContainText('Hola a');
  expect(errors).toEqual([]);
});

test('the letter options open in the place of the keyboard, stay for several changes, and touching the text brings it back', async ({ browser }) => {
  const { page, k } = await phone(browser);
  await k.type('Nota\nuna frase cualquiera');
  const st = () => page.evaluate(() => { const t = document.activeElement, f = document.querySelector('#fmt').getBoundingClientRect(), b = document.querySelector('#tb').getBoundingClientRect(); return { on: !document.querySelector('#fmt').hidden, ed: t.matches('textarea.ed'), keys: t.inputMode !== 'none', gap: Math.round(f.top - b.bottom), low: Math.round(innerHeight - f.bottom), fits: [...document.querySelectorAll('#fmt button')].every((x) => x.scrollWidth <= x.clientWidth + 1) }; });
  await page.tap('#tb [data-tb=aa]');
  await page.waitForTimeout(350);
  expect(await st()).toEqual({ on: true, ed: true, keys: false, gap: 0, low: 0, fits: true });
  await page.tap('#fmt [data-tb=h2]');
  await page.waitForTimeout(100);
  expect(await st()).toMatchObject({ on: true, ed: true, keys: false });
  await page.tap('#fmt [data-tb=quote]');
  expect((await lines(page))[1]).toBe('> una frase cualquiera');
  await page.locator('#blocks textarea.ed').tap();
  await expect.poll(async () => { const s = await st(); return [s.on, s.ed, s.keys]; }).toEqual([false, true, true]);
  // with a selection, the A with colours is the one that opens them, colours first
  await page.evaluate(() => { const t = document.querySelector('#blocks textarea.ed'); t.setSelectionRange(2, 5); document.dispatchEvent(new Event('selectionchange')); });
  await expect(page.locator('#tb [data-tb=aa]')).toHaveCount(0);
  await page.tap('#tb [data-tb=col]');
  await expect(page.locator('#fmt > *').first()).toHaveClass(/cl-p/);
  await page.tap('#tb [data-tb=col]');
  await expect(page.locator('#fmt')).toBeHidden();
  await page.evaluate(() => { const t = document.querySelector('#blocks textarea.ed'); t.setSelectionRange(5, 5); document.dispatchEvent(new Event('selectionchange')); });
  await page.waitForTimeout(100);
  // and to the options of +
  await page.tap('#tb [data-tb=aa]');
  await page.tap('#tb [data-tb=add]');
  await expect(page.locator('#fmt')).toBeHidden();
  await expect(page.locator('#menu')).toBeVisible();
  expect(page.errors).toEqual([]);
});
