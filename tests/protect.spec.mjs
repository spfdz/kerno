// Notes with a password: closed, only the title can be seen, on the screen, in the memory, on the disk and on the other computer.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { start, note, lines, newWindow, closeWindows, engine, DESK } from './helper.mjs';

test.afterEach(closeWindows);

const PW = 'sun and moon', PIC = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const WORDS = ['SECRETO', 'rutabaga', 'capybara', PIC.slice(30, 80)];
const LINES = ['Bank keys', 'The code is SECRETO', '- [ ] Change the key tomorrow rutabaga', 'What is it? :: a capybara #hidden', '| Item | Amount |\n| --- | --- |\n| rutabaga | 12 |', '![](img:pic1)', 'Last line'];

/** Everything the app writes to the disk goes to window.__disk. */
const spy = (page) => page.evaluate(() => {
  const plain = window.__TAURI__.core.invoke;
  window.__disk = {};
  window.__TAURI__.core.invoke = async (c, a = {}) => {
    if (c === 'kv_set') __disk[a.key] = a.value;
    if (c === 'kv_del') delete __disk[a.key];
    if (c === 'asset_set') __disk['asset-' + a.id] = a.value;
    if (c === 'asset_del') delete __disk['asset-' + a.id];
    return plain(c, a);
  };
});
const seen = (text) => WORDS.filter((w) => String(text).includes(w));
const disk = (page) => page.evaluate(async () => { __kerno.save(); await __kerno.persist(); return JSON.stringify(__disk); });
const memory = (page) => page.evaluate(() => JSON.stringify([__kerno.S(), __kerno.lk.hist, [...__kerno.lk.K.hold.values()], [...__kerno.lk.K.ap.values()], [...__kerno.lk.K.j.values()]]) + document.body.innerHTML);
const secret = async (page) => { await spy(page); await note(page, LINES, { pic1: { d: PIC, w: 1, h: 1 } }); return page.evaluate(async () => { await __kerno.dirtyAssets(); return __kerno.cur(); }); };
const protect = async (page, pw = PW) => {
  await page.evaluate(() => __kerno.lk.protect(__kerno.cur()));
  await page.fill('#p1', pw);
  if (await page.locator('#p2').count()) await page.fill('#p2', pw);
  await page.click('#mdl .btn.pri');
  await expect(page.locator('button.lkp')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#mdl')).toBeHidden();
  await page.waitForTimeout(200);
};
const lock = async (page) => { await page.evaluate(() => __kerno.lk.lock()); await page.waitForTimeout(100); };
const unlock = async (page, pw = PW) => { await page.fill('.lkc input', pw); await page.click('.lkc .btn.pri'); };

test('closed: nothing of what it says stays in the disk, the memory or the screen', async ({ page }) => {
  await start(page);
  const id = await secret(page);
  expect(seen(await disk(page)).length).toBe(WORDS.length); // the check itself works
  await protect(page);
  expect(seen(await disk(page))).toEqual([]); // open, but already encrypted on the disk
  await expect(page.locator('#blocks')).toContainText('SECRETO');
  await lock(page);
  expect(seen(await disk(page))).toEqual([]);
  expect(seen(await memory(page))).toEqual([]);
  await expect(page.locator('.lkc')).toBeVisible();
  await expect(page.locator('#blocks')).toContainText('Bank keys');

  await unlock(page, 'sun and mars');
  await expect(page.locator('.lkc .err')).toHaveText('Wrong password.', { timeout: 10000 });
  expect(seen(await memory(page))).toEqual([]);
  await unlock(page);
  await expect(page.locator('#blocks')).toContainText('SECRETO', { timeout: 10000 });
  const now = await lines(page);
  expect(now.map((x) => x.replace(/img:\w+/, 'img:pic1'))).toEqual(LINES);
  await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC);
  expect(await page.evaluate((i) => __kerno.S().notes[i].lk.r.length > 4, id)).toBe(true);
  expect(page.errors).toEqual([]);
});

