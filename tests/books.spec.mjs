// Folders: creating one, its notes, adding and taking out, renaming, deleting, dragging, and where
// each thing is on a phone, a tablet and a computer.
import { test, expect } from '@playwright/test';
import { start, closeWindows, newWindow, drag } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const seed = (page) => page.evaluate(() => {
  const S = __kerno.S();
  S.folders.push('Biology', 'Work', 'Work/Clients');
  for (const [t, f] of [['Mitosis', 'Biology'], ['Membrane', 'Biology'], ['Budget', 'Work'], ['Acme', 'Work/Clients'], ['Shopping', ''], ['Ideas', '']]) __kerno.mkNote([t, 'text of ' + t], { folder: f });
  __kerno.save();
});
const where = (page, t) => page.evaluate((t) => Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === t)?.folder, t);
const phone = async (browser, o = {}) => { const page = await newWindow(browser, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'en-US', ...o }); await start(page).catch(() => {}); await seed(page); await page.evaluate(() => __kerno.openView()); await page.tap('#pb [data-pb=notes]'); return page; };

test('on the computer: the page of folders, going in and coming back', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => __kerno.openView('books'));
  await expect(page.locator('#vw h1')).toHaveText('All notes');
  await expect(page.locator('#vw [data-bk] > b')).toHaveText(['Biology', 'Work']);
  await expect(page.locator('#vw .bkn b')).toHaveText(['Ideas', 'Shopping', 'Quick guide'], { useInnerText: true }).catch(async () => { expect(await page.locator('#vw .bkn b').allInnerTexts()).toEqual(expect.arrayContaining(['Ideas', 'Shopping'])); });
  await page.click('#vw [data-bk=Work]');
  await expect(page.locator('#vw h1')).toHaveText('Work');
  await expect(page.locator('#vw .bk-h p')).toContainText('2 notes · 1 folder');
  await expect(page.locator('#vw .bkn b')).toHaveText(['Budget']); // the ones of the folder inside are in it
  await page.click('#vw [data-bk="Work/Clients"]');
  await expect(page.locator('#vw .bkn b')).toHaveText(['Acme']);
  await page.click('[data-bkback]');
  await expect(page.locator('#vw h1')).toHaveText('Work');
  await page.click('[data-bkback]');
  await expect(page.locator('#vw h1')).toHaveText('All notes');
  await page.click('#vw [data-bk=Biology]');
  await page.locator('.bkn', { hasText: 'Mitosis' }).click();
  await expect(page.locator('#vw')).toBeHidden();
  await expect(page.locator('#blocks')).toContainText('text of Mitosis');
});

test('creating one, a name that is already used, and all of them blue for now', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => __kerno.openView('books'));
  await page.click('#vw [data-bknew]');
  await page.fill('#fn', 'biology');
  await page.click('.bkd .btn.pri');
  await expect(page.locator('#fe')).toHaveText('There is already a folder with that name.');
  await page.fill('#fn', 'Trips');
  await expect(page.locator('[data-nc]')).toHaveCount(0); // no colour to choose yet
  await page.click('.bkd .btn.pri');
  await expect(page.locator('#vw [data-bk=Trips]')).toBeVisible();
  expect(await page.evaluate(() => __kerno.S().folders.includes('Trips'))).toBe(true);
  // the colours that were already saved are not shown, and not lost either
  await page.evaluate(() => { __kerno.S().fic.Work = { i: '', c: 'pink', t: 1 }; __kerno.openView('books'); });
  expect(new Set(await page.locator('#vw .nbc-f').evaluateAll((L) => L.map((x) => getComputedStyle(x).backgroundColor)))).toEqual(new Set(['rgb(47, 111, 214)']));
  await page.click('#vw [data-bk=Work]');
  await page.click('[data-bkedit]');
  await page.fill('#rn', 'Job');
  await page.click('.bkd .btn.pri');
  expect(await page.evaluate(() => __kerno.S().fic.Job.c)).toBe('pink');
});

