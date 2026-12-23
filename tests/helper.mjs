// The desktop app inside the test browser, with a stand-in for the computer.
import { expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const DESK = pathToFileURL(resolve('desktop-ui/index.html')).href;
export const engine = () => {
  const L = {}, kv = {};
  window.__emit = (e, p) => (L[e] || []).forEach((f) => f({ payload: p }));
  const H = {
    app_info: () => ({ version: 'test', mdRoot: null, dataDir: 'C:\\Kerno' }),
    ai_status: () => ({ ram_gb: 16, gpu: null, cores: 8, models: [{ id: 'avanzado', name: 'Qwen3 4B Instruct', bytes: 2270000000, min_ram_gb: 8, installed: true, recommended: true }], running: 'avanzado', downloading: null, engine: true }),
    ai_chat: (a) => new Promise((ok, no) => { window.__ai = { ...a, ok, no, tok: (t) => window.__emit('ai-token', { req: a.req, t }) }; }),
    kv_load: ({ key }) => ({ value: kv[key] ?? null, from: null, when: null, damaged: null }),
    kv_set: ({ key, value }) => { kv[key] = value; },
    assets_load: () => ({ json: '{}', damaged: 0 }), backup_list: () => [], ai_pending: () => null,
    sync_status: () => ({ id: 'a', name: 'PC', enabled: false, peers: [] }), voice_status: () => ({ engine: true, model: false, bytes: 59700000 }),
  };
  window.__TAURI_INTERNALS__ = {};
  window.__TAURI__ = { core: { invoke: async (c, a) => (H[c] ? H[c](a || {}) : null) }, event: { listen: async (e, f) => { (L[e] ||= []).push(f); return () => {}; } }, window: { getCurrentWindow: () => ({ isFullscreen: async () => false, setFullscreen: async () => {} }) } };
};


export async function start(page) {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
}

/** Opens a new note with these lines and leaves it in reading mode. */
export async function note(page, lines, assets = {}) {
  await page.evaluate(([L, A]) => { const S = __kerno.S(); S.assets = { ...S.assets, ...A }; __kerno.openNote(__kerno.mkNote(L).id); __kerno.save(); }, [lines, assets]);
  await page.waitForTimeout(350);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(100);
}

export const lines = (page) => page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.text));

/** Where a word of line `i` starts (or ends) on the screen. */
export const spot = (page, i, word, end = false) => page.evaluate(([i, word, end]) => {
  const w = document.createTreeWalker(document.querySelectorAll('#blocks > .blk')[i], NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const k = w.currentNode.data.indexOf(word);
    if (k < 0) continue;
    const r = document.createRange();
    r.setStart(w.currentNode, k); r.setEnd(w.currentNode, k + word.length);
    const q = r.getBoundingClientRect();
    return [end ? q.right : q.left, (q.top + q.bottom) / 2];
  }
}, [i, word, end]);

export async function drag(page, from, to) {
  await page.mouse.move(...from); await page.mouse.down();
  await page.mouse.move(...to, { steps: 10 });
  await page.mouse.up(); await page.waitForTimeout(150);
}
