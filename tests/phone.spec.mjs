// Kerno on a phone: the bar at the bottom, the note on its own screen, the buttons above the keyboard and going back.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows, start } from './helper.mjs';

test.afterEach(closeWindows);
const PHONE = { viewport: { width: 360, height: 692 }, screen: { width: 360, height: 780 }, hasTouch: true, isMobile: true, locale: 'es-ES' };
async function phone(browser, options = {}) {
  const page = await newWindow(browser, { ...PHONE, ...options });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused(); // una nota vacía, lista para escribir
  await page.tap('#pt [data-pt=back]');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const S = __kerno.S(), mk = (L, o) => __kerno.mkNote(L, o);
    S.folders.push('Estudios', 'Casa');
    mk(['Biología', 'La célula es la unidad básica', '¿Qué produce el ATP? :: La mitocondria'], { folder: 'Estudios' });
    mk(['Compra', '- [ ] Pan', '- [ ] Llamar a Ana mañana'], { folder: 'Casa' });
    mk(['Gastos', '| Fecha | Concepto |\n| --- | --- |\n| 1/12/2026 | Luz |']);
    S.settings.tips = { list: 1, review: 1 };
    __kerno.save();
  });
  return page;
}
const where = (page) => page.evaluate(() => document.body.dataset.ph);
const go = async (page, k) => { await page.tap(`#pb [data-pb=${k}]`); await page.waitForTimeout(350); };
const back = async (page) => { await page.waitForTimeout(450); await page.evaluate(() => history.back()); await page.waitForTimeout(350); };

test('everything hangs from the bar at the bottom, and nothing from the computer is left on screen', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'home');
  expect(await where(page)).toBe('home');
  for (const s of ['#sbBtn', '#srchBtn', '.cap', '#aiBtn']) await expect(page.locator(s)).toBeHidden();
  await go(page, 'notes');
  await page.locator('#lp .pch', { hasText: 'Todas' }).tap(); // todas, también las que están en una carpeta
  await expect(page.locator('#lp .li')).toHaveCount(await page.evaluate(() => Object.values(__kerno.S().notes).filter((n) => n.blocks.some((b) => b.text.trim())).length));
  await go(page, 'review');
  await expect(page.locator('#rv h1')).toHaveText('Repaso');
  await go(page, 'home');
  await page.tap('#vw [data-phs]');
  await expect(page.locator('#pq')).toBeFocused();
  await expect(page.locator('#pb [data-pb=home]')).toHaveAttribute('aria-current', 'page');
  // todo lo que se toca mide al menos 44 px de alto en la barra
  expect(await page.evaluate(() => Math.min(...[...document.querySelectorAll('#pb button')].map((b) => b.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect(page.errors).toEqual([]);
});

test('folders are at the top of Notes, and a new note is born in the one that is open', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'notes');
  await page.tap('#lp [data-bk=Casa]');
  await expect(page.locator('#lp .li')).toHaveCount(1);
  await go(page, 'new');
  expect(await where(page)).toBe('note');
  await expect(page.locator('#pb')).toBeHidden();
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.keyboard.type('Ferretería');
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].folder)).toBe('Casa');
  await page.tap('#pt [data-pt=back]');
  await expect(page.locator('#lp .li')).toHaveCount(2);
  // desde Inicio, fuera de las carpetas
  await go(page, 'home');
  await go(page, 'new');
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].folder)).toBe('');
});

test('going back with the phone gesture undoes one step at a time', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'home');
  await go(page, 'notes');
  await page.locator('#lp .pch', { hasText: 'Todas' }).tap();
  await page.locator('#lp .li', { hasText: 'Biología' }).tap();
  await page.waitForTimeout(400);
  expect(await where(page)).toBe('note');
  await page.tap('#pt [data-pt=more]');
  await expect(page.locator('#pop')).toBeVisible();
  await back(page);
  await expect(page.locator('#pop')).toBeHidden();
  expect(await where(page)).toBe('note');
  await back(page);
  expect(await where(page)).toBe('notes');
  await back(page); // de todas las notas a las carpetas
  expect(await where(page)).toBe('notes');
  await back(page);
  expect(await where(page)).toBe('home');
  expect(page.errors).toEqual([]);
});