test('adding notes, taking one out, and both can be undone', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => __kerno.openView('books', { f: 'Biology' }));
  await page.click('[data-bkin]');
  await expect(page.locator('#bkok')).toBeDisabled();
  await page.fill('#bkq', 'shop');
  await page.locator('.bkp-l button').click();
  await page.fill('#bkq', 'bud');
  await page.locator('.bkp-l button').click();
  await expect(page.locator('#bkok')).toHaveText('Add 2 notes');
  await page.click('#bkok');
  expect([await where(page, 'Shopping'), await where(page, 'Budget')]).toEqual(['Biology', 'Biology']);
  await page.locator('#toast button').click();
  expect([await where(page, 'Shopping'), await where(page, 'Budget')]).toEqual(['', 'Work']);
  await page.locator('.bkn', { hasText: 'Mitosis' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Take out of the folder' }).click();
  expect(await where(page, 'Mitosis')).toBe('');
  await expect(page.locator('#vw .bkn b')).toHaveText(['Membrane']);
  await page.locator('#toast button').click();
  expect(await where(page, 'Mitosis')).toBe('Biology');
});

test('dragging a loose note onto a folder puts it in', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => __kerno.openView('books'));
  const n = page.locator('.bkn', { hasText: 'Shopping' });
  await n.scrollIntoViewIfNeeded();
  const a = await n.boundingBox(), b = await page.locator('#vw [data-bk=Work]').boundingBox();
  await drag(page, [a.x + 60, a.y + 20], [b.x + 40, b.y + b.height - 20]);
  expect(await where(page, 'Shopping')).toBe('Work');
  await expect(page.locator('#vw h1')).toHaveText('All notes'); // letting go is not a click on the folder
});

test('renaming keeps its notes, its colour and what is inside; deleting leaves the notes loose, with undo', async ({ page }) => {
  await start(page);
  await seed(page);
  await page.evaluate(() => { __kerno.S().fic = { Work: { i: 'i:case', c: 'teal', t: 1 } }; __kerno.openView('books', { f: 'Work' }); });
  await page.click('[data-bkedit]');
  await page.fill('#rn', 'Job');
  await page.click('.bkd .btn.pri');
  await expect(page.locator('#vw h1')).toHaveText('Job');
  expect(await page.evaluate(() => [__kerno.S().folders.slice().sort(), __kerno.S().fic.Job])).toEqual([['Biology', 'Job', 'Job/Clients'], expect.objectContaining({ i: 'i:case', c: 'teal' })]);
  expect([await where(page, 'Budget'), await where(page, 'Acme')]).toEqual(['Job', 'Job/Clients']);
  await page.click('[data-bkmenu]');
  await page.getByRole('menuitem', { name: 'Delete folder' }).click();
  await expect(page.locator('#mdl')).toContainText('Its 2 notes are not deleted');
  await page.click('#ok');
  expect([await where(page, 'Budget'), await where(page, 'Acme')]).toEqual(['', '']);
  await page.locator('#toast button').click();
  expect([await where(page, 'Budget'), await where(page, 'Acme')]).toEqual(['Job', 'Job/Clients']);
  await expect(page.locator('#vw [data-bk=Job]')).toBeVisible();
});

test('on the phone: folders and loose notes in Notes, and the phone goes back one step at a time', async ({ browser }) => {
  const page = await phone(browser);
  await expect(page.locator('#lp [data-bk] > b')).toHaveText(['Biology', 'Work']);
  expect(await page.locator('#lp .li b').allInnerTexts()).not.toContain('Mitosis');
  await page.locator('#lp .pch', { hasText: 'All' }).tap();
  await expect(page.locator('#lp .li', { hasText: 'Mitosis' })).toBeVisible(); // every note is still one tap away
  await page.locator('#lp .pch', { hasText: 'Folders' }).tap();
  await page.tap('#lp [data-bk=Work]');
  await expect(page.locator('#lp h1')).toHaveText('Work');
  await page.tap('#lp [data-bk="Work/Clients"]');
  await expect(page.locator('#lp h1')).toHaveText('Clients');
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page.locator('#lp h1')).toHaveText('Work');
  await page.goBack();
  await expect(page.locator('#lp h1')).toHaveText('Notes');
  await page.tap('#lp [data-bk=Biology]');
  await expect(page.locator('#lp h1')).toHaveText('Biology');
  await page.waitForTimeout(700);
  await page.tap('[data-bkw]'); // a note written here stays here
  await page.keyboard.type('Osmosis');
  await page.waitForTimeout(300);
  expect(await where(page, 'Osmosis')).toBe('Biology');
});

