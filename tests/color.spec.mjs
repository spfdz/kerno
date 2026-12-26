// Colour of the text: it goes with the letters whatever happens to the line, and nothing of it is ever written in the text.
import { test, expect } from '@playwright/test';
import { start, note, newWindow, closeWindows, DESK, engine } from './helper.mjs';

test.beforeEach(async ({ page }) => { await start(page); });
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); await closeWindows(); });

const col = (page) => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.slice(1).map((b) => (b.co ? b.co.r.map(([a, z, f, g]) => b.text.slice(a, z) + '=' + (f || '') + (g ? '/' + g : '')).join(' ') : '')));
const text = (page) => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.slice(1).map((b) => b.text));
const line = (page, i) => page.locator('#blocks > .blk').nth(i);
/** opens a line and selects from a to z in it */
const pick = async (page, i, a, z = a) => { if (!(await line(page, i).locator('textarea.ed').count())) await line(page, i).locator('.c').click({ position: { x: 4, y: 8 } }); await page.waitForSelector('#blocks textarea.ed'); await page.evaluate(([a, z]) => { const t = document.querySelector('#blocks textarea.ed'); t.focus(); t.setSelectionRange(a, z); t.dispatchEvent(new Event('select')); }, [a, z]); };
const paint = async (page, c) => { if (!(await page.locator('.cl-d').count())) await page.click('#selbar [data-c=color]'); await page.click(`.cl-d [data-cl="${c}"]`); };

test('the colour is chosen from the bar, is seen while writing and when reading, and can be taken away', async ({ page }) => {
  await note(page, ['Note', 'The cell is alive']);
  await pick(page, 1, 4, 8);
  await paint(page, '0,red');
  expect(await col(page)).toEqual(['cell=red']);
  await expect(page.locator('.edco .tx-red')).toHaveText('cell');
  await paint(page, '1,yellow');
  expect(await col(page)).toEqual(['cell=red/yellow']);
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks .c .tx-red.hl-yellow')).toHaveText('cell');
  expect(await text(page)).toEqual(['The cell is alive']);
  await pick(page, 1, 4, 8);
  await paint(page, '0,red'); // the same one again takes it away
  await paint(page, '1,');
  expect(await col(page)).toEqual(['']);
  await page.keyboard.press('Control+z');
  await expect.poll(() => col(page)).toEqual(['cell=/yellow']);
});

test('writing: a word goes on with its colour, a space ends it, and a colour can be chosen before writing', async ({ page }) => {
  await note(page, ['Note', 'one two']);
  await pick(page, 1, 0, 3);
  await paint(page, '0,green');
  await pick(page, 1, 3);
  await page.keyboard.type('s more');
  expect(await col(page)).toEqual(['ones=green']);
  await pick(page, 1, 0);
  await page.keyboard.type('an ');
  expect(await col(page)).toEqual(['ones=green']);
  await page.keyboard.press('End');
  await page.keyboard.type(' ');
  await page.evaluate(() => document.querySelector('#blocks textarea.ed').focus());
  await page.keyboard.type('/color');
  await page.keyboard.press('Enter');
  await expect(page.locator('#pop .cl-p')).toBeVisible();
  await page.keyboard.press('Escape');
  // the whole line in one colour goes on with it
  await note(page, ['Note', 'all red']);
  await pick(page, 1, 0, 7);
  await paint(page, '0,red');
  await pick(page, 1, 7);
  await page.keyboard.type(' and more');
  expect(await col(page)).toEqual(['all red and more=red']);
});

