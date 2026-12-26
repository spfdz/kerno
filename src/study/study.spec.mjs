// Study mode: subjects, how you are doing in each, and a session that Kerno prepares.
import { test, expect } from '@playwright/test';
import { start, engine, DESK, newWindow, closeWindows } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const DAY = 864e5;
/* two subjects with notes, cards and a notebook; Biology has its exam in six days */
const seed = (page, o = {}) => page.evaluate(([o, DAY]) => {
  const S = __kerno.S(), now = Date.now(), iso = (k) => { const d = new Date(now + k * DAY); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); };
  S.folders.push('Biology', 'History', 'House');
  S.fic = { ...S.fic, Biology: { i: '', s: 1, c: 'green', x: iso(6), t: now }, History: { i: '', s: 1, c: 'orange', t: now } };
  __kerno.mkNote(['Mitosis', '## Phases', 'First phase? :: Prophase', 'Second phase? :: Metaphase', 'Third phase? :: Anaphase', '## Cytokinesis', 'What splits? :: The cytoplasm', 'What appears? :: A furrow'], { folder: 'Biology' });
  __kerno.mkNote(['Revolution', 'When did it start? :: 1789'], { folder: 'History' });
  __kerno.mkNote(['Shopping', 'Bread'], { folder: 'House' });
  const nb = __kerno.mkNote(['Biology by hand', { text: '', pg: { p: 'lines' } }], { folder: 'Biology' }); nb.nb = { c: 'green', p: 'lines', f: 'v' };
  const C = __kerno.cards().filter((c) => S.notes[c.note].folder === 'Biology');
  if (!o.fresh) C.forEach((c, i) => { S.srs[c.id] = { st: i < 3 ? 60 : 0.6, df: 5, last: now - DAY, reps: 3, lapses: 0, due: i < 3 ? now + 9 * DAY : now - 1 }; });
  __kerno.modes.set({ mode: 'study' });
  __kerno.openView();
}, [o, DAY]);

test('the first time you choose what you study: folders you have, or a new name', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { __kerno.S().folders.push('Physics'); __kerno.modes.set({ mode: 'study' }); __kerno.openView(); });
  await expect(page.locator('.sb-1')).toContainText('What do you study?');
  await expect(page.locator('.sb-go')).toBeDisabled();
  await page.click('[data-sbf=Physics]');
  await page.fill('.sb-f input', 'Latin');
  await page.keyboard.press('Enter');
  await page.click('.sb-go');
  await expect(page.locator('.sbc:not(.add) b')).toHaveText(['Latin', 'Physics']);
  expect(await page.evaluate(() => { const S = __kerno.S(); return [S.fic.Latin.s, S.fic.Physics.s, S.folders.filter((f) => f === 'Latin').length]; })).toEqual([1, 1, 1]);
});

test('each subject brings its things together and says how you are doing', async ({ page }) => {
  await start(page);
  await seed(page);
  await expect(page.locator('.sb-h h2')).toHaveText('Biology'); // the nearest exam first
  await expect(page.locator('.sb-h p')).toContainText('Exam in 6 days');
  await page.click('[data-sbj=Biology]');
  await expect(page.locator('.sb-hd')).toContainText('Biology');
  await expect(page.locator('.sb-tp .mt:not(.add)')).toHaveCount(2);
  await page.click('[data-mf=book]');
  await expect(page.locator('.sb-tp .mt:not(.add) > b')).toHaveText(['Biology by hand']);
  await page.click('[data-st=rev]');
  // the weak topic is the heading whose cards are being forgotten, not the whole note
  await expect(page.locator('.sb-t b')).toHaveText(['Cytokinesis']);
  const s = await page.evaluate(() => { const x = __kerno.subj('Biology'); return { pct: x.pct, t: x.tops.map((t) => [t.t, t.pct]) }; });
  expect(s.t[0][1]).toBeGreaterThan(85);
  expect(s.t[1][1]).toBeLessThan(70);
  await page.click('.sb-t [data-toprv]');
  await expect(page.locator('#rv .pg')).toHaveText('1 / 2');
  await page.click('#rv .rvback');
  await expect(page.locator('.sb-hd')).toContainText('Biology'); // back to where you came from
});

test('what was missed counts as not known until you get it right', async ({ page }) => {
  await start(page);
  await seed(page);
  const pct = () => page.evaluate(() => __kerno.subj('Biology').pct), before = await pct();
  await page.click('[data-sbj=Biology]');
  await page.click('[data-st=rev]');
  await page.click('.sb-t [data-toprv]');
  await page.click('#rv [data-a=show]');
  await page.click('#rv [data-g="0"]');
  expect(await pct()).toBeLessThan(before);
  await page.click('#rv [data-a=show]'); await page.click('#rv [data-g="2"]');
  await page.click('#rv [data-a=show]'); await page.click('#rv [data-g="2"]');
  expect(await pct()).toBeGreaterThan(before);
});