test('the buttons above the keyboard write the format', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'new');
  const tb = (k) => page.tap(`#tb [data-tb=${k}]`), text = () => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text));
  await page.keyboard.type('Plan');
  await tb('task'); // desde el título se sigue en la línea de debajo
  await page.keyboard.type('Comprar pintura');
  expect(await text()).toEqual(['Plan', '- [ ] Comprar pintura']);
  await tb('aa');
  await page.tap('#fmt [data-tb=bold]'); // sin seleccionar nada, la palabra en la que se está
  expect(await text()).toEqual(['Plan', '- [ ] Comprar **pintura**']);
  await page.keyboard.press('End');
  await tb('ul');
  expect(await text()).toEqual(['Plan', '- Comprar **pintura**']);
  await tb('ul');
  expect(await text()).toEqual(['Plan', 'Comprar **pintura**']);
  await tb('add');
  await expect(page.locator('#menu')).toBeVisible();
  await page.locator('#menu .mi', { hasText: 'Título 2' }).tap();
  expect(await text()).toEqual(['Plan', '## Comprar **pintura**']);
  await tb('hide');
  await expect(page.locator('#tb')).toBeHidden();
  expect(page.errors).toEqual([]);
});

test('a task of Home can be moved to another day with two taps', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'notes');
  await go(page, 'home');
  await page.locator('#vw .vi', { hasText: 'Llamar a Ana' }).locator('.vtx').tap();
  await expect(page.locator('#pop b')).toContainText('Llamar a Ana');
  await page.locator('#pop button', { hasText: 'Pasar a hoy' }).tap();
  await expect(page.locator('#toast')).toContainText('hoy');
  expect(await where(page)).toBe('home');
});

test('the computer keeps its sidebar, also in a narrow window', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 640, height: 700 }, locale: 'es-ES' });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await expect(page.locator('#pb')).toBeHidden();
  await page.click('#sbBtn');
  await expect(page.locator('#sb')).toBeInViewport();
});

test('inside another page, where the keyboard cannot be measured, nothing is left under it', async ({ browser }) => {
  const page = await newWindow(browser, PHONE);
  const { createServer } = await import('node:http');
  const { readFileSync } = await import('node:fs');
  const app = readFileSync('desktop-ui/index.html', 'utf8').replace('<meta charset="utf-8">', `<meta charset="utf-8"><script>(${engine})()</script>`);
  const server = createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url === '/app' ? app : '<!doctype html><meta name=viewport content="width=device-width"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh}</style><iframe src="/app"></iframe>'); });
  await new Promise((ok) => server.listen(0, ok));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const f = page.frameLocator('iframe'), edge = 692 - Math.round(780 * 0.446) + 1; // donde empieza el teclado
    await f.locator('[data-ob=skip]').tap();
    await expect(f.locator('textarea.ed')).toBeFocused();
    await page.keyboard.type('Plan');
    for (let i = 0; i < 22; i++) { await page.keyboard.press('Enter'); await page.keyboard.type(`Línea ${i}`); }
    const low = async (s) => { const b = await f.locator(s).boundingBox(); return b.y + b.height; };
    await expect.poll(async () => Math.abs(await low('#tb') - edge)).toBeLessThan(3); // la barra, justo encima cuando acaba de subir
    const tb = await f.locator('#tb').boundingBox();
    expect(await low('#blocks textarea.ed')).toBeLessThan(tb.y);
    await page.keyboard.press('Enter');
    await page.keyboard.type('/');
    await expect(f.locator('#menu')).toBeVisible();
    await page.waitForTimeout(300);
    const line = await f.locator('#blocks textarea.ed').boundingBox(), menu = await f.locator('#menu').boundingBox();
    expect(menu.y).toBeGreaterThanOrEqual(line.y + line.height);
    expect(menu.y + menu.height).toBeLessThanOrEqual(tb.y + 2);
    expect(menu.height).toBeGreaterThan(140);
    await page.keyboard.press('Escape');
    await f.locator('#tb [data-tb=hide]').tap();
    await f.locator('#pt [data-pt=back]').tap();
    await f.locator('#pb [data-pb=notes]').tap();
    await f.locator('#lp [data-bknew]').tap();
    await expect(f.locator('#fn')).toBeFocused();
    await page.waitForTimeout(350);
    expect(await low('#mdl .act')).toBeLessThanOrEqual(edge + 1);
  } finally { server.close(); }
});

