// Kerno's chat: which notes it reads, what it leaves ready in a note, and that nothing changes until it is accepted.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

async function open(browser, o = {}) {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 1280, height: 800 }, ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => {
    const S = __kerno.S();
    S.folders.push('Home');
    __kerno.mkNote(['Garden', 'Tomatoes are planted in april', '- [ ] Buy a hose', '- [ ] Paint the fence'], { folder: 'Home' });
    __kerno.mkNote(['Trip to Rome', 'The hotel is near the station', '- [ ] Book the train']);
    __kerno.save();
  });
  return page;
}
const chat = async (page) => { await page.keyboard.press('Control+k'); await page.keyboard.type('>KernoAI chat'); await page.waitForTimeout(200); await page.keyboard.press('Enter'); await expect(page.locator('.cx textarea')).toBeVisible(); };
const send = async (page, q) => { await page.fill('.cx textarea', q); await page.click('.cx-go'); };
const answer = async (page, text) => { await page.waitForFunction(() => window.__ai); const a = await page.evaluate(() => JSON.parse(JSON.stringify({ m: window.__ai.messages, s: window.__ai.schema || null }))); await page.evaluate((t) => { const x = window.__ai; window.__ai = null; x.ok(t); }, text); return a; };
const lines = (page, t) => page.evaluate((t) => Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === t).blocks.slice(1).map((b) => b.text), t);
const choose = async (page, ...T) => { await page.click('[data-cx=pick]'); for (const t of T) await page.locator('.cx-r', { hasText: t }).first().click(); await page.click('.cx-pk [data-ok]'); await page.waitForTimeout(250); };

test('it answers from the notes chosen, says which ones and remembers the conversation', async ({ browser }) => {
  const page = await open(browser);
  await chat(page);
  await choose(page, 'Home');
  await expect(page.locator('.cx-c')).toHaveText('Home');
  await send(page, 'When do I plant the tomatoes?');
  const a = await answer(page, 'In **April** [1].');
  expect(a.m.at(-1).content).toContain('Garden');
  expect(a.m.at(-1).content).not.toContain('Rome'); // only the folder that was chosen
  await expect(page.locator('.cx-m.a')).toContainText('In April.');
  await expect(page.locator('.cx-src')).toContainText('Garden');
  await send(page, 'And what do I have to buy?');
  const b = await answer(page, 'A hose.');
  expect(b.m.map((x) => x.content).join(' ')).toContain('When do I plant the tomatoes?'); // it knows what was said before
  await page.click('[data-cx=new]');
  await expect(page.locator('.cx-0')).toBeVisible();
  await page.locator('.cxl-r', { hasText: 'When do I plant' }).locator('.cxl-b').click();
  await expect(page.locator('.cx-m')).toHaveCount(4);
  expect(page.errors).toEqual([]);
});

test('a change waits in grey in the note: keep both, replace or delete', async ({ browser }) => {
  const page = await open(browser), was = ['Tomatoes are planted in april', '- [ ] Buy a hose', '- [ ] Paint the fence'];
  await chat(page);
  await send(page, 'In Garden, change the hose to a watering can and remove the fence');
  const a = await answer(page, '{"cambios":[{"linea":2,"accion":"cambiar","texto":"Buy a watering can"},{"linea":3,"accion":"quitar","texto":""},{"linea":1,"accion":"insertar_debajo","texto":"Water them every day"}]}');
  expect(a.m.at(-1).content).toContain('[2] - [ ] Buy a hose');
  await expect(page.locator('.cx-ed')).toContainText('3 changes to decide');
  expect(await lines(page, 'Garden')).toEqual(was); // nothing has changed yet
  await page.click('[data-cxsee]');
  await expect(page.locator('#blocks>.prop')).toHaveCount(3);
  await expect(page.locator('.prop-all')).toContainText('3 KernoAI changes');
  await page.locator('.prop', { hasText: 'watering can' }).locator('[data-prop=rep]').click();
  expect(await lines(page, 'Garden')).toEqual([was[0], '- [ ] Buy a watering can', was[2]]); // it is still a task
  await page.locator('.prop.cut [data-prop=del]').click();
  await page.locator('.prop', { hasText: 'Water them' }).locator('[data-prop=add]').click();
  expect(await lines(page, 'Garden')).toEqual([was[0], 'Water them every day', '- [ ] Buy a watering can', was[2]]);
  await expect(page.locator('.prop')).toHaveCount(0);
  await page.locator('#toast button').click(); // and back
  await expect(page.locator('.prop')).toHaveCount(1);
  expect(await lines(page, 'Garden')).toEqual([was[0], '- [ ] Buy a watering can', was[2]]);
  expect(page.errors).toEqual([]);
});

