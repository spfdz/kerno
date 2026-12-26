// Dates and times said as people say them, and moving a line to another day without touching the rest of it.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const NOW = new Date('2027-01-12T09:41:00+01:00'); // a Tuesday
async function open(browser, locale) {
  const page = await newWindow(browser, { locale, timezoneId: 'Europe/Madrid' });
  await page.clock.install({ time: NOW });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  return page;
}
const read = (page, L) => page.evaluate((L) => L.map((t) => { const w = __kerno.when(t), d = w.d && new Date(w.d); return `${t} → ${d ? [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-') : 'none'} ${w.t || '-'}`; }), L);

test('Spanish', async ({ browser }) => {
  const page = await open(browser, 'es-ES');
  const want = `Llamar a Marta el viernes a las 10 → 2027-1-15 10:00
Dentista el jueves a las 5 → 2027-1-14 17:00
Dentista el jueves a las 5 y media → 2027-1-14 17:30
Dentista el jueves a las 6 menos cuarto → 2027-1-14 17:45
Llamar el lunes a las 8 de la mañana → 2027-1-18 08:00
Cena mañana a las 9 de la noche → 2027-1-13 21:00
Cena mañana a las 9 → 2027-1-13 21:00
Cine el viernes a las 10:30 → 2027-1-15 22:30
Cena el viernes 21:30 → 2027-1-15 21:30
Comida el domingo al mediodía → 2027-1-17 12:00
Reunión viernes 22 → 2027-1-22 -
Reunión el viernes 22 a las 9:30 → 2027-1-22 09:30
Reunión de 10:00 a 11:30 el jueves → 2027-1-14 10:00
Cita el día 15 → 2027-1-15 -
Cita el día 3 → none -
Mañana por la mañana comprar pan → 2027-1-13 -
Salgo por la mañana → none -
Esta mañana he ido al banco → 2027-1-12 -
Pasado mañana, médico → 2027-1-14 -
Renovar el DNI dentro de 3 días → 2027-1-15 -
Entrega dentro de dos semanas → 2027-1-26 -
Pagar el seguro dentro de un mes → 2027-2-12 -
Llamar al banco la semana que viene → 2027-1-18 -
Limpiar el coche este finde → 2027-1-16 -
Examen el próximo martes → 2027-1-19 -
Vuelo 3 febrero 7:15 → 2027-2-3 07:15
Boda 12 de junio de 2028 → 2028-6-12 -
Estudiar 2h mañana → 2027-1-13 -
Los lunes gimnasio → none -
Ir a las tiendas el sábado → 2027-1-16 -
Comprar 15 huevos → none -
Lo verás en Hoy → none -
Pulsa «Empezar la semana que viene» → none -
Ver «Mañana nunca muere» el viernes → 2027-1-15 -`.split('\n');
  expect(await read(page, want.map((x) => x.split(' → ')[0]))).toEqual(want);
  await page.context().close();
});

test('English', async ({ browser }) => {
  const page = await open(browser, 'en-GB');
  const want = `Call Marta on Friday at 10 → 2027-1-15 10:00
Dentist on Thursday at 5 → 2027-1-14 17:00
Dentist Thursday at 5:30 pm → 2027-1-14 17:30
Call half past five today → 2027-1-12 17:30
Quarter to six on Friday → 2027-1-15 17:45
Lunch on Sunday at noon → 2027-1-17 12:00
Dinner tonight at 8 → 2027-1-12 20:00
Meeting Friday 22 → 2027-1-22 -
Meeting on the 15th → 2027-1-15 -
Meeting from 10:00 to 11:30 on Thursday → 2027-1-14 10:00
The day after tomorrow, doctor → 2027-1-14 -
Renew passport in 3 days → 2027-1-15 -
Deadline in two weeks → 2027-1-26 -
Call the bank next week → 2027-1-18 -
Clean the car this weekend → 2027-1-16 -
Exam next Tuesday → 2027-1-19 -
Flight 3 February 7:15 am → 2027-2-3 07:15
Wedding June 12, 2028 → 2028-6-12 -
Look at 5 places → none -
Every Monday gym → none -
May 5% off → none -
In the morning I run → none -
Press “Start next week” → none -`.split('\n');
  expect(await read(page, want.map((x) => x.split(' → ')[0]))).toEqual(want);
  await page.context().close();
});