test('changing page never shows the note that is behind, and its hints do not follow', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'home');
  // en el mismo fotograma en que se pulsa, la lista ya tapa todo
  const seen = await page.evaluate(() => new Promise((ok) => {
    document.querySelector('#pb [data-pb=notes]').click();
    requestAnimationFrame(() => { const l = getComputedStyle(document.querySelector('#lp')), m = getComputedStyle(document.querySelector('#main')); ok([l.visibility, l.opacity, m.visibility]); });
  }));
  expect(seen).toEqual(['visible', '1', 'hidden']);
  await page.evaluate(() => { const t = document.createElement('div'); t.id = 'tipB'; document.body.append(t); });
  await go(page, 'review');
  await expect(page.locator('#tipB')).toHaveCount(0);
});

test('a finger over the list only scrolls it, and holding a note shows what is inside', async ({ browser }) => {
  const page = await phone(browser);
  await go(page, 'notes');
  const cd = await page.context().newCDPSession(page), send = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const row = page.locator('#lp .li').first(), b = await row.boundingBox(), x = b.x + 90, y = b.y + b.height / 2;
  await send('touchStart', x, y);
  for (let k = 1; k < 8; k++) await send('touchMove', x, y - k * 9);
  await expect(page.locator('#ghost')).toHaveCount(0);
  await expect(page.locator('#lp .lifted')).toHaveCount(0);
  await send('touchEnd');
  await page.waitForTimeout(400);
  const c = await row.boundingBox();
  await send('touchStart', c.x + 90, Math.max(c.y, 150) + 20);
  await page.waitForTimeout(650);
  await send('touchEnd');
  await expect(page.locator('.npk')).toBeVisible();
  await page.waitForTimeout(400);
  const peek = await page.locator('.npk').boundingBox(), menu = await page.locator('#pop').boundingBox();
  expect(peek.y).toBeGreaterThanOrEqual(0);
  expect(peek.y + peek.height).toBeLessThanOrEqual(menu.y);
  await page.locator('.npk-h').tap();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'note');
  await expect(page.locator('.npk')).toHaveCount(0);
});

test('a chart is changed in its own sheet, with the drawing in view', async ({ browser }) => {
  const page = await phone(browser);
  await page.locator('#pb [data-pb=new]').tap();
  await page.keyboard.type('Encuesta');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/gráfico');
  await page.locator('#menu .mi').first().tap();
  await page.tap('[data-ck=bar]');
  await expect(page.locator('#chs input:focus')).toHaveCount(1);
  for (const w of ['Pizza', '12', 'Pasta', '7']) { await page.keyboard.type(w); await page.keyboard.press('Enter'); }
  await expect(page.locator('#blocks .chart')).toContainText('Pasta');
  await page.evaluate(() => document.activeElement.blur());
  await page.locator('#chs [data-cs-ty=compare]').tap();
  await expect(page.locator('#blocks .chart')).toHaveClass(/ch-cmp/); // la segunda columna vacía no borra el dibujo
  await page.locator('#chs [data-cs-ty=donut]').tap();
  await expect(page.locator('#blocks .chart')).toHaveClass(/ch-donut/);
  const chart = await page.locator('#blocks .chart').boundingBox(), sheet = await page.locator('#chs').boundingBox();
  expect(chart.y).toBeLessThan(sheet.y - 100);
  await page.locator('#chs .btn.pri').tap();
  await expect(page.locator('#chs')).toBeHidden();
  await expect(page.locator('#blocks .chart')).toContainText('Pizza');
});

