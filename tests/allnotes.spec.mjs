// All notes on a computer: what is pinned, the folders and every note by date, in the page and in the sidebar, and several at once.
import { test, expect } from '@playwright/test';
import { start, closeWindows, drag } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const seed = (page) => page.evaluate(() => {
  const S = __kerno.S(), D = 864e5, mk = (t, f, ago, o = {}) => { const n = __kerno.mkNote([t, 'text of ' + t], { folder: f, ...o }); n.updated = n.ed = Date.now() - ago * D; return n; };
  S.settings.tips = { bkdrag: 1, list: 1 };
  S.folders.push('Biology', 'Home', 'Home/Bills', 'Work');
  mk('Alpha', 'Work', 0); mk('Beta', '', 0); mk('Gamma', 'Home/Bills', 1); mk('Delta', '', 4); mk('Pinned one', 'Work', 2, { pinned: true }); mk('Old one', '', 400);
  for (const n of Object.values(S.notes)) if (/guide/i.test(n.blocks[0].text)) { n.pinned = false; n.updated = n.ed = Date.now() - 20 * D; }
  __kerno.save();
});
const open = async (page) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await start(page);
  await seed(page);
  if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) await page.keyboard.press('Control+.');
  await page.click('#sb [data-nav=all]');
  await expect(page.locator('#vw h1')).toHaveText('All notes');
};
const where = (page, t) => page.evaluate((t) => Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === t)?.folder, t);
const row = (page, t) => page.locator('#vw .bkn', { hasText: 'text of ' + t });

test('one entry for everything: pinned, folders and all the notes by date', async ({ page }) => {
  await open(page);
  await expect(page.locator('#sb [data-nav=books], #sb [data-nav=pinned]')).toHaveCount(0);
  await expect(page.locator('#vw .bk-s h2')).toHaveText(['Pinned1', 'Folders3', /^Notes\d+$/]);
  await expect(page.locator('#vw .bkns').first().locator('b')).toHaveText(['Pinned one']);
  const heads = await page.locator('#vw .bk-d').allInnerTexts();
  expect(heads.slice(0, 3)).toEqual(['Today', 'Yesterday', 'Previous 7 days']);
  await expect(row(page, 'Gamma').locator('.bkn-f')).toHaveText('Bills'); // those in folders are here too, and say which
  // by name there are no dates
  await page.click('[data-bksort]');
  await page.getByRole('menuitemcheckbox', { name: 'Name' }).click();
  await expect(page.locator('#vw .bk-d')).toHaveCount(0);
  await row(page, 'Delta').click();
  await expect(page.locator('#blocks')).toContainText('text of Delta');
});

test('in the sidebar: what is pinned by its name, the folders below, and it all folds', async ({ page }) => {
  await open(page);
  await expect(page.locator('#sb [data-pn]')).toHaveText(['Pinned one']);
  await page.click('#sb [data-pn]');
  await expect(page.locator('#blocks')).toContainText('text of Pinned one');
  await expect(page.locator('#sb [data-pn]')).toHaveClass(/\bon\b/);
  // a folder is pinned from its menu: it goes up, and it is not twice
  await page.click('#sb [data-folder=Work]', { button: 'right' });
  await page.getByRole('menuitem', { name: 'Pin', exact: true }).click();
  await expect(page.locator('#sb [data-folder=Work]')).toHaveCount(1);
  expect(await page.locator('#sb .bk-sec .row .nm').allInnerTexts()).toEqual(['All notes', 'Work', 'Pinned one', 'Biology', 'Home', 'Bills']);
  await page.click('#sb [data-nav=all]');
  await expect(page.locator('#vw .bks.pins [data-bk]')).toHaveCount(1);
  await expect(page.locator('#vw [data-bk=Work]')).toHaveCount(1);
  await page.click('#sb [data-folder="Home/Bills"]');
  await expect(page.locator('#vw h1')).toHaveText('Bills');
  await page.click('[data-bkback]');
  await expect(page.locator('#vw h1')).toHaveText('Home');
  await page.click('[data-bkback]');
  await expect(page.locator('#vw h1')).toHaveText('All notes');
  await page.click('#sb [data-nav=all] [data-fold]');
  await expect(page.locator('#sb [data-folder], #sb [data-pn]')).toHaveCount(0);
  await expect(page.locator('#vw h1')).toHaveText('All notes'); // the arrow only folds
  await page.focus('#sb [data-nav=all]');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#sb [data-folder=Biology]')).toBeVisible();
});

test('several at once: with the circles, a range, all of them; moving, dragging and undoing', async ({ page }) => {
  await open(page);
  await row(page, 'Alpha').locator('i').first().click();
  await expect(page.locator('#selb')).toBeVisible();
  await expect(page.locator('#selb > b')).toHaveText('1 selected');
  await row(page, 'Delta').click({ modifiers: ['Shift'] });
  await expect(page.locator('#vw .bkn.pk')).toHaveCount(4);
  await row(page, 'Beta').click();
  await row(page, 'Gamma').click();
  await expect(page.locator('#selb > b')).toHaveText('2 selected');
  // dragging one of them takes them all
  const a = await row(page, 'Alpha').boundingBox(), b = await page.locator('#vw [data-bk=Biology]').boundingBox();
  await drag(page, [a.x + 200, a.y + 20], [b.x + 60, b.y + 60]);
  expect([await where(page, 'Alpha'), await where(page, 'Delta'), await where(page, 'Beta')]).toEqual(['Biology', 'Biology', '']);
  await expect(page.locator('#selb')).toBeHidden();
  await page.locator('#toast button').click();
  expect([await where(page, 'Alpha'), await where(page, 'Delta')]).toEqual(['Work', '']);
  await page.click('[data-bksel]');
  await page.keyboard.press('Control+a');
  const n = await page.locator('#vw .bkn').count();
  await expect(page.locator('#selb > b')).toHaveText(`${n} selected`);
  await page.keyboard.press('Escape');
  await expect(page.locator('#selb')).toBeHidden();
  await page.click('[data-bksel]');
  await row(page, 'Beta').click();
  await row(page, 'Old one').click();
  await page.click('[data-sel=bin]');
  await expect(page.locator('#toast')).toContainText('2 in the trash');
  await expect(row(page, 'Beta')).toHaveCount(0);
  await page.locator('#toast button').click();
  await expect(row(page, 'Beta')).toHaveCount(1);
});
