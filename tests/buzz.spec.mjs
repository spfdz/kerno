// The vibration of the phone: few, each with its meaning, and none if the person does not want them.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

const PHONE = { viewport: { width: 384, height: 832 }, isMobile: true, hasTouch: true, locale: 'en-GB' };
const DROID = { ...PHONE, userAgent: 'Mozilla/5.0 (Linux; Android 16; SM-S901B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36' };
let page, cdp;
async function open(browser, look = DROID) {
  page = await newWindow(browser, look);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.addInitScript(() => {
    window.__bz = [];
    const C = window.__TAURI__.core, was = C.invoke;
    C.invoke = async (c, a) => (c === 'phone' && a.what === 'buzz' ? (window.__bz.push(a.args.k), { ok: true }) : was(c, a));
    Navigator.prototype.vibrate = (k) => { window.__bz.push(k); return true; };
  });
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  cdp = await page.context().newCDPSession(page);
}
const felt = async () => page.evaluate(() => __bz.splice(0));
const finger = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
const mid = async (q) => { const b = await page.locator(q).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
test.afterEach(async () => { expect(page.errors).toEqual([]); await closeWindows(); });

test('the + is felt when it is touched, and again, stronger, when holding it has opened its menu', async ({ browser }) => {
  await open(browser);
  await page.tap('#pt [data-pt=back]');
  await page.waitForTimeout(700);
  await felt();
  const p = await mid('#pb .pb-n');
  await finger('touchStart', p);
  await expect.poll(() => page.evaluate(() => __bz.join())).toBe('tap');
  await expect(page.locator('#pop')).toBeVisible();
  await expect(page.locator('#pop')).toContainText('Today’s note');
  expect(await felt()).toEqual(['tap', 'hold']);
  await finger('touchEnd');
  await expect(page.locator('#pop')).toBeVisible();
  await page.goBack();
  await page.waitForTimeout(400);
  await felt();
  // the next touch counts: the one that was held is forgotten
  await page.locator('#pb .pb-n').tap();
  expect(await felt()).toEqual(['tap']);
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'note');
});

test('ticking a task, holding a note and going through the bar', async ({ browser }) => {
  await open(browser);
  await page.evaluate(() => { const S = __kerno.S(), t = Date.now(); S.notes.t1 = { id: 't1', blocks: ['# Shopping', '- [ ] Milk'].map((text, i) => ({ id: 't1' + i, text, indent: 0 })), created: t, updated: t, folder: '', tags: [] }; __kerno.save(); __kerno.openNote('t1'); });
  await page.waitForTimeout(300);
  await felt();
  await page.locator('#blocks .cb').tap();
  await expect(page.locator('#blocks .cb')).toHaveAttribute('aria-checked', 'true');
  expect(await felt()).toEqual(['ok']);
  await page.locator('#blocks .cb').tap();
  expect(await felt()).toEqual(['tick']);
  await page.tap('#pt [data-pt=back]');
  await page.locator('#pb [data-pb=notes]').tap();
  await page.waitForTimeout(500);
  await felt();
  await page.evaluate(() => document.querySelector('#tipB')?.remove());
  const p = await mid('#lp .li[data-id=t1]');
  await finger('touchStart', p);
  await expect(page.locator('#pop')).toBeVisible();
  expect(await felt()).toEqual(['hold']);
  await finger('touchEnd');
  await page.goBack();
  await page.waitForTimeout(400);
  await felt();
  // moving from one place to another is seen: nothing to feel
  for (const k of ['home', 'review', 'chat']) { await page.locator(`#pb [data-pb=${k}]`).tap(); await page.waitForTimeout(150); }
  expect(await felt()).toEqual([]);
});

test('it can be turned off, on the web it is the browser that vibrates, and a computer has none', async ({ browser }) => {
  await open(browser);
  await page.evaluate(() => __kerno.settingsDialog('general'));
  const box = page.locator('#setp input[data-key=buzz]');
  await expect(box).toBeChecked();
  await page.locator('#setp label.sw', { has: page.locator('[data-key=buzz]') }).tap();
  await expect(box).not.toBeChecked();
  await felt();
  await page.evaluate(() => { const b = document.createElement('i'); b.setAttribute('role', 'checkbox'); document.body.append(b); b.click(); });
  expect(await felt()).toEqual([]);
  await page.locator('#setp label.sw', { has: page.locator('[data-key=buzz]') }).tap();
  await expect.poll(felt).toEqual(['hold']); // so that one knows what it is like
  await open(browser, PHONE);
  await page.tap('#pt [data-pt=back]');
  await page.waitForTimeout(700);
  await felt();
  await page.locator('#pb .pb-n').tap();
  expect(await felt()).toEqual([10]);
  await open(browser, { viewport: { width: 1280, height: 800 }, locale: 'en-GB' });
  await page.evaluate(() => { const b = document.createElement('i'); b.setAttribute('role', 'checkbox'); document.body.append(b); b.click(); __kerno.settingsDialog('general'); });
  expect(await felt()).toEqual([]);
  await expect(page.locator('#setp input[data-key=buzz]')).toHaveCount(0);
});

test('Settings has a cog, the same one everywhere', async ({ browser }) => {
  await open(browser);
  await page.tap('#pt [data-pt=back]');
  await page.locator('#vw [data-phm]').tap();
  const d = await page.locator('#pop button', { hasText: 'Settings' }).locator('svg path').first().getAttribute('d');
  expect(d).toMatch(/^M2\.15 12\.8/);
  await open(browser, { viewport: { width: 1280, height: 800 }, locale: 'en-GB' });
  expect(await page.locator('#setB path').first().getAttribute('d')).toBe(d);
});
