// The note grows and shrinks like in any browser or office app, and everything keeps working at any size.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { start, note, lines, spot, drag } from './helper.mjs';

const TABLE = '| Task | Days | Who |\n| --- | --- | --- |\n| Design | 3 | Ana |\n| Build | 8 | Luis |';
const CHART = '```chart\ntype: bar\n| Item | Value |\n| --- | --- |\n| One | 4 |\n| Two | 9 |\n```';
const z = (page) => page.evaluate(() => __kerno.S().settings.zoom || 1);
const wheel = async (page, dy, times = 1) => { await page.keyboard.down('Control'); for (let i = 0; i < times; i++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(80); } await page.keyboard.up('Control'); };
test.afterEach(async ({ page }) => expect(page.errors || []).toEqual([]));

test('Ctrl and the wheel: the line under the mouse stays under the mouse', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 760 });
  await start(page);
  await note(page, ['Long', ...Array.from({ length: 60 }, (_, i) => `Line number ${i + 1} with a few words`)]);
  await page.evaluate(() => { document.querySelector('#main').scrollTop = 700; });
  await page.waitForTimeout(150);
  const under = () => page.evaluate(() => document.elementFromPoint(420, 380).closest('.blk')?.innerText.trim());
  await page.mouse.move(420, 380);
  const was = await under(), size = () => page.evaluate(() => document.querySelector('#blocks .t-p').getBoundingClientRect().height);
  const h = await size();
  await wheel(page, -120, 3);
  expect(await z(page)).toBe(1.5);
  expect(await under()).toBe(was);
  expect((await size()) / h).toBeCloseTo(1.5, 1);
  await expect(page.locator('#zoomb')).toHaveClass(/on/);
  await expect(page.locator('#zoomb b')).toHaveText(/150\s?%/);
  // nothing has to be moved sideways, and the bars have not grown
  expect(await page.evaluate(() => { const m = document.querySelector('#main'); return m.scrollWidth - m.clientWidth; })).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.querySelector('.cap').offsetHeight)).toBeLessThan(44);
  await wheel(page, 120, 4);
  expect(await z(page)).toBe(0.9);
  await page.locator('#zoomb [data-z="0"]').click();
  expect(await z(page)).toBe(1);
  // the wheel alone only scrolls
  await page.mouse.move(420, 380);
  await page.mouse.wheel(0, 120);
  expect(await z(page)).toBe(1);
});

test('the keyboard and the settings do the same, and it is remembered', async ({ page }) => {
  await start(page);
  await note(page, ['Note', 'Some text']);
  await page.keyboard.press('Control+Equal');
  await page.keyboard.press('Control+Equal');
  expect(await z(page)).toBe(1.25);
  await page.keyboard.press('Control+Minus');
  expect(await z(page)).toBe(1.1);
  await page.keyboard.press('Control+0');
  expect(await z(page)).toBe(1);
  await page.evaluate(() => __kerno.settingsDialog('general'));
  await page.locator('#setp [data-zst] button').last().click();
  await expect(page.locator('#setp [data-zst] b')).toHaveText(/110\s?%/);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--z').trim())).toBe('1.1');
});

test('the old text sizes become the new ones', async ({ page }) => {
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.click('[data-ob=skip]');
  await page.keyboard.type('Hello');
  await page.waitForTimeout(900);
  await page.evaluate(async () => {
    const db = await new Promise((r) => { const q = indexedDB.open('kerno', 1); q.onsuccess = () => r(q.result); }), st = db.transaction('kv', 'readwrite').objectStore('kv');
    const d = await new Promise((r) => { const q = st.get('data'); q.onsuccess = () => r(q.result); });
    d.settings.fs = 'l';
    delete d.settings.zoom;
    await new Promise((r) => { st.put(d, 'data').onsuccess = r; });
    db.close();
  });
  await page.goto('about:blank');
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--z').trim())).toBe('1.1');
});

test('writing, menus, tables and charts keep their place at 150 %', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await start(page);
  await note(page, ['Zoom', 'A line of text to write in', TABLE, CHART, '']);
  await page.keyboard.press('Control+Equal');
  await page.keyboard.press('Control+Equal');
  await page.keyboard.press('Control+Equal');
  expect(await z(page)).toBe(1.5);
  // a click lands on the letter that was clicked
  const [x, y] = await spot(page, 1, 'text');
  await page.mouse.click(x + 1, y);
  expect(await page.evaluate(() => document.querySelector('#blocks textarea').selectionStart)).toBe('A line of '.length);
  await page.keyboard.press('End');
  await page.keyboard.type(' /');
  await page.waitForTimeout(250);
  const [m, l] = [await page.locator('#menu').boundingBox(), await page.locator('#blocks .editing').boundingBox()];
  expect(m.y >= l.y + l.height - 2 || m.y + m.height <= l.y + 2).toBe(true);
  expect(m.y >= l.y + l.height - 2 ? m.y - l.y - l.height : l.y - m.y - m.height).toBeLessThan(24);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.activeElement.blur());
  // selecting with the mouse takes what is under the mouse
  const a = await spot(page, 1, 'line'), b = await spot(page, 1, 'text', true);
  await drag(page, a, b);
  expect(await page.evaluate(() => { const t = document.querySelector('#blocks textarea'); return t ? t.value.slice(t.selectionStart, t.selectionEnd) : getSelection().toString(); })).toBe('line of text');
  const [s, sb] = [await page.locator('#selbar').boundingBox(), await page.locator('#blocks .blk').nth(1).boundingBox()];
  expect(Math.min(Math.abs(s.y + s.height - sb.y), Math.abs(s.y - sb.y - sb.height))).toBeLessThan(24);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  // a column follows the mouse
  await page.locator('#blocks td', { hasText: 'Design' }).click();
  await page.waitForTimeout(250);
  const g = page.locator('.tcr').first(), gb = await g.boundingBox(), w = () => page.evaluate(() => document.querySelector('.tbx td').getBoundingClientRect().width), w0 = await w();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down();
  await page.mouse.move(gb.x + gb.width / 2 + 60, gb.y + gb.height / 2, { steps: 6 }); await page.mouse.up();
  expect(Math.abs((await w()) - w0 - 60)).toBeLessThan(4);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  // the number of a chart is edited where it is drawn
  const vb = await page.locator('#blocks [data-cek^="c:"]').last().getByText('9', { exact: true }).last().boundingBox();
  await page.mouse.click(vb.x + vb.width / 2, vb.y + vb.height / 2);
  await expect(page.locator('.ch-inp')).toBeVisible();
  const ib = await page.locator('.ch-inp').boundingBox();
  expect(Math.abs(ib.x + ib.width / 2 - vb.x - vb.width / 2)).toBeLessThan(40);
  expect(Math.abs(ib.y + ib.height / 2 - vb.y - vb.height / 2)).toBeLessThan(40);
  await page.keyboard.press('Escape');
  expect((await lines(page))[1]).toBe('A line of text to write in');
});
