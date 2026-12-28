// Templates that work: tables that calculate, dates in Today, a new month from the last one, rows as notes, sharing and PDF.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { newWindow, closeWindows } from './helper.mjs';

const APP = pathToFileURL(resolve('dist/index.html')).href;
const NAMES = ['Weekly to-dos', 'Weekly plan', 'Monthly to-dos', 'Habits', 'Monthly journal', 'Weekly menu', 'Shopping list', 'Chores', 'Family', 'Recipe', 'Birthdays and gifts', 'Party or event', 'Pet', 'Car', 'Monthly finances', 'Subscriptions', 'Yearly goals', 'Trip', 'Reading', 'Workouts', 'Health', 'Compare before buying', 'School year', 'Exam prep', 'Lesson plan', 'Thesis or long paper', 'Learn a language', 'Project', 'Meeting', 'Invoices', 'Time sheet', 'Job search'];

test.use({ timezoneId: 'Europe/Madrid' });
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.clock.install({ time: new Date('2026-12-22T10:00:00+01:00') });
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
});
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));
test.afterEach(closeWindows);

const sidebar = async (page, open) => {
  if ((await page.evaluate(() => document.body.classList.contains('sb-open'))) !== open) await page.keyboard.press('Control+.');
  await page.waitForTimeout(350);
};
async function use(page, name) {
  await sidebar(page, true);
  await page.click('#sb [data-nav=tpl]');
  await page.locator('.tpl', { has: page.locator(`.tg-bd > b:text-is("${name}")`) }).first().click();
  await page.click('#tguse');
}
const create = async (page) => {
  await page.click('#taf .btn.pri');
  await expect(page.locator('#mdl')).toBeHidden();
  await sidebar(page, false);
};
const openAll = async (page) => {
  await page.evaluate(() => [...document.querySelectorAll('#blocks .tg:not(.open)')].forEach((x) => x.click()));
  await page.waitForTimeout(600);
};
const chips = async (page, field, list) => {
  await page.click(`#ta_${field}`);
  for (const x of list) { await page.keyboard.type(x); await page.keyboard.press('Enter'); }
};
// writes a row; a value in an array is picked from the list that opens
async function addRow(page, button, values) {
  await page.click(`.tadd:has-text("${button}")`);
  await page.waitForTimeout(250);
  for (const [i, v] of values.entries()) {
    if (Array.isArray(v)) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
      await page.keyboard.type(v[0]);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
    } else await page.keyboard.type(v);
    if (i < values.length - 1) await page.keyboard.press('Tab');
    await page.waitForTimeout(60);
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
}
const cell = (page, t, r, c) => page.evaluate(([t, r, c]) => document.querySelectorAll('#blocks .tbl table')[t]?.rows[r]?.cells[c]?.innerText.trim(), [t, r, c]);
const figures = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#blocks .ch-kc')].map((k) => [k.querySelector('.ch-kl').innerText, k.querySelector('.ch-kv').innerText])));
const title = (page) => page.locator('#blocks h1').first().innerText();

test('an expense reaches the budget and the figures, and next month starts clean', async ({ page }) => {
  test.slow();
  await use(page, 'Monthly finances');
  await page.fill('#ta_inc', '2000');
  await create(page);
  await openAll(page);
  await addRow(page, 'Log an expense', ['Dinner', ['Fun'], '42.5']);
  expect(await cell(page, 1, 4, 2)).toBe('42.50 €');
  expect(await figures(page)).toEqual({ Income: '2,000 €', Spent: '42.50 €', Available: '1,957.50 €' });
  await addRow(page, 'Add a bill', ['Rent', ['Housing'], '600']);
  expect((await figures(page)).Spent).toBe('642.50 €');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(400);
  expect((await figures(page)).Spent).not.toBe('642.50 €');
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(400);
  await page.click('[data-per=new]');
  await page.waitForTimeout(800);
  expect(await title(page)).toContain('January 2027');
  // bills stay, expenses are gone and the old month is in the history
  expect(await figures(page)).toEqual({ Income: '2,000 €', Spent: '600 €', Available: '1,400 €' });
  await openAll(page);
  await expect(page.locator('#blocks .tbl').last()).toContainText('642.50 €');
  await page.click('[data-per=prev]');
  await expect(page.locator('#blocks h1').first()).toContainText('December 2026');
});

