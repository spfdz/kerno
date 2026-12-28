/* ---------- las cuentas y fórmulas que escribe KernoAI ----------
   Los modelos las escriben como en un artículo: $ x + 3 = 8 $, \( … \), \[ … \], \frac{8}{2}. Aquí se dejan como las escribe
   una persona (x + 3 = 8) y, si son de las que no caben en una línea, como las fórmulas de Kerno, que se dibujan. El dinero
   ($5, US$ 20, 30 $) y el código no se tocan. plain: lo sencillo, en texto normal. live: aún se está escribiendo. */
const MSUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ' }, MSUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
const MOP = /[=^\\_+*/<>×÷≤≥≈≠√·-]/, MATHY = s => MOP.test(s) || /^\s*[a-zA-Z]\s*$/.test(s) || /^\s*\d+([.,]\d+)?\s*%?\s*$/.test(s);
const mthName = k => TSYM[k] || (GREEK.includes(k) ? GCH[GREEK.indexOf(k)] : TFN.includes(k) ? k : null);
const mthArg = s => { s = s.trim(); return /^[\p{L}\p{N}.,√²³]*$/u.test(s) ? s : `(${s})`; };
/* una fórmula en texto normal, o null si así no se entiende */
function mthPlain(s) {
  let bad = false;
  const no = () => { bad = true; return ''; };
  s = s.replace(/\\(?:left|right|displaystyle|bigl?|bigr|Bigl?|Bigr)(?![a-zA-Z])/g, '').replace(/\\(?:[,;:! ]|q?quad(?![a-zA-Z]))|~/g, ' ').replace(/&/g, '');
  for (let i = 0; i < 4 && /\\[a-z]*\s*\{/.test(s); i++) {
    s = s.replace(/\\(?:boxed|text|textrm|textit|textbf|mathrm|mathbf|mathit|operatorname)\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (m, a, b) => (/^\s*[\p{L}\p{N}.,]{1,8}\s*$/u.test(a) && /^\s*[\p{L}\p{N}.,]{1,8}\s*$/u.test(b) ? `${a.trim()}/${b.trim()}` : no()))
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (m, a) => '√' + mthArg(a));
  }
  s = s.replace(/\^\s*(?:\{\s*)?\\(?:circ|degree)(?![a-zA-Z])\s*\}?/g, '°')
    .replace(/\^\s*(?:\{([^{}]*)\}|([\p{L}\p{N}]))/gu, (m, a, b) => { const t = (a ?? b).replace(/\s/g, ''); return t && [...t].every(c => MSUP[c]) ? [...t].map(c => MSUP[c]).join('') : no(); })
    .replace(/_\s*(?:\{([^{}]*)\}|([\p{L}\p{N}]))/gu, (m, a, b) => { const t = (a ?? b).trim(); return t && [...t].every(c => MSUB[c]) ? [...t].map(c => MSUB[c]).join('') : no(); })
    .replace(/\\([%$#&_])/g, '$1').replace(/\\[{}]/g, '').replace(/\\([a-zA-Z]+)/g, (m, k) => (mthName(k) && !TBIG[k] ? ` ${mthName(k)} ` : no()));
  if (bad || /[\\{}]/.test(s)) return null;
  return s.replace(/\*/g, '·').replace(/\s*([=≈≠≤≥<>⇒→])\s*/g, ' $1 ').replace(/([\p{L}\p{N})²³%°])\s*([+×÷⋅·])\s*(?=[\p{L}\p{N}(√-])/gu, '$1 $2 ').replace(/([\p{N})²³]|(?<!\p{L})\p{L})\s*-\s*(?=[\p{N}(√]|\p{L}(?!\p{L}))/gu, '$1 - ').replace(/⋅/g, '·').replace(/\s+/g, ' ').replace(/ ([,.;)°])/g, '$1').replace(/^- (?=\S)/, '-').trim();
}
function mthFix(t, plain = false, live = false) {
  t = String(t || '');
  if (!/[$\\]/.test(t)) return t;
  const D = '\u0001', one = c => { const p = plain ? mthPlain(c) : null; return p != null ? p.replace(/\$/g, D) : D + c.trim().replace(/\s*\n\s*/g, ' ').replace(/\$/g, '') + D; };
  const block = (all, c, at, src) => {
    const pre = src.slice(src.lastIndexOf('\n', at - 1) + 1, at), nl = src.indexOf('\n', at + all.length), post = src.slice(at + all.length, nl < 0 ? src.length : nl);
    if (!c.trim()) return '';
    const R = c.replace(/\\(?:begin|end)\s*\{[a-zA-Z]+\*?\}(?:\{[^{}]*\})?/g, '').split(/\\\\(?:\[[^\]]*\])?/).map(r => r.replace(/\s*\n\s*/g, ' ').trim()).filter(r => r.replace(/&/g, '').trim());
    if (pre.trim() || /[^\s.,;:]/.test(post)) return R.map(one).join(' ');
    return '\n' + R.map(r => { const p = plain ? mthPlain(r) : null; return p != null ? p.replace(/\$/g, D) : `${D + D}\n${r.replace(/&/g, '').replace(/\$/g, '')}\n${D + D}`; }).join('\n') + '\n';
  };
  return t.split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((s, i) => {
    if (i % 2 || !/[$\\]/.test(s)) return s;
    s = s.replace(/\\\$/g, D + 'S')
      .replace(/\\\[([\s\S]+?)\\\]/g, block).replace(/\$\$([\s\S]+?)\$\$/g, block).replace(/\\begin\{([a-zA-Z]+\*?)\}[\s\S]+?\\end\{\1\}/g, (m, k, at, src) => block(m, m, at, src))
      .replace(/\\\(([\s\S]+?)\\\)/g, (m, c) => one(c))
      .replace(/(^|[^\\$\p{L}\p{N}])\$([^$\n]+?)\$(?![\p{L}\p{N}$])/gu, (m, p, c, at, src) => (/^\s/.test(c) !== /\s$/.test(c) || !MATHY(c) || /\d\s*$/.test(src.slice(0, at) + p) ? m : p + one(c)));
    // lo que se queda abierto: porque aún se está escribiendo, o porque el modelo se ha olvidado de cerrarlo
    s = s.replace(/\$\$([^$]*)\$?$/, (m, c, at, src) => (c.trim() ? block(m, c, at, src) : '')).replace(/\\[[(]([^$]*)$/, (m, c) => (MATHY(c) || live ? (plain ? mthPlain(c) ?? '' : c) : m))
      .replace(/(^|[^\\$\p{L}\p{N}])\$([^$\n]*)$/u, (m, p, c, at, src) => (/\d\s*$/.test(src.slice(0, at) + p) || /^\s*\d[\d.,]*(?!\S)/.test(c) && !/[=^\\]/.test(c) || !(MATHY(c) || (live && !c.trim())) ? m : p + (mthPlain(c.replace(/\\[a-zA-Z]*$/, '')) ?? '')));
    // y las órdenes sueltas, sin nada que diga que son una fórmula
    const loose = x => x.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (m, a, b) => `${mthArg(a)}/${mthArg(b)}`).replace(/\\sqrt\s*\{([^{}]*)\}/g, (m, a) => '√' + mthArg(a)).replace(/\\(?:boxed|text|textbf|mathrm|mathbf)\s*\{([^{}]*)\}/g, '$1').replace(/(\d)\s?\\%/g, '$1%')
      .replace(/(^|[^\p{L}\p{N}:\\])\\([a-zA-Z]+)(?![a-zA-Z\\])/gu, (m, p, n) => (TSYM[n] ? p + TSYM[n] : m));
    return s.split(/(\u0001[^\u0001S][^\u0001]*\u0001|\u0001\u0001\n[^\u0001]*\n\u0001\u0001)/).map((x, k) => (k % 2 ? x : loose(x))).join('');
  }).join('').replace(/\u0001S/g, '$').replace(/\u0001/g, '$').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
}
/* en una sola línea, donde no se dibuja nada: la lista de chats */
const mthFlat = t => mthFix(t, true).replace(/\$\$?\n?([^$\n]*[\\^_][^$\n]*)\n?\$\$?/g, (m, c) => { for (let i = 0; i < 4; i++) c = c.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a, b) => `${mthArg(a)}/${mthArg(b)}`); return c.replace(/\^\{?(\d)\}?/g, (_, d) => MSUP[d]).replace(/\\([a-zA-Z]+)/g, (_, k) => mthName(k) || k).replace(/[{}\\]/g, ''); });
