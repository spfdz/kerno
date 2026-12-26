// Reminders: how long before is said in the line («=2h=»), when each one is due, the notification and its buttons, the settings,
// and leaving a task for tomorrow from the list.
import { test, expect } from '@playwright/test';
import { start, note, lines, closeWindows, newWindow } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const NOW = new Date('2027-03-10T10:00:00'); // a Wednesday
/** The computer: what it was asked to show, and a clock that only moves when told. */
async function pc(page, at = NOW, on = true) {
  await page.clock.install({ time: at });
  await start(page);
  await page.evaluate((on) => {
    const was = window.__TAURI__.core.invoke;
    window.__said = []; window.__bg = [];
    window.__TAURI__.core.invoke = async (c, a) => { if (c === 'notice_show') { window.__said.push(a); return null; } if (c === 'notice_ok') return !window.__quiet; if (/^(background|remind)_set$/.test(c)) { window.__bg.push([c, a]); return null; } return was(c, a); };
    if (on) __kerno.S().settings.rm = { on: 1, a: 1 };
  }, on);
  await page.clock.runFor(2500);
}
const tick = (page, idle = 0) => page.evaluate((idle) => { window.__said = []; window.__emit('kerno-tick', { idle }); return window.__said.map((x) => [x.title, x.body, ...x.buttons.map((b) => b[1])]); }, idle);
const go = async (page, t) => { await page.clock.setSystemTime(new Date(t)); };

test('what a line says: how long before, one or several, never, and what is not a reminder', async ({ page }) => {
  await start(page);
  const got = await page.evaluate(() => ['Dentist on Friday =2h=', 'Dentist on Friday =2 h=', 'Dentista el viernes =2 horas=', 'x =2d=', 'x =2 días antes=', 'x =30m=', 'x =1h30=', 'x =1w=', 'x =1sem=', 'x =1 mes=', 'x =1d= =2h=', 'x =2h= =1d= =120min=', 'x =no=', 'x =0=', 'viernes=2h=', 'x==2h==', 'v=2h=3', 'a ==word== b', 'y=2m=', '=2= x', 'x =999h='].map((t) => { const L = __kerno.lead.of(t); return L && L.map((l) => l.n + l.u).join(); }));
  expect(got).toEqual(['2h', '2h', '2h', '2d', '2d', '30m', '90m', '1w', '1w', '1mo', '1d,2h', '1d,2h', '', '0m', '2h', null, null, null, null, null, '999h']);
  expect(await page.evaluate(() => [__kerno.lead.put('- [ ] Call Ana =2h= on Friday', [{ n: 2, u: 'd' }]), __kerno.lead.put('- [ ] Call Ana =2h=', null), __kerno.lead.put('- [ ] Call Ana', [])])).toEqual(['- [ ] Call Ana on Friday =2d=', '- [ ] Call Ana', '- [ ] Call Ana =no=']);
});

test('the mark is a small label in the note, and never part of the task, its day or its hour', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Dentist on Friday at 5 pm =2h=', '- [ ] Pay the rent =2d= tomorrow', 'speed ==2m== here']);
  await expect(page.locator('#blocks .ld')).toHaveText(['2 h before', '2 days before']);
  await expect(page.locator('#blocks .kc-d').first()).toContainText('17:00');
  await page.evaluate(() => __kerno.openView('tasks'));
  await expect(page.locator('#vw .vi .vtx')).toHaveText(['Pay the rent', 'Dentist']);
  await expect(page.locator('#vw')).not.toContainText('=2');
});

test('a day before at its hour; without an hour, when somebody is at the computer', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Dentist on Friday at 17:00', '- [ ] Hand in the essay on Saturday']);
  expect(await tick(page)).toEqual([]);
  await go(page, '2027-03-11T16:59:30');
  expect(await tick(page)).toEqual([]);
  await go(page, '2027-03-11T17:00:10');
  expect(await tick(page, 9000)).toEqual([['Dentist', 'Tomorrow at 17:00 · Plan', 'Done', 'Move to Saturday']]);
  expect(await tick(page)).toEqual([]); // once
  await go(page, '2027-03-12T01:00:00');
  expect(await tick(page)).toEqual([]); // still the night before
  await go(page, '2027-03-12T16:00:00');
  expect(await tick(page, 4000)).toEqual([]); // nobody there
  expect(await tick(page, 2)).toEqual([['Hand in the essay', 'Tomorrow · Plan', 'Done', 'Move to Sunday']]);
  expect(await tick(page, 2)).toEqual([]);
});