test('the preview of a note shows what matters now, and works without opening it', async ({ browser }) => {
  const page = await phone(browser);
  await page.evaluate(() => {
    const mk = (L, o) => __kerno.mkNote(L, o);
    mk(['Mudanza', '- [ ] Limpiar', '- [ ] Pagar la luz 1/12/2020', '- [ ] Avisar al casero mañana', '- [x] Buscar furgoneta']);
    mk(['Acta', 'Reunión de vecinos sobre la fachada y el ascensor.', 'Nadie pone pegas.', 'Se habla de plantas.', 'Alguien se queja.', 'Más tarde se cena.', 'Un vecino se va.', 'Acuerdo: cada piso paga 240 €.']);
    mk(['Nada', '']);
    __kerno.save();
  });
  await go(page, 'notes');
  await page.locator('#lp .pch', { hasText: 'Todas' }).tap();
  const cd = await page.context().newCDPSession(page);
  const hold = async (t) => {
    const li = page.locator('#lp .li', { hasText: t }).first();
    await li.scrollIntoViewIfNeeded();
    const b = await li.boundingBox();
    await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + 90, y: b.y + b.height / 2 }] });
    await page.waitForTimeout(650);
    await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.npk')).toBeVisible();
  };
  const off = async () => { await page.waitForTimeout(300); await page.touchscreen.tap(180, 3); await page.waitForTimeout(400); };
  // lo atrasado primero, luego lo que tiene día y al final lo que no
  await hold('Mudanza');
  await expect(page.locator('.pk-r > span')).toHaveText(['Pagar la luz', 'Avisar al casero', 'Limpiar']);
  await expect(page.locator('.pk-r.late')).toHaveCount(1);
  await page.locator('.pk-r .vck').first().tap();
  await expect(page.locator('.pk-r.dn')).toHaveText(/Pagar la luz/);
  await expect(page.locator('#pop')).toBeVisible();
  expect(await page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === 'Mudanza').blocks[2].text)).toContain('[x]');
  await off();
  // de un texto largo, de qué va y lo que se acordó
  await hold('Acta');
  await expect(page.locator('.npk')).toContainText('Reunión de vecinos');
  await expect(page.locator('.npk')).toContainText('240 €');
  await expect(page.locator('.pk-t')).toHaveCount(5);
  await off();
  // una tarjeta se responde sin entrar, y se repasa desde ahí
  await hold('Biología');
  await expect(page.locator('.npk')).not.toContainText('La mitocondria');
  await page.locator('[data-pk-ans]').tap();
  await expect(page.locator('.npk')).toContainText('La mitocondria');
  await page.locator('[data-pk-rev]').tap();
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'study');
  expect(page.errors).toEqual([]);
});

test('the trash is one more list, and its arrow goes back to the notes', async ({ browser }) => {
  const page = await phone(browser);
  await page.evaluate(() => { const n = __kerno.mkNote(['Old list', 'Something']); __kerno.trash(n.id); });
  await page.tap('#pb [data-pb=notes]');
  await page.waitForTimeout(300);
  await page.locator('#lp .ph-more').last().tap();
  await page.locator('#pop button', { hasText: /Trash|Papelera/ }).tap();
  await expect(page.locator('#lp .li.tr')).toHaveCount(1);
  // its date is read whole and its buttons are as big as a finger
  const s = await page.locator('#lp .li.tr small').evaluate((e) => e.scrollWidth - e.clientWidth);
  expect(s).toBeLessThanOrEqual(1);
  expect((await page.locator('[data-res]').boundingBox()).height).toBeGreaterThanOrEqual(38);
  await page.tap('#lpX');
  await page.waitForTimeout(300);
  await expect(page.locator('#lp .li.tr')).toHaveCount(0);
});

// Android can make every letter bigger. The page only sees its effect: text grows and the rest of the style does not.
test('with larger letters in the system, boxes, tips and chart numbers stay level with their text', async ({ browser }) => {
  const { newWindow, closeWindows, engine, DESK } = await import('./helper.mjs');
  const page = await newWindow(browser, { viewport: { width: 384, height: 720 }, screen: { width: 384, height: 832 }, hasTouch: true, isMobile: true, locale: 'es-ES' });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=skip]');
  const far = async (size) => {
    await page.addStyleTag({ content: `html{text-size-adjust:${size}%!important}` });
    await page.evaluate(() => { dispatchEvent(new Event('resize')); const T = '`'.repeat(3); __kerno.openNote(__kerno.mkNote(['Casa', '- [ ] Pan', '- Leche', '> [!consejo] Un consejo', T + 'chart\nbar\n|  |  |\n| --- | --- |\n| Luz | 40 |\n| Agua | 25 |\n' + T]).id); });
    await page.waitForTimeout(500);
    return page.evaluate(() => {
      const mid = (e) => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; };
      const line = (e) => { const r = document.createRange(); r.selectNodeContents(e); return mid(r); };
      const B = [...document.querySelectorAll('#blocks > .blk')], tr = document.querySelector('.ch-tr');
      return [mid(B[1].querySelector('.cb')) - line(B[1].querySelector('.c')), mid(B[3].querySelector('.coi')) - line(B[3].querySelector('.cot')), mid(tr.querySelector('.ch-v')) - mid(tr)].map((x) => Math.abs(x));
    });
  };
  for (const size of [100, 130, 160]) for (const d of await far(size)) expect(d, `${size} %`).toBeLessThan(2.2);
  await closeWindows();
});

