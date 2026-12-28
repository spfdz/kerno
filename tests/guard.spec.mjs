// When the AI is too much for a phone: it is turned off, it is explained, and there is a way out.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

const UA = 'Mozilla/5.0 (Linux; Android 16; SM-S901B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36';
let page;
const M = { ligero: { id: 'ligero', name: 'Qwen3 1.7B', bytes: 1110000000, min_ram_gb: 4, recommended: true }, avanzado: { id: 'avanzado', name: 'Qwen3 4B Instruct', bytes: 2270000000, min_ram_gb: 8, recommended: false } };
const phone = ({ M, o }) => {
  window.__g = { log: [], have: ['avanzado'], health: {}, fell: null, ...o };
  const i = setInterval(() => {
    const C = window.__TAURI__?.core;
    if (!C || C.g) return;
    C.g = 1;
    clearInterval(i);
    const was = C.invoke;
    C.invoke = async (c, a) => {
      const G = window.__g;
      if (c === 'ai_status') return { ram_gb: 8, gpu: null, cores: 4, engine: true, running: null, downloading: null, models: Object.values(M).map((m) => ({ ...m, installed: G.have.includes(m.id) })) };
      if (c === 'ai_fell') { const f = G.fell; G.fell = null; return f; }
      if (c === 'phone' && a.what === 'health') return G.health;
      if (/^ai_(download|delete|unload|stop)$/.test(c)) G.log.push([c, a?.id || a?.req].filter((x) => x).join(' '));
      if (c === 'ai_delete') G.have = G.have.filter((x) => x !== a.id);
      if (c === 'ai_stop') window.__ai.ok('');
      if (c === 'ai_download') { if (G.full) { G.full = 0; throw 'nospace|1|0'; } await new Promise((r) => { G.arrive = r; }); G.have.push(a.id); return null; }
      return was(c, a);
    };
  }, 0);
};
async function open(browser, o = {}, look = {}) {
  page = await newWindow(browser, { viewport: { width: 384, height: 832 }, isMobile: true, hasTouch: true, userAgent: UA, locale: 'en-GB', ...look });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(phone, { M, o });
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await page.waitForFunction(() => window.__kerno?.S());
  await page.evaluate(() => { __kerno.S().settings.aiModel = __g.have[0]; __kerno.S().settings.tips = false; });
}
const log = () => page.evaluate(() => __g.log.splice(0));
const off = () => page.evaluate(() => JSON.parse(localStorage.getItem('kerno-ai-off')));
async function ask(q = 'Make a plan for three days') {
  await page.evaluate(() => { window.__ai = null; });
  await page.fill('.cx textarea', q);
  await page.locator('.cx-go, .cx [data-cx=send]').first().tap();
  await page.waitForFunction(() => window.__ai);
}
const toChat = async () => { await page.tap('#pt [data-pt=back]'); await page.locator('#pb [data-pb=chat]').tap(); await page.waitForTimeout(500); };
test.afterEach(async () => { expect(page.errors).toEqual([]); await closeWindows(); });

test('the Precise model does not fit: it is turned off and changed for the Fast one, which arrives before the other is deleted', async ({ browser }) => {
  await open(browser);
  await toChat();
  await ask();
  await page.evaluate(() => __ai.no('guard:memory'));
  await expect(page.locator('#mdl h2')).toHaveText('The Precise model needs a more powerful phone');
  await expect(page.locator('#mdl')).toContainText('does not freeze');
  expect(await off()).toMatchObject({ id: 'avanzado', why: 'memory' });
  expect(await log()).toContain('ai_unload');
  await page.locator('#mdl', { hasText: 'Fast' }).getByRole('button', { name: 'Switch to Fast' }).tap();
  await expect.poll(log).toEqual(['ai_download ligero']);
  expect(await page.evaluate(() => __g.have)).toEqual(['avanzado']); // still there until the other one is here
  await page.evaluate(() => __g.arrive());
  await expect.poll(() => page.evaluate(() => __g.have)).toEqual(['ligero']);
  await expect(page.locator('#toast')).toContainText('now uses the Fast model');
  expect(await off()).toBeNull();
  await ask('And now?');
  expect(await page.evaluate(() => __ai.model)).toBe('ligero');
  await page.evaluate(() => __ai.ok('Yes.'));
});