test('fixing a whole note marks only the lines that change', async ({ browser }) => {
  const page = await open(browser);
  await chat(page);
  await choose(page, 'Garden');
  await send(page, 'Fix the spelling');
  await answer(page, 'Tomatoes are planted in April\n- [ ] Buy a hose\n- [ ] Paint the fence');
  await expect(page.locator('.cx-ed')).toContainText('1 change to decide');
  await page.click('[data-cxsee]');
  await expect(page.locator('.prop-old')).toHaveCount(1);
  await page.locator('.prop [data-prop=add]').click(); // keep both
  expect(await lines(page, 'Garden')).toEqual(['Tomatoes are planted in april', 'Tomatoes are planted in April', '- [ ] Buy a hose', '- [ ] Paint the fence']);
  expect(page.errors).toEqual([]);
});

test('when it does not know which note, it asks; and a new note is created only when wanted', async ({ browser }) => {
  const page = await open(browser);
  await chat(page);
  await send(page, 'Add call the plumber');
  await expect(page.locator('.cx-q')).toContainText('Garden');
  await page.locator('.cx-q button', { hasText: 'Trip to Rome' }).click();
  await answer(page, '{"cambios":[{"linea":2,"accion":"insertar_debajo","texto":"- [ ] Call the plumber"}]}');
  await expect(page.locator('.cx-ed')).toContainText('Trip to Rome');
  await send(page, 'Create a note about roses');
  await answer(page, '# Roses\nThey need sun.\n- [ ] Buy two');
  const count = () => page.evaluate(() => Object.values(__kerno.S().notes).filter((n) => n.blocks[0].text === 'Roses').length);
  await expect(page.locator('[data-cxmk]')).toHaveText('Create');
  expect(await count()).toBe(0);
  await page.click('[data-cxmk]');
  expect(await count()).toBe(1);
  await expect(page.locator('#blocks h1')).toHaveText('Roses');
  expect(page.errors).toEqual([]);
});

test('on a phone: from the bar and from the AI of a note, and going back returns to the chat', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true });
  await page.tap('#pt [data-pt=back]');
  await page.locator('#vw [data-phm]').tap();
  await expect(page.locator('#pop')).not.toContainText('Ask KernoAI'); // it is in the bar
  await page.goBack();
  await page.waitForTimeout(300);
  await page.locator('#pb [data-pb=chat]').tap();
  await expect(page.locator('#pb [data-pb=chat]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.cx-0')).toBeVisible();
  await page.waitForTimeout(450);
  // the bar stays, with the + inside it, and nothing covers where you write
  const g = await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return { bar: r('#pb').top - r('.cx-f').bottom, plus: r('.pb-n i').top - r('#pb').top, top: document.querySelector('.cx-l').scrollTop, back: getComputedStyle(document.querySelector('.cx [data-cx=close]')).display }; });
  expect(g.bar).toBeGreaterThan(6);
  expect(g.plus).toBeGreaterThan(0);
  expect([g.top, g.back]).toEqual([0, 'none']);
  await page.locator('[data-cxask]', { hasText: 'overdue' }).tap(); // Kerno knows this by itself
  await expect(page.locator('.cx-m.a')).toContainText('nothing noted down');
  await page.goBack();
  await expect(page.locator('#cx')).toHaveCount(0);
  await page.evaluate(() => __kerno.openNote(Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === 'Garden').id));
  await page.locator('#blocks>.blk').nth(1).tap();
  await page.locator('#tb [data-tb=ai]').tap();
  await page.locator('.kai-tab', { hasText: 'Chat' }).tap();
  await expect(page.locator('.cx-c')).toHaveText('Garden');
  await send(page, 'Add buy seeds');
  await answer(page, '{"cambios":[{"linea":3,"accion":"insertar_debajo","texto":"- [ ] Buy seeds"}]}');
  await page.locator('[data-cxsee]').tap();
  await expect(page.locator('.prop')).toBeInViewport();
  await page.goBack();
  await expect(page.locator('#cx .cx-ed')).toContainText('1 change to decide');
  expect(page.errors).toEqual([]);
});

