// Swiping a note in the list on a phone: pin, archive or trash. And what being archived means.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

async function open(browser, o = { viewport: { width: 384, height: 720 }, hasTouch: true, isMobile: true }) {
  const page = await newWindow(browser, { locale: 'en-GB', ...o });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.evaluate(() => { for (const t of ['Bread', 'Garden', 'Trip']) __kerno.mkNote([t, `- [ ] Task of ${t} today`, `${t} question :: answer`]); __kerno.save(); });
  return page;
}
async function swiper(page) {
  const c = await page.context().newCDPSession(page), send = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] });
  return async (t, dx, dy = 0) => {
    const r = await page.locator('#lp .li[data-id]', { hasText: t }).first().boundingBox(), x = r.x + r.width * (dx < 0 ? .75 : .25), y = r.y + r.height / 2;
    await send('touchStart', x, y);
    for (let i = 1; i <= 8; i++) { await send('touchMove', x + dx * i / 8, y + dy * i / 8); await page.waitForTimeout(16); }
    await send('touchEnd');
    await page.waitForTimeout(400);
  };
}
const home = async (page) => { await page.tap('#pt [data-pt=back]'); await expect(page.locator('body')).toHaveAttribute('data-ph', 'home'); };
const get = (page, t) => page.evaluate((t) => { const S = __kerno.S(), n = Object.values(S.notes).find((n) => n.blocks[0].text === t); return n ? { pinned: !!n.pinned, arch: !!n.arch } : S.trash.some((x) => x.note.blocks[0].text === t) ? 'trash' : null; }, t);
const li = (page, t) => page.locator('#lp .li[data-id]', { hasText: t });

test('to the right it is pinned; to the left, two buttons that are touched', async ({ browser }) => {
  const page = await open(browser), swipe = await swiper(page);
  await home(page);
  await page.tap('#pb [data-pb=notes]');
  const order = await page.locator('#lp .li b').allTextContents();
  await swipe('Garden', 40); // too little: nothing
  expect(await get(page, 'Garden')).toEqual({ pinned: false, arch: false });
  await swipe('Garden', 130);
  expect(await get(page, 'Garden')).toEqual({ pinned: true, arch: false });
  expect(await page.locator('#lp .li b').allTextContents()).toEqual(order); // the list does not move
  await swipe('Garden', 130);
  expect(await get(page, 'Garden')).toEqual({ pinned: false, arch: false });
  await swipe('Garden', -300); // the whole way: it opens, and nothing is deleted
  await expect(page.locator('.swp')).toHaveCount(1);
  expect(await get(page, 'Garden')).toEqual({ pinned: false, arch: false });
  await li(page, 'Trip').tap(); // touching another one only closes it
  await page.waitForTimeout(400);
  await expect(page.locator('.swp')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'notes');
  await swipe('Garden', 4, -160); // up and down it is a scroll
  await expect(page.locator('.swp')).toHaveCount(0);
  await swipe('Garden', -160);
  await page.locator('[data-sw=bin]').tap();
  await expect(li(page, 'Garden')).toHaveCount(0);
  expect(await get(page, 'Garden')).toBe('trash');
  await page.locator('#toast button').tap();
  await expect(li(page, 'Garden')).toHaveCount(1);
  await expect(page.locator('body')).toHaveAttribute('data-ph', 'notes');
  expect(page.errors).toEqual([]);
});

test('archived: out of the lists, Home and Review, still found, and back whenever you want', async ({ browser }) => {
  const page = await open(browser), swipe = await swiper(page);
  await home(page);
  await expect(page.locator('#vw .vi', { hasText: 'Task of Trip' })).toHaveCount(1);
  await page.tap('#pb [data-pb=notes]');
  await swipe('Trip', -160);
  await page.locator('[data-sw=arch]').tap();
  await expect(li(page, 'Trip')).toHaveCount(0);
  expect(await get(page, 'Trip')).toEqual({ pinned: false, arch: true });
  await page.tap('#pb [data-pb=home]');
  await expect(page.locator('#vw .vi', { hasText: 'Task of Bread' })).toHaveCount(1);
  await expect(page.locator('#vw .vi', { hasText: 'Task of Trip' })).toHaveCount(0);
  await page.tap('#vw [data-phs]');
  await page.fill('#pq', 'trip');
  await expect(page.locator('#pal')).toContainText('Archived');
  await page.goBack();
  await page.tap('#pb [data-pb=notes]');
  await page.locator('.pch', { hasText: 'Archived' }).tap();
  await expect(li(page, 'Trip')).toHaveCount(1);
  await swipe('Trip', -160);
  await page.goBack(); // going back closes the buttons first
  await page.waitForTimeout(400);
  await expect(page.locator('.swp')).toHaveCount(0);
  await expect(page.locator('.pch[aria-selected=true]')).toHaveText('Archived');
  await swipe('Trip', 130);
  await expect(page.locator('.ph-none')).toContainText('No archived notes');
  expect(await get(page, 'Trip')).toEqual({ pinned: false, arch: false });
  expect(page.errors).toEqual([]);
});

test('on a computer, from its menu, with its own place in the sidebar', async ({ browser }) => {
  const page = await open(browser, { viewport: { width: 1280, height: 800 } });
  await page.keyboard.press('Control+Period');
  await expect(page.locator('#sb [data-nav=arch]')).toHaveCount(0);
  await page.evaluate(() => __kerno.list({ kind: 'all' }));
  await li(page, 'Trip').click({ button: 'right' });
  await page.locator('#pop button', { hasText: 'Archive' }).click();
  await expect(li(page, 'Trip')).toHaveCount(0);
  await page.click('#sb [data-nav=arch]');
  await expect(li(page, 'Trip')).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('the names of the picture menu fit with large letters', async ({ browser }) => {
  const page = await open(browser);
  await page.addStyleTag({ content: 'html{text-size-adjust:140%!important}' });
  await page.evaluate(() => { const S = __kerno.S(); S.assets.px = { d: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }; __kerno.openNote(__kerno.mkNote(['Pictures', '![](img:px)']).id); });
  await page.locator('#blocks img').tap();
  await page.waitForTimeout(300);
  await page.locator('#imt [data-im=menu]').tap();
  await page.waitForTimeout(300);
  const L = await page.locator('.im-ls.ps button').evaluateAll((B) => B.map((b) => { const q = b.getBoundingClientRect(), r = b.querySelector('span').getBoundingClientRect(); return [b.textContent, r.left >= q.left - 1 && r.right <= q.right + 1]; }));
  expect(L).toEqual([['Left', true], ['Centre', true], ['Right', true], ['Text on the right', true], ['Text on the left', true]]);
});
