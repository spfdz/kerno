// Charts: made and changed by touching them, and what they draw from each kind of table.
import { test, expect } from '@playwright/test';
import { start, note, lines } from './helper.mjs';

const T = (head, ...rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const chart = (body, table) => '```chart\n' + body + (table ? '\n' + table : '') + '\n```';
const SALES = T(['Month', 'Sales'], ['Jan', '1840 €'], ['Feb', '2120 €'], ['Mar', '1960 €'], ['Apr', '2480 €']);
const focus = (page) => page.evaluate(() => (document.activeElement.classList.contains('ch-inp') ? [document.activeElement.getAttribute('aria-label'), document.activeElement.value] : document.activeElement.className || document.activeElement.tagName));
const put = async (page, ...keys) => { for (const k of keys) { await page.keyboard.type(k); await page.keyboard.press('Enter'); await page.waitForTimeout(40); } };
const more = async (page, label) => { await page.hover('.chart'); await page.click('.ch-tb [data-cmore]'); await page.locator('#pop button', { hasText: label }).first().click(); };
const away = async (page) => { await page.mouse.click(600, 790); await page.waitForTimeout(260); };

test.beforeEach(async ({ page }) => start(page));
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('a chart is written on itself and leaves nothing behind if it stays empty', async ({ page }) => {
  await page.keyboard.type('Money');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/chart');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-ck=bar]')).toBeFocused(); // what do you want to show?
  await page.keyboard.press('Enter');
  await expect(page.locator('.ch-inp')).toBeFocused();
  await put(page, 'Housing', '640 €', 'Food', '312', 'Trips', '120+28');
  await page.keyboard.press('Enter'); // nothing in the next name: it is finished
  await expect(page.locator('.chart')).not.toHaveClass(/\bcha\b/);
  const text = (await lines(page)).find((t) => t.startsWith('```chart'));
  expect(text).toContain('| Food | 312 € |'); // the unit of the others
  expect(text).toContain('| Trips | 148 € |'); // a sum is worked out
  expect(text.match(/^\| /gm)).toHaveLength(5);
  await expect(page.locator('.ch-n')).toContainText('1,100 €');
  await expect(page.locator('.ch-n')).toContainText('Housing is 58%');

  await page.mouse.click(500, 740);
  await page.keyboard.type('/chart');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-ck=bar]')).toBeFocused(); // what do you want to show?
  await page.keyboard.press('Enter');
  await expect(page.locator('.ch-inp')).toBeFocused();
  await expect(page.locator('.chart')).toHaveCount(2);
  await away(page);
  await expect(page.locator('.chart')).toHaveCount(1);
});

test('touching a column changes its number, and Enter goes to the next one', async ({ page }) => {
  await note(page, ['Sales', chart('type: columns\ntitle: Sales', SALES)]);
  await page.locator('.ch-c').nth(1).click({ position: { x: 40, y: 150 } });
  expect(await focus(page)).toEqual(['Sales 2', '2120 €']);
  await page.keyboard.type('3000');
  await page.waitForTimeout(350);
  const h = await page.evaluate(() => [...document.querySelectorAll('.ch-c>i')].map((x) => x.getBoundingClientRect().height));
  expect(h[1]).toBe(Math.max(...h)); // it moves while it is written
  await page.keyboard.press('Enter');
  expect(await focus(page)).toEqual(['Sales 3', '1960 €']);
  await page.keyboard.press('Escape');
  await put(page, '1975'); // as in a sheet: it changes what was touched last, and nothing falls into the note
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('.chart')).not.toHaveClass(/\bcha\b/);
  expect(await lines(page)).toHaveLength(2);
  expect((await lines(page))[1]).toContain('| Feb | 3000 € |\n| Mar | 1975 € |');
  await page.keyboard.press('Control+z');
  await expect(page.locator('.ch-c').nth(2)).toContainText('1,960 €');
  await page.keyboard.press('Control+z');
  await expect(page.locator('.ch-c').nth(1)).toContainText('2,120 €');
});