test('splitting, joining, moving, fixing and formatting keep each letter with its colour', async ({ page }) => {
  await note(page, ['Note', 'first second third', '- another line']);
  await pick(page, 1, 6, 18);
  await paint(page, '0,blue');
  await pick(page, 1, 13);
  await page.keyboard.press('Enter');
  expect(await col(page)).toEqual(['second =blue', 'third=blue', '']);
  await page.keyboard.press('Backspace');
  expect(await text(page)).toEqual(['first second third', '- another line']);
  expect((await col(page))[0]).toBe('second third=blue');
  await pick(page, 1, 6, 12);
  await page.keyboard.press('Control+b');
  expect(await text(page)).toEqual(['first **second** third', '- another line']);
  await page.keyboard.press('Escape');
  await expect(line(page, 1).locator('strong .tx-blue')).toHaveText('second');
  // a corrected word keeps it
  await page.evaluate(() => { const b = __kerno.S().notes[__kerno.cur()].blocks[2]; b.text = '- anoter lyne'; b.co = { t: b.text, r: [[2, 13, 'red', '']] }; __kerno.openNote(__kerno.cur()); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { __kerno.S().notes[__kerno.cur()].blocks[2].text = '- another line'; });
  await pick(page, 1, 0);
  await page.keyboard.type('x');
  expect((await col(page))[1]).toBe('another line=red');
});

test('several lines at once, and copying and pasting them', async ({ page }) => {
  await note(page, ['Note', 'one line', '- two line', '## three line', '']);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+a');
  await expect(page.locator('#selbar.multi')).toBeVisible();
  await paint(page, '0,purple');
  expect(await col(page)).toEqual(['one line=purple', 'two line=purple', 'three line=purple', '']);
  const html = await page.evaluate(() => { const d = new DataTransfer(), e = new ClipboardEvent('copy', { clipboardData: d, bubbles: true, cancelable: true }); document.dispatchEvent(e); return [d.getData('text/plain'), d.getData('text/html')]; });
  expect(html[0]).not.toMatch(/span|color/);
  expect(html[1]).toContain('color:#7440cf');
  await page.evaluate((h) => { const n = __kerno.mkNote(['Other', '']); __kerno.openNote(n.id); window.__h = h; }, html);
  await page.waitForTimeout(300);
  await line(page, 1).click();
  await page.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', __h[0]); d.setData('text/html', __h[1]); document.querySelector('#blocks textarea.ed').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  expect((await col(page)).slice(0, 3)).toEqual(['one line=purple', 'two line=purple', 'three line=purple']);
});

test('it goes to Markdown and comes back, and shows in the PDF', async ({ page }) => {
  await note(page, ['Note', 'plain **bold blue** and end', '- [ ] a task', '> quote', '## head']);
  const r = await page.evaluate(async () => {
    const K = __kerno, n = K.S().notes[K.cur()], B = n.blocks, on = (i, r) => { B[i].co = { t: B[i].text, r }; };
    on(1, [[2, 19, 'blue', '']]); on(2, [[6, 12, 'red', 'yellow']]); on(3, [[2, 7, '', 'green']]); on(4, [[3, 7, 'pink', '']]);
    B[4].toggle = true;
    const md = K.md.toFile(n), p = K.md.toBlocks(md), back = K.md.merge(n, p), pdf = new TextDecoder('latin1').decode(await (await K.pdf(n)).arrayBuffer());
    return { md, was: B.map((b) => [b.text, b.co?.r]), now: back.map((b) => [b.text, b.co?.r]), again: K.md.toFile({ ...n, blocks: back }) === md, plain: K.md.toBlocks('A <span style="color:#123456">x</span>').body[0].text, blue: pdf.includes('0.039 0.388 0.847 rg'), yellow: pdf.includes('0.984 0.937 0.749 rg') };
  });
  expect(r.md).toContain('**<span style="color:#0a63d8">bold blue</span>**');
  expect(r.md).toContain('- [ ] <span style="color:#c4313a;background:#fbefbf">a task</span>');
  expect(r.now.map((x) => x[0])).toEqual(r.was.map((x) => x[0]));
  expect(r.now.slice(2)).toEqual(r.was.slice(2));
  expect(r.now[1][1].some(([a, z, c]) => c === 'blue' && a <= 8 && z >= 17)).toBe(true);
  expect(r.again).toBe(true);
  expect(r.plain).toContain('<span'); // what is not a colour of Kerno stays as it was written
  expect([r.blue, r.yellow]).toEqual([true, true]);
});

test('every colour is read well on the note, in light and in dark', async ({ page }) => {
  for (const t of ['light', 'dark']) {
    const bad = await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      const px = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const lum = (c) => { const [r, g, b] = px(c).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const d = document.createElement('i'), out = [], bg = getComputedStyle(document.body).backgroundColor, ink = getComputedStyle(document.body).color;
      document.body.append(d);
      for (const k of ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'gray']) {
        d.className = 'tx-' + k; const a = con(getComputedStyle(d).color, bg);
        d.className = 'hl-' + k; const b = con(ink, getComputedStyle(d).backgroundColor);
        if (a < 4.5 || b < 4.5) out.push([k, a, b]);
      }
      d.remove();
      return out;
    }, t);
    expect(bad).toEqual([]);
  }
});

test('on a phone: in the place of the keyboard, for what is selected and for what is written next', async ({ browser }) => {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true });
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => { __kerno.S().settings.tips = { list: 1, review: 1, sidebar: 1, slash: 1 }; __kerno.openNote(__kerno.mkNote(['Note', 'The sea in colour', '']).id); });
  await page.waitForTimeout(400);
  await line(page, 1).tap();
  await page.waitForSelector('#blocks textarea.ed');
  await page.evaluate(() => { const t = document.querySelector('#blocks textarea.ed'); t.setSelectionRange(11, 17); document.dispatchEvent(new Event('selectionchange')); });
  await page.locator('#tb [data-tb=col]').tap();
  await expect(page.locator('#fmt .cl-b')).toHaveCount(18);
  await page.locator('#fmt [data-cl="0,orange"]').tap();
  await expect(page.locator('#blocks textarea.ed')).toBeFocused();
  expect(await col(page)).toEqual(['colour=orange', '']);
  // with nothing selected, what is written next
  await page.keyboard.press('End');
  await page.keyboard.type(' ');
  await page.waitForTimeout(80);
  await page.locator('#fmt [data-cl="1,green"]').tap();
  await page.keyboard.type('here and there');
  expect(await col(page)).toEqual(['colour=orange here and there=/green', '']);
  await expect(page.locator('#tb [data-tb=col]')).toHaveCount(0); // that one is only for a selection; here it is in Aa
  await page.locator('#tb [data-tb=aa]').tap();
  await page.waitForTimeout(300);
  const w = await page.evaluate(() => [...document.querySelectorAll('#fmt .cl-b')].map((b) => b.getBoundingClientRect()).every((r) => r.width >= 38 && r.height >= 40 && r.right <= innerWidth));
  expect(w).toBe(true);
});

test('on a phone, a colour chosen in the title of a new note is for the line below', async ({ browser }) => {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => { __kerno.S().settings.tips = { list: 1, review: 1, sidebar: 1, slash: 1 }; __kerno.openNote(__kerno.mkNote(['My plan', '']).id); });
  await page.waitForTimeout(400);
  await line(page, 0).tap();
  await page.locator('#tb [data-tb=aa]').tap();
  await page.waitForTimeout(300);
  await page.locator('#fmt [data-cl="0,blue"]').tap();
  await expect(page.locator('#fmt')).toBeHidden();
  await page.waitForTimeout(200);
  await page.keyboard.type('in blue now');
  expect(await col(page)).toEqual(['In blue now=blue']);
});