test('other notes are one tap away and do not mix with the subjects', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.click('#sbBtn');
  await page.click('#sb [data-nav=all]');
  expect((await page.locator('#lp .li b').allTextContents()).sort()).toEqual(['Mitosis', 'Revolution']);
  await page.click('#sb [data-sbot]');
  await page.click('#sb [data-nav=other]');
  await expect(page.locator('#lp')).toContainText('Shopping');
  await expect(page.locator('#lp')).not.toContainText('Mitosis');
  // a loose note asks which subject it is
  await page.keyboard.press('Alt+n');
  await page.keyboard.type('Loose');
  await page.evaluate(() => { __kerno.S().notes[__kerno.cur()].folder = ''; });
  await page.keyboard.press('Escape');
  await page.evaluate(() => __kerno.openNote(__kerno.cur()));
  await page.click('#sbq [data-q=History]');
  await expect(page.locator('#sbq')).toBeHidden();
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].folder)).toBe('History');
});

test('a session: Kerno prepares it, you change it, and at the end you see what it was worth', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.click('.sb-h [data-sb=go]');
  await page.click('.stm [data-m="25"]');
  await expect(page.locator('.st-p b')).toHaveText(['Review 5 cards', 'Read “Cytokinesis”', 'Write it from memory', 'Exam: 5 questions']);
  await expect(page.locator('.stm [data-go]')).toHaveText('Start · 25 min');
  await page.locator('.st-o').nth(2).click();
  await expect(page.locator('.stm [data-go]')).not.toHaveText('Start · 25 min');
  await page.click('.stm [data-go]');
  await expect(page.locator('#stp')).toContainText('step 1 of 3');
  await expect(page.locator('#mdl')).toBeHidden();
  for (let i = 0; i < 5; i++) { await page.click('#rv [data-a=show]'); await page.click('#rv [data-g="2"]'); }
  await expect(page.locator('#stp.hot')).toBeVisible();
  await page.click('#stp [data-st=next]');
  await expect(page.locator('#blocks h1')).toHaveText('Mitosis');
  await page.click('#stp [data-st=next]');
  await expect(page.locator('#rv .px-q')).toBeVisible();
  for (let i = 0; i < 5; i++) { await page.click('#rv [data-x=skip]'); await page.click('#rv [data-x=next]'); }
  await expect(page.locator('#stp.hot')).toBeVisible();
  await page.evaluate(() => { __kerno.st().s = 600; });
  await page.click('#stp [data-st=next]');
  await expect(page.locator('.st-e')).toContainText('Session finished');
  await expect(page.locator('.st-e')).toContainText('10 min');
  expect(await page.evaluate(() => { const x = __kerno.S().sess[0]; return [x.f, x.r, x.ok, x.m, x.k]; })).toEqual(['Biology', 5, 5, 0, 5]);
  await expect(page.locator('body')).not.toHaveClass(/st-on/);
});

test('without cards, the session is reading, writing from memory and making cards; nothing empty is left behind', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => { const S = __kerno.S(); S.folders.push('Art'); S.fic.Art = { i: '', s: 1, c: 'pink', t: 1 }; __kerno.mkNote(['Baroque', 'Light and shadow.'], { folder: 'Art' }); __kerno.openView(); });
  await page.click('.sb-h [data-sb=go]');
  await page.click('.stm [data-f=Art]');
  await expect(page.locator('.st-p b')).toHaveText(['Read “Baroque”', 'Write it from memory', 'Make cards']);
  await page.click('.stm [data-go]');
  await expect(page.locator('#blocks h1')).toHaveText('Baroque');
  await page.click('#stp [data-st=next]');
  await expect(page.locator('#blocks h1, #blocks textarea').first()).toBeVisible();
  await page.click('#stp [data-st=next]');
  await page.fill('#ncq', 'Which light?');
  await page.fill('#nca', 'Strong contrast');
  await page.keyboard.press('Enter');
  await expect(page.locator('.nb-cl > div')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.click('#stp [data-st=end]');
  await expect(page.locator('#stp')).toBeHidden();
  const T = await page.evaluate(() => Object.values(__kerno.S().notes).filter((n) => n.folder === 'Art').map((n) => n.blocks.map((b) => b.text)));
  expect(T).toEqual([['Baroque', 'Light and shadow.', 'Which light? :: Strong contrast']]);
});