test('the type changes without losing data, columns or colours', async ({ page }) => {
  await note(page, ['Kitchen', chart('type: compare\ntitle: Kitchen', T(['Item', 'Planned', 'Actual'], ['Units', '4200 €', '4650 €'], ['Top', '1800 €', '1540 €']))]);
  await expect(page.locator('.ch-n')).toContainText('Actual · 10 €'.replace('10', '190'));
  await page.hover('.chart');
  for (const [k, cls] of [['col', 'ch-cols'], ['donut', 'ch-donut'], ['line', 'ch-line'], ['kpi', 'ch-kpi'], ['progress', 'ch-prog'], ['bar', 'ch-bars'], ['compare', 'ch-cmp']]) {
    await page.click(`.ch-tb [data-cty=${k}]`);
    await expect(page.locator('.chart')).toHaveClass(new RegExp(cls));
  }
  await expect(page.locator('.ch-lg')).toContainText(/Planned.*Actual/);
  expect((await lines(page))[1]).toContain('| Top | 1800 € | 1540 € |');
});

test('a colour stays with its item when it gets another name', async ({ page }) => {
  await note(page, ['Money', chart('type: donut\ntitle: Money', T(['Item', 'Amount'], ['Rent', '640 €'], ['Food', '312 €']))]);
  await page.locator('.ch-sw').nth(1).click();
  await page.click('#pop [data-v="5"]');
  expect((await lines(page))[1]).toContain('color: Food = 5');
  await page.locator('.ch-li .ch-l').nth(1).click();
  await page.keyboard.type('Groceries');
  await page.keyboard.press('Escape');
  expect((await lines(page))[1]).toContain('color: Food = 5'); // Escape brings the name back
  await page.locator('.ch-li .ch-l').nth(1).click();
  await put(page, 'Groceries');
  expect((await lines(page))[1]).toContain('color: Groceries = 5');
  // in columns, the colour button offers the one that was touched
  await page.click('.ch-tb [data-cty=col]');
  await page.locator('.ch-c').nth(0).click({ position: { x: 90, y: 150 } });
  await page.click('.ch-tb [data-cpal]');
  await expect(page.locator('#pop')).toContainText('Colour of «Rent»');
});

test('a target line, an average and another series', async ({ page }) => {
  await note(page, ['Sales', chart('type: columns\ntitle: Sales', SALES)]);
  await more(page, 'Target line');
  await expect(page.locator('.ch-inp')).toBeFocused();
  await put(page, '2200');
  await expect(page.locator('.ch-rf')).toContainText('2,200 €');
  await expect(page.locator('.ch-n')).toContainText('280 € above the target');
  await more(page, 'Average line');
  await expect(page.locator('.ch-rf')).toContainText('2,100 €average');
  await page.click('.ch-tb [data-cty=compare]');
  await page.click('[data-cser]');
  await put(page, 'Costs', '900', '950', '870', '1020');
  const text = (await lines(page))[1];
  expect(text).toContain('| Month | Sales | Actual | Costs |');
  expect(text).toMatch(/\| Apr \| 2480 € \|\s+\| 1020/);
  await expect(page.locator('.ch-lg [data-ser]')).toHaveCount(3);
});

test('rows of the same thing are added up; grades and weights are averaged', async ({ page }) => {
  await note(page, ['Log', T(['Date', 'What', 'Category', 'Amount'], ['12/02/2026', 'Market', 'Food', '64.20 €'], ['12/03/2026', 'Metro', 'Transport', '12 €'], ['12/09/2026', 'Market', 'Food', '58.90 €'], ['12/10/2026', 'Fuel', 'Transport', '45 €'], ['12/20/2026', 'Pharmacy', 'Health', '9.80 €'])]);
  await page.click('#blocks .tbl td >> nth=0');
  await page.click('.tbt [data-t=chart]');
  await page.locator('#pop button').first().click();
  await expect(page.locator('.chart')).toHaveClass(/ch-donut/);
  await expect(page.locator('.ch-li')).toHaveCount(3);
  await expect(page.locator('.ch-li').first()).toContainText('Food123.10 €65%');
  await expect(page.locator('.ch-n')).toContainText('189.90 €');
  await page.locator('.ch-li').first().click();
  await expect(page.locator('#toast')).toContainText('2 rows');

  await note(page, ['Marks', T(['Subject', 'Test', 'Grade'], ['History', 'A', '7.5'], ['Maths', 'A', '6'], ['History', 'B', '9'], ['Maths', 'B', '8'])]);
  await page.click('#blocks .tbl td >> nth=0');
  await page.click('.tbt [data-t=chart]');
  await page.locator('#pop button').first().click();
  await expect(page.locator('.ch-r')).toHaveCount(2);
  await expect(page.locator('.ch-r').first()).toContainText('8.25');
});