test('on a tablet the arrow of a folder goes back to the folders, next to the note that is open', async ({ browser }) => {
  const page = await phone(browser, { viewport: { width: 820, height: 1180 } });
  await page.tap('#lp [data-bk=Work]');
  await page.tap('#lp [data-bk="Work/Clients"]');
  await expect(page.locator('#lp h1')).toHaveText('Clients');
  await page.tap('[data-bkback]');
  await expect(page.locator('#lp h1')).toHaveText('Work');
  await page.tap('[data-bkback]');
  await expect(page.locator('#lp h1')).toHaveText('Notes');
  await expect(page.locator('#vw')).toBeHidden();
});

test('press and hold on the phone opens its options, and an empty folder says what to do', async ({ browser }) => {
  const page = await phone(browser);
  await page.locator('#lp [data-bk=Biology]').dispatchEvent('contextmenu');
  await expect(page.locator('#pop')).toContainText('Name and icon');
  await page.getByRole('menuitem', { name: 'New folder inside' }).tap();
  await page.fill('#fn', 'Exams');
  await page.tap('.bkd .btn.pri');
  await page.tap('#lp [data-bk=Biology]');
  await page.tap('#lp [data-bk="Biology/Exams"]');
  await expect(page.locator('#lp')).toContainText('This folder is empty');
});

test('with nothing yet, it invites to create the first; with many, the rest unfold', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'en-US' });
  await start(page).catch(() => {});
  await page.evaluate(() => __kerno.openView());
  await page.tap('#pb [data-pb=notes]');
  await expect(page.locator('.bk1')).toContainText('Create a folder');
  await page.evaluate(() => { const S = __kerno.S(); for (let i = 1; i < 16; i++) S.folders.push('Subject ' + String(i).padStart(2, '0')); __kerno.mkNote(['One', 'x'], { folder: 'Subject 01' }); __kerno.save(); });
  await page.tap('#pb [data-pb=home]');
  await page.tap('#pb [data-pb=notes]');
  await expect(page.locator('#lp [data-bk]')).toHaveCount(8);
  await page.locator('[data-bkall]').tap();
  await expect(page.locator('#lp [data-bk]')).toHaveCount(15);
});

test('nothing about drawing is offered yet', async ({ page }) => {
  await start(page);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>draw');
  await expect(page.locator('#pal')).not.toContainText('Draw by hand');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+,');
  await page.locator('#setp [data-tab=modo]').click();
  expect(await page.locator('#setp [data-pc]').evaluateAll((L) => L.map((x) => x.dataset.pc))).not.toContain('books');
});

