// Automatic marking. Every check gives between 0 and 1 and has a weight;
// the mark is the weighted average, out of 10. No other AI takes part.
import { francAll } from 'franc-min';

const ISO = { es: 'spa', en: 'eng', fr: 'fra', de: 'deu', it: 'ita', pt: 'por' };
export const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`´]/g, "'").replace(/[ \t\u00a0\u202f]+/g, ' ');
const plain = (s) => String(s).replace(/^\s*(?:[-*>]|\d+\.)\s*(?:\[[ x]\]\s*|\[!\w+\]\s*)?/gm, '').replace(/[*_|#`]/g, ' ').replace(/::/g, ' ');

// chrF: how much two texts look alike, by groups of 1 to 6 letters
export function chrf(a, b, n = 6, beta = 2) {
  a = norm(a).replace(/\s+/g, ''); b = norm(b).replace(/\s+/g, '');
  let P = 0, R = 0, k = 0;
  for (let i = 1; i <= n; i++) {
    const g = (s) => { const m = new Map(); for (let j = 0; j + i <= s.length; j++) { const x = s.slice(j, j + i); m.set(x, (m.get(x) || 0) + 1); } return m; };
    const A = g(a), B = g(b);
    if (!A.size || !B.size) continue;
    let hit = 0, ta = 0, tb = 0;
    for (const [x, c] of A) { ta += c; hit += Math.min(c, B.get(x) || 0); }
    for (const c of B.values()) tb += c;
    P += hit / ta; R += hit / tb; k++;
  }
  if (!k || P + R === 0) return 0;
  P /= k; R /= k;
  return ((1 + beta * beta) * P * R) / (beta * beta * P + R || 1);
}
const scale = (x, lo, hi) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

// numbers written with digits, without caring about 3.200 / 3,200 / 3 200
const nums = (s) => [...String(s).replace(/(\d)[ \u00a0\u202f.,](?=\d{3}\b)/g, '$1').matchAll(/\d+(?:[.,:]\d+)?/g)].map((m) => m[0].replace(/[,:]/, '.'));
const WORDS = 'uno dos tres cuatro cinco seis siete ocho nueve diez once doce quince veinte cuarenta one two three four five six seven eight nine ten twelve fifteen twenty un deux trois quatre cinq sept huit neuf dix vingt ein zwei drei vier fünf sechs sieben acht neun zehn due tre quattro cinque sei sette otto nove dieci quindici um dois quatro doze'.split(' ');
const WN = { uno: 1, one: 1, un: 1, ein: 1, um: 1, dos: 2, two: 2, deux: 2, zwei: 2, due: 2, dois: 2, tres: 3, three: 3, trois: 3, drei: 3, tre: 3, cuatro: 4, four: 4, quatre: 4, vier: 4, quattro: 4, quatro: 4, cinco: 5, five: 5, cinq: 5, 'fünf': 5, cinque: 5, seis: 6, six: 6, sechs: 6, sei: 6, siete: 7, seven: 7, sept: 7, sieben: 7, sette: 7, ocho: 8, eight: 8, huit: 8, acht: 8, otto: 8, nueve: 9, nine: 9, neuf: 9, neun: 9, nove: 9, diez: 10, ten: 10, dix: 10, zehn: 10, dieci: 10, once: 11, doce: 12, twelve: 12, doze: 12, quince: 15, fifteen: 15, quindici: 15, veinte: 20, twenty: 20, vingt: 20, cuarenta: 40 };