test('a tap as soon as Kerno opens is never lost', async ({ browser }) => {
  const page = await newWindow(browser, PHONE);
  await page.addInitScript(() => { performance.now = () => 5; }); // the app has just started, however slow this computer is
  await start(page);
  await page.evaluate(() => __kerno.openView());
  await page.locator('#vw [data-phm]').first().tap();
  await expect(page.locator('#pop')).toBeVisible();
  await page.goBack();
  await page.locator('#vw [data-phs]').first().tap();
  await expect(page.locator('#pal')).toBeVisible();
});

test('Home, Notes and Review have no title in sight: tabs and buttons share the first line, and nothing is on top of anything', async ({ browser }) => {
  for (const [width, lang] of [[384, 'es-ES'], [320, 'en-GB']]) {
    const page = await newWindow(browser, { viewport: { width, height: 800 }, isMobile: true, hasTouch: true, locale: lang });
    await page.addInitScript(engine);
    await page.goto(DESK);
    await page.click('[data-ob=skip]');
    // a tag brings a third button to Notes
    await page.evaluate(() => { const S = __kerno.S(), t = Date.now(); S.settings.tips = false; S.notes.q = { id: 'q', blocks: [{ id: 'q0', text: '# One', indent: 0 }, { id: 'q1', text: 'text #tag', indent: 0 }], created: t, updated: t, folder: 'Work', tags: [] }; S.folders = ['Work']; __kerno.save(); });
    await page.tap('#pt [data-pt=back]');
    for (const [k, head, tab] of [['home', '#vw .vwrap>h1', '#vw .vtabs button'], ['notes', '#lp .ph-h', '#lp .pch'], ['review', '#rv .rvh-top', '#rv .rvhome-hero h2, #rv .rvhome-empty']]) {
      await page.locator(`#pb [data-pb=${k}]`).tap();
      await page.waitForTimeout(450);
      const r = await page.evaluate(([head, tab]) => {
        const h = document.querySelector(head), t = h.matches('h1') ? h : h.querySelector('h1'), B = (e) => e.getBoundingClientRect(), seen = [...h.querySelectorAll('button:not([hidden])')].map(B), strip = document.querySelector(tab).parentElement;
        return { name: t.textContent, sight: h === t ? parseFloat(getComputedStyle(t).fontSize) : B(t).width, buttons: seen.map((b) => [b.left, b.right, b.top + b.height / 2]), tab: B(document.querySelector(tab)), strip: B(strip).right, w: innerWidth };
      }, [head, tab]);
      expect(r.name.trim(), k).not.toBe(''); // still there for a screen reader
      expect(r.sight, k).toBeLessThanOrEqual(1);
      expect(r.buttons.length, k).toBe({ home: 2, notes: 3, review: 1 }[k]);
      expect(Math.max(...r.buttons.map((b) => b[1])), k).toBeLessThanOrEqual(r.w);
      if (k !== 'review') {
        expect(Math.abs(r.tab.y + r.tab.height / 2 - r.buttons[0][2]), `${k}: same line`).toBeLessThan(3);
        expect(r.strip, `${k}: the tabs end where the buttons start`).toBeLessThanOrEqual(Math.min(...r.buttons.map((b) => b[0])) + 2);
      }
    }
    // inside a folder its name is there
    await page.locator('#pb [data-pb=notes]').tap();
    await page.locator('#lp [data-bk=Work]').tap();
    await expect(page.locator('#lp h1')).toHaveText('Work');
    expect((await page.locator('#lp h1').boundingBox()).height).toBeGreaterThan(20);
  }
});

