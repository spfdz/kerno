/* Kerno: lee el texto de una imagen, dentro de tu dispositivo.
   Dos pasos, los de PaddleOCR (PP-OCRv6, Apache 2.0) sobre ONNX Runtime (MIT): dónde hay texto y qué pone en cada línea.
   Trabaja aparte de la app, así que escribir no se nota mientras lee. Recibe { id, img } y contesta { id, L, w, h }, con L las
   líneas en orden de lectura: { t: texto, s: lo segura que está, b: [x, y, ancho, alto] } en tanto por mil de la imagen. */
'use strict';
importScripts('ort.js');
const OW = ort.env.wasm;
OW.wasmPaths = { mjs: new URL('ort-wasm.js', self.location.href).href, wasm: new URL('ort-wasm.wasm', self.location.href).href };
OW.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
let DET, REC, CH, ready;

/* los modelos vienen con los pesos en 8 bits, cuatro veces más pequeños: aquí vuelven a ser lo que eran */
function open(h, B, at) {
  const out = new Uint8Array(h.size), raw = B.subarray(at, at + h.raw);
  let p = 0, r = 0;
  const S = at + h.raw;
  let so = S, qo = S + h.t.reduce((a, t) => a + t[2] * 4, 0);
  for (const [o, n, c, ax] of h.t) {
    out.set(raw.subarray(r, r + o - p), p);
    r += o - p;
    const s = new Float32Array(B.slice(so, so + c * 4).buffer), q = new Int8Array(B.buffer, B.byteOffset + qo, n), f = new Float32Array(n), k = n / c;
    if (ax) for (let i = 0; i < n; i++) f[i] = q[i] * s[i % c]; else for (let j = 0, i = 0; j < c; j++) for (const e = i + k; i < e; i++) f[i] = q[i] * s[j];
    out.set(new Uint8Array(f.buffer), o);
    so += c * 4; qo += n; p = o + n * 4;
  }
  out.set(raw.subarray(r), p);
  return out;
}
async function load() {
  const B = new Uint8Array(await (await fetch('read.bin')).arrayBuffer()), n = new DataView(B.buffer).getUint32(8, true), H = JSON.parse(new TextDecoder().decode(B.subarray(12, 12 + n))), at = 12 + n, o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  const rec = open(H.rec, B, at + H.det.len);
  CH = new TextDecoder().decode(rec.subarray(H.rec.ch[0], H.rec.ch[0] + H.rec.ch[1])).split('\n');
  DET = await ort.InferenceSession.create(open(H.det, B, at), o);
  REC = await ort.InferenceSession.create(rec, o);
}

/* ---------- dibujar a su tamaño ---------- */
const sheet = (w, h) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g]; };
/* de píxeles a lo que espera la red: azul, verde y rojo entre -1 y 1. W, el ancho con relleno */
function tensor(g, w, h, W = w) {
  const d = g.getImageData(0, 0, w, h).data, f = new Float32Array(3 * h * W), n = h * W;
  for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4, j = y * W; x < w; x++, i += 4, j++) { f[j] = d[i + 2] / 127.5 - 1; f[j + n] = d[i + 1] / 127.5 - 1; f[j + 2 * n] = d[i] / 127.5 - 1; }
  return new ort.Tensor('float32', f, [1, 3, h, W]);
}

