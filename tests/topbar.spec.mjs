// The bar at the top: its buttons, going back and forward, the menu, the chats on the right and the buttons of the window.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

async function open(browser, o = {}) {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 1280, height: 800 }, ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => { window.A = __kerno.mkNote(['First', 'one']).id; window.B = __kerno.mkNote(['Second', 'two']).id; __kerno.openNote(A); });
  if (!o.viewport && !(await page.evaluate(() => document.body.classList.contains('sb-open')))) await page.keyboard.press('Control+.');
  await expect(page.locator('#blocks .blk').first()).toContainText('First');
  return page;
}
const did = (page) => page.evaluate(() => __win.did.splice(0));
const title = (page) => page.locator('#blocks .blk').first();

test('back and forward go through the notes, Home and the chat', async ({ browser }) => {
  const page = await open(browser);
  await page.evaluate(() => __kerno.openNote(B));
  await expect(page.locator('#tbFwd')).toBeDisabled();
  await page.click('#sb [data-nav=today]');
  await page.click('[data-vt=tasks]');
  await page.click('#sb [data-nav=chat]');
  await expect(page.locator('#cx')).toBeVisible();
  await page.click('#tbBack');
  await expect(page.locator('#cx')).toBeHidden();
  await expect(page.locator('[data-vt=tasks]')).toHaveAttribute('aria-selected', 'true');
  await page.click('#tbBack');
  await expect(page.locator('[data-vt=today]')).toHaveAttribute('aria-selected', 'true');
  await page.click('#tbBack');
  await expect(title(page)).toContainText('Second');
  await page.keyboard.press('Alt+ArrowLeft');
  await expect(title(page)).toContainText('First');
  await page.keyboard.press('Alt+ArrowRight');
  await expect(title(page)).toContainText('Second');
  // somewhere new: what was ahead is gone
  await page.evaluate(() => __kerno.openNote(A));
  await expect(page.locator('#tbFwd')).toBeDisabled();
  // a deleted note is skipped, and there is nothing before it
  await page.evaluate(() => __kerno.trashNote(B));
  await page.waitForTimeout(80);
  await expect(page.locator('#tbBack')).toBeDisabled();
  await expect(title(page)).toContainText('First');
  expect(page.errors).toEqual([]);
});

test('the menu imports, exports, prints and opens the settings', async ({ browser }) => {
  const page = await open(browser);
  await page.evaluate(() => { window.printed = 0; window.print = () => { window.printed = document.title; }; });
  const item = (t) => page.locator('#pop button', { hasText: t });
  await page.click('#tbMenu');
  await expect(page.locator('#pop button')).toHaveText([/New note/, 'Import…', 'Export…', 'Print…', 'Backups', /Settings/, /Help and shortcuts|shortcuts/i]);
  await item('Export…').click();
  await expect(item('This note as PDF')).toBeVisible();
  await expect(item('Encrypted backup')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.click('#tbMenu');
  await item('Print…').click();
  await expect.poll(() => page.evaluate(() => window.printed)).toBe('First');
  await page.click('#tbMenu');
  await item('Backups').click();
  await expect(page.locator('#setp')).toBeVisible();
  // the window can still be moved and closed over the settings
  await did(page);
  await page.mouse.move(600, 20); await page.mouse.down(); await page.mouse.up();
  await page.click('#wc [data-w=close]');
  expect(await did(page)).toEqual(['drag', 'close']);
  await page.keyboard.press('Escape');
  await page.click('#sb [data-nav=today]');
  await page.click('#tbMenu');
  await item('Print…').click();
  await expect(page.locator('#toast')).toContainText('Open the note');
  expect(page.errors).toEqual([]);
});

test('the window is moved, made bigger and closed from the bar, without losing the caret', async ({ browser }) => {
  const page = await open(browser);
  await page.locator('#blocks .blk').nth(1).click();
  await expect(page.locator('#blocks textarea')).toBeFocused();
  await did(page);
  await page.mouse.click(420, 20);
  await page.mouse.dblclick(420, 20);
  expect(await did(page)).toEqual(['drag', 'drag', 'max']);
  await expect(page.locator('#blocks textarea')).toBeFocused();
  await expect(page.locator('#wc [data-w=max]')).toHaveAttribute('aria-label', 'Restore');
  await page.click('#wc [data-w=max]');
  await expect(page.locator('#wc [data-w=max]')).toHaveAttribute('aria-label', 'Maximize');
  await page.click('#wc [data-w=min]');
  expect(await did(page)).toEqual(['max', 'min']);
  // a button is a button: it does not move the window
  await page.click('#sbBtn');
  expect(await did(page)).toEqual([]);
  // in full screen the same button goes back to the window
  await page.keyboard.press('F11');
  await expect(page.locator('html')).toHaveClass(/dk-fs/);
  await page.click('#wc [data-w=max]');
  await expect(page.locator('html')).not.toHaveClass(/dk-fs/);
  expect(page.errors).toEqual([]);
});

test('there is only one bar: the one of Windows never comes back, not even from an older version', async ({ browser }) => {
  const page = await open(browser);
  expect(await page.evaluate(() => __win.deco)).toBe(false);
  expect(JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')).app.windows[0].decorations).toBe(false);
  // what the window remembers between sessions must not include it
  expect(readFileSync('src-tauri/src/lib.rs', 'utf8')).not.toMatch(/StateFlags::all\(\)|F::DECORATIONS/);
});

test('the chats open with KernoAI, on the right, and their button is next to the window ones', async ({ browser }) => {
  const page = await open(browser);
  await expect(page.locator('#tbChats')).toBeHidden();
  await page.click('#sb [data-nav=chat]');
  await expect(page.locator('#cx .cxl')).toBeVisible();
  await page.waitForTimeout(400);
  const [l, m, b, w] = await page.evaluate(() => ['#cx .cxl', '#cx .cx-mn', '#tbChats', '#wc'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width }; }));
  expect(l.l).toBeGreaterThanOrEqual(m.r - 1);
  expect(l.w).toBeLessThan(250);
  expect(w.l - b.r).toBeLessThan(14);
  await page.click('#tbChats');
  await expect(page.locator('#cx .cxl')).toBeHidden();
  await page.click('#mW');
  await expect(page.locator('#cx')).toBeHidden();
  await page.click('#sb [data-nav=chat]');
  await expect(page.locator('#cx .cxl')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('nothing overlaps in the bar, from the narrowest window to a wide one', async ({ browser }) => {
  for (const locale of ['es-ES', 'en-GB']) for (const width of [420, 640, 780, 1000, 1500]) {
    const page = await open(browser, { locale, viewport: { width, height: 700 } });
    for (const chat of [false, true]) {
      if (chat) await page.evaluate(() => { document.querySelector('#sb [data-nav=chat]') || __kerno.openView(); document.querySelector('#sb [data-nav=chat]').click(); });
      const R = await page.evaluate(() => [...document.querySelectorAll('#tbar button,#wc button')].filter((x) => x.offsetWidth).map((x) => { const r = x.getBoundingClientRect(); return { id: x.id || x.dataset.w, l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
      for (let i = 1; i < R.length; i++) expect(R[i].l, `${locale} ${width} ${R[i - 1].id} and ${R[i].id}`).toBeGreaterThanOrEqual(R[i - 1].r - 0.5);
      expect(R.at(-1).r).toBeLessThanOrEqual(width + 0.5);
      for (const r of R) expect(r.b).toBeLessThanOrEqual(44);
    }
    await page.close();
  }
});