test('days are drawn in order and a month without data is not a zero', async ({ page }) => {
  await note(page, ['Weight', chart('type: line\ntitle: Weight', T(['Date', 'Weight'], ['12/20/2026', '71 kg'], ['12/01/2026', '74 kg'], ['12/10/2026', '']))]);
  expect(await page.locator('.ch-x .ch-l').allInnerTexts()).toEqual(['Dec 1', 'Dec 10', 'Dec 20']);
  await expect(page.locator('.ch-n')).toContainText('71 kg');
  const d = await page.locator('.ch-ln').getAttribute('d');
  expect(d.match(/C/g)).toHaveLength(1); // only the two days that have a weight
  await expect(page.locator('.ch-ax')).not.toContainText(/^0 kg$/);
});

test('the drawing tells the truth: the zero, the axis and the bars agree at any width', async ({ page }) => {
  const body = chart('type: columns\ntitle: Savings\nreference: average', T(['Month', 'Saved'], ...['260', '480', '-160', '170', '350', '540', '210', '370', '410', '330', '440', '620'].map((v, k) => [new Date(2026, k, 1).toLocaleDateString('en', { month: 'short' }), v + ' €'])));
  for (const w of [1200, 390]) {
    await page.setViewportSize({ width: w, height: 800 });
    await note(page, ['Savings', body]);
    await page.waitForTimeout(500);
    const g = await page.evaluate(() => {
      const y = (e) => e.getBoundingClientRect(), cols = [...document.querySelectorAll('.ch-c>i')].map(y), zero = document.querySelector('.ch-gr .z'), max = [...document.querySelectorAll('.ch-ax span')].find((s) => s.textContent.startsWith('400'));
      const base = cols[0].bottom, px = (cols[11].bottom - cols[11].top) / 620, vis = [...document.querySelectorAll('.ch-cw .ch-v')].filter((v) => v.offsetParent).map(y);
      return { base: cols.filter((c, k) => k !== 2).every((c) => Math.abs(c.bottom - base) < 1), neg: Math.abs(cols[2].top - base) < 1, zero: zero.offsetParent ? Math.abs(y(zero).top - base) : 0, max: max.offsetParent ? Math.abs((y(max).top + y(max).bottom) / 2 - (base - 400 * px)) : 0, hit: vis.some((a, i) => vis.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3)) };
    });
    expect(g.base && g.neg).toBe(true);
    expect(g.zero).toBeLessThan(1.5);
    expect(g.max).toBeLessThan(2);
    expect(g.hit).toBe(false); // no number on top of another
  }
});

test('the parts of a whole add up to 100, and equal parts are equal', async ({ page }) => {
  const of = async (...v) => {
    await note(page, ['Share', chart('type: donut\ntitle: Share', T(['Name', 'Amount'], ...v.map((x, k) => ['abcdefgh'[k], x])))]);
    await page.waitForTimeout(150);
    return page.evaluate(() => [...document.querySelectorAll('.ch-leg .ch-li em')].map((e) => e.textContent));
  };
  expect(await of(3, 5)).toEqual(['37%', '63%']);
  await expect(page.locator('.ch-dc b')).toHaveText('63%');
  expect(await of(2, 2, 2)).toEqual(['33%', '33%', '33%']);
  expect(await of(12.4, 12.4, 25.4, 49.8)).toEqual(['12%', '12%', '26%', '50%']);
  expect(await of(999, 1)).toEqual(['>99%', '<1%']);
});

test('thousands and millions are read and written the way people do', async ({ page }) => {
  const cols = async (...v) => {
    await note(page, ['Sales', chart('type: columns\ntitle: Sales', T(['Month', 'Sales'], ...v.map((x, k) => ['m' + k, x])))]);
    await page.waitForTimeout(150);
    return page.evaluate(() => [...document.querySelectorAll('.ch-cw .ch-v')].map((e) => e.textContent));
  };
  expect(await cols('28 k€', '1,2 M€', '900 €')).toEqual(['28 k€', '1.2 M€', '900 €']);
  expect(await cols('$3M', '$250k')).toEqual(['$3M', '$250k']);
  expect(await cols('12000 kg', '31000 kg')).toEqual(['12,000 kg', '31,000 kg']);
  expect(await cols('5 km', '12 km')).toEqual(['5 km', '12 km']);
  // a number typed without its unit takes the one the others have
  await cols('28 k€', '31 k€');
  await page.locator('.ch-c').nth(1).click({ position: { x: 20, y: 60 } });
  await page.keyboard.press('Control+a');
  await put(page, '43');
  expect((await lines(page))[1]).toContain('| m1 | 43 k€ |');
});

