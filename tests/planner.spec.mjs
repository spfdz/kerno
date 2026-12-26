// Home as a planner: write what you have to do, move it to another day, see the month or the week.
import { test, expect } from '@playwright/test';
import { DESK, engine, note, lines, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const NOW = new Date('2027-01-12T09:41:00+01:00'); // a Tuesday
async function open(browser, o = {}) {
  const page = await newWindow(browser, { locale: 'es-ES', timezoneId: 'Europe/Madrid', viewport: { width: 1280, height: 800 }, ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.clock.install({ time: NOW });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  return page;
}
const home = async (page, tab = 'today') => {
  if (!(await page.locator('#vw').isVisible())) {
    await page.waitForTimeout(300);
    await page.evaluate(() => document.activeElement.blur());
    if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) { await page.keyboard.press('Control+Period'); await page.waitForTimeout(350); }
    await page.click('#sb [data-nav=today]');
    await expect(page.locator('#vw')).toBeVisible();
    await expect(page.locator('.vtabs [aria-selected=true]')).toBeFocused();
  }
  await page.click(`[data-vt=${tab}]`);
};
const inbox = (page) => page.evaluate(() => { const n = Object.values(__kerno.S().notes).find((n) => n.inbox); return n ? n.blocks.map((b) => b.text) : null; });
const add = async (page, t) => { await page.locator('.qa-f').fill(t); await page.keyboard.press('Enter'); };
const close = async (page) => { expect(page.errors).toEqual([]); await page.context().close(); };

test('what is written in Home finds its day, and undo takes it back', async ({ browser }) => {
  const page = await open(browser);
  await home(page);
  // it is enough to start writing
  await page.keyboard.type('Dentista el jueves a las 5');
  await expect(page.locator('.qa-f')).toBeFocused();
  await expect(page.locator('.qa-w')).toContainText('jue, 14 ene · 17:00');
  await page.keyboard.press('Enter');
  await expect(page.locator('#vw .vi', { hasText: 'Dentista' })).toContainText('17:00');
  await expect(page.locator('.qa-f')).toBeFocused();
  await add(page, 'comprar pan');
  await expect(page.locator('#vw .vsec').first().locator('.vi')).toContainText('Comprar pan');
  await add(page, 'Idea: una cena en la terraza');
  await add(page, 'Cita el día 3');
  expect(await inbox(page)).toEqual(['Pendientes', '- Dentista el jueves a las 5', '- [ ] Comprar pan el 12 de enero', 'Idea: Una cena en la terraza', '- Cita el 3 de febrero']);
  await page.locator('#toast button').click();
  expect(await inbox(page)).toHaveLength(4);
  await page.click('[data-vt=ideas]');
  await expect(page.locator('.icard')).toContainText('Una cena en la terraza');
  await add(page, 'aprender a hacer pan');
  await expect(page.locator('.icard')).toHaveCount(2);
  await page.click('[data-vt=tasks]');
  await add(page, 'Ordenar las fotos');
  await expect(page.locator('.vsec', { hasText: 'Sin fecha' })).toContainText('Ordenar las fotos');
  expect((await inbox(page)).at(-1)).toBe('- [ ] Ordenar las fotos');
  // two days are two things; one day with two verbs is what was written
  await page.locator('.qa-f').fill('Mañana llamar a Ana y el jueves a las 5 dentista');
  await expect(page.locator('.qa-w')).toHaveText('2 cosas');
  await page.keyboard.press('Enter');
  expect((await inbox(page)).slice(-2)).toEqual(['- [ ] Mañana llamar a Ana', '- [ ] El jueves a las 5 dentista']); // in Tasks everything is a task
  await add(page, 'Mañana comprar pan y llamar a Luis');
  expect((await inbox(page)).at(-1)).toBe('- [ ] Mañana comprar pan y llamar a Luis');
  // a pasted list becomes one line each
  await page.evaluate(() => { const f = document.querySelector('.qa-f'), d = new DataTransfer(); d.setData('text/plain', 'Uno\n- Dos\n\n[ ] Tres'); f.focus(); f.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  expect((await inbox(page)).slice(-3)).toEqual(['- [ ] Uno', '- [ ] Dos', '- [ ] Tres']);
  await close(page);
});

test('a task moves from its menu: tomorrow, another day, no day', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Llamar al fontanero el viernes a las 10', '- [ ] Regar el 10 de enero', '- [ ] Barrer el 9 de enero']);
  await home(page, 'tasks');
  const row = (t) => page.locator('#vw .vi', { hasText: t });
  await row('fontanero').hover();
  await row('fontanero').locator('[data-more]').click();
  await page.locator('#pop button', { hasText: 'Pasar a mañana' }).click();
  expect((await lines(page))[1]).toBe('- [ ] Llamar al fontanero el 13 de enero a las 10');
  await expect(row('fontanero')).toContainText('Mañana · 10:00');
  await page.locator('#toast button').click();
  expect((await lines(page))[1]).toBe('- [ ] Llamar al fontanero el viernes a las 10');
  // the same menu with the right button, and the small calendar with the keyboard
  await row('fontanero').click({ button: 'right' });
  await page.locator('#pop button', { hasText: 'Elegir otro día' }).click();
  await expect(page.locator('.dpk [aria-pressed=true]')).toHaveText('15');
  await expect(page.locator('.dpk [aria-pressed=true]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  expect((await lines(page))[1]).toBe('- [ ] Llamar al fontanero el 23 de enero a las 10');
  await expect(page.locator('.vsec', { hasText: 'Más adelante' })).toContainText('Llamar al fontanero');
  // what is late goes to today in one go, and comes back in one go
  await page.locator('.vall').click();
  await expect(page.locator('.vsec.late')).toHaveCount(0);
  expect((await lines(page)).slice(2)).toEqual(['- [ ] Regar el 12 de enero', '- [ ] Barrer el 12 de enero']);
  await page.locator('#toast button').click();
  await expect(page.locator('.vsec.late .vi')).toHaveCount(2);
  await row('Regar').click({ button: 'right' });
  await page.locator('#pop button', { hasText: 'Eliminar' }).click();
  await expect(row('Regar')).toHaveCount(0);
  await page.locator('#toast button').click();
  expect(await lines(page)).toEqual(['Casa', '- [ ] Llamar al fontanero el 23 de enero a las 10', '- [ ] Regar el 10 de enero', '- [ ] Barrer el 9 de enero']);
  await close(page);
});

test('the week shows every word, and things are dragged from day to day', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Semana', '- [ ] Preparar la presentación del jueves 14 de enero', '- [ ] Llevar el coche al taller el 13 de enero', '| Qué | Día | Hecho |\n| --- | --- | --- |\n| Informe | 15/1/2027 |  |']);
  await page.evaluate(() => { const n = __kerno.S().notes[__kerno.cur()]; n.blocks[3].ct = ['text', 'date', 'check']; __kerno.save(); });
  await home(page, 'cal');
  const drag = async (from, to) => {
    const a = await from.boundingBox(), b = await to.boundingBox();
    await page.mouse.move(a.x + 40, a.y + 8); await page.mouse.down();
    await page.mouse.move(a.x + 50, a.y + 20, { steps: 3 });
    await expect(page.locator('.vgh')).toBeVisible();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height - 12, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('.vgh')).toHaveCount(0);
  };
  const cell = (d) => page.locator(`#vw :is(.cd,.wd)[data-day="${+new Date(`2027-01-${d}T00:00:00+01:00`)}"]`);
  await drag(page.locator('.ce', { hasText: 'Llevar el coche' }), cell(20));
  expect((await lines(page))[2]).toBe('- [ ] Llevar el coche al taller el 20 de enero');
  await expect(cell(20)).toContainText('Llevar el coche');
  await page.click('[data-cv=week]');
  await page.click('[data-cm="0"]');
  await expect(page.locator('.wd')).toHaveCount(7);
  await expect(page.locator('.wd.td')).toContainText('12');
  const full = await page.locator('.wi .vtx').evaluateAll((L) => L.every((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1));
  expect(full).toBe(true);
  await drag(page.locator('.wi', { hasText: 'Informe' }), cell(16));
  expect((await lines(page))[3]).toContain('16/1/2027');
  await expect(cell(16)).toContainText('Informe');
  // dropping it where it was changes nothing, and Escape lets it go
  await drag(page.locator('.wi', { hasText: 'Informe' }), cell(16));
  expect((await lines(page))[3]).toContain('16/1/2027');
  // a tick stays in its place, and the choice of week is remembered
  await page.locator('.wi', { hasText: 'Preparar' }).locator('.vck').click();
  await expect(page.locator('.wi.dn', { hasText: 'Preparar' })).toBeVisible();
  expect((await lines(page))[1]).toMatch(/^- \[x\]/);
  await page.click('[data-vt=today]');
  await page.click('[data-vt=cal]');
  await expect(page.locator('.wk')).toBeVisible();
  // a day of the week, and what is written goes to that day
  await cell(17).locator('.wh').click();
  await expect(page.locator('.qa-f')).toBeFocused();
  await add(page, 'Comida con los abuelos a las 14:00');
  await expect(cell(17)).toContainText('14:00');
  await close(page);
});

test('the count of the sidebar is what Today shows, and what is over does not count', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Cosas', 'Reunión el 11 de enero a las 10:00', 'Dentista el 12 de enero a las 18:00', '- [ ] Pagar el 9 de enero', '- [x] Barrer el 12 de enero']);
  await home(page);
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) { await page.keyboard.press('Control+Period'); await page.waitForTimeout(350); }
  await expect(page.locator('#sb [data-nav=today] .badge')).toHaveText('2');
  await expect(page.locator('#vw .vi')).toHaveCount(2);
  await close(page);
});

test('the same small calendar everywhere: a date in a note, a table, the exam, the menu', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Viaje', 'Reservar el hotel antes del viernes', '| Qué | Día |\n| --- | --- |\n| Vuelo | 15/1/2027 |', '']);
  await page.locator('.kc[data-kc=cal]').click();
  await page.locator('.dpk-g button:not(.out)', { hasText: /^20$/ }).click();
  expect((await lines(page))[1]).toBe('Reservar el hotel antes del 20 de enero');
  await expect(page.locator('.kc[data-kc=cal]')).toContainText('mié, 20 ene');
  await page.locator('.kc[data-kc=cal]').click();
  await page.locator('[data-dmore]').click();
  await expect(page.locator('#vw .cd.sel')).toContainText('20');
  await page.keyboard.press('Escape');
  await page.locator('#blocks .tdt').click();
  await page.locator('.tdp').first().click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  expect((await lines(page))[2]).toContain('16/1/2027');
  await page.locator('#blocks > .blk').nth(3).click();
  await page.keyboard.type('Pasar a verlo el /elegir un d');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await expect(page.locator('.dpk')).toBeVisible();
  await page.keyboard.press('PageDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks textarea')).toHaveValue('Pasar a verlo el 12 de febrero ');
  await page.evaluate(() => __kerno.settingsDialog('repaso'));
  const f = page.locator('#setp input[type=date]'), b = await f.boundingBox();
  await page.mouse.click(b.x + b.width - 14, b.y + b.height / 2);
  await page.locator('.dpk-g button:not(.out)', { hasText: /^25$/ }).click();
  expect(await page.evaluate(() => __kerno.S().settings.exam)).toBe('2027-01-25');
  await close(page);
});