test('what is written in it is kept, also after closing and opening it several times', async ({ page }) => {
  await start(page);
  const id = await secret(page);
  await protect(page);
  for (const w of ['one', 'two', 'three']) {
    await page.locator('#blocks > .blk').last().click();
    await page.keyboard.press('End');
    await page.keyboard.type(` ${w}`);
    if (w === 'two') { await page.evaluate(() => __kerno.openNote(__kerno.mkNote(['Another', 'text']).id)); await page.waitForTimeout(100); expect(seen(JSON.stringify(await page.evaluate((i) => __kerno.S().notes[i], id)))).toEqual([]); await page.evaluate((i) => __kerno.openNote(i), id); await expect(page.locator('#blocks')).toContainText('SECRETO'); }
    await lock(page);
    expect(seen(await disk(page))).toEqual([]);
    await unlock(page);
    await expect(page.locator('#blocks')).toContainText(w, { timeout: 10000 });
  }
  expect((await lines(page)).at(-1)).toBe('Last line one two three');
  // undo does not go further back than the moment it was opened
  await page.evaluate(() => document.activeElement.blur());
  for (let i = 0; i < 4; i++) await page.keyboard.press('Control+z');
  expect((await lines(page)).length).toBe(LINES.length);
  expect(page.errors).toEqual([]);
});

test('search, Home, review, tags and the AI only know its title, open or closed', async ({ page }) => {
  await start(page);
  await secret(page);
  await protect(page);
  for (const open of [true, false]) {
    if (!open) await lock(page);
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Control+k');
    for (const w of ['SECRETO', 'rutabaga', 'capybara', '#hidden']) {
      await page.fill('#pq', w);
      await page.waitForTimeout(200);
      await expect(page.locator('#pr')).not.toContainText('Bank keys');
    }
    await page.fill('#pq', 'Bank keys');
    await expect(page.locator('#pr')).toContainText('Bank keys');
    expect(seen(await page.locator('#pal').innerText())).toEqual([]);
    await page.keyboard.press('Escape');
    const home = await page.evaluate(async () => { const out = []; for (const t of ['today', 'cal', 'tasks', 'ideas']) { __kerno.openView(t); await new Promise((r) => setTimeout(r, 150)); out.push(document.querySelector('#vw')?.innerText); } return out.join('\n'); });
    expect(seen(home)).toEqual([]);
    await page.evaluate(() => __kerno.openNote(__kerno.cur()));
    expect(await page.evaluate(() => window.__kernoKnow.agenda ? JSON.stringify(window.__kernoKnow.figureTables('how much is rutabaga')) : '')).not.toContain('rutabaga |');
  }
  expect(page.errors).toEqual([]);
});

test('a closed note cannot be written on, and its menu has only what can be done', async ({ page }) => {
  await start(page);
  const id = await secret(page);
  await protect(page);
  await lock(page);
  const was = await page.evaluate((i) => JSON.stringify(__kerno.S().notes[i].blocks), id);
  await page.mouse.click(600, 600);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.type('hello');
  await page.keyboard.press('Control+b');
  await page.locator('.lkt h1').click();
  await page.keyboard.type('world');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>table');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', 'pasted'); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  expect(await page.evaluate((i) => JSON.stringify(__kerno.S().notes[i].blocks), id)).toBe(was);
  await page.evaluate(() => { document.activeElement.blur(); document.querySelector('.lkc input').value = ''; });
  await unlock(page);
  await expect(page.locator('#blocks')).toContainText('SECRETO', { timeout: 10000 });
  expect((await lines(page)).length).toBe(LINES.length);
  expect(page.errors).toEqual([]);
});

test('it locks by itself when Kerno is not used', async ({ page }) => {
  await start(page);
  await secret(page);
  await protect(page);
  await page.evaluate(() => __kerno.lk.idle());
  await expect(page.locator('.lkc')).toBeVisible();
  expect(seen(await memory(page))).toEqual([]);
});