test('a line moves to another day and the rest of it stays', async ({ browser }) => {
  const day = +new Date('2027-01-20T00:00:00+01:00');
  const es = await open(browser, 'es-ES');
  const to = (page, L, d) => page.evaluate(([L, d]) => L.map((t) => __kerno.redate(t, Date.now(), d)), [L, d]);
  expect(await to(es, ['Llamar a Marta el viernes a las 10', '- [ ] Comprar los billetes mañana', 'Reservar el hotel antes del viernes', 'Entregar antes de mañana', 'Viernes: dentista', 'Examen el próximo martes', 'Vuelo (3 de febrero)', '- [ ] Comprar pan', 'Boda viernes, 15 de enero de 2027, en Toledo'], day)).toEqual(['Llamar a Marta el 20 de enero a las 10', '- [ ] Comprar los billetes el 20 de enero', 'Reservar el hotel antes del 20 de enero', 'Entregar antes del 20 de enero', '20 de enero: dentista', 'Examen el 20 de enero', 'Vuelo (20 de enero)', '- [ ] Comprar pan el 20 de enero', 'Boda el 20 de enero, en Toledo']);
  expect(await to(es, ['Llamar a Marta el viernes a las 10', 'Mañana comprar pan', 'Pan · hoy', 'Viernes: dentista'], null)).toEqual(['Llamar a Marta a las 10', 'Comprar pan', 'Pan', 'Dentista']);
  await es.context().close();
  const en = await open(browser, 'en-US');
  expect(await to(en, ['Call Marta on Friday at 10', '- [ ] Buy the tickets tomorrow', 'Book the hotel before Friday', 'Exam next Tuesday', 'Renew passport in 3 days'], day)).toEqual(['Call Marta on January 20 at 10', '- [ ] Buy the tickets on January 20', 'Book the hotel before January 20', 'Exam on January 20', 'Renew passport on January 20']);
  await en.context().close();
});

test('a day written without its year stays in its year', async ({ browser }) => {
  const page = await open(browser, 'es-ES');
  await page.evaluate(() => __kerno.openNote(__kerno.mkNote(['Pendientes', '- [ ] Pagar el 20 de enero']).id));
  await page.waitForTimeout(300);
  await page.clock.fastForward(180 * 864e5); // six months later the note is still being used
  await page.evaluate(() => { const n = __kerno.S().notes[__kerno.cur()]; n.blocks.push({ id: 'zz', text: '- [ ] Otra cosa', indent: 0 }); n.updated = Date.now(); __kerno.save(); __kerno.openNote(n.id); });
  await page.waitForTimeout(300);
  await expect(page.locator('#blocks .kc').first()).toContainText('20 ene');
  await expect(page.locator('#blocks .kc').first()).not.toContainText('2028');
  await expect(page.locator('#blocks .kc').first()).toHaveClass(/late/);
  await page.context().close();
});

test('with several dates the first one counts, and fractions are not dates', async ({ browser }) => {
  const of = (page, L) => page.evaluate((L) => L.map((t) => { const w = __kerno.when(t, Date.now(), true), d = w.d && new Date(w.d); return `${t} → ${d ? `${d.getDate()}/${d.getMonth() + 1}` : '-'}`; }).join('\n'), L);
  let page = await open(browser, 'es-ES');
  const es = `Llamar mañana por la cita del 15 de enero → 13/1
Viernes: recoger el paquete que llega el 20 de enero → 15/1
Viernes 15 de enero, cena → 15/1
Vacaciones del 3 al 10 de agosto → 3/8
Congreso del 12 al 14 de marzo → 12/3
Quedar el 5 y el 6 de febrero → 5/2
Del lunes al miércoles, Lisboa → 18/1
La reunión pasa del lunes al jueves → 14/1
Mover la cita del 12 al 15 de enero → 15/1
Dentista 12/02 → 12/2
12/02 viernes, dentista → 12/2
1/2 taza de leche → -
Añadir 3/4 de harina → -
Nota: 7/10 en mates → -
Abierto 24/7 → -
De lunes a viernes gimnasio → -`;
  expect(await of(page, es.split('\n').map((l) => l.split(' → ')[0]))).toBe(es);
  expect(await page.evaluate(() => [['Vacaciones del 3 al 10 de agosto', 7, 5], ['Llamar mañana por la cita del 15 de enero', 0, 14]].map(([t, m, d]) => __kerno.redate(t, Date.now(), +new Date(2027, m, d))))).toEqual(['Vacaciones del 5 de agosto al 10 de agosto', 'Llamar el 14 de enero por la cita del 15 de enero']);
  page = await open(browser, 'en-GB');
  const en = `Call tomorrow about the January 15 appointment → 13/1
They start on the 20th and finish in three weeks → 20/1
The meeting moves from Monday to Thursday → 14/1
Holidays from January 13 to 20 → 13/1
Conference 12-14 March → 12/3
Flight on 3/4 → 3/4
1/2 cup of milk → -
Score 7/10 → -
Monday to Friday gym → -`;
  expect(await of(page, en.split('\n').map((l) => l.split(' → ')[0]))).toBe(en);
});