/* ---------- dónde hay texto ---------- */
async function find(img) {
  const { width: W, height: H } = img, a = Math.min(W, H), b = Math.max(W, H);
  // las letras se ven mejor con el lado corto en 736; lo muy largo no pasa de 1600
  let z = a < 736 ? 736 / a : 1;
  z = Math.min(z, 1600 / b, 3);
  if (z < 1 && a * z < 480) z = Math.min(1, 480 / a);
  const w = Math.max(32, Math.round((W * z) / 32) * 32), h = Math.max(32, Math.round((H * z) / 32) * 32), [, g] = sheet(w, h);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  const r = await DET.run({ [DET.inputNames[0]]: tensor(g, w, h) }), P = r[DET.outputNames[0]].data;
  return boxes(P, w, h).map(q => ({ ...q, x: (q.x * W) / w, y: (q.y * H) / h, w: q.w * (Math.hypot(Math.cos(q.a) * W / w, Math.sin(q.a) * H / h)), h: q.h * (Math.hypot(Math.sin(q.a) * W / w, Math.cos(q.a) * H / h)) }));
}
/* cada mancha del mapa es una línea: se busca el rectángulo, girado si hace falta, que mejor la rodea */
function boxes(P, w, h) {
  const n = w * h, M = new Uint8Array(n), out = [], Q = new Int32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (P[y * w + x] > 0.3) { const i = y * w + x; M[i] = 1; if (x + 1 < w) M[i + 1] = 1; if (y + 1 < h) { M[i + w] = 1; if (x + 1 < w) M[i + w + 1] = 1; } }
  for (let i = 0; i < n; i++) {
    if (M[i] !== 1) continue;
    let k = 0, e = 0;
    const lo = new Map();
    Q[e++] = i; M[i] = 2;
    while (k < e) {
      const p = Q[k++], x = p % w, y = (p / w) | 0, r = lo.get(y);
      if (!r) lo.set(y, [x, x]); else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; }
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (M[q] === 1) { M[q] = 2; Q[e++] = q; } }
    }
    if (e < 12) continue;
    const pts = [];
    for (const [y, [a, b]] of lo) pts.push([a, y], [b, y]);
    const R = around(hull(pts));
    if (Math.min(R.w, R.h) < 3) continue;
    // lo segura que está: la media dentro del rectángulo
    let s = 0, c = 0;
    const ca = Math.cos(R.a), sa = Math.sin(R.a);
    for (let t = 0; t < e; t++) { const x = Q[t] % w - R.x, y = ((Q[t] / w) | 0) - R.y; if (Math.abs(x * ca + y * sa) <= R.w / 2 && Math.abs(y * ca - x * sa) <= R.h / 2) { s += P[Q[t]]; c++; } }
    if (s / Math.max(c, R.w * R.h * 0.9) < 0.45) continue;
    const d = (R.w * R.h * 1.6) / (2 * (R.w + R.h));
    out.push({ ...R, w: R.w + 2 * d, h: R.h + 2 * d });
  }
  return out;
}
function hull(p) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const o = []; for (const q of L) { while (o.length > 1 && x(o.at(-2), o.at(-1), q) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  const h = [...half(p), ...half(p.slice().reverse())];
  return h.length ? h : p.slice(0, 1);
}
function around(H) {
  let best = null;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of H) { const u = x * c + y * s, v = y * c - x * s; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const w = x1 - x0, h = y1 - y0;
    if (!best || w * h < best.w * best.h) { const u = (x0 + x1) / 2, v = (y0 + y1) / 2; best = { x: u * c - v * s, y: u * s + v * c, w, h, a: t }; }
  }
  // el ángulo, siempre el que deja la línea lo más horizontal posible
  let { w, h, a } = best || { w: 0, h: 0, a: 0 };
  while (a > Math.PI / 4) { a -= Math.PI / 2; [w, h] = [h, w]; }
  while (a <= -Math.PI / 4) { a += Math.PI / 2; [w, h] = [h, w]; }
  return { ...best, w, h, a };
}

/* ---------- qué pone ---------- */
const DIG = /^[0-9]$/;
/* Entre dos cifras, el modelo se come a veces el espacio («612 345678»): se mira en la imagen. Es un espacio si el hueco es ancho
   para la altura de las cifras y para los demás huecos de esa línea. El 1 deja más aire a los lados. Devuelve qué letras lo llevan delante. */