test('the same password for the next notes, and it can be changed', async ({ page }) => {
  await start(page);
  const one = await secret(page);
  await protect(page);
  await note(page, ['Second', 'also SECRETO']);
  await page.evaluate(() => __kerno.lk.protect(__kerno.cur())); // unlocked: it does not ask again
  await expect(page.locator('button.lkp')).toBeVisible();
  // locked: it is protected without writing it, and it stays open until it is locked
  await lock(page);
  await note(page, ['Third', 'SECRETO too']);
  const third = await page.evaluate(() => __kerno.cur());
  await page.evaluate(() => __kerno.lk.protect(__kerno.cur()));
  await expect(page.locator('.lkp .op')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#mdl')).toBeHidden();
  expect(seen(await disk(page))).toEqual([]);
  await page.evaluate((i) => __kerno.openNote(i), one); // the others are still locked
  await expect(page.locator('.lkc')).toBeVisible();
  await lock(page);
  await page.evaluate((i) => __kerno.openNote(i), third);
  await unlock(page);
  await expect(page.locator('#blocks')).toContainText('SECRETO too', { timeout: 10000 });

  await page.evaluate(() => __kerno.lk.change());
  await page.fill('#p0', PW); await page.fill('#p1', 'new one'); await page.fill('#p2', 'new one');
  await page.click('#mdl .btn.pri');
  await expect(page.locator('#mdl')).toBeHidden({ timeout: 15000 });
  await lock(page);
  await page.evaluate((i) => __kerno.openNote(i), one);
  await unlock(page);
  await expect(page.locator('.lkc .err')).toHaveText('Wrong password.', { timeout: 10000 });
  await unlock(page, 'new one');
  await expect(page.locator('#blocks')).toContainText('SECRETO', { timeout: 10000 });
  await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC);
  await page.evaluate((i) => __kerno.openNote(i), third);
  await expect(page.locator('#blocks')).toContainText('SECRETO too', { timeout: 10000 });
  expect(seen(await disk(page))).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('one password for each note, when it is chosen in Settings', async ({ page }) => {
  await start(page);
  const one = await secret(page);
  await protect(page);
  await page.evaluate(() => { __kerno.S().settings.lkEach = true; });
  await note(page, ['Second', 'also SECRETO']);
  const two = await page.evaluate(() => __kerno.cur());
  await protect(page, 'only this one');
  await lock(page);
  await expect(page.locator('.lkc small')).toHaveText('It has its own password');
  await unlock(page); // the one of the others does not open it
  await expect(page.locator('.lkc .err')).toHaveText('Wrong password.', { timeout: 10000 });
  await unlock(page, 'only this one');
  await expect(page.locator('#blocks')).toContainText('also SECRETO', { timeout: 10000 });
  // changing the shared one leaves this one as it was
  await page.evaluate(() => __kerno.lk.change());
  await page.fill('#p0', PW); await page.fill('#p1', 'new one'); await page.fill('#p2', 'new one');
  await page.click('#mdl .btn.pri');
  await expect(page.locator('#mdl')).toBeHidden({ timeout: 15000 });
  await lock(page);
  await unlock(page, 'only this one');
  await expect(page.locator('#blocks')).toContainText('also SECRETO', { timeout: 10000 });
  await page.evaluate((i) => __kerno.openNote(i), one);
  await unlock(page, 'new one');
  await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC, { timeout: 10000 });
  expect(two).not.toBe(one);
  expect(page.errors).toEqual([]);
});

test('the password is removed without opening the note, and the others stay locked', async ({ page }) => {
  await start(page);
  const one = await secret(page);
  await protect(page);
  await note(page, ['Second', 'also SECRETO']);
  const two = await page.evaluate(() => { __kerno.lk.protect(__kerno.cur()); return __kerno.cur(); });
  await expect(page.locator('button.lkp')).toBeVisible({ timeout: 10000 });
  await lock(page);
  await page.evaluate((i) => __kerno.lk.off(i), one);
  await page.fill('#p1', 'nope');
  await page.click('#mdl .btn.pri');
  await expect(page.locator('#pe')).toHaveText('Wrong password.', { timeout: 10000 });
  await page.fill('#p1', PW);
  await page.click('#mdl .btn.pri');
  await expect(page.locator('#mdl')).toBeHidden({ timeout: 10000 });
  await expect.poll(() => page.evaluate((i) => !!__kerno.S().notes[i].lk, one)).toBe(false);
  expect(await page.evaluate((i) => __kerno.lk.can(__kerno.S().notes[i]), two)).toBe(false);
  await expect(page.locator('.lkc')).toBeVisible();
  await page.evaluate((i) => __kerno.openNote(i), one);
  await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC);
  expect((await lines(page)).length).toBe(LINES.length);
  expect(page.errors).toEqual([]);
});

