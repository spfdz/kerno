// Guards for how Kerno looks: readable text in light and dark, nothing cut in tables,
// nothing moving when a block goes from reading to writing, and a short scale of values.
import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { page, desktop } from '../scripts/source.mjs';
import { pathToFileURL } from 'node:url';
import { newWindow, closeWindows, start, note } from './helper.mjs';

const app = pathToFileURL('dist/index.html').href;
test.afterEach(closeWindows);

async function open(browser, { width = 1180, height = 800, dark = false } = {}) {
  const page = await newWindow(browser, { viewport: { width, height }, locale: 'en-US', colorScheme: dark ? 'dark' : 'light' });
  await page.goto(app);
  await page.click('[data-ob=skip]');
  await expect(page.locator('#onb')).toBeHidden();
  return page;
}

async function importNote(page, md) {
  await page.setInputFiles('#mdIn', [{ name: 'Design.md', mimeType: 'text/markdown', buffer: Buffer.from(md) }]);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Design check');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.locator('#blocks .t-title')).toContainText('Design check');
  await page.evaluate(() => document.activeElement.blur());
}

const TABLE = '| Task | Owner | Status | Date | Hours | Done |\n| --- | --- | --- | --- | --- | --- |\n| Review the legal texts of the website | Marcos | In progress | 08/01/2027 | 6 |  |\n| Design the cover | Ana | Done | 04/01/2027 | 12 | ✓ |\n| Prepare the demo | Lucía | To do | 12/01/2027 | 20 |  |';
const NOTE = `# Design check\n\nA paragraph that is long enough to need more than one line on the screen, because that is where the text used to jump when somebody clicked on it to edit.\n\n## A heading\n\n- A bullet\n\n- [ ] A task for tomorrow\n\n1. A number\n\n> A quote\n\n> [!tip] A callout\n\n\`\`\`js\nconst a = 1;\n\`\`\`\n\n${TABLE}\n\nThe end`;

// every visible text against what is really painted behind it
const lowContrast = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const back = e => { const st = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0) st.push(c); if (c[3] > 0.99) break; } return st.reverse().reduce((b, c) => over(c, b), rgba(getComputedStyle(document.body).backgroundColor)); };
  const seen = e => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.6) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const bad = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const e = w.currentNode.parentElement, t = w.currentNode.data.trim();
    if (!t || !e || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(e.tagName) || e.closest('.cz,svg,[aria-hidden=true]') || !seen(e)) continue;
    const s = getComputedStyle(e), b = back(e), f = over(rgba(s.color), b), [hi, lo] = [lum(f), lum(b)].sort((x, y) => y - x);
    const size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.6 && +s.fontWeight >= 600) ? 3 : 4.5, r = (hi + 0.05) / (lo + 0.05);
    if (r < need) bad.push(`${r.toFixed(2)} "${t.slice(0, 30)}" ${e.className}`);
  }
  return [...new Set(bad)];
};

for (const dark of [false, true]) {
  test(`text is readable in ${dark ? 'dark' : 'light'} mode`, async ({ browser }) => {
    test.slow();
    const page = await open(browser, { dark });
    await importNote(page, NOTE);
    const check = async where => expect(await page.evaluate(lowContrast), where).toEqual([]);
    await page.waitForTimeout(400);
    await check('note');
    await page.keyboard.press('Control+.');
    await page.click('#sb [data-nav=all]');
    await page.waitForTimeout(600);
    await check('all notes');
    await page.click('[data-bksel]');
    await page.locator('#vw .bkn').first().click();
    await page.waitForTimeout(500);
    await check('choosing notes');
    await page.keyboard.press('Escape');
    await page.click('#trashB');
    await page.waitForTimeout(1200);
    await page.locator('#tipB button').click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(300);
    await check('sidebar and list');
    await page.click('#sb [data-nav=today]');
    await page.waitForTimeout(500);
    await check('today');
    await page.click('#sb [data-nav=tpl]');
    await page.waitForTimeout(600);
    await check('templates');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.click('#setB');
    await page.waitForTimeout(600);
    await check('settings');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.click('#sb [data-nav=queue]');
    await page.waitForTimeout(600);
    await check('review');
  });
}

test('every accent colour stays readable and reaches the whole app', async ({ browser }) => {
  test.slow();
  for (const dark of [false, true]) {
    const page = await open(browser, { dark });
    await importNote(page, NOTE);
    for (const accent of ['violet', 'green', 'orange', 'pink', 'graphite']) {
      await page.keyboard.press('Control+Comma');
      await page.click(`#setp [data-key=accent] [data-v=${accent}]`);
      await page.waitForTimeout(150);
      expect(await page.evaluate(lowContrast), `${accent} settings`).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.locator('#setp')).toBeHidden();
      await page.evaluate(() => document.activeElement.blur());
      await page.waitForTimeout(150);
      expect(await page.evaluate(lowContrast), `${accent} note`).toEqual([]);
      // nothing keeps the blue it starts with
      const blue = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); const hue = v => { c.fillStyle = '#000'; c.fillStyle = v; c.fillRect(0, 0, 1, 1); const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data; c.clearRect(0, 0, 1, 1); return a > 20 && b > r + 60 && b > g + 25 && r < g; }; return [...document.querySelectorAll('.kc-d,.wl,.tag,#sb .row svg,.cb.on')].filter(e => hue(getComputedStyle(e).color) || hue(getComputedStyle(e).backgroundColor)).map(e => e.className); });
      expect(blue, `${accent}: still blue`).toEqual([]);
    }
    await page.context().close();
  }
});

