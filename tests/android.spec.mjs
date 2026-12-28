// The Android app: what the phone does instead of the page. Android itself is played by the test.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows, note } from './helper.mjs';

let page;
const phone = (o) => {
  window.__and = { log: [], bio: { can: false, has: false }, taken: [], notices: true, ...o };
  const i = setInterval(() => {
    const C = window.__TAURI__?.core;
    if (!C || C.and) return;
    C.and = 1;
    clearInterval(i);
    const was = C.invoke;
    C.invoke = async (c, a) => {
      const A = window.__and;
      if (c === 'sync_pair_start') return { code: '042-ABCD-EFGH-JKLM-NPQR', ip: '192.168.1.42', expires: 120 };
      if (c === 'sync_pair_join' || c === 'sync_rename' || c === 'pdf_pick_text' || c === 'ai_unload') { A.log.push([c, a]); return c === 'sync_pair_join' ? { name: 'PC de casa' } : c === 'pdf_pick_text' ? { name: a.name, text: 'x' } : null; }
      if (c === 'sync_status') return { id: 'b', name: 'localhost', enabled: false, peers: [] };
      if (c === 'app_info') return { ...(await was(c, a)), version: '0.6.0' };
      if (c !== 'phone') return was(c, a);
      A.log.push([a.what, a.args]);
      if (a.what === 'bioSave') { A.secret = a.args.secret; A.bio = { can: true, has: true }; }
      return { about: { name: 'Galaxy S22', android: '16', top: 30, bottom: 24 }, taken: A.taken.shift() || { acts: [] }, notices: { ok: A.notices }, bioReady: A.bio, bioSave: { ok: true }, bioOpen: { secret: A.secret } }[a.what] ?? null;
    };
  }, 0);
};
const UA = 'Mozilla/5.0 (Linux; Android 16; SM-S901B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36';
const open = async (browser, o = {}, look = {}) => {
  page = await newWindow(browser, { viewport: { width: 384, height: 832 }, isMobile: true, hasTouch: true, userAgent: UA, locale: 'en-US', ...look });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(phone, o);
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.waitForFunction(() => window.__kerno?.S());
  await page.waitForTimeout(300);
};
const did = (what) => page.evaluate((w) => __and.log.filter((x) => x[0] === w).map((x) => x[1]), what);
const settings = (tab) => page.evaluate((t) => __kerno.settingsDialog(t), tab);

test.afterEach(async () => { expect(page.errors).toEqual([]); await closeWindows(); });

test('it keeps clear of the bars of the system and tells them which icons to use', async ({ browser }) => {
  await open(browser);
  expect(await page.evaluate(() => { const s = getComputedStyle(document.documentElement); return [s.getPropertyValue('--sat'), s.getPropertyValue('--sab')]; })).toEqual(['30px', '24px']);
  await page.evaluate(() => __phone('room', { top: 40, bottom: 0 }));
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sat'))).toBe('40px');
  expect(await did('bars')).toEqual([{ dark: false }]);
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await expect.poll(() => did('bars')).toEqual([{ dark: false }, { dark: true }]);
  await expect(page.locator('#wc')).toHaveCount(0);
  await expect.poll(() => did('sync_rename')).toEqual([{ name: 'Galaxy S22' }]);
});

test('settings only show what a phone has', async ({ browser }) => {
  await open(browser);
  await settings('dispositivos');
  await expect(page.locator('#setb')).toContainText('Scan the code');
  await expect(page.locator('#setb [data-act=synscan]')).toBeVisible();
  await expect(page.locator('#setp [data-tab=rapida]')).toHaveCount(0);
  for (const t of ['dispositivos', 'ia', 'copias', 'avisos', 'privacidad', 'dictado', 'acerca']) {
    await settings(t);
    await page.waitForTimeout(150);
    const x = await page.locator('#setb').innerText();
    expect(x, t).not.toMatch(/Windows|Markdown files|this computer|your computer(?!\.? *:| and)|next to the clock/i);
  }
});

