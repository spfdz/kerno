// Icons of notes and folders: the drawings, the chooser and what happens to them when things move.
import { test, expect } from '@playwright/test';
import { start, note } from './helper.mjs';

const fic = (page) => page.evaluate(() => Object.fromEntries(Object.entries(__kerno.S().fic || {}).map(([k, v]) => [k, v.i])));
const sidebar = async (page) => {
  if (await page.evaluate(() => document.querySelector('#sb').getBoundingClientRect().right < 50)) await page.keyboard.press('Control+.');
  await page.waitForTimeout(350);
};

test('every icon is a clean drawing of its own, with its name in both languages', async ({ page }) => {
  await start(page);
  const r = await page.evaluate(() => {
    const D = __kerno.icons(), K = Object.keys(D), bad = [], svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    document.body.append(svg);
    for (const k of K) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', D[k][5]); svg.append(p);
      const b = p.getBBox(), m = Math.max(b.width, b.height);
      if (b.x < 0.5 || b.y < 0.5 || b.x + b.width > 23.5 || b.y + b.height > 23.5) bad.push(k + ' goes over the edge');
      if (m < 17) bad.push(k + ' is small');
      if (Math.abs(b.x + b.width / 2 - 12) > 1 || Math.abs(b.y + b.height / 2 - 12) > 1.1) bad.push(k + ' is off centre');
      p.remove();
    }
    const dup = (i) => K.filter((k, j) => K.findIndex((x) => D[x][i].toLowerCase() === D[k][i].toLowerCase()) !== j);
    return { n: K.length, bad, es: dup(1), en: dup(2), d: dup(5), themes: new Set(K.map((k) => D[k][0])).size };
  });
  expect(r).toEqual({ n: 360, bad: [], es: [], en: [], d: [], themes: 11 });
});

test('the chooser finds icons by any word, works with the keyboard and remembers the last ones', async ({ page }) => {
  await start(page);
  await note(page, ['Trip to Lisbon', 'We leave on Friday.']);
  await page.click('[data-icn]');
  await expect(page.locator('#ipkq')).toBeFocused();
  expect(await page.locator('.ipk [data-ic]').count()).toBeGreaterThan(359);
  await page.fill('#ipkq', 'plane');
  await expect(page.locator('.ipk-g button').first()).toHaveAttribute('data-ic', 'i:plane');
  await page.fill('#ipkq', 'avion'); // the words of the other language work as well
  await expect(page.locator('.ipk-g button').first()).toHaveAttribute('data-ic', 'i:plane');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].icon)).toBe('i:plane');
  await expect(page.locator('#pop')).toBeHidden();
  await page.click('[data-icn]');
  await expect(page.locator('.ipk h4').first()).toHaveText('Recent');
  await expect(page.locator('.ipk-g').first().locator('button').first()).toHaveAttribute('data-ic', 'i:plane');
  await page.fill('#ipkq', 'qqqq');
  await expect(page.locator('.ipk-0')).toContainText('qqqq');
  await page.keyboard.press('Escape');
  await page.click('[data-icn]');
  await page.click('.ipk-x');
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].icon || '')).toBe('');
  expect(page.errors).toEqual([]);
});

test('a folder keeps its icon when it is renamed and loses it when it is deleted', async ({ page }) => {
  await start(page);
  await sidebar(page);
  await page.click('#addF');
  await page.fill('#fn', 'Kitchen');
  await page.click('[data-ficb]');
  await page.fill('#ipkq', 'pot');
  await page.keyboard.press('Enter');
  await page.click('#ff .btn.pri');
  const mine = (await fic(page)).Kitchen;
  expect(mine).toMatch(/^i:/);
  await expect(page.locator('#sb [data-folder="Kitchen"] .folic svg')).toBeVisible();
  await page.hover('#sb [data-folder="Kitchen"]');
  await page.click('#sb [data-fmenu="Kitchen"]');
  await page.getByText('Name and icon').click();
  await page.fill('#rn', 'Home');
  await page.click('#rf .btn.pri');
  await expect(page.locator('#sb [data-folder="Home"] .folic svg')).toBeVisible();
  expect((await fic(page)).Home).toBe(mine);
  await page.hover('#sb [data-folder="Home"]');
  await page.click('#sb [data-fmenu="Home"]');
  await page.getByText('Delete folder').click();
  await page.click('#ok');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => __kerno.S().folders.includes('Home'))).toBe(false);
  expect((await fic(page)).Home || '').toBe('');
  expect(page.errors).toEqual([]);
});

test('the list, the search and the sidebar show the icons', async ({ page }) => {
  await start(page);
  await note(page, ['Lentil soup', 'For four people.']);
  await page.evaluate(() => { const S = __kerno.S(); S.notes[__kerno.cur()].icon = 'i:soup'; __kerno.save(); __kerno.openNote(__kerno.cur()); });
  await sidebar(page);
  await page.locator('#sb').getByText('All notes').click();
  const li = page.locator('#lp .li', { hasText: 'Lentil soup' });
  await expect(li.locator('.folic svg')).toBeVisible();
  // beside the title, on the same line and flush with the text under it
  const [i, b, t] = await li.evaluate((e) => ['.folic', 'b', 'span:not(.folic)'].map((s) => { const r = e.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, h: r.height }; }));
  expect(Math.abs(i.x - t.x)).toBeLessThan(2);
  expect(b.h).toBeLessThan(24);
  await page.keyboard.press('Control+k');
  await page.fill('#pq', 'lentil');
  await expect(page.locator('.pi', { hasText: 'Lentil soup' }).locator('.folic svg')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('folder icons travel between linked computers, and the last change wins', async ({ page }) => {
  await start(page);
  const r = await page.evaluate(() => {
    const S = __kerno.S(), t = Date.now();
    S.folders.push('Work'); S.fic = { Work: { i: 'i:case', t } };
    const out = [];
    __kerno.applyRemote({ notes: [], trash: [], srs: {}, assets: {}, folders: ['Work', 'Gym'], fic: { Work: { i: 'i:rocket', t: t - 5000 }, Gym: { i: 'i:dumbbell', t } } });
    out.push(S.fic.Work.i, S.fic.Gym.i);
    __kerno.applyRemote({ notes: [], trash: [], srs: {}, assets: {}, folders: ['Work'], fic: { Work: { i: 'i:rocket', t: t + 5000 }, Bad: { i: 'i:nothing', t } } });
    out.push(S.fic.Work.i, S.fic.Bad?.i || 'ignored');
    return out;
  });
  expect(r).toEqual(['i:case', 'i:dumbbell', 'i:rocket', 'ignored']);
});