test('the theme can change again before the first change ends', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 1240, height: 800 } });
  await start(page);
  await note(page, ['A note', 'With a line']);
  await page.keyboard.press('Control+Period');
  await page.waitForTimeout(350);
  const dark = () => page.evaluate(() => document.documentElement.classList.contains('kd')), was = await dark();
  await page.click('#themeB');
  for (let i = 0; i < 9; i++) { await page.waitForTimeout(40); await page.keyboard.press('Space'); await page.keyboard.type('ab'); }
  await page.waitForTimeout(700);
  expect(await dark()).toBe(was);
  expect(page.errors).toEqual([]);
});

test('nothing moves when a block goes from reading to writing', async ({ browser }) => {
  test.slow();
  const page = await open(browser);
  await importNote(page, NOTE);
  const n = await page.locator('#blocks > .blk').count();
  for (let i = 0; i < n; i++) {
    const blk = page.locator('#blocks > .blk').nth(i);
    const type = await blk.evaluate(e => e.className.match(/t-(\w+)/)[1]);
    const last = page.locator('#blocks > .blk').last();
    await blk.scrollIntoViewIfNeeded();
    const top = await last.evaluate(e => e.offsetTop);
    await (type === 'table' ? blk.locator('tbody td').first() : blk.locator('.c').first()).click({ position: { x: 40, y: 12 } });
    await expect(page.locator('#blocks > .blk.editing')).toHaveCount(1);
    await page.waitForTimeout(80);
    expect(Math.abs((await last.evaluate(e => e.offsetTop)) - top), `${type} moves the text below`).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.activeElement.blur());
  }
});

for (const width of [1180, 420]) {
  test(`no table cell is cut at ${width} px`, async ({ browser }) => {
    const page = await open(browser, { width, height: 700 });
    await importNote(page, `# Design check\n\n${TABLE}\n\nThe end`);
    // a word is never split in two while reading
    const split = await page.evaluate(() => {
      const out = [];
      for (const td of document.querySelectorAll('#blocks .tbl td, #blocks .tbl th')) {
        const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) for (const m of w.currentNode.data.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(w.currentNode, m.index); r.setEnd(w.currentNode, m.index + m[0].length); if (r.getClientRects().length > 1) out.push(m[0]); }
      }
      return out;
    });
    expect(split).toEqual([]);
    await page.locator('#blocks .tbl tbody td').first().click();
    await expect(page.locator('#blocks .tbx')).toBeVisible();
    expect(await page.evaluate(() => [...document.querySelectorAll('.tbx :is(input,textarea).tci')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.value))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('the sidebar can be resized, remembers it and steps aside in narrow windows', async ({ browser }) => {
  const page = await open(browser);
  const width = () => page.evaluate(() => Math.round(document.querySelector('#sb').getBoundingClientRect().width));
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Control+.');
  await page.waitForTimeout(300);
  await page.mouse.move(272, 400);
  await page.mouse.down();
  await page.mouse.move(320, 400, { steps: 4 });
  await page.mouse.up();
  expect(await width()).toBe(320);
  await page.evaluate(() => document.activeElement.blur());
  await page.setViewportSize({ width: 720, height: 700 });
  await expect(page.locator('body')).not.toHaveClass(/sb-open/);
  await page.setViewportSize({ width: 1180, height: 800 });
  await expect(page.locator('body')).toHaveClass(/sb-open/);
  await page.waitForTimeout(1000);
  await page.reload();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sbw').trim())).toBe('320px');
});

test('styles stay on the short scale', () => {
  // the big figures and the thin labels of the charts have sizes of their own
  const css = page().match(/<style>([\s\S]*?)<\/style>/)[1].replace(readFileSync('src/charts.css', 'utf8').trimEnd(), '') + desktop().match(/css\.textContent\+?=`[\s\S]*?`;/g).join('\n');
  const all = (re, f = m => m[1]) => [...new Set([...css.matchAll(re)].map(f))].sort();
  expect(all(/cubic-bezier\(([^)]*)\)/g)).toEqual(['.2,.8,.2,1', '.2,0,0,1', /* la del teclado de Android */ '.3,1.4,.5,1', '.4,0,.2,1']);
  expect(all(/font-weight:(\d+)/g).concat(all(/font:(\d{3}) /g)).filter(w => !['400', '500', '600'].includes(w))).toEqual([]);
  expect(all(/font(?:-size)?:(?:\d{3} )?([\d.]+)px/g).map(Number).filter(n => n < 40 && ![11, 12, 13, 14, 17, 20, 26, /* el móvil */ 16, 22, 28].includes(n))).toEqual([]);
  expect(all(/z-index:(\d+)/g).map(Number).filter(n => n > 6)).toEqual([]);
});

test('no style makes the browser go through the whole note at every key', () => {
  const css = readdirSync('src/styles').map((f) => ['src/styles/' + f, readFileSync('src/styles/' + f, 'utf8')]).concat(readdirSync('src').filter((f) => f.endsWith('.css')).map((f) => ['src/' + f, readFileSync('src/' + f, 'utf8')]));
  const bad = css.flatMap(([f, t]) => (t.match(/(?:body|#blocks|#ed|#main)[^{},\s>]*:has\([^{,]*/g) || []).map((x) => `${f}: ${x}`));
  expect(bad, 'use the o-… classes of ui.js').toEqual([]);
});
