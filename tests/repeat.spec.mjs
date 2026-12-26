// Tasks that repeat: said as people say them, ticked, undone, chosen in the calendar and shown on their days.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const NOW = new Date('2027-01-12T09:41:00+01:00'); // a Tuesday
async function open(browser, locale = 'es-ES', o = {}) {
  const page = await newWindow(browser, { locale, timezoneId: 'Europe/Madrid', ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.clock.install({ time: NOW });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  return page;
}
const note = (page, L) => page.evaluate((L) => { __kerno.openNote(__kerno.mkNote(L).id); }, L);
const line = (page, k) => page.evaluate((k) => { const b = __kerno.S().notes[__kerno.cur()].blocks[k], f = (d) => { const x = new Date(d); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].join('-'); }; return `${b.text} → ${b.nx ? f(b.nx) : '-'} · ${(b.dh || []).map(f).join(' ')}`; }, k);
const read = (page, L) => page.evaluate((L) => L.map((t) => {
  const R = __kerno.rep, r = R.of(t), f = (d) => { const x = new Date(d); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].join('-'); };
  if (!r) return `${t} → none`;
  const a = R.first(r, Date.now()), b = R.step(r, a, new Date(a).getDate());
  return `${t} → ${f(a)} ${f(b)}`;
}), L);
const check = async (page, want) => expect(await read(page, want.map((x) => x.split(' → ')[0]))).toEqual(want);

test('what is said in Spanish', async ({ browser }) => {
  await check(await open(browser), `Sacar la basura cada lunes → 2027-1-18 2027-1-25
Regar cada tres días → 2027-1-12 2027-1-15
Pagar el alquiler el día 1 de cada mes → 2027-2-1 2027-3-1
Gimnasio los martes y jueves → 2027-1-12 2027-1-14
Llamar a mamá todos los domingos → 2027-1-17 2027-1-24
Informe cada dos semanas → 2027-1-12 2027-1-26
Copia el último día de cada mes → 2027-1-31 2027-2-28
Trabajo de lunes a viernes → 2027-1-12 2027-1-13
Seguro cada 5 de marzo → 2027-3-5 2028-3-5
Preparar los lunes negros de la historia → none
Comprar un regalo para cada persona → none
Revisar todos los informes → none`.split('\n'));
});

test('what is said in English', async ({ browser }) => {
  await check(await open(browser, 'en-GB'), `Take the bins out every Monday → 2027-1-18 2027-1-25
Water the plants every 3 days → 2027-1-12 2027-1-15
Pay rent on the 1st of every month → 2027-2-1 2027-3-1
Gym every Tue and Thu → 2027-1-12 2027-1-14
Call mum every other Sunday → 2027-1-17 2027-1-31
Standup every weekday at 9:30 → 2027-1-12 2027-1-13
Change sheets weekly → 2027-1-12 2027-1-19
Write the weekly report → none
Buy a monthly pass for Ana → none`.split('\n'));
});

test('ticked, it stays ticked and says when it is back; again, it is not done', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Sacar la basura cada lunes', '- [ ] Pagar el día 31 de cada mes']);
  const box = page.locator('#blocks .cb').first(), chip = page.locator('#blocks .kc').first();
  await box.click();
  await page.clock.runFor(600);
  await expect(box).toHaveAttribute('aria-checked', 'true');
  await expect(chip).toHaveText('vuelve lun, 25 ene');
  expect(await line(page, 1)).toBe('- [ ] Sacar la basura cada lunes → 2027-1-25 · 2027-1-12');
  for (let k = 0; k < 4; k++) { await box.click(); await page.clock.runFor(600); } // no week is skipped by touching it many times
  await expect(box).toHaveAttribute('aria-checked', 'true');
  expect(await line(page, 1)).toBe('- [ ] Sacar la basura cada lunes → 2027-1-25 · 2027-1-12');
  await box.click();
  await page.clock.runFor(600);
  await expect(box).toHaveAttribute('aria-checked', 'false');
  expect(await line(page, 1)).toBe('- [ ] Sacar la basura cada lunes → 2027-1-18 · ');
  expect(page.errors).toEqual([]);
});