test('a table from Excel fills the chart, and the keyboard is enough', async ({ page }) => {
  await note(page, ['Year', chart('type: bars', T(['Item', 'Value'], ['', ''], ['', '']))]);
  await page.locator('.chart').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ch-inp')).toBeFocused();
  await page.evaluate(() => {
    const d = new DataTransfer();
    d.setData('text/plain', 'Month\t2025\t2026\nSep\t42\t61\nOct\t38\t72\nNov\t51\t80');
    document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('.chart')).toHaveClass(/ch-cmp/);
  await expect(page.locator('.ch-lg [data-ser]')).toHaveCount(2);
  expect((await lines(page))[1]).toContain('| Oct | 38 | 72 |');
});

test('changing a linked chart changes its table', async ({ page }) => {
  await note(page, ['Trip', T(['Who', 'Paid'], ['Ana', '120 €'], ['Leo', '80 €']), chart('type: bars\nlink: table 1\ntitle: Paid')]);
  await page.locator('.ch-r').nth(1).locator('.ch-tr').click();
  await put(page, '95');
  expect((await lines(page))[1]).toContain('| Leo | 95 € |');
  await expect(page.locator('#blocks .tbl')).toContainText('95 €');
});

test('a row marked as done counts as done', async ({ page }) => {
  await note(page, ['Work', T(['Task', 'Status'], ['Zoo', 'Done'], ['Boat', 'To do'], ['Kite', 'In progress'], ['Lamp', 'Done']), chart('type: progress\ntitle: Work\nsource: table: table 1')]);
  await expect(page.locator('.ch-n')).toContainText('50%');
  await expect(page.locator('.ch-bar i.on')).toHaveCount(2);
});

test('the picture of a chart has its background and its letters', async ({ page }) => {
  await note(page, ['Sales', chart('type: line\ntitle: Sales', SALES)]);
  const px = await page.evaluate(async () => {
    const im = await createImageBitmap(await __kerno.chartImage(document.querySelector('.chart'))), c = new OffscreenCanvas(im.width, im.height).getContext('2d');
    c.drawImage(im, 0, 0);
    const D = c.getImageData(0, 0, im.width, im.height).data, w = document.querySelector('.chart').offsetWidth;
    let dark = 0, blue = 0;
    for (let k = 0; k < D.length; k += 4) { if (D[k] < 60 && D[k + 1] < 60 && D[k + 2] < 60) dark++; if (D[k] < 40 && D[k + 2] > 200) blue++; }
    return { corner: [...D.slice(0, 4)], dark, blue, k: im.width / (w + 56) };
  });
  expect(px.corner).toEqual([255, 255, 255, 255]);
  expect(px.k).toBeCloseTo(3, 1);
  expect(px.dark).toBeGreaterThan(3000);
  expect(px.blue).toBeGreaterThan(3000);
});

test('the + button offers a chart, which can be written in a row or made from a table', async ({ page }) => {
  await page.keyboard.type('Money');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Before the chart');
  await page.click('#addBtn');
  await expect(page.locator('#menu .mi.big')).toHaveCount(6);
  await page.keyboard.type('char'); // typing filters, and does not stay in the note
  await expect(page.locator('#menu .mi').first()).toContainText('Chart');
  await page.keyboard.press('Enter');
  await page.fill('.ck-w input', 'Power 40, water 25 and gas 12,50');
  await expect(page.locator('.ck-e')).toHaveText('3 items: Power, Water, Gas');
  await page.keyboard.press('Enter');
  await expect(page.locator('.chart')).toHaveCount(1);
  const L = await lines(page);
  expect(L[1]).toBe('Before the chart');
  expect(L[2]).toContain('| Power | 40 |\n| Water | 25 |\n| Gas | 12,50 |');
  // with a table in the note, its data is offered
  await note(page, ['Costs', '| Item | Price |\n| --- | --- |\n| Bread | 2 |\n| Milk | 1 |', '']);
  await page.locator('#blocks > .blk').last().click();
  await page.click('#addBtn');
  await page.locator('#menu .mi.big').first().click();
  await page.click('[data-ckt]');
  const M = await lines(page);
  expect(M).toHaveLength(3);
  expect(M[2]).toMatch(/link: /);
});
