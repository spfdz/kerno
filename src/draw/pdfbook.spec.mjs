// A PDF as a notebook: open it, write on it, find its words, and take it out again.
import { test, expect } from '@playwright/test';
import { engine, serve } from './helper.mjs';

let app;
test.beforeAll(async () => { app = await serve(); });
test.afterAll(() => app.close());
test.beforeEach(async ({ page }) => {
  page.errors = []; page.out = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('request', (q) => { if (/^https?:/.test(q.url()) && !q.url().startsWith('http://127.0.0.1:')) page.out.push(q.url()); });
  await page.addInitScript(engine);
});
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); expect(page.out).toEqual([]); });

async function open(page) {
  await page.setContent('<h1>Mitosis</h1><p>The cell nucleus divides in two</p><p style="break-before:page">Cytokinesis leaves a cleavage furrow</p>');
  const pdf = await page.pdf({ format: 'A4' });
  await page.goto(app.url);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>open a pdf');
  const pick = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await pick).setFiles({ name: 'Unit 4.pdf', mimeType: 'application/pdf', buffer: pdf });
  await expect(page.locator('#dw.nb')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#mdl')).toBeHidden();
}
const book = (page) => page.evaluate(() => { const S = __kerno.S(), n = Object.values(S.notes).find((n) => n.nb), id = n.blocks[1].pg.d.slice(5); return { id: n.id, t: n.blocks[0].text, p: n.blocks.slice(1).map((b) => [b.pg.p, b.pg.i, /img:/.test(b.text)]), pdfs: Object.values(S.assets).filter((a) => a.t === 'pdf').length, tx: S.assets[id].pt.map((L) => L.map((l) => l[0])) }; });

test('write on it, find a word on its page, and the PDF is kept once', async ({ page }) => {
  await open(page);
  await expect.poll(() => page.evaluate(() => !!__kerno.draw.now.nb.P[0].bg)).toBe(true);
  await page.mouse.move(420, 350); await page.mouse.down(); for (let i = 0; i < 30; i++) await page.mouse.move(420 + i * 5, 350); await page.mouse.up();
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  expect(await book(page)).toMatchObject({ t: 'Unit 4', p: [['pdf', 0, true], ['pdf', 1, false]], pdfs: 1, tx: [['Mitosis', 'The cell nucleus divides in two'], ['Cytokinesis leaves a cleavage furrow']] });
  await page.keyboard.press('Control+k');
  await page.keyboard.type('furrow');
  await expect(page.locator('#pv .nb-pk canvas').first()).toBeVisible();
  await page.locator('#pal').getByText('In a notebook').first().click();
  await expect(page.locator('#dw.nb')).toBeVisible();
  expect(await page.evaluate(() => __kerno.draw.now.i)).toBe(1);
  expect(await page.evaluate(async () => { const f = await __kerno.pdf(Object.values(__kerno.S().notes).find((n) => n.nb)); return [f.type, f.size > 20000]; })).toEqual(['application/pdf', true]);
});

test('delete a page and undo; the file stays while a page uses it', async ({ page }) => {
  await open(page);
  await page.click('#dw [data-dw=pages]');
  await expect(page.locator('.nb-g canvas').first()).toBeVisible();
  await page.locator('.nb-g [data-dw=pm]').first().click();
  await page.getByText('Delete the page').last().click();
  await expect.poll(() => page.evaluate(() => __kerno.draw.now.nb.P.length)).toBe(1);
  await page.keyboard.press('Control+z');
  await expect.poll(() => page.evaluate(() => __kerno.draw.now.nb.P.length)).toBe(2);
});

test('something that is not a PDF says so and leaves nothing behind', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  const n = await page.evaluate(() => Object.keys(__kerno.S().notes).length);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>open a pdf');
  const pick = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await pick).setFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') });
  await expect(page.getByText('That PDF could not be opened')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(__kerno.S().notes).length)).toBe(n);
});