test('=2h= and =2d= take the place of the day before; several say each one; =no= says nothing', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Dentist on Friday at 17:00 =2h=', '- [ ] Trip on Sunday =2d=', '- [ ] Flight on Monday at 9:30 =1d= =3h=', '- [ ] Water the plants on Friday =no=']);
  await go(page, '2027-03-11T18:00:00');
  expect(await tick(page)).toEqual([]);
  await go(page, '2027-03-12T09:00:00');
  expect(await tick(page)).toEqual([['Trip', 'Sunday 14 March · Plan'.replace('14 March', '14 March'), 'Done', 'Move to Monday']].map((x) => [x[0], expect.stringContaining('Sunday'), x[2], x[3]]));
  await go(page, '2027-03-12T15:00:05');
  expect(await tick(page)).toEqual([['Dentist', 'In 2 h, at 17:00 · Plan', 'Done', 'Move to tomorrow']]);
  await go(page, '2027-03-14T09:30:05');
  expect((await tick(page)).map((x) => x[0])).toEqual(['Flight']);
  await go(page, '2027-03-15T06:30:05');
  expect(await tick(page)).toEqual([['Flight', 'In 3 h, at 09:30 · Plan', 'Done', 'Move to tomorrow']]);
});

test('with the computer off it says it later, and what is long gone is left for Home', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Dentist on Friday at 12:00', '- [ ] Old thing on Thursday']);
  await tick(page);
  await go(page, '2027-03-12T13:30:00');
  expect(await tick(page)).toEqual([['Dentist', 'It was today at 12:00 · Plan', 'Done', 'Move to tomorrow']]);
  await note(page, ['Other', '- [ ] Call Eva on Saturday at 10:00']);
  await tick(page);
  await go(page, '2027-03-16T13:30:00');
  expect(await tick(page)).toEqual([]);
});

test('written too late for a day before: an hour before, or that same day', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Call the bank tomorrow at 9:00', '- [ ] Buy bread tomorrow']);
  expect(await tick(page)).toEqual([]); // it has just been written
  await go(page, '2027-03-11T08:00:05');
  expect((await tick(page)).map((x) => x.slice(0, 2))).toEqual([['Buy bread', 'Today · Plan'], ['Call the bank', 'In 1 h, at 09:00 · Plan']]);
});

test('three or more at once are a single one, and a daily task does not say it every day', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] One on Friday', '- [ ] Two on Friday', '- [ ] Three on Friday at 08:00', '- [ ] Four on Friday', '- [ ] Take the pill every day']);
  await tick(page);
  await go(page, '2027-03-11T09:00:00');
  const [x, ...more] = await tick(page);
  expect(more).toEqual([]);
  expect(await page.evaluate(() => { __kerno.openView('tasks'); return 1; })).toBe(1);
  await page.locator('#vw .vi', { hasText: 'Take the pill' }).click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: /Remind me/ })).toContainText('no reminder');
  expect(x).toEqual(['You have 4 things tomorrow', expect.stringMatching(/^One\nTwo\nFour\nand 1 more$|08:00 Three/)]);
});

