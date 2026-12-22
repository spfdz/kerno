// Runs the exam on Kerno itself: the real page, with its real prompts, checks
// and retries, talking to a real local model. Only the desktop shell is fake.
//
//   npm run build && npm install --no-save franc-min@6
//   node tests/ai-exam/run.mjs --engine PATH/llama-server --model PATH/model.gguf
//   node tests/ai-exam/run.mjs --server http://127.0.0.1:8080   (engine already running)
//   node tests/ai-exam/run.mjs --fake gold                      (tests the exam itself)
//
// Options: --only fix,translate · --lang es,de · --ui es|en · --name label · --out folder
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readFileSync, openSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { cpus } from 'node:os';
import { pathToFileURL } from 'node:url';
import { CASES, NOTES } from './cases.mjs';
import { mark } from './score.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const fake = arg('fake'), out = resolve(arg('out', 'exam-results')), ui = arg('ui', 'es');
const only = arg('only')?.split(','), langs = arg('lang')?.split(',');
const cases = CASES.filter((c) => (!only || only.includes(c.act)) && (!langs || langs.includes(c.out || c.lang)));
mkdirSync(out, { recursive: true });

/* ---------- the engine, started like Kerno does (src-tauri/src/ai.rs) ---------- */
let server = arg('server'), engine;
if (!fake && !server) {
  const bin = resolve(arg('engine')), model = resolve(arg('model')), port = 18600;
  const threads = String(Math.max(1, Math.min(8, Number(arg('threads', cpus().length)))));
  server = `http://127.0.0.1:${port}`;
  // like Kerno: conversation memory in 8 bits if the model allows it, without it otherwise
  const start = async (extra) => {
    const log = openSync(`${out}/engine.log`, 'w');
    engine = spawn(bin, ['-m', model, '--host', '127.0.0.1', '--port', String(port), '-c', '8192', '-t', threads, '-ngl', '0', '--no-webui', '--jinja', '--reasoning', 'off', '--parallel', '1', '--cache-reuse', '256', ...extra], { cwd: dirname(bin), stdio: ['ignore', log, log] });
    for (let i = 0; i < 300 && engine.exitCode == null; i++) {
      if (await fetch(server + '/health').then((r) => r.ok, () => false)) return true;
      await new Promise((r) => setTimeout(r, 1000));
    }
    engine.kill();
    return false;
  };
  if (!(await start(['-fa', 'on', '-ctk', 'q8_0', '-ctv', 'q8_0'])) && !(await start([]))) throw new Error('The engine did not start:\n' + readFileSync(`${out}/engine.log`, 'utf8').slice(-1500));
}

