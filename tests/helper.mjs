// The desktop app inside the test browser, with a stand-in for the computer.
import { expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname, normalize } from 'node:path';

export const DESK = pathToFileURL(resolve('desktop-ui/index.html')).href;
export const engine = () => {
  const L = {}, kv = {};
  window.__emit = (e, p) => (L[e] || []).forEach((f) => f({ payload: p }));
  const H = {
    app_info: () => ({ version: 'test', mdRoot: null, dataDir: 'C:\\Kerno' }),
    ai_status: () => ({ ram_gb: 16, gpu: null, cores: 8, models: [{ id: 'avanzado', name: 'Qwen3 4B Instruct', bytes: 2270000000, min_ram_gb: 8, installed: true, recommended: true }], running: 'avanzado', downloading: null, engine: true }),
    // the name of a chat is asked for by itself: it is answered here, so that it does not mix with what each test is waiting for
    ai_chat: (a) => a.schema?.properties?.titulo ? (window.__names = (window.__names || 0) + 1, Promise.resolve(JSON.stringify({ titulo: window.__name || '' }))) : new Promise((ok, no) => { window.__ai = { ...a, ok, no, tok: (t) => window.__emit('ai-token', { req: a.req, t }) }; }),
    kv_load: ({ key }) => ({ value: kv[key] ?? null, from: null, when: null, damaged: null }),
    kv_set: ({ key, value }) => { kv[key] = value; },
    assets_load: () => ({ json: '{}', damaged: 0 }), backup_list: () => [], ai_pending: () => null,
    sync_status: () => ({ id: 'a', name: 'PC', enabled: false, peers: [] }), voice_status: () => ({ engine: true, model: window.__voice ? 'voz' : null, recommended: 'voz', models: [{ id: 'voz', name: 'Whisper large-v3 turbo', bytes: 574041195, installed: !!window.__voice, recommended: true }, { id: 'voz-ligera', name: 'Whisper small', bytes: 190085487, installed: false, recommended: false }] }),
    voice_pending: () => null,
    dictate_start: (a) => { window.__dict = a; },
    dictate_push: () => false,
    dictate_stop: () => { if (window.__dictFails) throw 'The voice engine is not answering'; return ''; },
  };
  window.__TAURI_INTERNALS__ = {};
  const W = window.__win = { full: false, max: false, did: [] }, did = (k, f) => async (v) => { W.did.push(k); f?.(v); };
  const WIN = { isFullscreen: async () => W.full, setFullscreen: did('full', v => { W.full = v; }), isMaximized: async () => W.max, toggleMaximize: did('max', () => { W.max = !W.max; }), minimize: did('min'), close: did('close'), startDragging: did('drag'), setDecorations: did('deco', v => { W.deco = v; }) };
  window.__TAURI__ = { core: { invoke: async (c, a) => (H[c] ? H[c](a || {}) : null) }, event: { listen: async (e, f) => { (L[e] ||= []).push(f); return () => {}; } }, window: { getCurrentWindow: () => WIN } };
};


const own = [];
/** A window of its own, with another language, size or theme. */
export async function newWindow(browser, options) {
  const context = await browser.newContext(options);
  own.push(context);
  return context.newPage();
}
/** For afterEach: windows that stay open slow down the tests that come later. */
export async function closeWindows() { while (own.length) await own.pop().close().catch(() => {}); }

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

/** A computer with the voice model and a microphone that hears somebody. */
export async function withVoice(page) {
  await page.addInitScript(() => { window.__voice = true; });
  await page.reload();
  await page.waitForFunction(() => window.__dic && window.__kerno?.S());
  await page.click('[data-ob=skip]');
  await expect(page.locator('textarea.ed')).toBeFocused();
  await page.evaluate(() => {
    __dic.mic = async (give) => { let k = 0; const iv = setInterval(() => give(new Int16Array(1600).buffer, 0.02 + 0.07 * Math.abs(Math.sin(++k * 1.7) * Math.cos(k / 3))), 100); return { stop: async () => { clearInterval(iv); return new Blob([new Uint8Array(3000)], { type: 'audio/webm' }); } }; };
    window.__say = (n, text, o = {}) => __emit('dictation', { id: __dict.id, n, text, lang: 'en', ...o });
  });
}

/* the built app over http: workers and wasm do not start from a file:// page */
export async function serve() {
  const root = resolve('desktop-ui'), type = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' };
  const srv = createServer((q, r) => { const f = normalize(resolve(root, '.' + decodeURIComponent(q.url.split('?')[0]))); try { if (!f.startsWith(root)) throw 0; const b = readFileSync(f); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${srv.address().port}/index.html`, close: () => srv.close() };
}