test('the send button is in the middle of its field, also with large letters', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true });
  await page.tap('#pt [data-pt=back]');
  for (const k of [100, 130, 160]) {
    await page.evaluate((k) => { const s = document.querySelector('#ts') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'ts' })); s.textContent = `html{text-size-adjust:${k}%!important}`; dispatchEvent(new Event('resize')); }, k);
    await page.waitForTimeout(150);
    await page.locator('#pb [data-pb=chat]').tap();
    await page.waitForTimeout(350);
    const g = await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), f = r('.cx-f'), b = r('.cx-go'), t = r('.cx textarea'), m = (x) => (x.top + x.bottom) / 2; return [m(b) - m(f), m(t) - m(f), f.bottom - b.bottom - (f.right - b.right)]; });
    for (const d of g) expect(Math.abs(d), `${k} %`).toBeLessThan(1);
    await page.goBack();
    await page.waitForTimeout(300);
  }
});

test('the answer comes in word by word, at an even pace, and ends complete', async ({ browser }) => {
  const page = await open(browser);
  const text = 'The **first thing** is this:\n- One of the points\n- Another **longer** point\n\n| Day | What |\n| --- | --- |\n| Monday | Gym |\n\nAnd that is all.';
  await page.evaluate((x) => {
    const plain = window.__TAURI__.core.invoke;
    window.__TAURI__.core.invoke = async (c, a = {}) => {
      if (c !== 'ai_chat') return plain(c, a);
      if (a.schema || a.json) return '{"palabras":["thing"]}';
      for (const w of x.match(/[\s\S]{1,14}/g)) { window.__emit('ai-token', { req: a.req, t: w }); await new Promise((r) => setTimeout(r, 90)); }
      return x;
    };
  }, text);
  await chat(page);
  await page.fill('.cx textarea', 'Tell me about the points in detail please');
  await page.evaluate(() => { window.__n = []; const f = () => { const b = document.querySelector('.cx-m.a:last-child .cx-x'); if (b) __n.push(b.innerText.trim()); requestAnimationFrame(f); }; f(); });
  await page.keyboard.press('Enter');
  await page.waitForSelector('.cx-m.a:not(.run)', { timeout: 20000 });
  const N = await page.evaluate(() => __n), len = N.map((x) => x.length);
  const from = len.findIndex((x, i) => i && N[i].startsWith('The') && x < 12);
  expect(from).toBeGreaterThan(0);
  for (let i = from + 1; i < len.length; i++) { expect(len[i]).toBeGreaterThanOrEqual(len[i - 1]); expect(len[i] - len[i - 1]).toBeLessThan(40); } // never back, never in lumps
  expect(N.some((x) => x.includes('*') || x.includes('|'))).toBe(false); // the marks of the format are never seen
  await expect(page.locator('.cx-m.a .cx-x')).toContainText('And that is all.');
  await expect(page.locator('.cx-m.a .cx-x .w')).toHaveCount(0);
  await expect(page.locator('.cx-m.a table')).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('the face: every tap does something different, it can be pulled with a finger, and it rests when nothing moves', async ({ browser }) => {
  test.setTimeout(70000);
  const page = await open(browser, { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true });
  await page.tap('#pt [data-pt=back]');
  await page.locator('#pb [data-pb=chat]').tap();
  const face = page.locator('.cx-face'), F = (f) => page.evaluate(`(${f})(__kerno.face.big)`), seen = new Set();
  await expect(face).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await face.tap();
    const was = await F('(f) => [f.act, f.t]');
    seen.add(was[0]);
    // more taps change nothing: it ends what it was doing, at its own pace
    if (!i) { const t0 = Date.now(); await face.tap(); await face.tap(); await page.waitForTimeout(900); const is = await F('(f) => [f.act, f.t]'); expect(is[0]).toBe(was[0]); expect(is[1] - was[1]).toBeLessThan((Date.now() - t0) / 1000 + 0.3); }
    await expect.poll(() => F('(f) => f.act || 0'), { timeout: 20000 }).toBe(0);
  }
  expect(seen.size).toBe(3);
  await expect.poll(() => F('(f) => f.act || f.on || 0'), { timeout: 20000 }).toBe(0);
  // with the finger: the tip goes with it, and coming back leaves a single body
  const r = await face.boundingBox(), c = await page.context().newCDPSession(page), x = r.x + 42, y = r.y + 40, T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
  await T('touchStart', x, y);
  for (let i = 1; i <= 10; i++) await T('touchMove', x + i * 9, y - i * 2);
  await expect.poll(() => F('(f) => f.rope && f.rope.x > 18')).toBe(true);
  await T('touchEnd');
  await expect.poll(() => F('(f) => !f.rope && !f.D.length && f.B.length')).toBe(1);
  expect(await F('(f) => f.act')).toBe(null); // pulling is not a tap
  // beside an answer it only melts, however many times it is touched
  await page.locator('[data-cxask]', { hasText: 'overdue' }).tap();
  const av = page.locator('.cx-m.a .cx-av');
  await expect(page.locator('.cx-m.a:not(.run)')).toBeVisible();
  for (let i = 0; i < 2; i++) { await av.tap(); expect(await av.evaluate((e) => e.face.act)).toBe('melt'); }
  await expect(av.locator('canvas')).toHaveCount(0, { timeout: 9000 });
  expect(page.errors).toEqual([]);
});

test('the face: each animation ends as it began, and no frame jumps', async ({ browser }) => {
  const page = await open(browser);
  await chat(page);
  const bad = await page.evaluate(() => {
    const { big: f, ACTS } = __kerno.face, out = [], w = 120, s = document.createElement('canvas');
    s.width = w; s.height = Math.round(w * f.cv.height / f.cv.width);
    const g = s.getContext('2d', { willReadFrequently: true });
    f.on = 1;
    for (const n of Object.keys(ACTS)) {
      f.rest(); f.play(n);
      let old = null, D = [], i = 0;
      for (; f.act && i < 900; i++) {
        f.step(1 / 60); f.draw();
        if (f.grid) { old = null; D.push(0); continue; } // the blocks move square by square, on purpose
        g.clearRect(0, 0, s.width, s.height); g.drawImage(f.cv, 0, 0, s.width, s.height);
        const a = g.getImageData(0, 0, s.width, s.height).data;
        let d = 0;
        if (old) for (let k = 3; k < a.length; k += 4) d += Math.abs(a[k] - old[k]) / 255;
        old = a; D.push(d);
      }
      if (i === 900) out.push(`${n} never ends`);
      const b = f.B[0];
      if (f.B.length !== 1 || f.D.length || Math.abs(b.x) > .6 || Math.abs(b.s - 1) > .1) out.push(`${n} does not end as it began`);
      for (let k = 3; k < D.length - 3; k++) { const near = [...D.slice(k - 3, k), ...D.slice(k + 1, k + 4)].sort((p, q) => p - q); if (D[k] > 12 && D[k] > near[4] * 2.6) out.push(`${n} jumps at frame ${k}: ${D[k].toFixed(1)} after ${near[4].toFixed(1)}`); }
    }
    f.rest(); f.on = 0;
    return out;
  });
  expect(bad).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('the face: with reduced motion it stays still and only smiles', async ({ browser }) => {
  const page = await open(browser, { reducedMotion: 'reduce' });
  await chat(page);
  await page.click('.cx-face');
  expect(await page.evaluate(() => [__kerno.face.big.act, !!__kerno.face.big.on, __kerno.face.big.B[0].ex[1]])).toEqual([null, false, -.7]);
  expect(page.errors).toEqual([]);
});

test('the face: while it thinks it is a lava lamp, and it goes back to normal with the answer', async ({ browser }) => {
  const page = await open(browser);
  await chat(page);
  await send(page, 'Tell me about the garden');
  const act = () => page.evaluate(() => document.querySelector('.cx-m.a .cx-av')?.face?.act || '');
  await expect.poll(act).toBe('lava');
  await page.waitForTimeout(5200); // it goes on as long as it takes
  expect(await act()).toBe('lava');
  expect(await page.evaluate(() => document.querySelector('.cx-av').face.D.some((d) => d.r > 1))).toBe(true);
  await answer(page, '{"palabras":["garden"]}').catch(() => {});
  await page.evaluate(() => window.__ai?.ok('The garden needs water.'));
  await expect(page.locator('.cx-m.a:not(.run)')).toBeVisible({ timeout: 9000 });
  await expect(page.locator('.cx-av canvas')).toHaveCount(0, { timeout: 6000 });
  expect(page.errors).toEqual([]);
});