test('the buttons: done, another day, and touching it opens the task', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Dentist on Friday at 17:00', '- [ ] Essay on Friday =1d=']);
  await tick(page);
  await go(page, '2027-03-11T17:00:10');
  await tick(page);
  const press = (i, act) => page.evaluate(([i, act]) => window.__emit('kerno-notice', { id: window.__said[i].id, act }), [i, act]);
  await press(0, 'done');
  await press(1, 'next');
  const L = await lines(page);
  expect(L).toContain('- [ ] Dentist on March 13 at 17:00');
  expect(L).toContain('- [x] Essay on Friday =1d=');
  await go(page, '2027-03-12T17:00:10');
  await page.evaluate(() => __kerno.openView());
  expect((await tick(page)).map((x) => x[0])).toEqual(['Dentist']);
  await page.keyboard.press('Control+,');
  await expect(page.locator('#setp')).toBeVisible();
  await press(0, '');
  await page.clock.runFor(600);
  await expect(page.locator('#setp')).toBeHidden();
  await expect(page.locator('#vw')).toBeHidden();
  await expect(page.locator('#blocks')).toContainText('Dentist');
});

test('a row of a table with a date is a task like any other', async ({ page }) => {
  await pc(page);
  await page.evaluate(() => { const n = __kerno.mkNote(['Work', '']); n.blocks[1].text = '| Task | Status | Date |\n| --- | --- | --- |\n| Send the proposal =2d= | To do | 2027-03-14 |'; n.blocks[1].ct = ['text', 'status', 'date']; __kerno.openNote(n.id); });
  await page.evaluate(() => { __kerno.S().settings.lang = 'en'; });
  await tick(page);
  await go(page, '2027-03-12T09:00:00');
  const G = await tick(page);
  expect(G.map((x) => x[0])).toEqual(['Send the proposal']);
  await page.evaluate(() => window.__emit('kerno-notice', { id: window.__said[0].id, act: 'done' }));
  expect((await lines(page))[1]).toContain('| Done |');
});

test('a locked note does not say what it is', async ({ page }) => {
  await pc(page);
  await note(page, ['Secret', '- [ ] See the lawyer on Friday at 12:00']);
  await tick(page);
  await page.evaluate(async () => { const n = __kerno.S().notes[__kerno.cur()]; n.lk = n.lk || { x: 1 }; });
  await go(page, '2027-03-11T12:00:10');
  const G = await tick(page);
  expect(JSON.stringify(G)).not.toContain('lawyer');
});

test('it asks once, with the first thing that has a day, and settings turn it on and off', async ({ page }) => {
  await pc(page, NOW, false);
  await page.evaluate(() => { delete __kerno.S().settings.rm; });
  await note(page, ['Plan', 'nothing yet']);
  await page.clock.runFor(4000);
  await expect(page.locator('#rmq')).toHaveCount(0);
  await note(page, ['Plan 2', '- [ ] Essay on Friday']);
  await page.clock.runFor(4000);
  await expect(page.locator('#rmq')).toBeVisible();
  await page.click('[data-rmq="1"]');
  await expect(page.locator('#rmq')).toHaveCount(0);
  expect(await page.evaluate(() => window.__bg)).toEqual([['remind_set', { on: true }], ['background_set', { on: true, jot: false, startup: true, words: ['Open Kerno', 'Jot something down', 'Quit'] }]]);
  await page.keyboard.press('Control+,');
  await page.click('.setn [data-tab=avisos]');
  await expect(page.locator('[data-rm=on]')).toBeChecked();
  await page.selectOption('[data-rm=d]', '2h');
  expect(await page.evaluate(() => __kerno.S().settings.rm)).toEqual({ on: 1, a: 1, d: '2h' });
  await page.locator('label.sw:has([data-rm=on])').click();
  await page.clock.runFor(200);
  expect(await page.evaluate(() => window.__bg.at(-1)[1].on)).toBe(false);
});

test('choosing it with the mouse writes it, and the usual one takes it away', async ({ page }) => {
  await pc(page);
  await note(page, ['Plan', '- [ ] Dentist on Friday at 17:00']);
  await page.locator('#blocks .kc-d').click();
  await page.click('[data-lgo]');
  await expect(page.locator('#pop .dpk-r [aria-pressed=true]')).toHaveText('1 day before');
  await page.getByRole('button', { name: '2 hours before' }).click();
  expect((await lines(page))[1]).toBe('- [ ] Dentist on Friday at 17:00 =2h=');
  await page.locator('#blocks .ld').click();
  await page.getByRole('button', { name: '1 day before' }).click();
  expect((await lines(page))[1]).toBe('- [ ] Dentist on Friday at 17:00');
  await page.evaluate(() => __kerno.openView('tasks'));
  await page.locator('#vw .vi').first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: /Remind me/ }).click();
  await page.getByRole('button', { name: 'No reminder' }).click();
  expect((await lines(page))[1]).toBe('- [ ] Dentist on Friday at 17:00 =no=');
});