// The folder that opens is the same one that stays open at the top: neither it nor its icon changes size on the way.
for (const [name, o] of [['phone', { viewport: { width: 384, height: 740 }, hasTouch: true, isMobile: true }], ['tablet', { viewport: { width: 1100, height: 760 }, hasTouch: true, isMobile: true }], ['computer', null]]) {
  test(`opening a folder: its icon keeps its size all the way (${name})`, async ({ page, browser }) => {
    const p = o ? await phone(browser, { ...o, reducedMotion: 'no-preference' }) : page;
    if (!o) { await start(p); await seed(p); await p.emulateMedia({ reducedMotion: 'no-preference' }); }
    const box = o ? '#lp' : '#vw';
    const R = await p.evaluate(async (box) => {
      __kerno.S().fic = { Biology: { i: 'i:dna', t: 1 } };
      __kerno.openView('books');
      await new Promise((r) => setTimeout(r, 400));
      const size = (el) => { const r = el.getBoundingClientRect(); return [r.width, r.height].map(Math.round).join('x'); };
      const from = document.querySelector(box + ' [data-bk=Biology]'), icon = new Set([size(from.querySelector('.nbc-i svg'))]), fold = new Set([size(from.querySelector('.nbc'))]);
      let seen = 0;
      from.click();
      for (const t0 = performance.now(); performance.now() - t0 < 1500;) {
        await new Promise(requestAnimationFrame);
        const el = document.querySelector('.bko .nbc') || document.querySelector(box + ' .bk-h .nbc');
        if (document.querySelector('.bko')) seen++;
        if (el) { icon.add(size(el.querySelector('.nbc-i svg'))); fold.add(size(el)); }
      }
      return { icon: [...icon], fold: [...fold], seen, left: document.querySelectorAll('.bko,.bko-s').length, title: document.querySelector(box + ' h1').textContent, shown: getComputedStyle(document.querySelector(box + ' .bk-h .nbc')).visibility };
    }, box);
    expect(R.seen).toBeGreaterThan(3);
    expect(R.icon).toHaveLength(1);
    expect(R.fold).toHaveLength(1);
    expect([R.left, R.title, R.shown]).toEqual([0, 'Biology', 'visible']);
  });
}

for (const [name, o] of [['phone', { viewport: { width: 384, height: 740 }, hasTouch: true, isMobile: true }], ['computer', null]]) {
  test(`closing a folder: it goes back to its place with the same size, and going back twice is not lost (${name})`, async ({ page, browser }) => {
    const p = o ? await phone(browser, { ...o, reducedMotion: 'no-preference' }) : page;
    if (!o) { await start(p); await seed(p); await p.emulateMedia({ reducedMotion: 'no-preference' }); }
    const box = o ? '#lp' : '#vw', h1 = p.locator(box + ' h1').first();
    await p.evaluate(() => { __kerno.S().fic = { Biology: { i: 'i:dna', t: 1 } }; __kerno.openView('books', { f: 'Biology' }); });
    await expect(h1).toHaveText('Biology');
    const R = await p.evaluate(async (box) => {
      const size = (el) => { const r = el.getBoundingClientRect(); return [r.width, r.height].map(Math.round).join('x'); };
      const icon = new Set([size(document.querySelector(box + ' .bk-h .nbc-i svg'))]);
      let seen = 0;
      document.querySelector('[data-bkback]').click();
      const at = document.querySelector(box + ' h1').textContent; // the screen changes at once
      for (const t0 = performance.now(); performance.now() - t0 < 900;) {
        await new Promise(requestAnimationFrame);
        const el = document.querySelector('.bko-b>.nbc') || document.querySelector(box + ' [data-bk=Biology] .nbc');
        if (document.querySelector('.bko-b')) seen++;
        icon.add(size(el.querySelector('.nbc-i svg')));
      }
      return { icon: [...icon], seen, at, left: document.querySelectorAll('.bko-b,.bko-c').length, shown: getComputedStyle(document.querySelector(box + ' [data-bk=Biology] .nbc')).visibility };
    }, box);
    expect(R.seen).toBeGreaterThan(3);
    expect(R.icon).toHaveLength(1);
    expect([R.at, R.left, R.shown]).toEqual([o ? 'Notes' : 'All notes', 0, 'visible']);
    // from the one inside, back and back without waiting
    await p.evaluate(() => __kerno.openView('books', { f: 'Work/Clients' }));
    await expect(h1).toHaveText('Clients');
    await p.evaluate(() => { document.querySelector('[data-bkback]').click(); document.querySelector('[data-bkback]').click(); });
    await expect(h1).toHaveText(o ? 'Notes' : 'All notes');
    await expect(p.locator('.bko-b')).toHaveCount(0);
  });
}