test('the exam date: reviews never go past it, and it is in the calendar', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.click('[data-sbj=Biology]');
  await page.evaluate(() => { const S = __kerno.S(); for (const c of __kerno.cards()) if (S.notes[c.note].folder === 'Biology') S.srs[c.id] = { st: 90, df: 3, last: Date.now() - 30 * 864e5, reps: 5, lapses: 0, due: Date.now() - 1 }; __kerno.openView('study', { f: 'Biology' }); });
  await page.click('.sb-b [data-sb=go]');
  await page.click('.stm [data-go]');
  await page.click('#rv [data-a=show]');
  await page.click('#rv [data-g="3"]');
  const left = await page.evaluate(() => { const S = __kerno.S(); return Math.max(...S.log.slice(-1).map((l) => S.srs[l.id].due - Date.now())) / 864e5; });
  expect(left).toBeLessThan(6.5);
  await page.click('#stp [data-st=end]');
  await page.evaluate(() => __kerno.openView('today'));
  await expect(page.locator('.sb-er').first()).toContainText('Biology');
  await page.evaluate(() => __kerno.openView('cal'));
  await expect(page.locator('.k-ex').first()).toHaveText('Exam: Biology');
});

test('on a phone: the way back goes step by step, and the session leaves only what you need', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 740 }, isMobile: true, hasTouch: true, locale: 'en-GB' });
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await seed(page);
  const at = () => page.evaluate(() => document.body.dataset.ph);
  await page.tap('[data-sbj=Biology]');
  await page.tap('.sb-tp [data-open]');
  await expect.poll(at).toBe('note');
  await page.evaluate(() => history.back());
  await expect(page.locator('.sb-hd')).toContainText('Biology');
  await page.evaluate(() => history.back());
  await expect(page.locator('#vw h1')).toHaveText('Study');
  await page.tap('.sb-h [data-sb=go]');
  await page.tap('.stm [data-go]');
  await expect(page.locator('#stp')).toBeVisible();
  await expect(page.locator('#pb')).toBeHidden();
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w).toBe(384);
  expect(page.errors).toEqual([]);
});

// from recall.spec.mjs
const seed2 = (page) => page.evaluate(() => {
  const S = __kerno.S(), now = Date.now(), D = 864e5;
  S.folders.push('Biology');
  S.fic = { Biology: { i: '', s: 1, c: 'green', t: now } };
  __kerno.mkNote(['Mitosis', 'One cell becomes two identical daughter cells.', '## Phases', 'First phase? :: Prophase', 'What happens in metaphase? :: The chromosomes line up in the middle', 'The ==cytoplasm divides== at the end.', 'Nothing to see here at all.'], { folder: 'Biology' });
  __kerno.modes.set({ mode: 'study' });
  const c = __kerno.cards()[1];
  S.srs[c.id] = { st: 1, df: 5, last: now - D, reps: 2, lapses: 1, due: now - 1, f: 1 };
  S.log.push({ t: now - D, g: 0, id: c.id }, { t: now - D + 5e4, g: 0, id: c.id });
  __kerno.openView('study', { f: 'Biology' });
});

test('explaining it: what was covered, what is missing, and it can be kept', async ({ page }) => {
  await start(page);
  await seed2(page);
  await page.click('[data-st=rev]');
  await page.click('[data-sb=explain]');
  await page.fill('#exT', 'A cell becomes two identical daughters. The first phase is the prophase.');
  await page.click('.exm [data-go]');
  await expect(page.locator('.exm h2')).toBeVisible();
  await expect(page.locator('.ex-l.no')).toContainText('metaphase');
  await expect(page.locator('.ex-l.no')).not.toContainText('Prophase');
  await page.click('.exm [data-keep]');
  expect(await page.evaluate(() => Object.values(__kerno.S().notes).some((n) => /^What I know about/.test(n.blocks[0].text) && n.folder === 'Biology' && n.blocks.some((b) => b.text === '## What I missed')))).toBe(true);
});

test('what is missed most is listed, and the cheat sheet takes only what matters', async ({ page }) => {
  await start(page);
  await seed2(page);
  await page.click('[data-st=rev]');
  await expect(page.locator('.sb-fl li')).toHaveCount(1);
  await expect(page.locator('.sb-fl em')).toHaveText('2 misses');
  await page.click('[data-sb=sheet]');
  await page.click('.mdl [data-go]');
  const L = await page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text));
  expect(L[0]).toBe('Cheat sheet for Biology');
  expect(L[1]).toBe('## What you miss most');
  expect(L.join('\n')).toContain('==cytoplasm divides==');
  expect(L.join('\n')).not.toContain('Nothing to see');
  expect(L.filter((t) => t.includes('chromosomes')).length).toBe(1); // not twice
  // doing it again puts the same note up to date
  const n = await page.evaluate(() => { __kerno.openView('study', { f: 'Biology' }); return Object.keys(__kerno.S().notes).length; });
  await page.click('[data-st=rev]');
  await page.click('[data-sb=sheet]');
  await page.click('.mdl [data-go]');
  expect(await page.evaluate(() => Object.keys(__kerno.S().notes).length)).toBe(n);
});