let now = null; // the case being asked
const stats = { calls: 0, tokens: 0, ms: 0 };
async function chat(a) {
  stats.calls++; if (now) now.calls++;
  if (fake) {
    if (a.schema?.properties?.palabras) return JSON.stringify({ palabras: ['coche', 'taller', 'vuelo', 'hotel', 'tomatoes', 'crêpes', 'Miete', 'Vidal'] });
    if (fake === 'gold') return now.c.gold ?? now.c.ref;
    return a.json ? '{}' : { echo: now.c.text || 'No sé.', chatty: `Sure! Here is the text you asked for:\n\n${'Lorem ipsum dolor sit amet 2047. '.repeat(3)}` }[fake] || '';
  }
  const body = { messages: a.messages, stream: false, max_tokens: Math.min(6000, Math.max(16, a.maxTokens)), temperature: a.temperature, top_p: 0.8, top_k: 20, seed: 7, chat_template_kwargs: { enable_thinking: !!a.think }, cache_prompt: true };
  if (a.json) body.response_format = a.schema ? { type: 'json_object', schema: a.schema } : { type: 'json_object' };
  const t = Date.now();
  const r = await fetch(server + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('La IA devolvió un error: ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  stats.ms += Date.now() - t; stats.tokens += j.usage?.completion_tokens || 0;
  return (j.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

/* ---------- the page ---------- */
const page0 = resolve('desktop-ui/index.html');
if (!existsSync(page0)) throw new Error('Build first: npm run build');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ locale: ui === 'es' ? 'es-ES' : 'en-US' });
page.setDefaultTimeout(20 * 60 * 1000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.exposeFunction('__chat', chat);
await page.addInitScript(() => {
  const kv = {}, status = { ram_gb: 16, gpu: null, cores: 4, models: [{ id: 'avanzado', name: 'x', bytes: 1, min_ram_gb: 8, installed: true, recommended: true }], running: 'avanzado', downloading: null, engine: true };
  const H = {
    app_info: () => ({ version: 'exam', mdRoot: null, dataDir: '/' }), ai_status: () => status, ai_chat: (a) => window.__chat(a),
    kv_load: ({ key }) => ({ value: kv[key] ?? null, from: null, when: null, damaged: null }), kv_set: ({ key, value }) => { kv[key] = value; }, assets_load: () => ({}), backup_list: () => [],
    sync_status: () => ({ id: 'x', name: 'x', enabled: false, peers: [] }), voice_status: () => ({ engine: false, model: false }), ai_pending: () => null,
  };
  window.__TAURI_INTERNALS__ = {};
  window.__TAURI__ = { core: { invoke: async (c, a) => (H[c] ? H[c](a || {}) : null) }, event: { listen: async () => () => {} }, window: { getCurrentWindow: () => ({ isFullscreen: async () => false, setFullscreen: async () => {} }) } };
});
await page.goto(pathToFileURL(page0).href);
await page.waitForFunction(() => window.__kerno && window.__kerno.S());
await page.evaluate(([notes, lang]) => {
  document.querySelector('[data-ob=skip]')?.click();
  const S = window.__kerno.S();
  S.settings.lang = lang;
  for (const id of Object.keys(S.notes)) delete S.notes[id];
  for (const [t, b] of notes) window.__kerno.mkNote([t, b]);
  window.__kerno.openNote(window.__kerno.mkNote(['']).id);
}, [NOTES, ui]);
await page.waitForTimeout(400);

/* ---------- the exam ---------- */
const results = [];
for (const [i, c] of cases.entries()) {
  now = { c, calls: 0 };
  const t = Date.now();
  let answer = '', error = '';
  try {
    if (c.act === 'ask') {
      await page.evaluate(() => window.__kerno.aiAsk());
      await page.fill('#dkq', c.q);
      await page.press('#dkq', 'Enter');
      await page.waitForFunction(() => { const o = document.querySelector('#dko'); return o && o.textContent && (document.querySelector('#dks')?.innerHTML || /No encontr|found nothing|Error/i.test(o.textContent)); });
      answer = await page.innerText('#dko');
      await page.evaluate(() => document.querySelector('#mdl [data-close]')?.click());
      await page.waitForTimeout(300);
    } else {
      answer = await page.evaluate(async ({ act, sub, text, q }) => {
        const K = window.__kai;
        const a = act === 'voice' ? K.voiceAct : act === 'free' ? K.promptAction(q, false) : K.actions.find((x) => x.id === act);
        K.noteText = text;
        return K.runAction(a, { sub }, text, null, { stop: false });
      }, c);
    }
  } catch (e) { error = String(e.message || e).split('\n')[0]; }
  const m = mark(c, error ? '' : answer);
  results.push({ id: c.id, act: c.act, lang: c.out || c.lang, score: m.score, parts: m.parts, calls: now.calls, seconds: (Date.now() - t) / 1000, answer, error, asked: c.q || c.text });
  const weak = m.parts.filter((p) => p.value < 1).map((p) => `${p.name}${p.note ? ' (' + p.note + ')' : ''}`).join('; ');
  console.log(`${String(i + 1).padStart(2)}/${cases.length}  ${m.score.toFixed(1).padStart(4)}  ${c.id.padEnd(20)} ${((Date.now() - t) / 1000).toFixed(0)}s ${error || weak}`);
}
await browser.close();
engine?.kill();

/* ---------- the report ---------- */
const avg = (r) => (r.length ? r.reduce((a, x) => a + x.score, 0) / r.length : NaN);
const table = (key, title) => {
  const ks = [...new Set(results.map((r) => r[key]))];
  return `| ${title} | Nota | Ejercicios | Por debajo de 9 |\n| --- | --- | --- | --- |\n` + ks.map((k) => { const r = results.filter((x) => x[key] === k); return `| ${k} | ${avg(r).toFixed(1)} | ${r.length} | ${r.filter((x) => x.score < 9).length} |`; }).join('\n');
};
const name = arg('name', fake ? 'fake-' + fake : 'model'), total = avg(results);
const md = [`# Examen de la IA de Kerno: ${name}`, '', `**Nota media: ${total.toFixed(1)}** · ${results.length} ejercicios · ${results.filter((r) => r.score < 9).length} por debajo de 9 · ${stats.calls} peticiones${stats.ms ? ` · ${(stats.tokens / (stats.ms / 1000)).toFixed(1)} palabras-token por segundo (con lectura)` : ''}`, '', table('act', 'Función'), '', table('lang', 'Idioma'), '', '## Lo que hay que mejorar', '',
  ...results.filter((r) => r.score < 9).sort((a, b) => a.score - b.score).flatMap((r) => [`### ${r.id}: ${r.score.toFixed(1)}`, '', r.error ? `Error: ${r.error}` : r.parts.filter((p) => p.value < 1).map((p) => `- ${p.name}: ${Math.round(p.value * 100)} %${p.note ? ` (${p.note})` : ''}`).join('\n'), '', '```text', `PEDIDO: ${r.asked.slice(0, 400)}`, '', `RESPUESTA: ${r.answer.slice(0, 900)}`, '```', ''])].join('\n');
writeFileSync(`${out}/${name}.md`, md);
writeFileSync(`${out}/${name}.json`, JSON.stringify({ name, date: new Date().toISOString(), total, stats, errors, results }, null, 1));
console.log(`\nNota media ${total.toFixed(2)} · informe en ${out}/${name}.md${errors.length ? `\nErrores de la página: ${errors.slice(0, 3).join(' | ')}` : ''}`);
if (arg('min') && total < Number(arg('min'))) process.exitCode = 1;