test('opened again, the next one is in its place, and only one can be done ahead', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Sacar la basura cada lunes', '- [ ] Pagar el día 31 de cada mes']);
  const box = page.locator('#blocks .cb').first();
  await box.click();
  await page.clock.runFor(600);
  await page.clock.setSystemTime(new Date('2027-01-13T10:00:00+01:00')); // the next day, or Kerno opened again
  await page.evaluate(() => { const c = __kerno.cur(); __kerno.openNote(Object.keys(__kerno.S().notes).find((k) => k !== c)); __kerno.openNote(c); });
  await page.clock.runFor(300);
  await expect(box).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#blocks .kc').first()).toHaveText('lun, 25 ene');
  await box.click(); // the one of the 18th is already done
  await expect(page.locator('#toast')).toHaveText('Ya está hecha · toca lun, 25 ene');
  await expect(box).toHaveAttribute('aria-checked', 'false');
  await page.clock.setSystemTime(new Date('2027-02-03T10:00:00+01:00')); // nine days late
  await box.click();
  await page.clock.runFor(600);
  expect(await line(page, 1)).toBe('- [ ] Sacar la basura cada lunes → 2027-2-8 · 2027-1-12 2027-1-25');
  await page.locator('#blocks .cb').nth(1).click();
  await page.clock.runFor(600);
  expect(await line(page, 2)).toContain('→ 2027-2-28');
  await page.locator('#blocks .kc').first().click(); // and the days it was done
  await expect(page.locator('.dpk-t')).toHaveText('Hecha 2 veces');
  await page.click('[data-dm="-1"]');
  await expect(page.locator('.dpk-g .dh')).toHaveCount(2);
  expect(page.errors).toEqual([]);
});

test('how often is chosen in the calendar, and can be taken away', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Regar mañana a las 9']);
  await page.locator('#blocks .kc').click();
  await page.click('[data-rgo]');
  await page.click('[data-rd="1"]');
  await page.click('[data-rd="4"]');
  await page.click('[data-rok]');
  expect(await line(page, 1)).toMatch(/^- \[ \] Regar cada lunes y jueves a las 9 → 2027-1-14/);
  await page.locator('#blocks .kc').click();
  await page.click('[data-rgo]');
  await page.locator('.dpk-r button').first().click();
  expect(await line(page, 1)).not.toContain('cada');
  expect(page.errors).toEqual([]);
});

test('Home and the calendar show the next times and the days done', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Tomar la pastilla cada día']);
  await page.keyboard.press('Control+Period');
  await page.clock.runFor(400);
  await page.click('#sb [data-nav=today]');
  await page.clock.runFor(400);
  await expect(page.locator('#vw .vi')).toHaveCount(1);
  await page.locator('#vw .vi .vck, #vw .vi [role=checkbox]').first().click();
  await page.clock.runFor(1500);
  expect(await line(page, 1)).toBe('- [ ] Tomar la pastilla cada día → 2027-1-13 · 2027-1-12');
  await page.click('[data-vt=cal]');
  await page.clock.runFor(400);
  await expect(page.locator('#vw .cday .vi.dn')).toHaveCount(1);
  await page.locator('#vw .cd[aria-label*="20 de enero"]').click();
  await page.clock.runFor(400);
  await expect(page.locator('#vw .cday .vi')).toHaveCount(1);
  await expect(page.locator('#vw .cday .vi [role=checkbox]')).toHaveCount(0);
  await page.locator('#vw .cd[aria-label*="12 de enero"]').click();
  await page.clock.runFor(400);
  await page.locator('#vw .cday .vi [role=checkbox]').click(); // not done after all: it is for today again
  await page.clock.runFor(1500);
  expect(await line(page, 1)).toBe('- [ ] Tomar la pastilla cada día → 2027-1-12 · ');
  expect(page.errors).toEqual([]);
});

test('a copy of the note starts from zero', async ({ browser }) => {
  const page = await open(browser);
  await note(page, ['Casa', '- [ ] Sacar la basura cada lunes']);
  await page.locator('#blocks .cb').first().click();
  await page.clock.runFor(1000);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Duplicar');
  await page.clock.runFor(300);
  await page.keyboard.press('Enter');
  await page.clock.runFor(500);
  expect(await page.evaluate(() => Object.values(__kerno.S().notes).filter((n) => /copia/.test(n.blocks[0].text)).map((n) => n.blocks[1].dh))).toEqual([undefined]);
});
