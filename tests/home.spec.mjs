// The first minutes, Home and Review: nothing made up, everything in its place.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { engine, start, note } from './helper.mjs';

const day = (k) => { const d = new Date(Date.now() + k * 864e5); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const side = async (page, n) => {
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) { await page.keyboard.press('Control+Period'); await page.waitForTimeout(350); }
  await page.click(`#sb [data-nav=${n}]`);
  await page.waitForTimeout(300);
};
test.afterEach(async ({ page }) => expect(page.errors || []).toEqual([]));

test('one guide note, whose steps tick themselves and never reach Home', async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.click('[data-ob=next]');
  await expect(page.locator('#blocks h1')).toContainText(/Quick guide|Guía rápida/);
  await expect(page.locator('#blocks .t-task')).toHaveCount(5);
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks .t-task .cb.on')).toHaveCount(1);
  await side(page, 'all');
  await expect(page.locator('#lp .li[data-id]')).toHaveCount(1);
  await side(page, 'today');
  await expect(page.locator('#blocks .t-task .cb.on')).toHaveCount(3);
  for (const t of ['today', 'cal', 'tasks', 'ideas']) { await page.click(`[data-vt=${t}]`); await expect(page.locator('#vw .vi')).toHaveCount(0); }
  await side(page, 'queue');
  await expect(page.locator('#rv')).toContainText(/don.t have any cards|Aún no tienes tarjetas/);
});

test('Home: Today shows only what has a date, and the tabs stay still', async ({ page }) => {
  await start(page);
  await note(page, ['Launch', '- [ ] Send the proposal ' + day(-2), '- [ ] Check the texts ' + day(0), '- [ ] Publish ' + day(3), '- [ ] Ask for the photos', '- [x] Close the budget', 'Idea: tell the story in three screens']);
  await side(page, 'today');
  const vw = page.locator('#vw');
  await expect(vw.locator('.vi')).toHaveCount(3);
  await expect(vw).not.toContainText('Ask for the photos');
  await expect(vw.locator('.vsec.late')).toContainText('Send the proposal');
  const x = [];
  for (const t of ['today', 'cal', 'tasks', 'ideas']) { await page.click(`[data-vt=${t}]`); await page.waitForTimeout(120); x.push((await page.locator('[data-vt=tasks]').boundingBox()).x); }
  expect(new Set(x).size).toBe(1);
  await page.click('[data-vt=tasks]');
  await expect(vw).toContainText('Ask for the photos');
  await vw.locator('.vi', { hasText: 'Send the proposal' }).locator('.vck').click();
  await page.waitForTimeout(600);
  await page.click('[data-vt=today]');
  await expect(vw.locator('.vsec.late')).toHaveCount(0);
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks[1].text)).toMatch(/^- \[x\]/);
});

test('Review opens from the sidebar and stays marked there', async ({ page }) => {
  await start(page);
  await note(page, ['Biology', 'What makes ATP? :: The mitochondria', 'The membrane is made of {{phospholipids}}']);
  await side(page, 'queue');
  await expect(page.locator('#sb [data-nav=queue]')).toHaveClass(/\bon\b/);
  await page.click('#rv [data-a=start]');
  await page.keyboard.press('Space');
  await expect(page.locator('#rv .grades button')).toHaveCount(4);
  await page.keyboard.press('3');
  await page.keyboard.press('Space');
  await page.keyboard.press('3');
  await expect(page.locator('#rv .rve')).toBeVisible();
});

test('in English, nothing stays in Spanish', async ({ browser }) => {
  const page = await (await browser.newContext({ locale: 'en-US' })).newPage();
  await page.addInitScript(engine);
  await page.goto(pathToFileURL(resolve('desktop-ui/index.html')).href);
  await page.click('#onb [data-v=en]');
  await page.click('[data-ob=next]');
  await page.waitForTimeout(500);
  const spanish = async (where) => {
    await page.waitForTimeout(250);
    const T = await page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), o = []; while (w.nextNode()) { const p = w.currentNode.parentElement; if (p.closest('script,style,[data-v=es]') || !p.offsetParent) continue; const t = w.currentNode.data.trim(); if (t.length > 2) o.push(t); } document.querySelectorAll('[placeholder]').forEach((e) => o.push(e.placeholder)); return o; });
    expect(T.filter((t) => /[áéíóúñ¿¡]|\b(de|la|el|los|las|una|con|para|por|nota|notas|tarea|tareas|carpeta|tarjetas|hoy|sin|ajustes)\b/i.test(t) && !/español|Interface language/.test(t)), where).toEqual([]);
  };
  await spanish('guide');
  for (const n of ['all', 'today', 'queue']) { await side(page, n); await spanish(n); }
  await page.keyboard.press('Control+k');
  await spanish('search');
  await page.click('#pf [data-f=cmds]');
  await spanish('commands');
  await page.keyboard.press('Escape');
  for (const t of ['general', 'editor', 'repaso', 'ia', 'dispositivos', 'privacidad', 'copias', 'atajos', 'acerca']) {
    await page.evaluate((t) => __kerno.settingsDialog(t), t);
    await spanish('settings: ' + t);
  }
  await page.close();
});

test('sharing, voice notes and files are drawn as they should', async ({ page }) => {
  await start(page);
  const d = 'data:audio/webm;base64,AAAA';
  await note(page, ['Media', '![Voice](aud:au)', '![Report.pdf](file:fi)'], { au: { t: 'aud', d, dur: 3 }, fi: { t: 'file', d, name: 'Report.pdf', mime: 'application/pdf', size: 9000 } });
  const play = await page.locator('.aud .apl').boundingBox();
  expect([play.width, play.height]).toEqual([34, 34]);
  expect((await page.locator('.aud').boundingBox()).height).toBeLessThan(60);
  expect((await page.locator('.fil .fic').boundingBox()).width).toBe(40);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>compartir');
  await page.waitForTimeout(250);
  await page.keyboard.press('Enter');
  await expect(page.locator('.shq > svg')).toBeVisible();
  expect(await page.locator('.shq').evaluate((e) => e.offsetWidth)).toBe(200);
});