test('reminders: the next ones are left with Android, and the ones answered there are done here', async ({ browser }) => {
  await open(browser);
  await note(page, ['Plans', '[ ] Call the dentist tomorrow at 17:00 =2h=', '[ ] Water the plants tomorrow']);
  await page.waitForTimeout(400);
  expect((await did('plan')).flatMap((x) => x.next)).toEqual([]);
  await settings('avisos');
  await page.click('#setb [data-rm=on]', { force: true });
  await expect.poll(async () => (await did('plan')).at(-1)?.next.length).toBe(2);
  const next = (await did('plan')).at(-1).next, at = next.map((x) => new Date(x.at));
  expect(next.map((x) => x.title)).toEqual(['Water the plants tomorrow', 'Call the dentist tomorrow at 17:00'].map((x) => expect.stringContaining(x.split(' tomorrow')[0])));
  expect([at[0].getHours(), at[1].getHours()]).toEqual([9, 15]);
  expect(next[1].body).toContain('17:00');
  expect(next[1].done).toBe('Done');
  await page.evaluate((id) => { __and.taken.push({ acts: [{ id, act: 'done' }] }); __phone('news'); }, next[1].id);
  await expect.poll(() => page.evaluate(() => Object.values(__kerno.S().notes).some((n) => n.blocks.some((b) => b.text.startsWith('[x] Call the dentist'))))).toBe(true);
});

test('without permission from Android, reminders stay off', async ({ browser }) => {
  await open(browser, { notices: false });
  await settings('avisos');
  await page.click('#setb [data-rm=on]', { force: true });
  await expect(page.locator('#toast')).toContainText('Android does not let');
  expect(await page.evaluate(() => !!__kerno.S().settings.rm?.on)).toBe(false);
});

test('something shared from another app becomes a note', async ({ browser }) => {
  await open(browser);
  const send = (s) => page.evaluate((s) => { __and.taken.push({ acts: [], shared: { text: '', title: '', files: [], lost: 0, ...s } }); __phone('news'); }, s);
  const now = () => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text).filter(Boolean));
  await send({ text: 'https://example.com/a?b=1', title: 'A page' });
  await expect.poll(now).toEqual(['A page', 'https://example.com/a?b=1']);
  await send({ text: 'Remember this' });
  await expect.poll(now).toEqual(['Remember this']);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  await send({ files: [{ name: 'a.png', mime: 'image/png', b64: png }, { name: 'b.png', mime: 'image/png', b64: png }] });
  await expect.poll(async () => (await now()).join('|')).toMatch(/^Photos\|!\[.*\]\(img:.*\) !\[.*\]\(img:/);
  await send({ files: [{ name: 'notes.md', mime: 'text/markdown', b64: Buffer.from('# Hello\n\ntext').toString('base64') }] });
  await expect(page.locator('#mdl')).toBeVisible();
});

test('the fingerprint opens Kerno, never instead of the password, and goes away with it', async ({ browser }) => {
  await open(browser, { bio: { can: true, has: false } });
  await note(page, ['Secret']);
  await settings('privacidad');
  await page.evaluate(() => __kerno.ui.enable());
  await page.fill('#p1', 'abcd1234'); await page.fill('#p2', 'abcd1234');
  await page.click('#pf2 .btn.pri');
  await expect(page.locator('#mdl')).toContainText('Open Kerno with your fingerprint?');
  await page.click('#mdl .btn.pri');
  await expect.poll(() => did('bioSave')).toEqual([expect.objectContaining({ secret: 'abcd1234' })]);
  await page.waitForTimeout(400);
  // the next time
  const kept = await page.evaluate(() => __TAURI__.core.invoke('kv_load', { key: 'vault' }).then((r) => r.value));
  expect(kept).toBeTruthy();
  await page.evaluate(() => __kerno.ui.lock());
  await expect(page.locator('#lock .lkf')).toHaveText('Use your fingerprint');
  expect(await did('bioOpen')).toHaveLength(0); // locked by hand, it waits to be asked
  await page.click('#lock .lkf');
  await expect.poll(() => did('bioOpen')).toHaveLength(1);
  await expect(page.locator('#lock')).toBeHidden();
  expect(await page.evaluate(() => Object.values(__kerno.S().notes).some((n) => n.blocks[0].text === 'Secret'))).toBe(true);
  await settings('privacidad');
  await expect(page.locator('#setb [data-act=bio]')).toHaveText('Remove');
  await page.click('#setb [data-act=bio]');
  await page.evaluate(() => { __and.bio = { can: true, has: false }; });
  await page.evaluate(() => __kerno.ui.rekey('another1')); // a new password: the old one is no longer kept
  await expect.poll(() => did('bioClear')).toHaveLength(3);
  await settings('privacidad');
  await page.click('#setb [data-act=bio]');
  await page.fill('#pfb #p1', 'wrong');
  await page.click('#pfb .btn.pri');
  await expect(page.locator('#pfb #pe')).toHaveText('Wrong password.');
  await page.fill('#pfb #p1', 'another1');
  await page.click('#pfb .btn.pri');
  await expect.poll(async () => (await did('bioSave')).at(-1).secret).toBe('another1');
});