const META = /^(?:\s*["'«“]?\s*)(?:(?:claro|por supuesto|aqui tienes|aqui esta|este es el|sure|certainly|of course|here is|here's|here are|voici|bien sur|hier ist|natürlich|naturlich|ecco|certo|aqui esta|claro que)\b)|```|<\/?think>|\bTEXT:|\bas an ai\b|como modelo de lenguaje/i;

export function mark(c, out) {
  const parts = [];
  const add = (name, weight, value, note = '') => parts.push({ name, weight, value: Math.max(0, Math.min(1, Number(value))), note });
  const o = String(out || '').trim();
  const lines = o.split('\n').map((x) => x.trim()).filter(Boolean);
  if (c.count && c.count[1] === 0) {
    add('no inventa nada', 10, !o);
    return done(parts);
  }
  if (!o) { add('responde', 10, 0, 'vacío'); return done(parts); }
  const n = norm(o);
  if (c.has?.length) {
    const miss = c.has.filter((h) => !new RegExp(norm(h), 'i').test(n));
    add('datos', 4, 1 - miss.length / c.has.length, miss.length ? 'falta: ' + miss.join(', ') : '');
  }
  if (c.not?.length) {
    const bad = c.not.filter((h) => new RegExp(h.startsWith('\\') ? h : norm(h), 'i').test(n));
    add('sin errores', 2, 1 - bad.length / c.not.length, bad.length ? 'sobra: ' + bad.join(', ') : '');
  }
  const want = c.out || c.lang, body = plain(o);
  if (body.replace(/[^\p{L}]/gu, '').length > 24 && c.act !== 'table') {
    // short texts are easy to mistake (Italian for French…): there, being close to the first is enough
    const all = francAll(body, { only: Object.values(ISO), minLength: 10 }), mine = all.find((x) => x[0] === ISO[want])?.[1] ?? 0;
    const ok = all[0][0] === 'und' || mine >= (body.length < 90 ? 0.75 : body.length < 200 ? 0.92 : 0.99);
    add('idioma', 3, ok, ok ? '' : 'parece ' + all[0][0]);
  }
  if (c.lines) { const re = new RegExp(c.lines); add('formato', 2, lines.filter((l) => re.test(l)).length / lines.length); }
  if (c.first) add('formato', 2, new RegExp(c.first).test(lines[0]));
  if (c.count) {
    const re = new RegExp(c.countRe || c.lines), k = lines.filter((l) => re.test(l)).length;
    add('cantidad', 1, k >= c.count[0] && k <= c.count[1] ? 1 : k ? 0.4 : 0, `${k} (esperado ${c.count.join('-')})`);
  }
  if (c.table) {
    const rows = lines.filter((l) => l.startsWith('|')), cols = rows[0] ? rows[0].split('|').length - 2 : 0;
    add('tabla', 3, cols >= c.table[0][0] && cols <= c.table[0][1] && rows.length - 2 === c.table[1] ? 1 : rows.length > 2 ? 0.4 : 0, `${cols} columnas, ${rows.length - 2} filas`);
  }
  if (c.ratio) { const r = o.length / c.text.length; add('longitud', 1.5, r >= c.ratio[0] && r <= c.ratio[1], r.toFixed(2)); }
  if (c.ref) {
    const s = chrf(o, c.ref);
    add(c.act === 'fix' ? 'corrección' : 'traducción', 3, c.act === 'fix' ? scale(s, 0.78, 0.95) : scale(s, 0.3, 0.55), 'parecido ' + s.toFixed(2));
  }
  if (c.figures) {
    const src = new Set([...nums(c.text), ...(norm(c.text).match(/\p{L}+/gu) || []).filter((w) => WORDS.includes(w)).map((w) => String(WN[w]))]);
    const extra = nums(o.replace(/^\s*\d+[.)]\s/gm, '')).filter((x) => !src.has(x) && ![...src].some((y) => y.split('.').includes(x) || x.split('.').every((p) => src.has(p))));
    add('sin cifras inventadas', 2, extra.length ? 0 : 1, extra.slice(0, 4).join(', '));
  }
  if (c.fresh) {
    const w = norm(c.text).split(/\W+/), grams = new Set(w.map((_, i) => w.slice(i, i + 6).join(' ')).slice(0, -5)), x = n.split(/\W+/);
    add('no repite', 2, !x.some((_, i) => i + 6 <= x.length && grams.has(x.slice(i, i + 6).join(' '))));
    if (c.act === 'continue') add('termina bien', 1, /[.!?…»”"]$/.test(o));
  }
  if (c.cites) add('cita la nota', 1, /\[\d+\]/.test(o));
  if (c.short) add('respuestas cortas', 1, lines.filter((l) => (l.split('::')[1] || '').length <= c.short).length / lines.length);
  if (c.act === 'improve') {
    const first = o.match(/\p{L}/u)?.[0] || '';
    add('mejor escrito', 3, chrf(o, c.text) < 0.985 && first === first.toUpperCase() && /[.!?…]$/.test(o));
  }
  add('sin rodeos', 1, !META.test(norm(o)));
  // what the function is for: without it, the rest does not matter
  const key = { improve: 'mejor escrito', shorter: 'longitud', longer: 'longitud', tone: 'sin errores', fix: 'sin errores', voice: 'sin errores', summary: 'cantidad', explain: 'no repite', continue: 'no repite', execsum: 'formato', table: 'tabla', ask: 'datos' }[c.act];
  const off = parts.some((p) => (p.name === key && p.value < 0.5) || ((p.name === 'idioma' || p.name === 'datos') && p.value < 0.5));
  return done(parts, off ? 4 : 10);
}
function done(parts, cap = 10) {
  const w = parts.reduce((a, p) => a + p.weight, 0);
  return { score: Math.min(cap, Math.round((parts.reduce((a, p) => a + p.weight * p.value, 0) / w) * 100) / 10), parts };
}
