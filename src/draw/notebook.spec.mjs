// Notebooks: pages to write by hand, with the keyboard too, and everything a note can do.
import { test, expect } from '@playwright/test';
import { start, note, closeWindows } from './helper.mjs';

test.beforeEach(async ({ page }) => { page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); await start(page); });
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); await closeWindows(); });

const now = (page) => page.evaluate(() => { const d = __kerno.draw.now; return d && { i: d.i, n: d.L.length, pages: d.nb.P.map((p) => p.L.length), sel: d.sel.size, text: d.L.filter((s) => s.t === 'x').map((s) => s.s) }; });
const make = (page, pages = 2) => page.evaluate((k) => { const n = __kerno.mkNote(['Biology', ...Array.from({ length: k }, () => ({ text: '', pg: { p: 'lines' } }))]); n.nb = { c: 'blue', p: 'lines', f: 'v' }; __kerno.openNote(n.id); return n.id; }, pages);
const pull = async (page, L) => { await page.mouse.move(...L[0]); await page.mouse.down(); for (const p of L.slice(1)) await page.mouse.move(...p); await page.mouse.up(); };
const wave = (x, y, n = 30) => Array.from({ length: n }, (_, i) => [x + i * 5, y + 8 * Math.sin(i / 2)]);
const saved = (page, id) => page.evaluate((id) => { const S = __kerno.S(), n = S.notes[id]; return { nb: n.nb, b: n.blocks.map((b) => [b.text.replace(/img:\w+/, 'img:x'), b.pg?.p]), s: n.blocks.slice(1).map((b) => S.assets[b.text.match(/img:(\w+)/)?.[1]]?.ink.s.length || 0) }; }, id);

test('create one, write on it and find it as it was', async ({ page }) => {
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>notebook');
  await page.locator('#pal').getByText('New notebook').first().click();
  await page.fill('#nbn', 'Biology');
  await page.click('[data-nc=green]');
  await page.click('[data-pp=grid]');
  await page.click('.nbm .btn.pri');
  await expect(page.locator('#dw.nb')).toBeVisible();
  await pull(page, wave(400, 250));
  await pull(page, wave(400, 300));
  expect(await now(page)).toMatchObject({ i: 0, n: 2 });
  await page.keyboard.press('Control+z');
  expect((await now(page)).n).toBe(1);
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  const id = await page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.nb).id), r = await saved(page, id);
  expect(r.nb).toMatchObject({ c: 'green', p: 'grid', f: 'v' });
  expect(r.b).toEqual([['Biology', undefined], ['![](img:x)', 'grid']]);
  expect(r.s).toEqual([2]);
  await page.evaluate((id) => __kerno.openNote(id), id);
  expect(await now(page)).toMatchObject({ n: 2 });
});

test('text with the keyboard: write it, change it and undo it', async ({ page }) => {
  await make(page);
  await page.click('#dw [data-t=x]');
  await page.mouse.click(450, 300);
  await page.keyboard.type('The cell');
  await page.keyboard.press('Escape');
  expect((await now(page)).text).toEqual(['The cell']);
  await page.mouse.click(460, 300);
  await page.keyboard.type(' membrane');
  await page.keyboard.press('Escape');
  expect((await now(page)).text).toEqual(['The cell membrane']);
  await page.keyboard.press('Control+z');
  expect((await now(page)).text).toEqual(['The cell']);
});

test('handwriting becomes text', async ({ page }) => {
  await page.evaluate(() => { window.__ocr = async () => [{ t: 'mitosis has four phases', s: 98, b: [[100, 100, 300, 50]] }]; });
  await make(page);
  await pull(page, wave(400, 250));
  await pull(page, wave(560, 250));
  await page.keyboard.press('Control+a');
  expect((await now(page)).sel).toBe(2);
  await page.click('#dw [data-dw=totext]');
  await expect.poll(async () => (await now(page)).text).toEqual(['mitosis has four phases']);
  expect((await now(page)).n).toBe(1);
  await page.click('#toast button');
  expect((await now(page)).n).toBe(2);
});

test('pages: add, move, change the paper, delete and undo', async ({ page }) => {
  const id = await make(page, 1);
  await pull(page, wave(400, 250));
  await page.click('#dw [data-dw=pages]');
  await page.click('#dw [data-dw=gadd]');
  await expect(page.locator('.nb-p')).toHaveCount(2);
  await page.locator('.nb-p [data-dw=pm]').first().click();
  await page.getByText('Move later').click();
  expect((await now(page)).pages).toEqual([0, 1]);
  await page.locator('.nb-p [data-dw=pm]').first().click();
  await page.getByText('Change the paper').click();
  await page.click('#mdl [data-pp=dots]');
  await page.click('#mdl .btn.pri');
  await page.locator('.nb-p [data-dw=pm]').nth(1).click();
  await page.getByText('Delete the page').click();
  expect((await now(page)).pages).toEqual([0]);
  await page.click('#toast button');
  expect((await now(page)).pages).toEqual([0, 1]);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  expect((await saved(page, id)).b.slice(1)).toEqual([['', 'dots'], ['![](img:x)', 'lines']]);
});

test('it can be duplicated, exported to PDF, protected and thrown away like any note', async ({ page }) => {
  const id = await make(page, 2);
  await pull(page, wave(400, 250));
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  const copy = await page.evaluate((id) => __kerno.dupNote(__kerno.S().notes[id]).id, id);
  expect((await saved(page, copy)).s).toEqual([1, 0]);
  const pdf = await page.evaluate(async (id) => { const b = await __kerno.pdf(__kerno.S().notes[id]); return (await b.text()).match(/\/Type\/Page\/|\/Count \d+|%PDF-1\.4|%%EOF/g); }, id);
  expect(pdf).toEqual(['%PDF-1.4', '/Type/Page/', '/Type/Page/', '/Count 2', '%%EOF']);
  // protected: the pages are closed with it and open again with the password
  await note(page, ['Other', 'text']);
  await page.evaluate((id) => __kerno.lk.protect(id), id);
  await page.fill('#p1', 'sun and moon'); await page.fill('#p2', 'sun and moon');
  await page.click('#mdl .btn.pri');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.evaluate(() => __kerno.lk.lock());
  await page.waitForTimeout(300);
  expect(await page.evaluate((id) => __kerno.S().notes[id].blocks.length, id)).toBe(1);
  await page.evaluate((id) => __kerno.openNote(id), id);
  await page.fill('.lkc input', 'sun and moon'); await page.click('.lkc .btn.pri');
  await expect(page.locator('#dw.nb')).toBeVisible();
  expect((await now(page)).pages).toEqual([1, 0]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  await page.evaluate((id) => __kerno.trashNote(id), copy);
  await page.evaluate((id) => __kerno.restoreNote(id), copy);
  expect((await saved(page, copy)).s).toEqual([1, 0]);
});
