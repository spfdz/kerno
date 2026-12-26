// Practice exams from the cards, and the cards of a folder.
import { test, expect } from '@playwright/test';
import { start, note, closeWindows } from './helper.mjs';

const CARDS = ['Biology', 'Which organelle makes energy? :: The mitochondrion', 'Where is the DNA? :: In the nucleus', 'Who proposed evolution? :: Charles Darwin', 'Year of On the Origin of Species? :: 1859', 'Water boils at {{100 °C}} at sea level'];
test.beforeEach(async ({ page }) => { page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); await start(page); });
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); await closeWindows(); });

async function setup(page, how, o = {}) {
  await note(page, CARDS);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>practice exam');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pxm #pxd option:checked')).toHaveText('Biology · 5');
  await page.click(`.pxm [data-px=how] [data-v=${how}]`);
  if (o.end) await page.click('.pxm [data-px=fix] [data-v="0"]');
  await page.click('.pxm .act .pri');
  await expect(page.locator('#rv .px-q')).toBeVisible();
  await expect(page.locator('#mdl')).toBeHidden();
}
const right = (page) => page.evaluate(() => { const q = document.querySelector('#rv .px-q').textContent; return { Which: 'The mitochondrion', Where: 'In the nucleus', Who: 'Charles Darwin', Year: '1859', Water: '100 °C' }[q.trim().split(' ')[0]]; });

test('choose the answer: marked as you go, a mark out of 10, and what you missed comes back today', async ({ page }) => {
  await setup(page, 'pick');
  let missed;
  for (let i = 0; i < 5; i++) {
    const ok = await right(page), O = page.locator('#rv [data-o]');
    await expect(O).toHaveCount(4);
    const T = await O.locator('span').allTextContents();
    expect(new Set(T).size).toBe(4);
    expect(T).toContain(ok);
    if (i === 2) { missed = await page.locator('#rv .px-q').textContent(); await page.keyboard.press(String(T.findIndex((t) => t !== ok) + 1)); await expect(page.locator('.px-f.bad')).toContainText(ok); } else { await page.keyboard.press(String(T.indexOf(ok) + 1)); await expect(page.locator('.px-f.good')).toBeVisible(); }
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.px-g b')).toHaveText('8');
  await expect(page.locator('.px-l .bad')).toHaveCount(1);
  const r = await page.evaluate(() => { const S = __kerno.S(); return { e: S.exams, due: Object.values(S.srs).filter((s) => s.due <= Date.now()).length, k: Object.keys(S.srs).length }; });
  expect(r.e).toMatchObject([{ m: 4, k: 5 }]);
  expect(r).toMatchObject({ due: 1, k: 1 });
  await page.click('#rv [data-x=fails]');
  await expect(page.locator('#rv')).toContainText(missed.trim().split(' ')[0]);
  await expect(page.locator('#rv')).toContainText('1 / 1');
});

test('write the answer: accents and a typo are fine, another number is not, and you can say yours was right', async ({ page }) => {
  await setup(page, 'type');
  const say = { 'The mitochondrion': ['mitochondrio', true], 'In the nucleus': ['IN THE NUCLÉUS', true], 'Charles Darwin': ['Darwin', false], 1859: ['1858', false], '100 °C': ['100 °c', true] };
  for (let i = 0; i < 5; i++) {
    const [t, ok] = say[await right(page)];
    await page.fill('#rv .px-w input', t);
    await page.keyboard.press('Enter');
    await expect(page.locator('.px-f')).toHaveClass(ok ? /good/ : /bad/);
    if (t === 'Darwin') await page.click('#rv [data-x=mine]'); else await page.click('#rv [data-x=next]');
  }
  await expect(page.locator('.px-g b')).toHaveText('8');
});

test('marked at the end: go back, leave some empty, and nothing is given away', async ({ page }) => {
  await setup(page, 'type', { end: true });
  await page.fill('#rv .px-w input', await right(page));
  await page.click('#rv [data-x=next]');
  await expect(page.locator('.px-f')).toHaveCount(0);
  await page.click('#rv [data-x=prev]');
  await expect(page.locator('#rv .px-w input')).toHaveValue(await right(page));
  for (let i = 0; i < 5; i++) await page.click('#rv [data-x=next]');
  await expect(page.locator('#mdl')).toContainText('4 questions left');
  await page.click('#mdl .pri');
  await expect(page.locator('.px-g b')).toHaveText('2');
  await expect(page.locator('.px-l .no').first()).toHaveText('Not answered');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#rv')).toContainText('Your decks');
});

test('leaving an exam asks first and keeps nothing', async ({ page }) => {
  await setup(page, 'type');
  await page.fill('#rv .px-w input', 'x');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.click('#mdl .pri');
  await expect(page.locator('#rv')).toContainText('Your decks');
  expect(await page.evaluate(() => (__kerno.S().exams || []).length)).toBe(0);
});
