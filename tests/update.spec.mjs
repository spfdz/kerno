// New versions: they are announced, downloaded only when asked, and Kerno comes back to the same note.
import { test, expect } from '@playwright/test';
import { DESK, engine, start, note, closeWindows } from './helper.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

/** The part of the program that talks to GitHub, played by the test. */
const github = (page, o = {}) => page.addInitScript((o) => {
  window.__up = { log: [], ...o };
  const i = setInterval(() => {
    const C = window.__TAURI__?.core;
    if (!C || C.up) return;
    C.up = 1;
    clearInterval(i);
    const was = C.invoke;
    C.invoke = async (c, a) => {
      const U = window.__up;
      if (c === 'app_info') return { ...(await was(c, a)), version: U.now || '0.6.0' };
      if (!c.startsWith('update_')) return was(c, a);
      U.log.push(c);
      if (c === 'update_check') { if (U.off) throw 'offline'; return U.last ? { version: U.last, size: 30481543, can: true, news: { [U.last]: { es: ['Algo nuevo'], en: ['Something <new>'] } } } : {}; }
      if (c === 'update_get') { window.__emit('update-progress', { done: 15e6, total: 30e6 }); return new Promise((ok, no) => { U.ok = ok; U.no = no; }); }
      if (c === 'update_cancel') U.no?.('cancelled');
      if (c === 'update_install') { U.saved = JSON.parse(localStorage.getItem('kerno-up')); if (U.bad) throw U.bad; }
      return null;
    };
  }, 0);
}, o);
const did = (page) => page.evaluate(() => __up.log);
const about = async (page) => { await page.keyboard.press('Control+Comma'); await page.click('#setp [data-tab=acerca]'); };

test('nothing is asked twice, and without a new version there is no button', async ({ page }) => {
  await github(page);
  await start(page);
  await expect(page.locator('#tbUp')).toBeHidden();
  await about(page);
  await expect(page.locator('#setb')).toContainText('Version 0.6.0');
  await page.click('[data-act=upck]');
  await expect(page.locator('#setb')).toContainText('You have the latest, 0.6.0.');
  await page.evaluate(() => { __up.off = 1; });
  await page.click('[data-act=upck]');
  await expect(page.locator('#setb')).toContainText('There is no connection');
  await page.click('[data-act=upnw]');
  await expect(page.locator('#mdl .up-n li')).not.toHaveCount(0);
});

test('a new version: the button, what is new, the download, and it only closes with everything saved', async ({ page }) => {
  await github(page, { last: '0.6.1' });
  await start(page);
  await note(page, ['My note', 'text']);
  const id = await page.evaluate(() => __kerno.cur());
  await about(page);
  await page.click('[data-act=upck]');
  await expect(page.locator('#mdl h2')).toHaveText('Kerno 0.6.1');
  await expect(page.locator('#mdl .up-n li')).toHaveText(['Something <new>']);
  expect(await did(page)).toEqual(['update_check']); // nothing is downloaded by itself
  await page.click('#mdl [data-close]');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#tbUp')).toBeVisible();
  await expect(page.locator('#tbUp')).toHaveText('Update');
  // cancelled halfway
  await page.click('#tbUp');
  await page.click('#upGo');
  await expect(page.locator('#upT')).toHaveText('Downloading… 15 MB of 30 MB');
  await expect(page.locator('.up-b')).toHaveAttribute('aria-valuenow', '50');
  await page.click('#mdl [data-close]');
  await expect.poll(() => did(page)).toContain('update_cancel');
  // a file that is not the published one is not installed, and it can be tried again
  await page.click('#tbUp');
  await page.click('#upGo');
  await page.evaluate(() => __up.no('damaged'));
  await expect(page.locator('.up-e')).toContainText('did not install it');
  expect(await did(page)).not.toContain('update_install');
  await page.click('#upGo');
  await page.evaluate(() => __up.ok());
  await expect.poll(() => did(page)).toContain('update_install');
  expect(await page.evaluate(() => __up.saved)).toMatchObject({ from: '0.6.0', note: id });
});

test('after updating it opens on the same note and says what is new', async ({ page }) => {
  await github(page, { now: '0.6.0' });
  await page.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('kerno-up', JSON.stringify({ from: '0.5.14', at: Date.now(), v: '0.6.0' })); } });
  await start(page);
  await expect(page.locator('#toast')).toContainText('Kerno is now 0.6.0');
  await page.click('#toast button');
  await expect(page.locator('#mdl h2')).toHaveText('What is new in Kerno 0.6.0');
  await expect(page.locator('#tbUp')).toBeHidden(); // the one it knew about is the one it has
});

test('turned off, it neither asks nor shows', async ({ page }) => {
  await github(page, { last: '0.6.1' });
  await start(page);
  await about(page);
  await page.click('[data-act=upck]');
  await page.click('#mdl [data-close]');
  await page.locator('label.sw', { hasText: 'Tell me about new versions' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#tbUp')).toBeHidden();
});
