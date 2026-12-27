/* ---------- abrir lo que exportan otras apps: .zip y .tar ----------
   Cada archivo de dentro queda como { path, size, t, blob() }: se lee solo cuando hace falta. */
const U8 = async b => new Uint8Array(await b.arrayBuffer());
const nameDec = (u, utf8) => { try { return new TextDecoder(utf8 ? 'utf-8' : 'utf-8', { fatal: !utf8 }).decode(u); } catch (e) { return new TextDecoder('windows-1252').decode(u); } };
const cleanPath = p => p.replace(/\\/g, '/').split('/').filter(x => x && x !== '.' && x !== '..').join('/');
async function brUnzip(file) {
  const tail = await U8(file.slice(Math.max(0, file.size - 66000))), T = new DataView(tail.buffer), base = file.size - tail.length;
  let e = tail.length - 22;
  while (e >= 0 && T.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw 'zip';
  let n = T.getUint16(e + 10, true), size = T.getUint32(e + 12, true), at = T.getUint32(e + 16, true);
  // los de más de 4 GB, o con muchísimos archivos, lo apuntan en otro sitio
  if ((at === 0xffffffff || n === 0xffff || size === 0xffffffff) && e >= 20 && T.getUint32(e - 20, true) === 0x07064b50) {
    const o = Number(T.getBigUint64(e - 12, true)), z = new DataView(await file.slice(o, o + 56).arrayBuffer());
    if (z.getUint32(0, true) === 0x06064b50) { n = Number(z.getBigUint64(32, true)); size = Number(z.getBigUint64(40, true)); at = Number(z.getBigUint64(48, true)); }
  }
  if (at + size > base + tail.length) throw 'zip';
  const cd = await U8(file.slice(at, at + size)), D = new DataView(cd.buffer), out = [];
  for (let p = 0, k = 0; k < n && p + 46 <= cd.length && D.getUint32(p, true) === 0x02014b50; k++) {
    const flag = D.getUint16(p + 8, true), how = D.getUint16(p + 10, true), dt = D.getUint16(p + 12, true), dd = D.getUint16(p + 14, true), nl = D.getUint16(p + 28, true), xl = D.getUint16(p + 30, true), cl = D.getUint16(p + 32, true);
    let pack = D.getUint32(p + 20, true), real = D.getUint32(p + 24, true), off = D.getUint32(p + 42, true);
    const raw = nameDec(cd.subarray(p + 46, p + 46 + nl), !!(flag & 0x800));
    for (let x = p + 46 + nl, end = x + xl; x + 4 <= end;) {
      const id = D.getUint16(x, true), l = D.getUint16(x + 2, true);
      if (id === 1) { let q = x + 4; const big = () => { const v = Number(D.getBigUint64(q, true)); q += 8; return v; }; if (real === 0xffffffff) real = big(); if (pack === 0xffffffff) pack = big(); if (off === 0xffffffff) off = big(); }
      x += 4 + l;
    }
    p += 46 + nl + xl + cl;
    const path = cleanPath(raw);
    if (!path || /[\\/]$/.test(raw) || /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)(\/|$)/.test(path)) continue;
    out.push({
      path, size: real, bad: !!(flag & 1) || (how !== 0 && how !== 8), t: +new Date(1980 + (dd >> 9), ((dd >> 5) & 15) - 1, dd & 31, dt >> 11, (dt >> 5) & 63, (dt & 31) * 2) || 0,
      blob: async () => {
        const h = new DataView(await file.slice(off, off + 30).arrayBuffer()), s = off + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = file.slice(s, s + pack);
        return how ? new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : b;
      },
    });
  }
  return out;
}
async function untar(file) {
  const out = [], txt = (u, a, l) => { const s = u.subarray(a, a + l), z = s.indexOf(0); return new TextDecoder().decode(z < 0 ? s : s.subarray(0, z)); };
  for (let p = 0, long = ''; p + 512 <= file.size;) {
    const h = await U8(file.slice(p, p + 512));
    if (!h[0]) break;
    const size = parseInt(txt(h, 124, 12).trim(), 8) || 0, kind = String.fromCharCode(h[156]), at = p + 512;
    if (kind === 'L') long = txt(await U8(file.slice(at, at + size)), 0, size);
    else if (kind === 'x') long = /\d+ path=(.*)\n/.exec(txt(await U8(file.slice(at, at + size)), 0, size))?.[1] || '';
    else {
      const pre = txt(h, 345, 155), path = cleanPath(long || (pre ? pre + '/' : '') + txt(h, 0, 100));
      long = '';
      if (kind === '0' || kind === '\0') out.push({ path, size, t: (parseInt(txt(h, 136, 12).trim(), 8) || 0) * 1000, blob: async () => file.slice(at, at + size) });
    }
    p = at + Math.ceil(size / 512) * 512;
  }
  if (!out.length) throw 'tar';
  return out;
}
/* Evernote nombra sus archivos con el MD5 de lo que llevan dentro */
function md5(u) {
  const S1 = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], n = u.length, W = new Uint32Array((((n + 8) >> 6) + 1) * 16);
  for (let i = 0; i < n; i++) W[i >> 2] |= u[i] << ((i & 3) * 8);
  W[n >> 2] |= 0x80 << ((n & 3) * 8);
  W[W.length - 2] = n * 8;
  W[W.length - 1] = Math.floor(n / 0x20000000);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let o = 0; o < W.length; o += 16) {
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      const r = i >> 4;
      let f = r === 0 ? (b & c) | (~b & d) : r === 1 ? (d & b) | (~d & c) : r === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const g = r === 0 ? i : r === 1 ? (5 * i + 1) & 15 : r === 2 ? (3 * i + 5) & 15 : (7 * i) & 15, s = S1[r * 4 + (i & 3)];
      f = (f + a + MD5K[i] + W[o + g]) | 0;
      a = d; d = c; c = b; b = (b + ((f << s) | (f >>> (32 - s)))) | 0;
    }
    a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
  }
  return [a0, b0, c0, d0].map(x => [0, 8, 16, 24].map(s => ((x >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
}
const MD5K = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) | 0);