test('the padlock is open until it is locked, and each field has its eye', async ({ page }) => {
  await start(page);
  await secret(page);
  await page.evaluate(() => __kerno.lk.protect(__kerno.cur()));
  await expect(page.locator('#mdl [data-lkeye]')).toHaveCount(2);
  await page.fill('#p1', PW); await page.fill('#p2', PW);
  await page.locator('#mdl [data-lkeye]').first().click();
  expect(await page.evaluate(() => [document.querySelector('#p1').type, document.querySelector('#p2').type])).toEqual(['text', 'password']);
  await expect(page.locator('#mdl [data-lkeye]').first().locator('circle')).toHaveCount(1); // the open eye
  await expect(page.locator('#mdl [data-lkeye]').last().locator('circle')).toHaveCount(0); // the crossed out one
  await page.click('#mdl .btn.pri');
  await expect(page.locator('.lkp .op')).toBeVisible({ timeout: 10000 });
  const y = await page.evaluate(() => document.querySelector('.t-title').getBoundingClientRect().top);
  await page.click('.lkp');
  await page.locator('#pop button', { hasText: 'Lock now' }).click();
  await expect(page.locator('.lkc')).toBeVisible();
  await expect(page.locator('.lkp .op')).toHaveCount(0);
  expect(Math.abs((await page.evaluate(() => document.querySelector('.t-title').getBoundingClientRect().top)) - y)).toBeLessThan(1); // nothing moves
});

test('without a password again: everything is back, pictures and history included', async ({ page }) => {
  await start(page);
  const id = await secret(page);
  await page.locator('#blocks > .blk').last().click();
  await page.keyboard.type('!');
  await page.evaluate(() => __kerno.openNote(__kerno.mkNote(['x', 'y']).id));
  await page.evaluate((i) => __kerno.openNote(i), id);
  await protect(page);
  await lock(page);
  await unlock(page);
  await expect(page.locator('#blocks')).toContainText('SECRETO', { timeout: 10000 });
  await page.evaluate((i) => __kerno.lk.free(i), id);
  await expect(page.locator('button.lkp')).toHaveCount(0);
  const s = await page.evaluate((i) => { const S = __kerno.S(), n = S.notes[i]; return { lk: 'lk' in n, pics: Object.values(S.assets).filter((a) => a.d).length, shut: Object.values(S.assets).filter((a) => a.lk).length, v: (S.versions[i] || []).every((v) => v.s && !v.e) && S.versions[i].length }; }, id);
  expect(s).toEqual({ lk: false, pics: 1, shut: 0, v: expect.any(Number) });
  expect(s.v).toBeGreaterThan(0);
  expect(seen(await disk(page)).length).toBe(WORDS.length);
  await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC);
  expect(page.errors).toEqual([]);
});