test('the average is weighted and says what is needed to reach the goal', async ({ page }) => {
  await use(page, 'School year');
  await chips(page, 'subs', ['Maths', 'History']);
  await page.fill('#ta_goal', '7');
  await create(page);
  await addRow(page, 'Log a grade', ['Midterm', ['Maths'], '40', '6']);
  await addRow(page, 'Log a grade', ['Essay', ['Maths'], '20', '8.5']);
  expect([await cell(page, 1, 1, 1), await cell(page, 1, 1, 2), await cell(page, 1, 1, 3)]).toEqual(['6.8', '60%', '7.3']);
});

test('the week carries over what is not done', async ({ page }) => {
  await use(page, 'Weekly plan');
  await chips(page, 'pri', ['Send the report']);
  await create(page);
  expect(await title(page)).toMatch(/21/);
  await page.click('[data-per=new]');
  await page.waitForTimeout(800);
  expect(await title(page)).toMatch(/28/);
  await expect(page.locator('#blocks')).toContainText('Send the report');
});

test('a row opens as its own note and the note leads back', async ({ page }) => {
  await use(page, 'Reading');
  await chips(page, 'now', ['Dune']);
  await create(page);
  await page.hover('#blocks .tbl tbody tr');
  await page.click('#blocks .tro');
  await expect(page.locator('#blocks h1').first()).toHaveText('Dune');
  await page.locator('#blocks .wl').first().click();
  await expect(page.locator('#blocks .tbl')).toBeVisible();
});