test('on the phone, sliding a task leaves it for tomorrow or marks it, and both can be undone', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'en-US' });
  await page.clock.install({ time: NOW });
  await start(page).catch(() => {});
  await page.evaluate(() => { __kerno.openNote(__kerno.mkNote(['Plan', '- [ ] Buy bread today', '- [ ] Essay on Friday']).id); __kerno.openView('tasks'); });
  await page.clock.runFor(800);
  const cd = await page.context().newCDPSession(page);
  const slide = async (text, dx, let_ = true) => {
    const b = await page.locator('#vw .vi', { hasText: text }).boundingBox(), y = b.y + b.height / 2, x = 195;
    const T = (type, X) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y }] });
    await T('touchStart', x);
    for (let k = 1; k <= 8; k++) await T('touchMove', x + (dx * k) / 8);
    if (let_) await T('touchEnd');
    await page.clock.runFor(1200);
  };
  const L = () => lines(page);
  await slide('Buy bread', -40); // not far enough
  expect((await L())[1]).toBe('- [ ] Buy bread today');
  await slide('Buy bread', -120);
  expect((await L())[1]).toBe('- [ ] Buy bread on March 11');
  await page.locator('#toast button').tap();
  expect((await L())[1]).toBe('- [ ] Buy bread today');
  await page.clock.runFor(500);
  await slide('Essay', -120); // it was for Friday: the day after
  expect((await L())[2]).toBe('- [ ] Essay on March 13');
  await slide('Buy bread', 120);
  expect((await L())[1]).toBe('- [x] Buy bread today');
  await expect(page.locator('#vw .vtabs [aria-selected=true]')).toContainText('Tasks'); // it does not change the tab
});

test('starting with the computer: no window, and with a password it says that it is locked', async ({ page }) => {
  await page.addInitScript(() => { // what is saved stays after reloading, and Kerno is told that it starts hidden
    addEventListener('DOMContentLoaded', () => 0);
    const wrap = () => { const T = window.__TAURI__; if (!T) return setTimeout(wrap, 0); const was = T.core.invoke; window.__c = []; window.__shown = 0;
      T.window.getCurrentWindow = () => ({ show: async () => { window.__shown++; }, isFullscreen: async () => false, setFullscreen: async () => {} });
      T.core.invoke = async (c, a) => { if (c === 'start_hidden') return !!sessionStorage.hid; if (c === 'kv_set') { sessionStorage['k-' + a.key] = a.value; return null; } if (c === 'kv_load') return { value: sessionStorage['k-' + a.key] ?? null, from: null, when: null, damaged: null }; if (/^(notice_show|background_set|remind_set)$/.test(c)) { window.__c.push([c, a]); return null; } return was(c, a); }; };
    queueMicrotask(wrap);
  });
  await start(page);
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => window.__shown)).toBeGreaterThan(0);
  await page.evaluate(async () => { __kerno.S().settings.rm = { on: 1, a: 1 }; localStorage.setItem('kerno-rm', '1'); await __kerno.save(); await __kerno.persist(); sessionStorage.hid = 1; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.__c.filter((x) => x[0] !== 'notice_show').map((x) => x[1].on)), { timeout: 9000 }).toEqual([true, true]);
  await page.waitForTimeout(2600);
  expect(await page.evaluate(() => window.__shown)).toBe(0);
  await page.evaluate(async () => { await __kerno.ui.rekey('secret-1'); await __kerno.persist(); });
  await page.reload();
  await expect(page.locator('#lock')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__c.map((x) => x[1].title || x[0])), { timeout: 12000 }).toEqual(['background_set', 'Kerno is locked']);
  expect(await page.evaluate(() => window.__shown)).toBe(0);
});