// what is said in one breath is often several things
const said = (page, L) => page.evaluate((L) => L.map((t) => `${t} → ${__kerno.said(t).join(' / ')}`).join('\n'), L);
test('several things said at once, in Spanish', async ({ browser }) => {
  const page = await open(browser, 'es-ES');
  const want = `Mañana llamar a Ana y el jueves a las cinco dentista. → - [ ] Mañana llamar a Ana / - El jueves a las cinco dentista
Mañana tengo que comprar pan y llamar a Ana. → - [ ] Mañana comprar pan / - [ ] Llamar a Ana el 13 de enero
Mañana llamar a Ana y comprar pan, y el jueves a las cinco, dentista. → - [ ] Mañana llamar a Ana / - [ ] Comprar pan el 13 de enero / - El jueves a las cinco, dentista
Vale, recuérdame que mañana tengo que llamar a Ana. → - [ ] Mañana llamar a Ana
Mañana a las 9 gimnasio, a las 11 dentista y a las 6 recoger a los niños. → - Mañana a las 9 gimnasio / - A las 11 dentista el 13 de enero / - [ ] A las 6 recoger a los niños el 13 de enero
Tengo que llamar a Ana, tengo que comprar pan y luego sacar la basura. → - [ ] Llamar a Ana / - [ ] Comprar pan / - [ ] Sacar la basura
Preparar la presentación de mañana, revisar los números y enviarla a Luis antes del jueves. → - [ ] Preparar la presentación de mañana / - [ ] Revisar los números y enviarla a Luis antes del jueves
Medir la pared mañana a las 5 y pintar el techo. → - [ ] Medir la pared mañana a las 5 / - [ ] Pintar el techo
Ayer cena con Luis y mujer del vecino. → - [ ] Ayer cena con Luis y mujer del vecino
El sábado hay cena con Luis a las nueve de la noche. → - El sábado cena con Luis a las nueve de la noche
Dentista el jueves a las cinco y comprar pan. → - Dentista el jueves a las cinco / - [ ] Comprar pan
Dentista el jueves a las cinco, llevar la cartilla. → - Dentista el jueves a las cinco, llevar la cartilla
Comprar leche, huevos, pan y dos kilos de naranjas. → - [ ] Comprar leche, huevos, pan y dos kilos de naranjas
Quedar con Marta para comer y hablar del proyecto. → - [ ] Quedar con Marta para comer y hablar del proyecto
Lavar y planchar la ropa. → - [ ] Lavar y planchar la ropa
Reservar mesa para el viernes y el sábado por la noche. → - [ ] Reservar mesa para el viernes y el sábado por la noche
Quedar con Luis, el jueves a las cinco, en el bar. → - [ ] Quedar con Luis, el jueves a las cinco, en el bar
Después de comer, llamar a Ana. → - [ ] Después de comer, llamar a Ana`;
  expect(await said(page, want.split('\n').map((l) => l.split(' → ')[0]))).toBe(want);
});
test('several things said at once, in English', async ({ browser }) => {
  const page = await open(browser, 'en-US');
  const want = `Hey, I have a dentist appointment on Thursday at five and I need to buy a present for Luis. → - Dentist appointment on Thursday at five / - [ ] Buy a present for Luis
Tomorrow I have to pick up the kids at four, then call mom. → - [ ] Tomorrow pick up the kids at four / - [ ] Call mom on January 13
Tomorrow call Ana and buy bread, and on Thursday at five, dentist. → - [ ] Tomorrow call Ana / - [ ] Buy bread on January 13 / - On Thursday at five, dentist
Thursday at five dentist, Friday dinner with Luis. → - Thursday at five dentist / - Friday dinner with Luis
I need to call Ana, buy bread and pay the rent. → - [ ] Call Ana / - [ ] Buy bread / - [ ] Pay the rent
Meeting with Marta on Monday at ten and the report is due on Friday. → - Meeting with Marta on Monday at ten / - [ ] The report is due on Friday
Call Ana and ask her about the trip. → - [ ] Call Ana and ask her about the trip
Go to the store and buy milk. → - [ ] Go to the store and buy milk
Buy milk, eggs and bread. → - [ ] Buy milk, eggs and bread`;
  expect(await said(page, want.split('\n').map((l) => l.split(' → ')[0]))).toBe(want);
});
