// Two linked computers: what is written on either of them is never lost, whatever the order and the clocks.
import { test, expect } from '@playwright/test';
import { engine, DESK, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

// the wire between both: what one asks, the other one answers
const link = ({ me, peer }) => {
  const plain = window.__TAURI__.core.invoke, waiting = {};
  window.__TAURI__.core.invoke = async (c, a = {}) => {
    if (c === 'sync_status') return { id: me, name: `PC ${me}`, enabled: true, peers: [{ id: peer, name: `PC ${peer}`, online: true, last: 0 }] };
    if (c === 'sync_call') return JSON.parse(await window.ask(JSON.stringify({ op: a.op, data: a.data ?? null })));
    if (c === 'sync_reply') { waiting[a.rid]?.(a.data); return null; }
    return plain(c, a);
  };
  window.serve = (op, data) => new Promise((r) => { const rid = String(Math.random()); waiting[rid] = (d) => r(JSON.stringify(d)); window.__emit('sync-request', { rid, peer, name: `PC ${peer}`, op, data }); });
};

async function pair(browser, behind = 0) {
  const pc = {}, errors = [];
  let near = false; // they only see each other when the test says so
  for (const [me, peer] of [['A', 'B'], ['B', 'A']]) {
    const page = pc[me] = await newWindow(browser, { viewport: { width: 1100, height: 760 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.install({ time: new Date(Date.UTC(2027, 0, 12, 10) - (me === 'B' ? behind * 60000 : 0)) });
    await page.exposeFunction('ask', async (m) => { if (!near) throw new Error('offline'); const { op, data } = JSON.parse(m); return pc[peer].evaluate(([o, d]) => window.serve(o, d), [op, data]); });
    await page.addInitScript(engine);
    await page.addInitScript(link, { me, peer });
    await page.goto(DESK);
    await page.click('[data-ob=skip]');
    await expect(page.locator('textarea.ed')).toBeFocused();
  }
  const meet = async () => { near = true; for (const k of ['A', 'B', 'A']) await pc[k].evaluate(() => __kerno.syncAll(true)); near = false; };
  const notes = (page) => page.evaluate(() => Object.values(__kerno.S().notes).filter((n) => n.blocks.some((b) => b.text.trim()) && n.blocks[0].text !== 'Quick guide').map((n) => n.blocks.map((b) => b.text).join('|')).sort());
  const add = (page, title, text) => page.evaluate(([t, x]) => {
    const n = Object.values(__kerno.S().notes).find((z) => z.blocks[0].text === t) || __kerno.mkNote([t, '']);
    __kerno.openNote(n.id);
    const c = [...document.querySelectorAll('#blocks .blk .c')].at(-1);
    ['mousedown', 'mouseup', 'click'].forEach((k) => c?.dispatchEvent(new MouseEvent(k, { bubbles: true })));
    const a = document.querySelector('#blocks textarea.ed');
    a.value = `${a.value} ${x}`.trim();
    a.dispatchEvent(new Event('input', { bubbles: true }));
  }, [title, text]);
  const act = (page, what, title) => page.evaluate(([w, t]) => {
    const S = __kerno.S(), n = Object.values(S.notes).find((z) => z.blocks[0].text === t) || S.trash.find((x) => x.note.blocks[0].text === t).note;
    __kerno[w](n.id);
  }, [what, title]);
  return { ...pc, meet, notes, add, act, errors };
}

test('one after the other: the same notes on both, and no copies', async ({ browser }) => {
  const { A, B, meet, notes, add, errors } = await pair(browser, 60); // the clock of B is one hour behind
  await add(A, 'Trip', 'one');
  await meet();
  await add(B, 'Trip', 'two');
  await meet();
  await add(A, 'Trip', 'three');
  await meet();
  await add(B, 'Trip', 'four');
  await meet();
  expect(await notes(A)).toEqual(['Trip|one two three four']);
  expect(await notes(B)).toEqual(['Trip|one two three four']);
  expect(errors).toEqual([]);
});

test('the same note changed on both at once: both versions are kept', async ({ browser }) => {
  const { A, B, meet, notes, add, errors } = await pair(browser);
  await add(A, 'Trip', 'start');
  await meet();
  await add(A, 'Trip', 'from A');
  await B.clock.fastForward(4000);
  await add(B, 'Trip', 'from B');
  await meet();
  for (const pc of [A, B]) expect(await notes(pc)).toEqual(['Trip (from PC A)|start from A', 'Trip|start from B']);
  // it is not repeated the next time
  await meet();
  expect((await notes(A)).length).toBe(2);
  expect(errors).toEqual([]);
});

test('deleting, bringing back and writing in a note that the other one deleted', async ({ browser }) => {
  const { A, B, meet, notes, add, act, errors } = await pair(browser, 60);
  await add(A, 'List', 'milk');
  await add(A, 'Old', 'nothing');
  await meet();
  await act(A, 'trash', 'List');
  await meet();
  expect(await notes(B)).toEqual(['Old|nothing']);
  // brought back on the computer whose clock is behind, it stays
  await act(B, 'restore', 'List');
  await meet();
  for (const pc of [A, B]) expect(await notes(pc)).toEqual(['List|milk', 'Old|nothing']);
  // deleted on one while something was being written on the other
  await add(B, 'Old', 'and something new');
  await act(A, 'trash', 'Old');
  await meet();
  for (const pc of [A, B]) expect(await notes(pc)).toEqual(['List|milk', 'Old|nothing and something new']);
  expect(errors).toEqual([]);
});

/* ---------- notes with a password ---------- */
const PW = 'sun and moon';
const protect = async (page, title) => {
  await page.evaluate((t) => { const n = Object.values(__kerno.S().notes).find((z) => z.blocks[0].text === t); __kerno.openNote(n.id); __kerno.lk.protect(n.id); }, title);
  await page.fill('#p1', PW);
  if (await page.locator('#p2').count()) await page.fill('#p2', PW);
  await page.click('#mdl .btn.pri');
  await expect(page.locator('button.lkp')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#mdl')).toBeHidden();
};
const open = async (page, title) => {
  await page.evaluate((t) => { const n = Object.values(__kerno.S().notes).find((z) => z.blocks[0].text === t && z.lk); __kerno.openNote(n.id); }, title);
  if (await page.locator('.lkc input').count()) { await page.fill('.lkc input', PW); await page.click('.lkc .btn.pri'); }
  await expect(page.locator('button.lkp')).toBeVisible({ timeout: 10000 });
  return page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text).join('|'));
};
const all = (page) => page.evaluate(() => { const S = __kerno.S(); return JSON.stringify([S.notes, S.trash, S.versions, S.assets]); });

test('a note protected on one is protected on the other, and goes on being the same note', async ({ browser }) => {
  const { A, B, meet, notes, add, errors } = await pair(browser);
  await add(A, 'Keys', 'code SECRETO');
  await A.evaluate(() => { const S = __kerno.S(), n = S.notes[__kerno.cur()]; S.assets.pic1 = { d: 'data:image/png;base64,FOTOSECRETA', w: 1, h: 1 }; n.blocks.push({ id: 'zz1', text: '![](img:pic1)', indent: 0 }); n.updated++; return __kerno.dirtyAssets(); });
  await meet();
  expect(await all(B)).toContain('FOTOSECRETA');
  await protect(A, 'Keys');
  await meet();
  expect(await notes(B)).toEqual(['Keys']);
  const b = await B.evaluate(() => { const S = __kerno.S(); return JSON.stringify([S.notes, S.trash, S.versions]); });
  expect(b).not.toContain('SECRETO');
  // the picture it had without encryption is no longer used by any note there: it goes away by itself
  expect(await B.evaluate(() => { __kerno.lk.gc(); return Object.keys(__kerno.S().unused); })).toContain('pic1');
  expect(await open(B, 'Keys')).toMatch(/^Keys\|code SECRETO\|/);
  expect(await B.evaluate(() => { const S = __kerno.S(), m = S.notes[__kerno.cur()].blocks[2].text.match(/img:([\w-]+)/); return S.assets[m[1]].d; })).toContain('FOTOSECRETA');
  await B.evaluate(() => __kerno.lk.lock());
  await open(B, 'Keys');
  await B.evaluate(() => { const n = __kerno.S().notes[__kerno.cur()]; n.blocks[1].text += ' two'; n.updated = Date.now() + 1000; return __kerno.persist(); });
  await A.evaluate(() => __kerno.lk.lock());
  await meet();
  expect((await notes(A)).length).toBe(1);
  expect(await all(A)).not.toContain('SECRETO');
  expect(await open(A, 'Keys')).toContain('code SECRETO two');
  expect(errors).toEqual([]);
});

test('protected and changed on both at once: both versions are kept, both protected', async ({ browser }) => {
  const { A, B, meet, add, errors } = await pair(browser);
  await add(A, 'Keys', 'SECRETO');
  await protect(A, 'Keys');
  await meet();
  for (const [p, w] of [[A, 'from A'], [B, 'from B']]) {
    await open(p, 'Keys');
    await p.evaluate((x) => { const n = __kerno.S().notes[__kerno.cur()]; n.blocks[1].text += ' ' + x; n.updated = Date.now(); return __kerno.persist(); }, w);
    await p.evaluate(() => __kerno.lk.lock());
  }
  await meet();
  for (const p of [A, B]) {
    const T = await p.evaluate(() => Object.values(__kerno.S().notes).filter((n) => n.lk).map((n) => n.blocks[0].text).sort());
    expect(T.length).toBe(2);
    expect(await all(p)).not.toContain('SECRETO');
    const got = [];
    for (const t of T) got.push((await open(p, t)).split('|')[1]);
    expect(got.sort()).toEqual(['SECRETO from A', 'SECRETO from B']);
  }
  expect(errors).toEqual([]);
});

test('protected on one while the other one was writing in it: what was written is not lost', async ({ browser }) => {
  const { A, B, meet, notes, add, errors } = await pair(browser);
  await add(A, 'Keys', 'start');
  await meet();
  await add(B, 'Keys', 'from B');
  await B.clock.runFor(1000);
  await A.clock.runFor(3000);
  await protect(A, 'Keys');
  await meet();
  expect((await notes(B)).some((x) => x.includes('start from B'))).toBe(true);
  expect((await notes(A)).some((x) => x.includes('start from B'))).toBe(true);
  expect(await open(A, 'Keys')).toBe('Keys|start');
  expect(errors).toEqual([]);
});