test('linking: the code of the computer also travels in a picture', async ({ browser }) => {
  await open(browser);
  await settings('dispositivos');
  await page.click('[data-act=synshow]');
  await expect(page.locator('.dk-qr > svg')).toBeVisible();
  await expect(page.locator('.dk-code')).toHaveText('042-ABCD-EFGH-JKLM-NPQR');
  // what is drawn is what the reader of the phone understands
  const read = await page.evaluate(async () => {
    const s = document.createElement('script'); s.src = 'jsqr.js';
    await new Promise((ok, no) => { s.onload = ok; s.onerror = no; document.head.append(s); });
    const svg = document.querySelector('.dk-qr svg').cloneNode(true);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 480); svg.setAttribute('height', 480);
    svg.querySelectorAll('use').forEach((u) => u.remove());
    const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)); await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 480; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    return jsQR(x.getImageData(0, 0, 480, 480).data, 480, 480)?.data;
  });
  expect(read).toBe('KERNO:042-ABCD-EFGH-JKLM-NPQR@192.168.1.42');
});

test('leaving Kerno keeps everything and frees the memory', async ({ browser }) => {
  await open(browser);
  await page.locator('textarea.ed').first().fill('Half a sentence');
  await page.evaluate(() => __phone('back'));
  await expect.poll(() => page.evaluate(() => __TAURI__.core.invoke('kv_load', { key: 'data' }).then((r) => r.value?.includes('Half a sentence') ?? false))).toBe(true);
  expect(await did('ai_unload')).toHaveLength(1);
});

test('a new version: Android installs it, and says what to do the first time', async ({ browser }) => {
  await open(browser);
  await page.evaluate(() => {
    const C = __TAURI__.core, was = C.invoke;
    window.__inst = 0;
    C.invoke = async (c, a) => { if (c === 'update_check') return { version: '9.9.9', size: 6e7, can: true, news: {} }; if (c === 'update_get') return null; if (c === 'update_install') { if (!window.__inst++) throw ' allow'; return null; } return was(c, a); };
  });
  await settings('acerca');
  await page.click('[data-act=upck]');
  await expect(page.locator('#mdl')).toContainText('Android installs it');
  await page.click('#upGo');
  await expect(page.locator('#mdl .up-e')).toContainText('let Kerno install apps');
  await page.click('#upGo');
  await expect(page.locator('#upT')).toContainText('updating');
  await page.evaluate(() => __phone('install', { ok: false, why: 'cancelled' }));
  await expect(page.locator('#mdl')).toBeHidden();
});

test('inside a note there is only the note: the buttons to write come with the keyboard, and the bar of Kerno on the way out', async ({ browser }) => {
  await open(browser);
  const nav = page.locator('#pb'), tb = page.locator('#tb');
  // the note is open to write, but no keyboard has come
  await expect(nav).toBeHidden();
  await expect(tb).toBeHidden();
  // the keyboard comes: Android makes the window smaller
  await page.tap('#blocks .blk');
  await page.setViewportSize({ width: 384, height: 520 });
  await expect(tb).toBeVisible();
  await expect(nav).toBeHidden();
  // and it goes, with the gesture to go back: the note, and nothing else
  await page.setViewportSize({ width: 384, height: 832 });
  await expect(tb).toBeHidden();
  await page.waitForTimeout(500);
  await expect(nav).toBeHidden();
  // the arrow at the top
  await page.tap('#pt [data-pt=back]');
  await expect(nav).toBeVisible();
  await page.tap('#pb [data-pb=home]');
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'home');
  await expect(nav).toBeVisible();
});