test('copies, trash and archive keep it protected, and its pictures are not thrown away', async ({ page }) => {
  await start(page);
  const id = await secret(page);
  await protect(page);
  const dup = async () => page.evaluate((i) => __kerno.dupNote(__kerno.S().notes[i]).id, id);
  const open = await dup();
  await lock(page);
  const shut = await dup();
  expect(seen(await disk(page))).toEqual([]);
  await page.evaluate((i) => { __kerno.trashNote(i); __kerno.lk.gc(); }, id);
  expect(await page.evaluate(() => Object.keys(__kerno.S().unused || {}).length)).toBe(0);
  await page.evaluate((i) => __kerno.restoreNote(i), id);
  for (const x of [id, open, shut]) {
    await page.evaluate((i) => __kerno.openNote(i), x);
    if (await page.locator('.lkc input').count()) await unlock(page);
    await expect(page.locator('#blocks')).toContainText('SECRETO', { timeout: 10000 });
    await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC);
  }
  await expect(page.locator('#blocks h1').first()).toHaveText('Bank keys (copy)');
  expect(seen(await disk(page))).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('saving a copy does not take the picture away from the open note', async ({ page }) => {
  await start(page);
  const id = await secret(page);
  await protect(page);
  await page.evaluate((i) => { __kerno.dupNote(__kerno.S().notes[i]); return __kerno.persist(); }, id);
  await page.evaluate(() => __kerno.lk.seal());
  const d = await page.evaluate((i) => { const S = __kerno.S(), x = JSON.stringify(S.notes[i].blocks).match(/img:([\w-]+)/)[1]; return S.assets[x].d; }, id);
  expect(d).toBe(PIC);
});

test('a picture shared with another note stays there, and one pasted and removed leaves no trace', async ({ page }) => {
  await start(page);
  await spy(page);
  await note(page, ['Album', '![](img:pic1)'], { pic1: { d: PIC, w: 1, h: 1 } });
  const album = await page.evaluate(() => __kerno.cur());
  await note(page, ['Papers', '![](img:pic1)']);
  await protect(page);
  await page.evaluate(() => { __kerno.S().assets.lost = { d: 'data:image/png;base64,PEGADAYQUITADA', w: 1, h: 1 }; return __kerno.dirtyAssets(); });
  expect(await disk(page)).not.toContain('PEGADAYQUITADA');
  await page.evaluate(() => { __kerno.S().assets.lost2 = { d: 'data:image/png;base64,OTRAQUITADA', w: 1, h: 1 }; }); // and with no time to save it before locking
  await page.evaluate((i) => __kerno.openNote(i), album); // nor before going to another note
  expect(await disk(page)).not.toContain('QUITADA');
  await lock(page);
  expect(await memory(page)).not.toContain('QUITADA');
  expect(await disk(page)).not.toContain('QUITADA');
  await page.evaluate((i) => __kerno.openNote(i), album);
  await expect(page.locator('#blocks .im img')).toHaveAttribute('src', PIC);
  expect(page.errors).toEqual([]);
});

test('on the phone: from the menu of the note, and it opens with the keyboard', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 740 }, hasTouch: true, isMobile: true, locale: 'es-ES' });
  await start(page);
  await note(page, ['Claves', 'SECRETO']);
  await page.locator('#pt button').last().tap();
  await page.locator('#pop button', { hasText: 'Proteger con contraseña' }).tap();
  await expect(page.locator('#mdl .lk-w')).toContainText('no se puede recuperar');
  await expect(page.locator('#p1')).not.toBeFocused(); // the warning is read before the keyboard covers it
  await page.fill('#p1', '1234'); await page.fill('#p2', '4321');
  await page.locator('#mdl .btn.pri').tap();
  await expect(page.locator('#pe')).toHaveText('Las contraseñas no coinciden.');
  await page.fill('#p2', '1234');
  await page.locator('#mdl .btn.pri').tap();
  await page.locator('button.lkp').tap({ timeout: 10000 });
  await page.locator('#pop button', { hasText: 'Bloquear ahora' }).tap();
  await expect(page.locator('.lkc')).toBeVisible();
  await page.locator('#pt button').last().tap();
  await expect(page.locator('#pop')).not.toContainText('Compartir');
  await page.goBack();
  await page.waitForTimeout(250);
  await page.goBack();
  await page.locator('#pb [data-pb=notes]').tap();
  await expect(page.locator('#lp .li', { hasText: 'Claves' })).toContainText('Bloqueada');
  await page.locator('#lp .li', { hasText: 'Claves' }).tap();
  await expect(page.locator('.lkc input')).toBeFocused();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => { const m = document.querySelector('#main'); m.scrollTop = 90; return [m.scrollTop, document.querySelector('.t-title').getBoundingClientRect().top > 60]; })).toEqual([0, true]); // still screen
  await page.keyboard.type('1234');
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks')).toContainText('SECRETO', { timeout: 10000 });
  expect(page.errors).toEqual([]);
});