for (const lang of ['en', 'es'])
  test(`all of them open, look finished and create a note (${lang})`, async ({ page, browser }) => {
    test.setTimeout(300000);
    let pg = page, names = NAMES;
    if (lang === 'es') {
      pg = await newWindow(browser, { locale: 'es-ES', timezoneId: 'Europe/Madrid', viewport: { width: 1200, height: 800 } });
      pg.on('pageerror', (e) => page.errors.push(e.message));
      await pg.goto(APP);
      await pg.click('[data-ob=skip]');
      await expect(pg.locator('textarea.ed')).toBeFocused();
      await sidebar(pg, true);
      await pg.click('#sb [data-nav=tpl]');
      names = await pg.locator('.tg-bd > b').allInnerTexts();
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(300);
    }
    expect(names).toHaveLength(32);
    const cdp = await pg.context().newCDPSession(pg); await cdp.send('Debugger.enable'); const stacks = [];
    cdp.on('Debugger.paused', (e) => { stacks.push(e.callFrames.slice(0, 16).map((f) => `${f.functionName || '?'}@${f.location.lineNumber}:${f.location.columnNumber}`).join(' < ')); cdp.send('Debugger.resume').catch(() => {}); });
    let done = 0; const out = (t, x) => process.stdout.write(`\n::error title=${t}::${String(x).replace(/\x1b\[\d+m/g, '').replace(/\r?\n/g, ' / ').slice(0, 3800)}\n`);
    const lim = (p, ms = 4000) => Promise.race([p.catch((e) => 'E ' + e.message), new Promise((r) => setTimeout(() => r('SIN RESPUESTA'), ms))]);
    const look = async (name, why) => {
      const st = await lim(pg.evaluate(() => { const c = document.querySelector('.tpl'), r = c?.getBoundingClientRect(), h = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return JSON.stringify({ L: (window.__L || []).slice(-25), body: document.body.className, mdl: document.querySelector('#mdl').className + '|' + document.querySelector('#mdl').hidden, card: r && [r.x, r.y, r.width, r.height], hit: h?.outerHTML.slice(0, 120), det: !!document.querySelector('.tg-det'), taf: !!document.querySelector('#taf'), h1: document.querySelector('#blocks h1')?.innerText, notes: document.querySelectorAll('*').length }); }));
      for (let i = 0; i < 4 && /SIN/.test(st); i++) { await lim(cdp.send('Debugger.pause'), 1000); await new Promise((r) => setTimeout(r, 700)); }
      out('PARADO ' + name, why + ' ## ' + st + ' ## ' + stacks.join(' || '));
    };
    const watch = async (name) => { const k = ++done; await new Promise((r) => setTimeout(r, 14000)); if (k === done) await look(name, '14 s'); };
    await pg.evaluate(() => { const L = window.__L = [], t0 = performance.now(), nm = (e) => e?.tagName ? e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 24) + '#' + e.id : '-'; for (const k of ['mousedown', 'mouseup', 'click', 'keydown']) addEventListener(k, (e) => L.push(Math.round(performance.now() - t0) + ' ' + k + ' ' + nm(e.target)), true); });
    // each one with its own time: if something hangs, it says which one
    for (const name of names) await test.step(name, async () => {
      watch(name); const t0 = Date.now();
      await use(pg, name);
      // the form fits in the window, buttons included
      if (await pg.locator('#taf').count()) {
        const gap = await pg.evaluate(() => { const r = document.querySelector('#mdl .mdl').getBoundingClientRect(); return Math.min(r.top, innerHeight - r.bottom); });
        expect(gap, `${name}: form cut`).toBeGreaterThan(7);
        await pg.locator('#taf .btn:not(.pri)').click();
      }
      await expect(pg.locator('#mdl')).toBeHidden();
      await sidebar(pg, false);
      const text = await pg.locator('#blocks').innerText();
      expect(text, name).not.toMatch(/undefined|NaN|\[object|\{\{|@\w{3}\b/);
      expect(text.length, name).toBeGreaterThan(80);
      expect(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
      done++; if (Date.now() - t0 > 9000) out('LENTA ' + name, Date.now() - t0);
    }, { timeout: 40000 });
  });

test('a shared note keeps calculating and cannot bring code with it', async ({ page }) => {
  const evil = '"><img src=x onerror="window.pwned=1">';
  const o = { v: 1, b: [
    ['Shared', 0],
    ['| Item | Price | Units | Total |\n| --- | --- | --- | --- |\n| Bread | 2 € | 3 |  |', 0, null, 0, { ct: ['text', 'money', 'number', 'calc'], cx: [null, null, null, { cf: { op: 'mul', a: 'Price', b: 'Units' } }], add: evil, rn: evil, onload: evil }],
    ['', 0, null, 0, { ph: evil, ct: [evil] }],
    ['end', 0],
  ] };
  await page.setInputFiles('input[type=file][accept^=".kerno"]', { name: 'x.kerno', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(o)) });
  await page.click('[data-imp]');
  await expect(page.locator('#blocks .tbl')).toBeVisible();
  await page.waitForTimeout(300);
  expect(await cell(page, 0, 1, 3)).toBe('6 €');
  expect(await page.evaluate(() => window.pwned)).toBeUndefined();
  await expect(page.locator('#blocks img')).toHaveCount(0);
});

test('the PDF draws the charts instead of printing their code', async ({ page }) => {
  await use(page, 'Monthly finances');
  await page.fill('#ta_inc', '2000');
  await create(page);
  await addRow(page, 'Log an expense', ['Dinner', ['Fun'], '42.5']);
  const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+p')]);
  const pdf = (await readFile(await file.path())).toString('latin1');
  expect(pdf.startsWith('%PDF')).toBe(true);
  expect(pdf).toContain('(Available)');
  expect(pdf).toContain('(1,957.50 ');
  expect(pdf).not.toMatch(/\((type|figure|link): /);
  expect(pdf).not.toContain('(?)');
});

test('the store shows each note in small, by place, and finds them by what they hold', async ({ page }) => {
  await sidebar(page, true);
  await page.click('#sb [data-nav=tpl]');
  await expect(page.locator('.tg-sec')).toHaveText(['Day to day', 'Home and family', 'Personal life', 'Study and teach', 'Work']);
  expect(await page.locator('.tg-bd > b').allInnerTexts()).toEqual(NAMES);
  // the pictures are drawn as they come into view, and they are the note itself
  await expect(page.locator('.tpl').first().locator('.tp-sh')).toContainText('Send the quote');
  await page.locator('.tpl').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.tpl').last().locator('.tp-sh')).toContainText('Job search');
  const cut = await page.evaluate(() => [...document.querySelectorAll('.tg-bd > span:last-child')].filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent));
  expect(cut).toEqual([]); // no description ends in dots
  await page.fill('#tgq', 'gift');
  await expect(page.locator('.tg-bd > b')).toHaveText(['Birthdays and gifts']);
  await page.fill('#tgq', 'passport');
  await expect(page.locator('.tg-bd > b')).toHaveText(['Family', 'Trip']);
});

test('chores: the share counts itself and turns rotate every week', async ({ page }) => {
  await use(page, 'Chores');
  await page.click('[data-f=who] [data-rm="0"]');
  await chips(page, 'who', ['Ana', 'Leo', 'Nora']);
  await create(page);
  const who = () => page.locator('#blocks .tbl').first().locator('tbody tr td:nth-child(2)').allInnerTexts();
  expect(await who()).toEqual(['Ana', 'Leo', 'Nora', 'Ana', 'Leo', 'Nora']);
  await page.locator('#blocks .tck').first().click();
  await expect(page.locator('#blocks .tbl').nth(1).locator('tbody tr').first()).toContainText(/Ana\s*2\s*1\s*50%/);
  await expect(page.locator('.ch-n').first()).toContainText('17%');
  await page.click('[data-per=new]');
  await page.waitForTimeout(400);
  expect(await who()).toEqual(['Leo', 'Nora', 'Ana', 'Leo', 'Nora', 'Ana']);
  await expect(page.locator('#blocks .tck.on')).toHaveCount(0);
  await expect(page.locator('#blocks .tbl').first()).toContainText('Dec 28');
});

test('the menu starts the next week blank, with its days moved', async ({ page }) => {
  await use(page, 'Weekly menu');
  await chips(page, 'p', ['Lentil stew']);
  await create(page);
  await page.locator('#blocks .tbl').first().locator('tbody td').nth(1).click();
  await page.keyboard.type('Paella');
  await page.keyboard.press('Escape');
  await addRow(page, 'Add a product', ['Rice', '1 kg']);
  await expect(page.locator('#blocks')).toContainText('Paella');
  await page.click('[data-per=new]');
  await page.waitForTimeout(400);
  const t = page.locator('#blocks .tbl').first();
  await expect(t.locator('tbody tr')).toHaveCount(7);
  await expect(t.locator('tbody tr').first()).toContainText('Dec 28');
  await expect(page.locator('#blocks')).not.toContainText(/Paella|Rice/);
  await openAll(page);
  await expect(page.locator('#blocks')).toContainText('Lentil stew');
});

test('a pasted shopping list is sorted by aisle, and can be used again', async ({ page }) => {
  await use(page, 'Shopping list');
  await page.click('#ta_p');
  await page.evaluate(() => {
    const d = new DataTransfer();
    d.setData('text', 'milk\ntomatoes\nchicken\ntomato sauce\nbread\ntoilet paper\nbananas\nsparkling water');
    document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
  });
  await create(page);
  const text = (await page.locator('#blocks').innerText()).replace(/\s+/g, ' ');
  expect(text).toContain('Fruit and veg Tomatoes Bananas Meat and fish Chicken Fridge Milk Pantry Tomato sauce Bread and breakfast Bread Drinks Sparkling water Cleaning and home Toilet paper');
  for (const k of [0, 1, 2]) await page.locator('#blocks .cb').nth(k).click();
  await expect(page.locator('.ch-n')).toContainText('3 of 8');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Untick everything');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.locator('.ch-n')).toContainText('0 of 8');
  await page.click('#toast button');
  await expect(page.locator('.ch-n')).toContainText('3 of 8');
});

test('birthdays keep people and move the date to next year', async ({ page }) => {
  await use(page, 'Birthdays and gifts');
  await chips(page, 'who', ['Mum']);
  await page.fill('#ta_max', '30');
  await create(page);
  await page.locator('#blocks .tbl tbody td').nth(1).click();
  await page.keyboard.type('03/14/2026');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Theatre tickets');
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks .tbl')).toContainText('Theatre tickets');
  await page.click('[data-per=new]');
  await page.waitForTimeout(400);
  await expect(page.locator('#blocks h1').first()).toHaveText('Birthdays and gifts · 2027');
  const row = page.locator('#blocks .tbl tbody tr').first();
  await expect(row).toContainText('Mum');
  await expect(row).toContainText('Mar 14, 2027');
  await expect(row).toContainText('30 €');
  await expect(row).not.toContainText('Theatre');
});
