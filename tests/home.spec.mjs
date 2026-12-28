// The first minutes, Home and Review: nothing made up, everything in its place.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { engine, start, note, newWindow, closeWindows } from './helper.mjs';

const day = (k) => { const d = new Date(Date.now() + k * 864e5); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const side = async (page, n) => {
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) { await page.keyboard.press('Control+Period'); await page.waitForTimeout(350); }
  await page.click(`#sb [data-nav=${n}]`);
  await page.waitForTimeout(300);
};
test.afterEach(async ({ page }) => expect(page.errors || []).toEqual([]));
test.afterEach(closeWindows);

test('one guide note, whose steps tick themselves and never reach Home', async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.click('[data-ob=next]');
  await expect(page.locator('.ob2 [data-ob=next]')).toHaveText(/Enter Kerno|Entrar en Kerno/); // the web has no KernoAI to install
  await page.click('.ob2 [data-ob=next]'); // the mode
  await expect(page.locator('#blocks h1')).toContainText(/Quick guide|Guía rápida/);
  await expect(page.locator('#blocks .t-task')).toHaveCount(5);
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Escape');
  await expect(page.locator('#blocks .t-task .cb.on')).toHaveCount(1);
  await side(page, 'all');
  await expect(page.locator('#vw .bkn')).toHaveCount(1);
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

test('left open overnight, Home and the notes move to the new day', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-31T23:50:00') });
  await start(page);
  await note(page, ['House', '- [ ] Pay the rent on 1 April']);
  const chip = page.locator('#blocks .kc-d'), day = () => page.evaluate(() => { const d = new Date(+document.querySelector('.cd.sel').dataset.day); return `${d.getDate()}/${d.getMonth() + 1}`; });
  await expect(chip).toContainText(/tomorrow/i);
  await page.clock.fastForward('20:00');
  await expect(chip).toContainText(/today/i);
  await side(page, 'today');
  await expect(page.locator('#vw .vsec.late')).toHaveCount(0);
  await page.click('[data-vt=cal]');
  expect(await day()).toBe('1/4');
  await page.clock.fastForward('24:00:00');
  expect(await day()).toBe('2/4');
  await page.click('[data-vt=today]');
  await expect(page.locator('#vw .vsec.late .vi')).toHaveCount(1);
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

test('deleting a note from the list leaves you where you were', async ({ page }) => {
  await start(page);
  await note(page, ['House', '- [ ] Pay the rent today']);
  await note(page, ['Biology', 'What makes ATP? :: The mitochondria', 'Where is DNA? :: In the nucleus']);
  const bin = async (name) => {
    await page.locator('#lp .li', { hasText: name }).click({ button: 'right' });
    await page.click('#pop >> text=Move to trash');
    await page.waitForTimeout(300);
  };
  const open = () => page.evaluate(() => __kerno.S().notes[__kerno.cur()]?.blocks[0].text);
  await side(page, 'today');
  await page.evaluate(() => __kerno.list({ kind: 'all' }));
  await expect(page.locator('#vw .vi')).toHaveCount(1);
  await bin('House');
  await expect(page.locator('#vw .vi')).toHaveCount(0);
  await page.click('#toast button');
  await expect(page.locator('#vw .vi')).toHaveCount(1);
  await expect(page.locator('#vw')).toBeVisible();
  // in the middle of a review, the note that is open behind goes with its cards
  await side(page, 'queue');
  await page.click('#rv [data-a=start]');
  await page.keyboard.press('Space');
  await page.evaluate(() => __kerno.list({ kind: 'all' }));
  await expect(page.locator('#rv .grades button')).toHaveCount(4);
  await bin('Biology');
  await expect(page.locator('#rv .card')).toHaveCount(0);
  await expect(page.locator('#rv .rve')).toBeVisible();
  expect(await open()).toBe('');
  await page.click('#toast button');
  await expect(page.locator('#rv')).toBeVisible();
  expect(await open()).toBe('Biology');
  // a note that is no longer there never leaves Kerno without an open one
  await page.evaluate(() => __kerno.openNote('gone'));
  expect(await open()).toBe('Biology');
});

test('in English, nothing stays in Spanish', async ({ browser }) => {
  const page = await newWindow(browser, { locale: 'en-US' });
  await page.addInitScript(engine);
  await page.goto(pathToFileURL(resolve('desktop-ui/index.html')).href);
  await page.click('#onb [data-v=en]');
  await page.click('[data-ob=next]');
  await expect(page.locator('.ob2')).toBeVisible();
  const spanish = async (where) => {
    await page.waitForTimeout(250);
    const T = await page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), o = []; while (w.nextNode()) { const p = w.currentNode.parentElement; if (p.closest('script,style,[data-v=es]') || !p.offsetParent) continue; const t = w.currentNode.data.trim(); if (t.length > 2) o.push(t); } document.querySelectorAll('[placeholder]').forEach((e) => o.push(e.placeholder)); return o; });
    expect(T.filter((t) => /[áéíóúñ¿¡]|\b(de|la|el|los|las|una|con|para|por|nota|notas|tarea|tareas|carpeta|tarjetas|hoy|sin|ajustes)\b/i.test(t) && !/español|Interface language/.test(t)), where).toEqual([]);
  };
  await spanish('welcome: the mode');
  await page.click('.ob2 [data-ob=next]');
  await spanish('welcome: KernoAI and dictation');
  await page.click('[data-ob=later]');
  await page.waitForTimeout(500);
  await spanish('guide');
  for (const n of ['all', 'today', 'queue']) { await side(page, n); await spanish(n); }
  await page.keyboard.press('Control+k');
  await spanish('search');
  await page.click('#pf [data-f=cmds]');
  await spanish('commands');
  await page.keyboard.press('Escape');
  for (const t of ['general', 'editor', 'repaso', 'ia', 'dispositivos', 'privacidad', 'copias', 'atajos', 'modo', 'acerca']) {
    await page.evaluate((t) => __kerno.settingsDialog(t), t);
    await spanish('settings: ' + t);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#mdl, #setp').filter({ visible: true })).toHaveCount(0);
  await page.evaluate(() => { __kerno.S().folders.push('School', 'School/Biology'); __kerno.openNote(__kerno.mkNote(['Biology', 'Cell? :: Unit of life', 'DNA? :: Nucleus', 'Energy? :: Mitochondrion'], { folder: 'School' }).id); __kerno.openView('books'); });
  await spanish('folders');
  await page.click('#vw [data-bk=School]');
  await expect(page.locator('#vw h1')).toHaveText('School');
  await spanish('folder');
  await page.click('[data-bkmenu]');
  await spanish('folder: menu');
  await page.keyboard.press('Escape');
  await page.click('[data-bkedit]');
  await spanish('folder: name');
  await page.keyboard.press('Escape');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.click('[data-bkin]');
  await spanish('folder: add notes');
  await page.keyboard.press('Escape');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.locator('.bkn').first().click();
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>exam');
  await page.keyboard.press('Enter');
  await spanish('exam: before');
  await page.click('.pxm .act .pri');
  await spanish('exam');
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

test('a rejected application leaves Home, and a late invoice says since when', async ({ page }) => {
  await start(page);
  const iso = (k) => { const d = new Date(Date.now() + k * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, row = (a, d, s) => `| ${a} | ${iso(d)} | ${s} |`;
  await note(page, ['Jobs', ['| Company | Next | Status |', '| --- | --- | --- |', row('Nomada', 1, 'Interview'), row('Ribera', 1, 'Rejected'), row('Lumen', -3, 'Sent'), row('Taller', -3, 'Paid')].join('\n')]);
  await page.evaluate(() => { const n = __kerno.S().notes[__kerno.cur()]; n.blocks[1].ag = 1; n.updated = Date.now() + 5; __kerno.openNote(__kerno.mkNote(['Other']).id); __kerno.openNote(n.id); });
  const tr = (t) => page.locator('#blocks tbody tr', { hasText: t });
  await expect(tr('Lumen').locator('.tdt.late em')).toHaveText('3 days ago');
  await expect(tr('Taller').locator('.tdt em')).toHaveCount(0);
  await expect(tr('Ribera').locator('.tdt em')).toHaveCount(0);
  await expect(tr('Nomada').locator('.tdt em')).toHaveText(/tomorrow/i);
  await side(page, 'today');
  await expect(page.locator('#vw')).toContainText('Lumen');
  await expect(page.locator('#vw')).not.toContainText(/Ribera|Taller/);
});