test('in the browser: closing it and coming back, the note is still protected and opens', async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.click('[data-ob=skip]');
  await page.keyboard.type('Bank keys');
  await page.keyboard.press('Enter');
  await page.keyboard.type('The code is SECRETO');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>protect with');
  await page.keyboard.press('Enter');
  await page.fill('#p1', PW); await page.fill('#p2', PW);
  await page.click('#mdl .btn.pri');
  await expect(page.locator('button.lkp')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(700);
  const all = await page.evaluate(async () => {
    const db = await new Promise((r) => { const q = indexedDB.open('kerno', 1); q.onsuccess = () => r(q.result); });
    const v = await new Promise((r) => { const q = db.transaction('kv').objectStore('kv').getAll(); q.onsuccess = () => r(q.result); });
    db.close();
    return JSON.stringify(v);
  });
  expect(all).toContain('Bank keys');
  expect(all).not.toContain('SECRETO');
  await page.reload();
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Bank keys');
  await page.waitForTimeout(250);
  await page.keyboard.press('Enter');
  await expect(page.locator('.lkc input')).toBeFocused();
  await page.keyboard.type(PW);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks')).toContainText('The code is SECRETO', { timeout: 10000 });
  expect(page.errors).toEqual([]);
});

test('with a folder of Markdown files: its file and its pictures are deleted from there', async ({ page }) => {
  await start(page);
  await secret(page);
  await page.evaluate(async () => {
    const plain = window.__TAURI__.core.invoke, F = window.__files = {};
    window.__wiped = [];
    window.__TAURI__.core.invoke = async (c, a = {}) => {
      if (c === 'app_info') return { version: 'test', mdRoot: 'C:\\Notes', dataDir: 'C:\\Kerno' };
      if (c === 'md_write') { F[a.rel] = a.content; return Date.now(); }
      if (c === 'md_write_b64') { F[a.rel] = a.b64; return Date.now(); }
      if (c === 'md_read') return F[a.rel];
      if (c === 'md_scan') return { files: Object.keys(F).filter((x) => /\.md$/.test(x)).map((rel) => ({ rel, mtime: 1 })), complete: true };
      if (c === 'md_wipe') { window.__wiped.push(a.rel); delete F[a.rel]; return null; }
      return plain(c, a);
    };
    await __kerno.md.root();
    await __kerno.md.flush();
  });
  expect(seen(JSON.stringify(await page.evaluate(() => __files))).length).toBe(WORDS.length);
  await protect(page);
  await page.evaluate(() => __kerno.md.flush());
  expect(seen(JSON.stringify(await page.evaluate(() => __files)))).toEqual([]);
  expect((await page.evaluate(() => __wiped)).length).toBe(2);
  // and what is left in the folder does not touch the note
  await page.evaluate(async () => { __files['Bank keys.md'] = `---\nkerno: ${__kerno.cur()}\n---\n# Bank keys\n\nnot this`; await __kerno.md.pull(); });
  await expect(page.locator('#blocks')).toContainText('SECRETO');
  expect(page.errors).toEqual([]);
});