function holes(g, w, C) {
  const d = g.getImageData(0, 0, w, 48).data, V = new Uint8Array(w * 48), H = new Array(256).fill(0), O = new Set(), G = [];
  for (let i = 0; i < V.length; i++) { V[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; H[V[i]]++; }
  const at = f => { let k = 0, n = f * V.length; while (k < 255 && (n -= H[k]) > 0) k++; return k; }, lo = at(0.03), hi = at(0.97), mid = at(0.5);
  if (hi - lo < 40) return O;
  // el fondo es lo que más hay; la tinta, lo que se aparta de él
  const dark = mid - lo > hi - mid, cut = dark ? mid - (mid - lo) * 0.4 : mid + (hi - mid) * 0.4, ink = i => (dark ? V[i] < cut : V[i] > cut);
  const col = x => { for (let y = 8; y < 40; y++) if (ink(y * w + x)) return true; return false; };
  const tall = [];
  C.forEach(([x, i], k) => {
    if (!DIG.test(x)) return;
    const X = i * 8 + 4;
    let a = 48, b = -1;
    for (let y = 2; y < 46; y++) for (let u = Math.max(0, X - 5); u < Math.min(w, X + 6); u++) if (ink(y * w + u)) { if (y < a) a = y; b = y; break; }
    if (b > a) tall.push(b - a + 1);
    if (!k || !DIG.test(C[k - 1][0])) return;
    let n = 0, best = 0;
    for (let u = Math.max(0, C[k - 1][1] * 8); u < Math.min(w, i * 8 + 8); u++) { n = col(u) ? 0 : n + 1; if (n > best) best = n; }
    G.push([k, best, x === '1' || C[k - 1][0] === '1']);
  });
  const m = L => L.sort((a, b) => a - b)[L.length >> 1], h = m(tall), q = m(G.map(x => x[1]));
  if (!h || G.length < 3) return O;
  for (const [k, n, one] of G) if (n >= h * (one ? 0.52 : 0.36) && n >= q * 1.8) O.add(k);
  return O;
}
async function read(img, q, turn) {
  let { w, h, a } = q;
  if (turn != null) { if (turn % 2) [w, h] = [h, w]; a += (turn * Math.PI) / 2; }
  else if (h > w * 1.5) { [w, h] = [h, w]; a -= Math.PI / 2; } // de lado
  const cw = Math.max(8, Math.min(2400, Math.round((48 * w) / h))), W = Math.max(320, cw), [, g] = sheet(cw, 48), z = 48 / h;
  g.setTransform(z, 0, 0, z, cw / 2, 24);
  g.rotate(-a);
  g.translate(-q.x, -q.y);
  g.drawImage(img, 0, 0);
  g.resetTransform();
  const r = await REC.run({ [REC.inputNames[0]]: tensor(g, cw, 48, W) }), T = r[REC.outputNames[0]], [, n, m] = T.dims, D = T.data;
  let s = 0, c = 0, last = 0;
  const C = [];
  for (let i = 0; i < n; i++) {
    let k = 0, v = -1;
    for (let j = 0, o = i * m; j < m; j++) if (D[o + j] > v) { v = D[o + j]; k = j; }
    if (k && k !== last) { C.push([k > CH.length ? ' ' : CH[k - 1], i]); s += v; c++; }
    last = k;
  }
  // un hueco de casi dos letras sin nada es un espacio que se le ha pasado
  const G = C.slice(1).map((x, i) => x[1] - C[i][1]).sort((x, y) => x - y), gap = Math.max(4, (G[G.length >> 1] || 0) * 2.1);
  const N = C.some(([x], k) => k && DIG.test(x) && DIG.test(C[k - 1][0])) ? holes(g, cw, C) : null;
  let t = '';
  C.forEach(([x, i], k) => { t += (N?.has(k) || (k > 3 && G.length > 5 && !/[ mw@…—]/i.test(x + C[k - 1][0]) && i - C[k - 1][1] >= gap) ? ' ' : '') + x; });
  return [t.trim(), c ? s / c : 0];
}

/* ---------- el orden de lectura ----------
   Lo que está a la misma altura es la misma línea (el producto y su precio), aunque la foto esté torcida; y dos columnas de
   texto se leen una detrás de otra. */
function rows(L) {
  if (!L.length) return [];
  const A = L.map(q => q.a).sort((a, b) => a - b)[L.length >> 1], c = Math.cos(A), s = Math.sin(A);
  for (const q of L) { q.u = q.x * c + q.y * s; q.v = q.y * c - q.x * s; }
  const cut = G => {
    // un hueco vertical que lo atraviesa todo, con texto largo a los dos lados
    const X = G.slice().sort((a, b) => a.u - a.w / 2 - (b.u - b.w / 2)), hh = G.map(q => q.h).sort((a, b) => a - b)[G.length >> 1];
    let e = -1e9;
    for (let i = 0; i < X.length; i++) {
      const l = X[i].u - X[i].w / 2;
      if (i > 2 && X.length - i > 2 && l - e > hh * 0.8) { const a = X.slice(0, i), b = X.slice(i), med = Q => Q.reduce((k, q) => k + q.t.length, 0) / Q.length; if (med(a) > 14 && med(b) > 14) return [...cut(a), ...cut(b)]; }
      e = Math.max(e, X[i].u + X[i].w / 2);
    }
    const O = [];
    for (const q of G.slice().sort((a, b) => a.v - b.v)) { const r = O.at(-1); if (r && Math.abs(q.v - r.v) < Math.min(q.h, r.h) * 0.5 && !r.L.some(o => Math.min(o.u + o.w / 2, q.u + q.w / 2) - Math.max(o.u - o.w / 2, q.u - q.w / 2) > Math.min(o.w, q.w) * 0.4)) { r.L.push(q); r.v = r.L.reduce((k, o) => k + o.v, 0) / r.L.length; } else O.push({ v: q.v, h: q.h, L: [q] }); }
    return O.map(r => r.L.sort((a, b) => a.u - b.u));
  };
  return cut(L);
}

/* ---------- una foto de lado o del revés ----------
   Si las líneas no salen derechas o no se entienden, se prueban unas pocas en cada sentido y se queda el que mejor se lee. */
const lines = async img => (await find(img)).filter(q => Math.min(q.w, q.h) > 5).slice(0, 400);
async function side(img, B) {
  const T = B.slice().sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h)).slice(0, 5);
  if (!T.length) return 0;
  const up = T.filter(q => q.h > q.w * 1.5).length > T.length / 2, V = [0, 0, 0, 0];
  const test = async k => { for (const q of T) V[k] += (await read(img, q, k))[1] / T.length; };
  for (const k of up ? [1, 3] : [0]) await test(k);
  if (!up && V[0] < 0.8 && T.length > 1) await test(2);
  const k = V.indexOf(Math.max(...V));
  return k && V[k] > 0.6 && V[k] > V[0] + 0.08 ? k : 0;
}
/* k cuartos de vuelta hacia la izquierda */
function turned(img, k) {
  const { width: w, height: h } = img, o = k % 2, [c, g] = sheet(o ? h : w, o ? w : h);
  g.translate(c.width / 2, c.height / 2);
  g.rotate((-k * Math.PI) / 2);
  g.drawImage(img, -w / 2, -h / 2);
  img.close?.();
  return c;
}
/* y las cajas, a su sitio en la foto como estaba */
const back = ([x, y, w, h], k) => (k === 1 ? [1000 - y - h, x, h, w] : k === 2 ? [1000 - x - w, 1000 - y - h, w, h] : k === 3 ? [y, 1000 - x - w, h, w] : [x, y, w, h]);