test('with no room for both, the Precise one goes first', async ({ browser }) => {
  await open(browser, { full: 1 });
  await toChat();
  await ask();
  await page.evaluate(() => __ai.no('guard:slow'));
  await expect(page.locator('#mdl')).toContainText('save your battery');
  await page.getByRole('button', { name: 'Switch to Fast' }).tap();
  await expect.poll(async () => page.evaluate(() => __g.log.filter((x) => /down|del/.test(x)))).toEqual(['ai_download ligero', 'ai_delete avanzado', 'ai_download ligero']);
  await page.evaluate(() => __g.arrive());
  await expect.poll(off).toBeNull();
});

test('not even the Fast one: it stays off, says so when it is asked for, and can be tried again from Settings', async ({ browser }) => {
  await open(browser, { have: ['ligero'] });
  await toChat();
  await ask();
  await page.evaluate(() => __ai.no('guard:crash'));
  await expect(page.locator('#mdl h2')).toHaveText('KernoAI needs a more powerful phone');
  await expect(page.locator('#mdl')).toContainText('free 1.1 GB');
  await page.getByRole('button', { name: 'Got it' }).tap();
  await expect(page.locator('#mdl')).toBeHidden();
  await page.fill('.cx textarea', 'Are you there?');
  await page.locator('.cx-go, .cx [data-cx=send]').first().tap();
  await expect(page.locator('#mdl h2')).toHaveText('KernoAI needs a more powerful phone');
  await page.getByRole('button', { name: 'Got it' }).tap();
  await expect(page.locator('.cx')).toContainText('KernoAI is off on this phone.');
  await page.evaluate(() => __kerno.settingsDialog('ia'));
  await expect(page.locator('#setb .gd-c')).toContainText('KernoAI is off');
  await page.locator('#setb [data-act=gdon]').tap();
  await expect(page.locator('#setb .gd-c')).toHaveCount(0);
  expect(await off()).toBeNull();
});

test('too hot is only a pause', async ({ browser }) => {
  await open(browser, { have: ['ligero'] });
  await toChat();
  await ask();
  await page.evaluate(() => __phone('heat', { s: 3 }));
  await expect(page.locator('#mdl h2')).toHaveText('Your phone is very hot');
  expect((await log()).filter((x) => /stop/.test(x)).length).toBe(1);
  expect(await off()).toBeNull();
  await page.getByRole('button', { name: 'Got it' }).tap();
  await expect(page.locator('.cx')).toContainText('stopped to protect your phone');
  await page.evaluate(() => __phone('heat', { s: 1 }));
  await ask('Again');
  await page.evaluate(() => __ai.ok('Here I am.'));
  await expect(page.locator('.cx')).toContainText('Here I am.');
});

test('Kerno closed by the phone in the middle of an answer: it is said when it opens again, unless one closed it', async ({ browser }) => {
  await open(browser, { fell: 'avanzado', health: { why: 10, front: true } }); // swiped away
  await page.waitForTimeout(1500);
  await expect(page.locator('#mdl')).toBeHidden();
  await open(browser, { fell: 'avanzado', health: { why: 3, front: false } }); // it was behind another app
  await page.waitForTimeout(1500);
  await expect(page.locator('#mdl')).toBeHidden();
  await open(browser, { fell: 'avanzado', health: { why: 3, front: true } });
  await expect(page.locator('#mdl h2')).toHaveText('The Precise model needs a more powerful phone');
  await page.getByRole('button', { name: 'Leave KernoAI off' }).tap();
  expect(await off()).toMatchObject({ id: 'avanzado' });
});
