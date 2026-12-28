// The first time: Kerno says that KernoAI and dictation do not come installed, and offers the ones that suit the device.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

const none = ({ gpu, pending }) => {
  // from a file, the test browser sometimes loses localStorage when the page is loaded again: here it never does
  const K = ['kerno-get', 'has'], kept = JSON.parse(window.name || 'null');
  if (kept) K.forEach((k) => { kept[k] ? localStorage.setItem(k, kept[k]) : localStorage.removeItem(k); });
  for (const f of ['setItem', 'removeItem']) { const was = Storage.prototype[f]; Storage.prototype[f] = function (...a) { was.apply(this, a); if (K.includes(a[0])) window.name = JSON.stringify(Object.fromEntries(K.map((k) => [k, localStorage.getItem(k)]))); }; }
  const I = window.__inst = { log: [], has: JSON.parse(localStorage.getItem('has') || '[]') };
  const M = { ligero: 1110000000, avanzado: 2270000000, 'voz-ligera': 190085487, voz: 574041195 }, phone = /Android/.test(navigator.userAgent), rec = [phone ? 'ligero' : 'avanzado', gpu ? 'voz' : 'voz-ligera'];
  const mk = (id) => ({ id, name: id, bytes: M[id], min_ram_gb: id === 'avanzado' ? 8 : 4, installed: I.has.includes(id), recommended: rec.includes(id) });
  {
    const C = window.__TAURI__.core;
    const was = C.invoke;
    C.invoke = async (c, a) => {
      if (c === 'ai_status') return { ram_gb: 8, gpu: null, cores: 8, models: ['ligero', 'avanzado'].map(mk), running: null, downloading: I.now || null, engine: true };
      if (c === 'voice_status') return { engine: true, model: ['voz', 'voz-ligera'].find((k) => I.has.includes(k)) || null, recommended: rec[1], models: ['voz', 'voz-ligera'].map(mk) };
      if (c === 'ai_pending') return pending || null;
      if (c === 'ai_download') { I.log.push(a.id); I.now = a.id; return new Promise((ok, no) => { I.end = (e) => { I.now = null; if (e) return no(e); I.has.push(a.id); localStorage.setItem('has', JSON.stringify(I.has)); ok(); }; }); }
      return was(c, a);
    };
  }
};
const PHONE = { viewport: { width: 384, height: 832 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 16; SM-S901B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36' };
async function open(browser, o = {}, look = {}) {
  const page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 1280, height: 800 }, ...look });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.addInitScript(none, o);
  await page.goto(DESK);
  await page.click('#onb [data-ob=next]');
  await expect(page.locator('.ob2')).toBeVisible();
  return page;
}
const log = (page) => page.evaluate(() => __inst.log);
test.afterEach(closeWindows);

test('it says that they are not installed, recommends one of each and installs them while you are already inside', async ({ browser }) => {
  const page = await open(browser);
  await expect(page.locator('#onb [data-ob=next]')).toHaveText('Continue');
  await page.click('#onb [data-ob=next]');
  const box = page.locator('.ob3');
  await expect(box).toContainText('They do not come with Kerno');
  await expect(box.locator('[data-obx=ai] [aria-checked=true]')).toContainText('PreciseRecommended');
  await expect(box.locator('[data-obx=voice] [aria-checked=true]')).toContainText('LightRecommended');
  await expect(page.locator('[data-ob=get]')).toHaveText('Install and enter · 2.5 GB');
  await page.click('[data-obm=ligero]');
  await expect(page.locator('[data-ob=get]')).toHaveText('Install and enter · 1.3 GB');
  await page.click('[data-ob=get]');
  await expect(page.locator('#onb')).toBeHidden();
  await expect.poll(() => log(page)).toEqual(['voz-ligera']); // the small one first
  await expect(page.locator('#dkpill')).toContainText('Dictation');
  await page.evaluate(() => __inst.end());
  await expect(page.locator('#toast')).toContainText('You can dictate now');
  await expect.poll(() => log(page)).toEqual(['voz-ligera', 'ligero']);
  await expect(page.locator('#dkpill')).toContainText('KernoAI');
  await page.evaluate(() => __inst.end());
  await expect(page.locator('#toast')).toContainText('KernoAI is ready');
  await expect(page.locator('#dkpill')).toBeHidden();
  expect(await page.evaluate(() => [__kerno.S().settings.aiModel, localStorage.getItem('kerno-get')])).toEqual(['ligero', null]);
  expect(page.errors).toEqual([]);
});