async function job({ id, img }) {
  await (ready ||= load().catch(x => { ready = null; throw x; }));
  let W = img.width, H = img.height, B = await lines(img), turn = await side(img, B);
  if (turn) { img = turned(img, turn); W = img.width; H = img.height; B = await lines(img); }
  const L = [];
  for (const q of B) { const [t, s] = await read(img, q), n = (t.match(/[\p{L}\p{N}]/gu) || []).length; if (n && s > (n < 3 ? 0.9 : n < 5 ? 0.75 : 0.55)) L.push({ ...q, t, s }); }
  img.close?.();
  const box = q => { const c = Math.abs(Math.cos(q.a)), s = Math.abs(Math.sin(q.a)), w = q.w * c + q.h * s, h = q.w * s + q.h * c, f = (v, k) => Math.round((v / k) * 1000); return back([f(q.x - w / 2, W), f(q.y - h / 2, H), f(w, W), f(h, H)], turn); };
  return { id, w: W, h: H, L: rows(L).map(R => ({ t: R.map(q => q.t).join('  '), s: Math.round(Math.min(...R.map(q => q.s)) * 100), b: R.map(box) })) };
}
let line = Promise.resolve();
self.onmessage = e => { line = line.then(() => job(e.data)).then(r => postMessage(r), x => postMessage({ id: e.data.id, err: String(x?.message || x) })); };
