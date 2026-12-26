// The AI panel of the desktop app, with a stand-in for the engine: what it offers, what it sends and where it opens.
import { test, expect } from '@playwright/test';
import { start, note } from './helper.mjs';

test.beforeEach(async ({ page }) => start(page));
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('the panel opens inside the window, also at the end of a long note', async ({ page }) => {
  await page.keyboard.type('Long note');
  for (let i = 0; i < 45; i++) { await page.keyboard.press('Enter'); await page.keyboard.type('Line ' + i); }
  await page.keyboard.press('Escape');
  for (const size of [{ width: 1280, height: 800 }, { width: 900, height: 600 }, { width: 420, height: 740 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(250);
    await page.click('#aiBtn');
    await page.waitForTimeout(300);
    const box = await page.locator('#kai').boundingBox();
    expect(box.y, `${size.width}: top`).toBeGreaterThanOrEqual(0);
    expect(box.x, `${size.width}: left`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${size.width}: bottom`).toBeLessThanOrEqual(size.height);
    expect(box.x + box.width, `${size.width}: right`).toBeLessThanOrEqual(size.width);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
});

test('arrows change the function and what it offers, and typing looks everywhere', async ({ page }) => {
  await page.keyboard.type('Launch');
  await page.keyboard.press('Enter');
  await page.keyboard.type('The beta opens in February for one hundred people.');
  await page.keyboard.press('Escape');
  const tab = () => page.evaluate(() => document.querySelector('.kai-tab[aria-selected=true]')?.dataset.tab);
  await page.click('#aiBtn');
  await expect(page.locator('#kaiq')).toBeFocused();
  await expect(page.locator('.kai-tab')).toHaveCount(5);
  expect(await tab()).toBe('sum');
  await page.keyboard.press('ArrowRight');
  expect(await tab()).toBe('struct');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await tab()).toBe('write');
  await expect(page.locator('#kaiq')).toBeFocused();
  await page.keyboard.type('card');
  await expect(page.locator('.kai-it.on')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#kai')).toHaveCount(0);
});

test('a summary goes to the top of the note only when it is accepted', async ({ page }) => {
  await page.keyboard.type('Launch');
  await page.keyboard.press('Enter');
  await page.keyboard.type('The beta opens in February for one hundred people. It is only for Windows and needs no account.');
  await page.keyboard.press('Escape');
  await page.click('#aiBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('.kai-think')).toBeVisible();
  await page.waitForFunction(() => window.__ai);
  await page.evaluate(() => window.__ai.ok('{"sintesis":"The beta opens to one hundred people.","puntos":["Windows only","No account"]}'));
  await expect(page.locator('#kaiacts .btn.pri')).toBeVisible();
  await expect(page.locator('#blocks')).not.toContainText('No account.');
  const before = await page.locator('#blocks > .blk').count();
  await page.click('#kaiacts .btn.pri');
  await expect.poll(() => page.locator('#blocks > .blk').count()).toBeGreaterThan(before);
  await expect(page.locator('#blocks')).toContainText('The beta opens to one hundred people.');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#blocks')).not.toContainText('The beta opens to one hundred people.');
});

test('Stop answers at once, before the first word, and errors use plain words', async ({ page }) => {
  await note(page, ['Web', 'The web is due on January 12 and the cover is missing.']);
  await page.evaluate(() => { const T = window.__TAURI__.core, I = T.invoke; window.__stops = 0; T.invoke = async (c, a) => { if (c === 'ai_stop') { window.__stops++; window.__ai.ok(''); return; } return I(c, a); }; });
  await page.keyboard.press('Control+j');
  while ((await page.evaluate(() => document.querySelector('.kai-tab[aria-selected=true]').dataset.tab)) !== 'ask') await page.keyboard.press('ArrowRight'); // with the mouse, this tab opens the chat
  await page.keyboard.type('When is the web due?');
  await page.keyboard.press('Enter');
  // it says what it is doing from the first moment
  await expect(page.locator('#kaistop')).toBeVisible();
  await expect(page.locator('#kaist')).not.toBeEmpty();
  await page.click('#kaistop');
  await expect(page.locator('#kaiout')).toContainText(/Stopped|Detenido/);
  expect(await page.evaluate(() => window.__stops)).toBe(1);
  await page.click('#kain [data-do=retry]');
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__ai.ok('{"palabras":["web"]}'));
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__ai.no('La IA no responde.\n\nDetalle: connection refused (os error 111)'));
  await expect(page.locator('#kaiout .kai-err')).toContainText(/^KernoAI (is not responding|no responde)/);
  await expect(page.locator('#kaiout details')).not.toHaveAttribute('open', '');
});

test('a download is always in sight and explains what it is waiting for', async ({ page }) => {
  const emit = (o) => page.evaluate((o) => window.__emit('ai-progress', { id: 'avanzado', done: 5e8, total: 2.27e9, ...o }), o);
  await emit({});
  await expect(page.locator('#dkpill')).toContainText('22 %');
  await emit({ waiting: true });
  await expect(page.locator('#dkpill')).toContainText(/Trying again|Reintentando/);
  await emit({ checking: true });
  await expect(page.locator('#dkpill')).toContainText(/Checking|Comprobando/);
  await emit({ finished: true });
  await expect(page.locator('#dkpill')).toBeHidden();
});

/* ---------- what Kerno answers by itself ---------- */
const ask = async (page, q) => { await page.click('#aiBtn'); await page.fill('#kaiq', q); await page.keyboard.press('Enter'); };
const answer = (page, text) => page.waitForFunction(() => window.__ai).then(() => page.evaluate((t) => { const a = window.__ai; window.__ai = null; a.ok(t); }, text));

test('questions about Kerno are answered at once and can be done from there', async ({ page }) => {
  await note(page, ['Empty', '']);
  await ask(page, 'how do I make a table?');
  await expect(page.locator('#kai .kai-rh')).toContainText('Make a table');
  expect(await page.evaluate(() => window.__ai)).toBeUndefined();
  await page.click('#kai .btn.pri');
  await expect(page.locator('#blocks')).toContainText('+ Row');
  const know = (q) => page.evaluate((q) => window.__kernoKnow.howTo(q)?.[0].t[1] ?? null, q);
  expect(await know('where are my notes?')).toBe('Where your notes are and how they are backed up');
  expect(await know('¿cómo recupero una nota borrada?')).toBe('Delete or recover a note');
  expect(await know('how do I move a task to another day?')).toBe('Move a task to another day');
  expect(await know('¿cómo apunto una tarea?')).toBe('Add a task');
  expect(await know('¿cómo muevo una nota a una carpeta?')).toBe('Keep notes in a folder');
  expect(await know('how do I create a folder?')).toBe('Keep notes in a folder');
  expect(await know('how do I see the week?')).toBe('See the calendar and tasks');
  for (const q of ['what is photosynthesis?', 'write an email asking for an appointment', 'where did I write the wifi password?', '¿qué es el tipo de interés?']) expect(await know(q), q).toBeNull();
});

test('what is on today comes from the notes, without the model', async ({ page }) => {
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await note(page, ['Week', `- [ ] Call the bank ${day}`, `- [x] Already done ${day}`, '- [ ] Buy bread']);
  await ask(page, 'what do I have today?');
  await expect(page.locator('.kai-ag button')).toHaveCount(1);
  await expect(page.locator('.kai-ag')).toContainText('Call the bank');
  const on = (q) => page.evaluate((q) => { const r = __kernoKnow.agenda(q); return r && r.items.map((x) => x.clean || x.text); }, q);
  await note(page, ['Plans', '- [ ] Pay the rent in 9 days']);
  const x = new Date(Date.now() + 9 * 864e5), m = x.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  expect(await on(`what do I have on ${m}?`)).toEqual(['Pay the rent']);
  expect(await on('what do I have to buy?')).toBeNull();
});

test('what it is asked to remember is written down at once, and a question is still a question', async ({ page }) => {
  await note(page, ['Shopping', 'Bread and milk']);
  const say = async (q) => { await page.click('#aiBtn'); await page.fill('#kaiq', q); await page.keyboard.press('Enter'); await page.waitForTimeout(150); };
  const inbox = () => page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.inbox)?.blocks.slice(1).map((b) => b.text) ?? null);
  await say('Remind me to call Ana tomorrow and buy bread, and on Thursday at five, dentist');
  await expect(page.locator('.kai-ag button')).toHaveCount(3);
  await expect(page.locator('.kai-ag button').first()).toContainText('Call Ana');
  await expect(page.locator('.kai-ag button').nth(2)).toContainText('17:00');
  expect(await inbox()).toEqual(['- [ ] Call Ana tomorrow', '- [ ] Buy bread', '- On Thursday at five, dentist']);
  expect(await page.evaluate(() => !!window.__ai)).toBe(false); // no model needed
  await page.keyboard.press('Enter');
  await expect(page.locator('#kai')).toHaveCount(0);
  await say('New task: water the plants');
  expect(await inbox()).toHaveLength(4);
  await page.click('[data-kund]');
  await expect(page.locator('#kai')).toHaveCount(0);
  expect(await inbox()).toHaveLength(3);
  // these are for the note, or ask something
  for (const q of ['Remind me what I have tomorrow', 'Note down the key points of this note']) {
    await say(q);
    await expect(page.locator('.kai-ag [data-ob] i.task')).toHaveCount(q.includes('what') ? 1 : 0);
    expect(await inbox()).toHaveLength(3);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
  }
});

test('sums over a table are done by Kerno and not by the model', async ({ page }) => {
  await note(page, ['Expenses', '| Date | Item | Kind | Amount |\n| --- | --- | --- | --- |\n| 2026-11-03 | Rent | Home | $650.00 |\n| 2026-11-05 | Market | Food | $82.40 |\n| 2026-12-04 | Dinner | Food | $31.10 |\n| Total |  |  | $763.50 |', 'end']);
  const plan = (o) => JSON.stringify({ table: 1, op: 'sum', column: 'Amount', where: [], from: '', to: '', ...o });
  const big = page.locator('.kai-fig b');
  await ask(page, 'how much did I spend on food?');
  await answer(page, plan({ where: [{ column: 'Kind', value: 'Food' }] }));
  await expect(big).toHaveText('$113.50');
  await page.keyboard.press('Escape');
  await ask(page, 'how much did I spend in November?');
  await answer(page, plan({}));
  await expect(big).toHaveText('$732.40');
  await page.keyboard.press('Escape');
  // the model forgot the condition, and it is in the question
  await ask(page, 'how much was the market?');
  await answer(page, plan({}));
  await expect(big).toHaveText('$82.40');
  await page.keyboard.press('Escape');
  await ask(page, 'amount by kind');
  await answer(page, plan({}));
  await expect(page.locator('.kai-ft tr')).toHaveCount(3);
});

test('an amount keeps the sign where the table has it', async ({ page }) => {
  for (const [cells, total] of [[['€640.00', '€92.50'], '€732.50'], [['640.00 €', '92.50 €'], '732.50 €'], [['$5.25', '-$12.75'], '-$7.50']]) {
    await note(page, ['Costs', `| Item | Amount |\n| --- | --- |\n${cells.map((c, i) => `| Thing ${i} | ${c} |`).join('\n')}`, 'end']);
    await ask(page, 'how much is it all?');
    await answer(page, JSON.stringify({ table: 1, op: 'sum', column: 'Amount', where: [], from: '', to: '' }));
    await expect(page.locator('.kai-fig b')).toHaveText(total);
    await page.keyboard.press('Escape');
  }
});

test('a result can be changed by asking for it', async ({ page }) => {
  await note(page, ['Ideas', 'Something']);
  await ask(page, 'write a greeting for the community');
  await answer(page, 'Hello everyone, and welcome to our little community of people who like plants.');
  await expect(page.locator('.kai-fu input')).toBeVisible();
  await page.keyboard.type('shorter');
  await expect(page.locator('.kai-fu input')).toHaveValue('shorter');
  await page.keyboard.press('Enter');
  await answer(page, 'Welcome, plant lovers.');
  await expect(page.locator('#kaiout')).toHaveText('Welcome, plant lovers.');
  await expect(page.locator('#kaiacts .btn.pri')).toBeVisible();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.at(-1).text)).toBe('Welcome, plant lovers.');
});

test('a whole note is translated into a new one, with its format', async ({ page }) => {
  await note(page, ['Plan', '## Tren', '- [ ] Reservar', '| Día | Coste |\n| --- | --- |\n| Lunes | 20 € |', '```js\nlet a = 1\n```', 'Hasta la vista a todos.']);
  await page.evaluate(() => {
    const T = { Plan: 'Plan', '## Tren': '## Train', '- [ ] Reservar': '- [ ] Book', 'Hasta la vista a todos.': 'Goodbye to everyone.' };
    const t = setInterval(() => { const a = window.__ai; if (!a) return; window.__ai = null; const x = a.messages.at(-1).content.split('TEXT:\n').pop(); a.ok(x[0] === '|' ? '| Day | Cost |\n| --- | --- |\n| Monday | 99 € |' : x.split('\n').map((l) => T[l] || l).join('\n')); }, 20);
  });
  await ask(page, 'translate it into English');
  await page.click('#kain [data-mk]');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text))).toEqual(['Plan', '## Train', '- [ ] Book', '| Day | Cost |\n| --- | --- |\n| Monday | 20 € |', '```js\nlet a = 1\n```', 'Goodbye to everyone.']);
});

test('the face shows what the AI is doing, goes on until the answer and leaves nothing behind', async ({ page }) => {
  await note(page, ['Launch', 'The beta opens in February for one hundred people and needs no account.']);
  const act = () => page.evaluate(() => document.querySelector('.kai-think')?.face?.act || '');
  const go = async (tab, id) => {
    await page.evaluate(() => { window.__ai = null; });
    await page.click('#aiBtn');
    await page.click(`.kai-tab[data-tab=${tab}]`);
    await page.click(`.kai-it[data-a=${id}]`);
  };
  for (const [tab, id, face] of [['struct', 'tasks', 'turn'], ['sum', 'summary', 'dots'], ['write', 'continue', 'note']]) {
    await go(tab, id);
    await expect.poll(act, id).toBe(face);
    if (face === 'dots') { await page.waitForTimeout(3600); expect(await act()).toBe('dots'); } // one time after another
    await page.waitForFunction(() => window.__ai);
    // the panel is gone: it works in the note, the status is read in full and the face is inside its place
    const g = await page.evaluate(() => { const s = document.querySelector('#kaist'), r = document.querySelector('.kai-think').getBoundingClientRect(), k = document.querySelector('#blocks > #kain').getBoundingClientRect(); return [s.scrollWidth <= s.clientWidth + 1, r.left > k.left && r.right < k.right && r.bottom < k.bottom, !document.querySelector('#kai')]; });
    expect(g, id).toEqual([true, true, true]);
    await expect.poll(() => page.evaluate(() => { window.__ai.ok(''); return document.querySelectorAll('#kaiacts [data-do=close]').length; }), { timeout: 15000 }).toBe(1); // it tries again before giving up
    await expect(page.locator('.kai-think canvas')).toHaveCount(0, { timeout: 9000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('#kain')).toHaveCount(0);
  }
});

test('the AI works inside the note: next to what it changes, and it waits there if another note is opened', async ({ page }) => {
  await note(page, ['Trip', 'We leave on friday morning and we need a hotel.', 'Bring the big suitcase.']);
  const texts = () => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text));
  // some words of a line: only those change
  await page.evaluate(() => { window.__ai = null; });
  await page.locator('#blocks > .blk').nth(1).click();
  await page.evaluate(() => { const t = document.querySelector('#blocks textarea.ed'); t.focus(); t.setSelectionRange(0, 26); });
  await page.keyboard.press('Control+j');
  await page.click('.kai-tab[data-tab=write]');
  await page.click('.kai-it[data-a=improve]');
  await expect(page.locator('#kai')).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelector('#kain').previousElementSibling === document.querySelectorAll('#blocks > .blk')[1])).toBe(true);
  await answer(page, 'We set off on Friday morning');
  await page.click('#kain [data-do=replace]');
  expect(await texts()).toEqual(['Trip', 'We set off on Friday morning and we need a hotel.', 'Bring the big suitcase.']);
  // it goes on while another note is open, and what it did waits in its place
  await page.evaluate(() => { window.__ai = null; const b = __kerno.S().notes[__kerno.cur()].blocks[2]; kaiOpen({ type: 'block', bid: b.id, text: b.text, note: b.text }, { action: 'improve' }); });
  await page.waitForFunction(() => window.__ai);
  const first = await page.evaluate(() => { const id = __kerno.cur(); __kerno.openNote(__kerno.mkNote(['Other', 'text']).id); return id; });
  await expect(page.locator('#kain')).toHaveCount(0);
  await answer(page, 'Bring the large suitcase with you.');
  await expect(page.locator('#toast')).toContainText('Ready in');
  await page.click('#toast button');
  await expect(page.locator('#blocks > .prop')).toContainText('Bring the large suitcase with you.');
  await page.click('.prop [data-prop=rep]');
  expect(await page.evaluate((id) => __kerno.S().notes[id].blocks.at(-1).text, first)).toBe('Bring the large suitcase with you.');
  // Escape stops it and leaves the note as it was
  await page.evaluate(() => { window.__ai = null; const b = __kerno.S().notes[__kerno.cur()].blocks[1]; kaiOpen({ type: 'block', bid: b.id, text: b.text, note: b.text }, { action: 'improve' }); });
  await page.waitForFunction(() => window.__ai);
  await page.keyboard.press('Escape');
  await expect(page.locator('#kain')).toHaveCount(0);
  expect(await texts()).toHaveLength(3);
});