test('not now installs nothing, and each one can be left out', async ({ browser }) => {
  let page = await open(browser);
  await page.click('#onb [data-ob=next]');
  await page.locator('[data-obx=ai] .sw').click();
  await expect(page.locator('[data-obx=ai] .obx-m')).toBeHidden();
  await expect(page.locator('[data-ob=get]')).toHaveText('Install and enter · 190 MB');
  await page.locator('[data-obx=voice] .sw').click();
  await expect(page.locator('[data-ob=get]')).toHaveText('Enter Kerno');
  await page.click('[data-ob=back]');
  await expect(page.locator('.mds')).toBeVisible();
  await page.click('#onb [data-ob=next]');
  await page.click('[data-ob=later]');
  await expect(page.locator('#onb')).toBeHidden();
  await page.waitForTimeout(300);
  expect(await log(page)).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('closed halfway, it goes on the next time', async ({ browser }) => {
  const page = await open(browser, { gpu: true });
  await page.click('#onb [data-ob=next]');
  await page.locator('[data-obx=ai] .sw').click();
  await page.click('[data-ob=get]');
  await expect.poll(() => log(page)).toEqual(['voz']);
  await page.waitForTimeout(400);
  await page.reload();
  await expect.poll(() => log(page)).toEqual(['voz']);
  // without internet it says so, and it tries again another time
  await page.evaluate(() => __inst.end('no-net'));
  await page.waitForTimeout(300);
  await page.reload();
  await expect.poll(() => log(page)).toEqual(['voz']);
  await page.evaluate(() => __inst.end());
  await expect.poll(() => page.evaluate(() => localStorage.getItem('kerno-get'))).toBe(null);
  await page.reload();
  await page.waitForTimeout(700);
  expect(await log(page)).toEqual([]);
});

test('what was chosen in the installer is not asked for again, and Simple only offers what it uses', async ({ browser }) => {
  const page = await open(browser, { pending: 'avanzado' });
  await page.click('#onb [data-ob=next]');
  await expect(page.locator('.ob3 h2')).toHaveText('Shall we install dictation?');
  await expect(page.locator('[data-obx]')).toHaveCount(1);
});

for (const [name, z] of [['', 1], [' with large text', 1.3]]) test(`on a phone it all fits and speaks of the phone${name}`, async ({ browser }) => {
  const page = await open(browser, {}, { ...PHONE, locale: 'es-ES' });
  await page.tap('#onb [data-ob=next]');
  await expect(page.locator('[data-obx=ai] [aria-checked=true]')).toContainText('RápidoRecomendado');
  await expect(page.locator('.ob3')).toContainText('Descárgalos con wifi');
  await expect(page.locator('.ob3')).not.toContainText('ordenador');
  // the text size of Android: only the letters grow
  if (z > 1) await page.evaluate((z) => { const L = [...document.querySelectorAll('#onb *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]); L.forEach(([e, f]) => { e.style.fontSize = f * z + 'px'; }); }, z);
  await page.waitForTimeout(500); // it comes in from the side
  const g = await page.evaluate(() => { const o = document.querySelector('#onb'); o.scrollTop = 1e4; const b = document.querySelector('[data-ob=get]').getBoundingClientRect(), n = document.querySelector('.obx-n').getBoundingClientRect(); return { wide: o.scrollWidth - o.clientWidth, end: n.bottom, h: innerHeight, btn: b.height }; });
  expect(g.wide).toBeLessThanOrEqual(0);
  expect(g.end).toBeLessThanOrEqual(g.h);
  expect(g.btn).toBeGreaterThanOrEqual(44);
  expect(page.errors).toEqual([]);
});
