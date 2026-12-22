// What must never fail: notes are saved, damaged or unreadable data never
// becomes an empty app, and dialogs are really on screen.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const APP = pathToFileURL(resolve('dist/index.html')).href;
const kv = (page, fn, arg) =>
  page.evaluate(
    async ([body, a]) => {
      const db = await new Promise((r) => { const q = indexedDB.open('kerno', 1); q.onsuccess = () => r(q.result); });
      const tx = db.transaction('kv', 'readwrite');
      const st = tx.objectStore('kv');
      const get = (k) => new Promise((r) => { const q = st.get(k); q.onsuccess = () => r(q.result); });
      const out = await new Function('st', 'get', 'a', `return (async()=>{${body}})()`)(st, get, a);
      db.close();
      return out;
    },
    [fn, arg],
  );

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(APP);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
});
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('typing without a pause is saved anyway', async ({ page }) => {
  await page.keyboard.type('Sin parar ');
  for (let i = 0; i < 40; i++) { await page.keyboard.type('z'); await page.waitForTimeout(90); }
  const d = await kv(page, "return get('data')");
  expect(JSON.stringify(d.notes)).toContain('Sin parar zzzz');
});

test('version history lives outside the notes and survives a reload', async ({ page }) => {
  await page.keyboard.type('Con historial');
  await page.waitForTimeout(700);
  const d = await kv(page, "return get('data')");
  const v = await kv(page, "return get('versions')");
  expect(d.versions).toBeUndefined();
  expect(Object.values(v).flat().length).toBeGreaterThan(0);
  await page.reload();
  await page.waitForTimeout(600);
  const v2 = await kv(page, "return get('versions')");
  expect(Object.keys(v2).length).toBe(Object.keys(v).length);
});

test('opens data written by 0.5.0', async ({ page, context }) => {
  // The old format kept versions inside the notes and all images in one entry.
  // The app is stopped first so that it cannot write over what we plant.
  const blank = await context.newPage();
  await page.close();
  await blank.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<title>x</title>' }));
  await blank.goto(APP);
  await kv(blank, `const d=await get('data');
    d.notes={o1:{id:'o1',blocks:[{id:'a',text:'Nota antigua',indent:0},{id:'b',text:'![foto](asset:i1)',indent:0}],folder:'',pinned:false,created:1,updated:Date.now()}};
    d.versions={o1:[{t:5,s:JSON.stringify([{id:'a',text:'Version vieja',indent:0}])}]};
    st.put(d,'data');st.delete('versions');
    st.put({i1:{name:'p.gif',type:'image/gif',d:'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='}},'assets')`);
  await blank.unroute('**/*');
  await blank.goto(APP);
  await blank.waitForTimeout(900);
  await blank.keyboard.press('Control+k');
  await blank.keyboard.type('Nota antigua');
  await expect(blank.locator('#pal')).toContainText('Nota antigua');
  await blank.keyboard.press('Enter');
  await blank.waitForTimeout(400);
  await blank.keyboard.type(' y un cambio');
  await blank.waitForTimeout(1000);
  const d = await kv(blank, "return get('data')");
  const v = await kv(blank, "return get('versions')");
  const as = await kv(blank, "return get('assets')");
  expect(d.versions).toBeUndefined();
  expect(JSON.stringify(v.o1)).toContain('Version vieja');
  expect(Object.keys(as)).toContain('i1');
  expect(JSON.stringify(d.notes.o1)).toContain('y un cambio');
});

test('every dialog opened from Settings is on top of it', async ({ page }) => {
  await page.keyboard.press('Control+Comma');
  for (const [tab, act] of [['copias', 'bk'], ['privacidad', 'enc'], ['privacidad', 'wipe'], ['acerca', 'help']]) {
    await page.click(`[data-tab=${tab}]`);
    const b = page.locator(`#setp [data-act=${act}]`).first();
    if (!(await b.count())) continue;
    await b.click();
    await expect(page.locator('#mdl')).toBeVisible();
    const z = await page.evaluate(() => ['#mdl', '#setp'].map((q) => +getComputedStyle(document.querySelector(q)).zIndex));
    expect(z[0], `${tab}/${act}`).toBeGreaterThan(z[1]);
    await page.keyboard.press('Escape');
    await expect(page.locator('#mdl')).toBeHidden();
  }
});

test('"erase everything" really erases', async ({ page }) => {
  await page.keyboard.type('Muy privado');
  await page.waitForTimeout(600);
  await page.keyboard.press('Control+Comma');
  await page.click('[data-tab=privacidad]');
  await page.click('#setp [data-act=wipe]');
  await page.fill('#wpi', await page.locator('#mdl b').first().innerText());
  await Promise.all([page.waitForNavigation(), page.click('#wpb')]);
  await page.waitForTimeout(800);
  expect(JSON.stringify((await kv(page, "return get('data')"))?.notes || {})).not.toContain('Muy privado');
});

test('with a password: nothing readable stays, and it opens again', async ({ page }) => {
  await page.keyboard.type('Clave secreta');
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+Comma');
  await page.click('[data-tab=privacidad]');
  await page.click('#setp [data-act=enc]');
  await page.fill('#p1', 'abcd1234');
  await page.fill('#p2', 'abcd1234');
  await page.click('#pf2 .btn.pri');
  await expect(page.locator('#mdl')).toBeHidden({ timeout: 10000 });
  for (const k of ['data', 'versions', 'assets']) expect(await kv(page, 'return get(a)', k), k).toBeUndefined();
  await page.reload();
  await page.fill('#lp1', 'otra');
  await page.click('#lf .btn.pri');
  await expect(page.locator('#le')).not.toBeEmpty({ timeout: 10000 });
  await page.fill('#lp1', 'abcd1234');
  await page.click('#lf .btn.pri');
  await expect(page.locator('#lock')).toBeHidden({ timeout: 10000 });
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Clave secreta');
  await expect(page.locator('#pal')).toContainText('Clave secreta');
});

test('says so when it cannot save, and recovers by itself', async ({ page }) => {
  await page.evaluate(() => {
    window.__put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await page.keyboard.type('Con el disco lleno');
  await expect(page.locator('#savebar')).toBeVisible({ timeout: 6000 });
  await page.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
  await expect(page.locator('#savebar')).toBeHidden({ timeout: 9000 });
  expect(JSON.stringify((await kv(page, "return get('data')")).notes)).toContain('Con el disco lleno');
});