test('the tabs of Home and Notes are one pill: what is chosen slides, and with large letters they all still fit', async ({ browser }) => {
  for (const [lang, z] of [['es-ES', 1], ['es-ES', 1.3], ['en-GB', 1.3]]) {
    const page = await newWindow(browser, { viewport: { width: 384, height: 800 }, isMobile: true, hasTouch: true, locale: lang });
    await page.addInitScript(engine);
    await page.goto(DESK);
    await page.click('[data-ob=skip]');
    await page.evaluate(() => { __kerno.S().settings.tips = false; });
    if (z > 1) await page.addStyleTag({ content: `body.ph .hd0 .vtabs button,body.ph #lp .hd0+.pcw .pch{font-size:calc(var(--plf,14px)*${z})!important}` });
    await page.tap('#pt [data-pt=back]');
    await page.waitForTimeout(500);
    const look = (s) => page.evaluate((s) => {
      const p = document.querySelector(s), B = (e) => e.getBoundingClientRect(), on = p.querySelector('[aria-selected=true]'), t = p.querySelector('.pl-t');
      return { fits: p.scrollWidth <= p.clientWidth + 1, moving: t.getAnimations().length, off: Math.abs(B(t).left - B(on).left) + Math.abs(B(t).width - B(on).width), size: parseFloat(getComputedStyle(on).fontSize) };
    }, s);
    const home = await look('#vw .vtabs');
    expect(home).toMatchObject({ fits: true, moving: 0 });
    expect(home.off).toBeLessThan(1);
    expect(home.size).toBeGreaterThanOrEqual(13);
    // it leaves from where it was
    const x = await page.evaluate(() => { const L = (s) => document.querySelector(s).getBoundingClientRect().left, was = L('.pl-t'); document.querySelector('[data-vt=tasks]').click(); const t = document.querySelector('#vw .pl-t'), a = t.getAnimations(); return { was, now: L('#vw .pl-t'), n: a.length }; });
    expect(x.n).toBe(1);
    expect(Math.abs(x.now - x.was)).toBeLessThan(8);
    await expect.poll(async () => (await look('#vw .vtabs')).moving).toBe(0);
    expect((await look('#vw .vtabs')).off).toBeLessThan(1);
    // drawn again without changing tab, it does not move
    expect(await page.evaluate(() => { __kerno.save(); __kerno.openView?.('tasks'); return document.querySelector('#vw .pl-t').getAnimations().length; })).toBe(0);
    await page.locator('#pb [data-pb=notes]').tap();
    await page.waitForTimeout(400);
    const notes = await look('#lp .pcs');
    expect(notes).toMatchObject({ fits: true, moving: 0 });
    expect(notes.size).toBe(home.size);
  }
});

test('the pill is dragged too: it follows the finger, says each step, and stays on the nearest one', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 800 }, isMobile: true, hasTouch: true, locale: 'en-GB' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => { __kerno.S().settings.tips = false; window.__v = 0; Navigator.prototype.vibrate = () => { window.__v++; return true; }; });
  await page.tap('#pt [data-pt=back]');
  await page.waitForTimeout(500);
  const cd = await page.context().newCDPSession(page), send = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const mid = async (s) => { const b = await page.locator(s).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b.width]; };
  const drag = async (from, to, n = 12) => { await send('touchStart', from[0], from[1]); for (let k = 1; k <= n; k++) await send('touchMove', from[0] + (to[0] - from[0]) * k / n, from[1]); };
  const tab = () => page.evaluate(() => document.querySelector('#vw [data-vt][aria-selected=true]').dataset.vt);
  const today = await mid('[data-vt=today]'), tasks = await mid('[data-vt=tasks]'), ideas = await mid('[data-vt=ideas]');
  await page.evaluate(() => { __v = 0; });
  await drag(today, [tasks[0] + 8]);
  expect(await tab()).toBe('today'); // nothing changes until it is let go
  const held = await mid('#vw .pl-t');
  expect(Math.abs(held[0] - tasks[0])).toBeLessThan(18);
  await expect(page.locator('#vw .near')).toHaveAttribute('data-vt', 'tasks');
  expect(await page.evaluate(() => __v)).toBe(2); // Calendar and Tasks
  await send('touchEnd');
  await expect.poll(tab).toBe('tasks');
  await expect.poll(async () => Math.abs((await mid('#vw .pl-t'))[0] - (await mid('[data-vt=tasks]'))[0])).toBeLessThan(1);
  // further than the end, it stays inside
  await drag(tasks, [380]);
  expect(Math.abs((await mid('#vw .pl-t'))[0] - ideas[0])).toBeLessThan(1);
  await send('touchEnd');
  await expect.poll(tab).toBe('ideas');
  // a little and back: it stays where it was
  await drag(ideas, [ideas[0] - 14], 4);
  await send('touchEnd');
  await page.waitForTimeout(450);
  expect(await tab()).toBe('ideas');
  expect(Math.abs((await mid('#vw .pl-t'))[0] - ideas[0])).toBeLessThan(1);
  await expect(page.locator('#vw .held, #vw .near')).toHaveCount(0);
  // and in Notes
  await page.locator('#pb [data-pb=notes]').tap();
  await page.waitForTimeout(500);
  await drag(await mid('#lp .pch >> nth=0'), await mid('#lp .pch >> nth=2'));
  await send('touchEnd');
  await expect(page.locator('#lp .pch >> nth=2')).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});