test('on a phone nothing overflows and the week is a list', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  await note(page, ['Cosas', '- [ ] Preparar una presentación bastante larga para el jueves a las 10', '- [ ] Pagar el 9 de enero']);
  await page.click('#pt [data-pt=back]');
  for (const t of ['today', 'cal', 'tasks', 'ideas']) {
    await page.click(`[data-vt=${t}]`);
    for (const v of t === 'cal' ? ['month', 'week'] : ['']) {
      if (v) await page.click(`[data-cv=${v}]`);
      expect(await page.evaluate(() => document.querySelector('#vw').scrollWidth - document.querySelector('#vw').clientWidth), t + v).toBeLessThanOrEqual(0);
    }
  }
  await page.click('[data-vt=cal]');
  const x = await page.locator('.wd').evaluateAll((L) => new Set(L.map((e) => Math.round(e.getBoundingClientRect().left))).size);
  expect(x).toBe(1);
  await close(page);
});

test('hundreds of tasks open at once, and are shown in parts', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Muchas', ...Array.from({ length: 300 }, (_, i) => `- [ ] Tarea ${i + 1} el 14 de enero`)]);
  await home(page, 'tasks');
  await expect(page.locator('#vw .vi')).toHaveCount(120);
  await page.locator('[data-vmore]').click();
  await expect(page.locator('#vw .vi')).toHaveCount(300);
  await page.click('[data-vt=cal]');
  await page.click('[data-cv=week]');
  await expect(page.locator('.wd [data-vmore]')).toBeVisible();
  await close(page);
});

test('bringing back a deleted line never writes it twice', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Llamar al fontanero el viernes', '- [ ] Regar']);
  await home(page, 'tasks');
  await page.locator('#vw .vi', { hasText: 'fontanero' }).click({ button: 'right' });
  await page.locator('#pop button', { hasText: 'Eliminar' }).click();
  expect(await lines(page)).toEqual(['Casa', '- [ ] Regar']);
  // two taps in a row on «Deshacer»
  await page.evaluate(() => { const b = document.querySelector('#toast button'); b.click(); b.click(); });
  expect(await lines(page)).toEqual(['Casa', '- [ ] Llamar al fontanero el viernes', '- [ ] Regar']);
  // and a note that already had it twice repairs itself when opened
  await page.evaluate(() => { const n = __kerno.mkNote(['Doble', 'Una', 'Otra']); n.blocks.push({ ...n.blocks[1] }, { ...n.blocks[2], text: 'Distinta' }); __kerno.openNote(n.id); });
  expect(await lines(page)).toEqual(['Doble', 'Una', 'Otra', 'Distinta']);
  expect(await page.evaluate(() => { const B = __kerno.S().notes[__kerno.cur()].blocks; return new Set(B.map((b) => b.id)).size === B.length; })).toBe(true);
});
