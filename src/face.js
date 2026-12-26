/* ---------- la cara de Kerno, viva ----------
   El cuerpo es un líquido: una forma con peso que se aplasta, se estira, se parte y se vuelve a unir. En cada fotograma se
   calcula a qué distancia queda cada punto del borde (juntando con suavidad los cuerpos y las gotas) y se dibuja el contorno.
   Las medidas van en las unidades del icono (24 de lado), con el suelo en y = 0 y hacia arriba en positivo.
   Solo trabaja mientras algo se mueve: en reposo no gasta nada. */
const FACE = EXT.face = (() => {
  const { abs, min, max, sqrt, sin, cos, hypot, PI } = Math;
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
  const BLOB = AIC.agent.match(/ d="([^"]+)"/)[1];
  /* la misma cara, quieta y rellena, para acompañar cada respuesta */
  const svg = s => `<svg class="kf" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path class="kf-b" d="${BLOB}"/><path class="ey" d="M9 10.1v2.4m6-2.4v2.4"/></svg>`;

  /* ---------- la forma ---------- */
  const X0 = -15, Y0 = -7, N = 61, G = .5; // la distancia al borde del icono, calculada una vez en una cuadrícula
  let Z = null;
  function shape() {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), A = [], K = 90;
    p.setAttribute('d', BLOB);
    const len = p.getTotalLength();
    for (let i = 0; i < K; i++) { const q = p.getPointAtLength(len * i / K); A.push([q.x - 12.2, 20 - q.y]); }
    Z = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = X0 + i * G, y = Y0 + j * G;
      let m = 1e9, inside = false;
      for (let k = 0, n = K - 1; k < K; n = k++) {
        const a = A[k], b = A[n], dx = b[0] - a[0], dy = b[1] - a[1], u = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)), ex = x - a[0] - dx * u, ey = y - a[1] - dy * u;
        m = min(m, ex * ex + ey * ey);
        if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      }
      Z[j * N + i] = (inside ? -1 : 1) * sqrt(m) - .7; // .7: el grosor de la línea del icono
    }
  }
  function blob(x, y) {
    const u = (x - X0) / G, v = (y - Y0) / G, a = cl(u, 0, N - 1.01), b = cl(v, 0, N - 1.01), out = a !== u || b !== v ? hypot(u - a, v - b) * G : 0, i = a | 0, j = b | 0, k = j * N + i;
    return mix(mix(Z[k], Z[k + 1], a - i), mix(Z[k + N], Z[k + N + 1], a - i), b - j) + out;
  }
  const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }; // une dos bordes como dos gotas

  /* ---------- convertirse en lo que hace ----------
     Un solo lenguaje: siempre sale de la misma bola, con trazos redondos del mismo grosor, y vuelve a ella. */
  const C0 = 8.2, R0 = 8.6;
  const IO = x => (x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2), OUT = x => 1 - (1 - x) ** 4, IN = x => x * x * x, POP = x => 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2, SINE = x => .5 - .5 * cos(PI * x);
  /* claves en el tiempo: [segundo, valor, curva de llegada] */
  const key = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], (K[i][2] || IO)((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K.at(-1)[1]; };
  const cap = (X, Y, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, u = l < 1e-6 ? 0 : cl(((X - ax) * dx + (Y - ay) * dy) / l); return hypot(X - ax - dx * u, Y - ay - dy * u) - r; };
  /* len: cuánto dura; go(t, S): dónde está todo; far(x, y, S): la forma. t = 0 es la bola, y al final vuelve a serlo */
  const FORMS = {
    voice: { len: 2.8, bb: [-18, 18, 24, -6],
      go(t, S) {
        S.g = key(t, [[0, 0], [.5, 1, POP], [2.16, 1], [2.78, 0, SINE]]); S.y = key(t, [[0, C0], [.45, 9.5], [2.16, 9.5], [2.78, C0]]);
        const env = key(t, [[.3, 0], [.6, 1, SINE], [1.12, .9, SINE], [1.3, .12, SINE], [1.48, 1, SINE], [2, .8, SINE], [2.2, 0, SINE]]), W = [[7.1, .4], [9.3, 1.9], [8.1, 3.1], [10.2, 4.4], [7.7, 5.6]], P = [.5, .8, 1, .74, .46];
        S.h = W.map(([w, p], i) => 1.1 + 8.3 * env * P[i] * (.42 + .58 * Math.abs(sin(t * w + p))));
      },
      far(X, Y, S) { let d = 99; const g = S.g, r = mix(R0, 1.75, cl(g)), k = .01 + 3 * cl(g) * cl(1 - g); for (let i = 0; i < 5; i++) { const x = (i - 2) * 5.5 * g, h = S.h[i] * cl(g); d = i ? melt(d, cap(X, Y, x, S.y - h, x, S.y + h, r), k) : cap(X, Y, x, S.y - h, x, S.y + h, r); } return d; } },
    note: { len: 3.15, bb: [-18, 18, 22, -5],
      go(t, S) {
        const out = key(t, [[2.62, 0], [3.1, 1]]), IN0 = key(t, [[0, 0], [.42, 1]]);
        S.out = out; S.i = IN0;
        S.L = [key(t, [[.72, 0], [1.12, 22]]), key(t, [[1.22, 0], [1.6, 18]]), key(t, [[1.7, 0], [2.0, 12]])];
        S.on = [t > .7, t > 1.2, t > 1.68];
        const row = t < 1.17 ? 0 : t < 1.65 ? 1 : 2, jump = t < 1.17 ? 0 : t < 1.65 ? 1 : 2;
        S.cx = -11 + (row === 0 ? S.L[0] : row === 1 ? S.L[1] : S.L[2]) + (t > .72 ? 3.4 : 0) * key(t, [[.72, 0], [.84, 1]]);
        S.cy = 15.4 - 6.2 * jump;
        const wrap = (t > 1.11 && t < 1.2) || (t > 1.59 && t < 1.68), blink = (t > .44 && t < .56) || (t > 1.11 && t < 1.2) || (t > 1.59 && t < 1.68) || (t > 2.14 && t < 2.28) || (t > 2.42 && t < 2.56) ? 0 : 1;
        S.cr += (blink * (t < 2.6 ? 1 : 0) - S.cr) * (wrap ? .5 : .22);
      },
      far(X, Y, S) {
        if (S.i < 1) { const g = S.i; return cap(X, Y, mix(0, -11, g), mix(C0, 15.4, g) - 2.5 * g, mix(0, -11, g), mix(C0, 15.4, g) + 2.5 * g, mix(R0, 1.35, g)); }
        const o = S.out; let d = 99;
        for (let i = 0; i < 3; i++) if (S.on[i]) { const y = mix(15.4 - 6.2 * i, C0, o), r = mix(1.75 * cl(S.L[i] / 1.5), R0, o * o); d = min(d, cap(X, Y, mix(-11, 0, o), y, mix(-11 + S.L[i], 0, o), y, r)); }
        if (S.cr > .04 && !o) d = min(d, cap(X, Y, S.cx, S.cy - 2.5, S.cx, S.cy + 2.5, 1.35 * S.cr));
        return d;
      } },
    search: { len: 2.95, bb: [-24, 24, 24, -5],
      go(t, S) { S.g = key(t, [[0, 0], [.46, 1, POP], [2.42, 1], [2.9, 0]]); S.l = key(t, [[.2, 0], [.52, 1, OUT], [2.4, 1], [2.62, 0, IN]]); const u = key(t, [[.62, 0], [2.02, 1, SINE]]); S.x = 9.5 * sin(u * 2 * PI) - 1.6 * cl(S.g); S.y = key(t, [[0, C0], [.46, 10.8], [2.42, 10.8], [2.9, C0]]) + 1.7 * sin(u * 4 * PI); S.s = 1 + key(t, [[2.02, 0], [2.2, .12, SINE], [2.4, 0, SINE]]); },
      far(X, Y, S) { const x = (X - S.x) / S.s, y = (Y - S.y) / S.s, g = S.g, R = mix(4.3, 6.4, g), h = mix(4.3, 1.75, g), d = abs(hypot(x, y) - R) - h; if (S.l < .02) return d * S.s; const a = (R + 1.3) * .7071, b = a + 4.9 * S.l; return min(d, cap(x, y, a, -a, b, -b, 1.85 * cl(S.l * 3))) * S.s; } },
    dots: { len: 2.75, bb: [-19, 19, 22, -5],
      go(t, S) { S.g = key(t, [[0, 0], [.5, 1, POP], [2.22, 1], [2.7, 0]]); S.y = [0, 1, 2].map(i => { const u = (t - .5 - i * .13) / .82, w = u > 0 && u < 2 ? u % 1 : 0; return C0 + 5.2 * (w < .5 ? Math.sin(w * 2 * PI) : 0) ; }); },
      far(X, Y, S) { const g = S.g, r = mix(R0, 3.15, cl(g)), k = .01 + 9 * cl(g) * cl(1.12 - g); let d = 99; for (let i = 0; i < 3; i++) { const c = hypot(X - (i - 1) * 9.2 * g, Y - S.y[i]) - r; d = i ? melt(d, c, k) : c; } return d; } },
  };

  /* ---------- los ojos ---------- */
  // tres puntos de una curva: abiertos, cerrados, contentos, apretados, sorprendidos
  const EYE = { open: [0, 1.2, 0, 0, 0, -1.2], shut: [0, .1, 0, 0, 0, -.1], glad: [-1.4, -.7, 0, 1.6, 1.4, -.7], tight: [-1.4, .4, 0, -1.3, 1.4, .4], wide: [0, 1.7, 0, 0, 0, -1.7] };
  const FAM = { open: 1, wide: 1, shut: 1, glad: 2, tight: 3 };

  /* ---------- un cuerpo ----------
     Cada medida persigue la suya con un muelle: s tamaño, q alto (conserva el volumen), n inclinación, m derretido, o redondez. */
  class Body {
    constructor(o) {
      Object.assign(this, {
        x: 0, y: 0, vx: 0, vy: 0, g: 0, floor: 1, re: .25, sx: 1, sy: 1, st: 0, tx: null, ty: null, kx: 120, cx: 16,
        s: 1, vs: 0, ts: 1, ks: 220, cs: 20, q: 0, vq: 0, tq: 0, kq: 260, cq: 13, n: 0, vn: 0, tn: 0, kn: 150, cn: 10,
        m: 0, vm: 0, tm: 0, km: 60, cm: 13, o: 0, to: 0, ro: 12, sh: null, bb: null, eyes: null,
        lx: 0, ly: 0, tlx: 0, tly: 0, e: 1, te: 1, eye: 'open', was: 'open', ex: EYE.open.slice(), blink: 0, hit: null, keep: 0,
      }, o);
    }
    /* otra forma en lugar de la suya: sh, a qué distancia queda su borde; bb, lo que ocupa */
    shape(sh, bb) { this.sh = sh; this.bb = bb; }
    pull(p, h) { this['v' + p] += ((this['t' + p] - this[p]) * this['k' + p] - this['v' + p] * this['c' + p]) * h; this[p] += this['v' + p] * h; }
    step(h) {
      const was = this.vx;
      this.pull('s', h); this.pull('q', h); this.pull('m', h);
      this.q = cl(this.q, -.62, 1.6);
      if (this.tx != null) this.vx += ((this.tx - this.x) * this.kx - this.vx * this.cx) * h;
      if (this.ty != null) this.vy += ((this.ty - this.y) * this.kx - this.vy * this.cx) * h;
      this.vy -= this.g * h;
      this.x += this.vx * h; this.y += this.vy * h;
      this.vn -= (this.vx - was) * .5; // lo de arriba se queda atrás al arrancar y al frenar
      this.pull('n', h);
      if (this.floor && this.g && this.y < 0) {
        const v = -this.vy;
        this.y = 0;
        if (v > 4) { this.vq -= min(v, 120) * .12; this.hit?.(v); }
        this.vy = v > 26 ? v * this.re : 0;
        if (!this.vy && !this.keep) this.g = 0;
      }
      this.st += ((this.g ? min(.3, abs(this.vy) * .0032) : 0) - this.st) * min(1, h * 20); // se alarga con la velocidad
      if (this.eye !== this.was) { if (FAM[this.eye] !== FAM[this.was]) this.blink = max(this.blink, .075); this.was = this.eye; }
      const f = min(1, h * 16), z = min(1, h * 40), E = EYE[this.blink > 0 ? 'shut' : this.eye];
      this.lx += (this.tlx - this.lx) * f; this.ly += (this.tly - this.ly) * f;
      this.e += (this.te - this.e) * f; this.o += (this.to - this.o) * min(1, h * this.ro);
      if (this.blink > 0) this.blink -= h;
      for (let i = 0; i < 6; i++) this.ex[i] += (E[i] - this.ex[i]) * z;
    }
    ready() {
      this.sy = max(.2, 1 + this.q + this.st);
      this.sx = 1 / Math.pow(this.sy, .75);
    }
    /* a qué distancia está un punto del borde */
    far(x, y, t) {
      x -= this.x; y -= this.y;
      const s = this.s;
      if (s < .03) return 99;
      const v = y / (17 * s * this.sy);
      x -= this.n * s * v * abs(v);
      const X = x / (s * this.sx), Y = y / (s * this.sy);
      if (this.sh) return this.sh(X, Y, t) * s * min(1, this.sx, this.sy);
      let d = blob(X, Y);
      if (this.o > .01) d = mix(d, hypot(X, Y - 8.2) - 8.6, this.o); // más redondo, al tirar de él
      if (this.m > .002) { // se derrite: una cúpula que baja y se ensancha hasta ser un charco, con la superficie que se mueve un poco
        const m = cl(this.m, 0, 1.08), a = mix(9.4, 13, m), top = mix(16.6, 3.6, m) + m * (sin(X * .5 + t * 4.6) + sin(X * .27 - t * 3.1)) * .22, k0 = hypot(X / a, Y / top), k1 = hypot(X / a / a, Y / top / top), w = cl(m / .3);
        d = mix(d, -melt(k0 < .02 ? top : -(k0 * (k0 - 1) / k1), .7 + Y, 2.8), w * w * (3 - 2 * w));
      }
      return d * s * min(1, this.sx, this.sy);
    }
    /* dónde cae un punto de la cara con el cuerpo como está ahora */
    at(X, Y) {
      const s = this.s;
      let x = X * s * this.sx, y = mix(Y, 1.35 + (Y - 8.7) * .2, cl(this.m)) * s * this.sy;
      const v = y / (17 * s * this.sy || 1);
      x += this.n * s * v * abs(v);
      return [x + this.x, y + this.y];
    }
  }

  /* ---------- una gota ----------
     Crece al salir y mengua al volver, así que nunca aparece ni desaparece de golpe. Se alarga hacia donde va. */
  class Drop {
    constructor(o) { Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 0, tr: 1, kr: 16, tx: null, ty: null, kx: 60, cx: 12, air: 0, sx: 0, sy: 0 }, o); }
    step(h) {
      if (this.tx != null) { this.vx += ((this.tx - this.x) * this.kx - this.vx * this.cx) * h; this.vy += ((this.ty - this.y) * this.kx - this.vy * this.cx) * h; }
      this.vy -= this.g * h;
      if (this.air) { const z = 1 - min(1, this.air * h); this.vx *= z; this.vy *= z; } // el aire la frena
      this.x += this.vx * h; this.y += this.vy * h;
      this.r += (this.tr - this.r) * min(1, h * this.kr);
      const z = min(1, h * 13), v = hypot(this.vx, this.vy) || 1, e = min(.4, v * .006);
      this.sx += (this.vx / v * e - this.sx) * z; this.sy += (this.vy / v * e - this.sy) * z;
    }
    far(x, y) {
      let X = x - this.x, Y = y - this.y;
      const e = hypot(this.sx, this.sy);
      if (e > .01) { const a = this.sx / e, b = this.sy / e, l = (X * a + Y * b) / (1 + e), w = (-X * b + Y * a) * (1 + e * .7); X = l * a - w * b; Y = l * b + w * a; }
      return hypot(X, Y) - this.r;
    }
  }

  /* ---------- lo que hace al tocarla ----------
     f: la cara, b: su cuerpo, at(segundo, qué). f.top: la altura libre por encima. */
  const jump = (b, v, g = 190) => { b.vy = v; b.g = g; b.vq += v * .03; };
  const ACTS = {
    /* mientras piensa: una lámpara de lava, con burbujas que suben, se juntan y vuelven a él */
    lava(f, b, at) {
      const top = min(34, f.top) - 8, D = [[-4.4, 3.2, 0, 1], [4.2, 4, 1.05, .8], [0, 2.7, 2, 1.15]].map(([x, r, late, v]) => Object.assign(new Drop({ x, y: 5, tx: x, ty: 5, tr: 0, kr: 6, kx: 60, cx: 15 }), { size: r, late, v, x0: x }));
      let u = 0, end = 0;
      b.eye = 'open'; b.km = 26; b.cm = 9; b.tm = .6; f.tk = 7;
      f.D.push(...D);
      f.each = h => {
        u += h;
        if (!end && !f.busy()) end = 1; // ya hay respuesta: se recogen y se levanta
        let hi = null;
        for (const d of D) {
          if (end) { if (!d.out) { d.tx = b.x; d.ty = 5; d.kx = 90; if (hypot(d.x - b.x, d.y - 5) < 5) f.gone(d, 9); } continue; }
          const p = (u - .3 - d.late) * d.v / 2.2, q = p < 0 ? 0 : p % 1.12, k = q < 1 ? q : 0, e = .5 - .5 * cos(k * 2 * Math.PI);
          d.tr = k > .02 && k < .93 ? d.size : 0;
          d.ty = 5 + (top - 5) * Math.pow(e, .8); d.tx = d.x0 + sin(p * 5 + d.x0) * 2.2;
          if (d.r > 1 && (!hi || d.y > hi.y)) hi = d;
        }
        b.tly = hi ? cl((hi.y - 9) * .1, 0, 1.5) : 0; b.tlx = hi ? cl(hi.x * .28, -1.4, 1.4) : 0;
        if (end && D.every(d => d.out)) { f.each = null; b.tm = 0; b.km = 90; b.cm = 14; b.tlx = b.tly = 0; f.tk = 4; at(f.t + .3, () => {}); }
      };
    },
    /* se derrite en un charco, mira a los lados y revive */
    melt(f, b, at) {
      b.kq = 170;
      at(0, () => { b.eye = 'tight'; b.tq = -.1; b.tly = -.6; });
      at(.3, () => { b.km = 9; b.cm = 5.4; b.tm = 1; b.tq = -.16; });
      at(1.25, () => { b.eye = 'open'; b.tly = 0; b.tq = 0; });
      at(1.6, () => { b.tlx = -4.5; });
      at(2.05, () => { b.blink = .09; });
      at(2.25, () => { b.tlx = 4.5; });
      at(2.75, () => { b.blink = .09; });
      at(2.9, () => { b.tlx = 0; });
      at(3.1, () => { b.eye = 'shut'; b.tq = -.25; });
      at(3.28, () => { b.eye = 'wide'; b.km = 170; b.cm = 17; b.tm = 0; b.tq = 0; b.kq = 230; b.cq = 10; b.vq = 8; });
      at(3.8, () => { b.eye = 'glad'; });
      at(4.4, () => { b.eye = 'open'; });
    },
    /* salta y, al caer, salpica una corona de gotas que vuelven solas a él */
    splash(f, b, at) {
      const v = min(84, sqrt(340 * max(6, f.top - 20))), lift = min(1, sqrt(max(8, f.top - 11) / 19));
      at(0, () => { b.tq = -.3; b.eye = 'shut'; });
      at(.3, () => { b.tq = 0; jump(b, v, 170); b.vq = 2.5; b.eye = 'wide'; b.keep = 1; });
      b.hit = () => {
        const t = f.t, D = [[-27, 43, 2.3], [-14, 57, 2.7], [1, 65, 2.1], [15, 56, 2.6], [28, 42, 2.4]].map(([x, y, r], i) => new Drop({ x: (i - 2) * 3.4, y: 5, tr: r, kr: 24, vx: x, vy: y * lift, g: 125 }));
        b.hit = null; b.re = 0; b.keep = 0; b.eye = 'shut';
        b.tm = .62; b.km = 210; b.cm = 25; b.ts = .86; b.ks = 150; b.cs = 22;
        f.tk = 5.5;
        f.D.push(...D);
        at(t + .2, () => { b.eye = 'wide'; b.tly = 1.5; });
        // suben, se quedan un momento en el aire y vuelven de una en una; con cada una, el cuerpo crece y se levanta un poco
        at(t + .36, () => D.forEach(d => { d.g = 14; d.air = 6; }));
        D.forEach((d, i) => at(t + .62 + [0, .26, .52, .39, .13][i], () => { d.back = 1; d.g = 0; d.air = 0; d.kx = 46; d.cx = 7; }));
        at(t + .7, () => { b.tlx = -1.2; });
        at(t + .95, () => { b.tlx = 1.2; });
        at(t + 1.2, () => { b.tlx = 0; });
        f.each = () => {
          for (const d of D) {
            if (d.back !== 1) continue;
            d.tx = b.x; d.ty = 6 * b.s * b.sy;
            if (hypot(d.x - b.x, (d.y - d.ty) * 1.2) < 7) { d.back = 2; f.gone(d, 13); b.ts += .028; b.tm = max(0, b.tm - .124); b.vq += .9; }
          }
          if (D.every(d => d.back === 2)) { f.each = null; b.tly = 0; b.tm = 0; b.ts = 1; b.vq += 2; const n = f.t; at(n + .12, () => { b.eye = 'glad'; }); at(n + .95, () => { b.eye = 'open'; }); }
        };
      };
    },
    /* cada mitad se lleva un ojo, dan dos vueltas y se juntan */
    orbit(f, b, at) {
      const S = { q: 0, a: 0, y: C0 }, E = [{ x: 0, y: 0 }, { x: 0, y: 0 }], r = R0 * .7071;
      at(0, () => { b.tq = -.13; b.to = 1; });
      at(.24, () => {
        b.tq = 0; b.o = 1; b.eyes = E;
        b.shape((X, Y) => { const d = 8.9 * S.q, x = cos(S.a) * d, y = sin(S.a) * d, R = mix(R0, r, S.q); return melt(hypot(X + x, Y - S.y + y) - R, hypot(X - x, Y - S.y - y) - R, .01 + 6 * cl(S.q) * (1.25 - cl(S.q))); }, [-19, 19, 28, -8]);
      });
      f.each = () => {
        const t = f.t - .24; if (t < 0 || !b.sh) return;
        S.q = key(t, [[0, 0], [.5, 1, IO], [1.42, 1], [1.95, 0, IO]]); S.a = key(t, [[.08, 0], [1.9, 4 * PI, x => (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)]]); S.y = C0 + 3.2 * S.q;
        for (const s of [0, 1]) { const k = s ? 1 : -1, d = k * (8.9 * S.q + 3 * (1 - S.q)); E[s].x = cos(S.a) * d - .2 * (1 - S.q); E[s].y = S.y + .5 + sin(S.a) * d; E[s].w = 1; }
      };
      at(2.22, () => { f.each = null; b.eyes = null; b.sh = null; b.to = 0; b.vq -= 1.6; });
      at(2.55, () => { b.blink = .09; });
      at(2.9, () => {});
    },
    /* gira sobre sí mismo: lo de delante pasa por detrás */
    turn(f, b, at) {
      const S = { a: 0 }, E = [{ x: 0, y: 0, w: 1 }, { x: 0, y: 0, w: 1 }];
      const go = (t, from, to, d) => { at(t, () => { b.tq = -.2; }); at(t + .2, () => { b.tq = 0; jump(b, 37, 150); S.t0 = f.t; S.from = from; S.to = to; S.d = d; }); };
      b.eyes = E;
      b.shape((X, Y) => { const k = .5 - .5 * cos(S.a); return mix(blob(X, Y), blob(-X, Y), k); }, [-12, 12, 20, -2]);
      go(.02, 0, 2 * PI, .62); go(1.12, 2 * PI, 0, .62);
      f.each = () => {
        if (S.t0 != null) S.a = key(f.t - S.t0, [[0, S.from], [S.d, S.to, x => (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)]]);
        for (const s of [0, 1]) { const an = S.a + (s ? .36 : -.36), c = cos(an); E[s].x = sin(an) * 8.4 - .2; E[s].y = 8.7; E[s].w = cl((c - .05) * 2.4); }
      };
      at(2.15, () => { f.each = null; b.eyes = null; b.sh = null; });
      at(2.35, () => { b.blink = .09; });
      at(2.6, () => {});
    },
  };
  /* ---------- Kerno en bloques ----------
     Nueve por ocho casillas, un solo color y cinco posturas que ocupan lo mismo: si se aplasta, se ensancha. Se cuenta en
     imágenes, a 24 por segundo, y cada postura se aguanta lo que hace falta para que se lea. */
  const CELL = 2.05, FPS = 24;
  const POSE = {
    idle: '..####...|.#######.|#########|#########|#########|#########|#########|.#######.',
    low: '...#####...|.#########.|###########|###########|###########|.#########.',
    flat: '....#####....|.###########.|#############|#############|.###########.',
    tall: '..###..|.#####.|#######|#######|#######|#######|#######|#######|#######|.#####.',
    sag: '...####....|.########..|###########|###########|###########|###########|.#########.',
  };
  for (const k in POSE) POSE[k] = POSE[k].split('|');
  const EYES = { idle: 3, low: 2, flat: 2, tall: 4, sag: 3 };
  /* una imagen: postura, casilla, ojos (o abiertos, - cerrados, O sorprendidos) y hacia dónde mira. lean y row mueven filas enteras */
  const body = (L, { p = 'idle', x = 0, y = 0, e = 'o', l = 0, lean = 0, row = null }) => {
    const R = POSE[p], h = R.length, w = R[0].length, a = EYES[p], k = p === 'tall' ? 0 : l, hole = (i, j) => { const s = i < 0 ? -1 : 1, d = s * (i - k); return e === 'o' ? d === 2 && (j === a || j === a + 1) : e === 'O' ? d === 2 && j >= a - 1 && j <= a + 1 : d === 2 && j === a + 1; };
    R.forEach((r, j) => { const up = h - 1 - j, at = j >= a - 1 && j <= a + 1 ? h - 1 - a : up, d = Math.round(lean * at / (h - 1)) + (row ? row(at) : 0); [...r].forEach((c, i) => { const q = i - (w - 1) / 2; if (c === '#' && !hole(q, j)) L.push([q + x + d, y + up]); }); });
  };
  /* de una lista de momentos, el que toca; lo que no se dice sigue como estaba */
  const roll = K => { let was = {}; return K.map(([n, o]) => [n, (was = { ...was, ...o })]); };
  const now = (K, n) => K.findLast(k => n >= k[0])[1];
  /* un salto contado: despega, se queda un instante arriba y cae */
  const leap = (n, { x0 = 0, x1 = 0, h = [2, 4, 5, 6, 6, 6, 5, 4, 2], l = 0 } = {}) => [[n, { p: 'low', e: 'o', l, y: 0 }], [n + 2, { p: 'flat', e: '-' }], ...h.map((y, i) => [n + 5 + i, { p: i < 2 || i > h.length - 3 ? 'tall' : 'idle', y, x: x0 + Math.round((x1 - x0) * (i + 1) / h.length), e: 'o' }]), [n + 5 + h.length, { p: 'flat', y: 0, x: x1, e: '-' }], [n + 8 + h.length, { p: 'low' }], [n + 10 + h.length, { p: 'tall', e: 'o' }], [n + 12 + h.length, { p: 'idle' }]];
  const START = [[0, { p: 'low', x: 0, y: 0, e: '-', l: 0, lean: 0 }], [2, { p: 'tall', e: 'o' }], [4, { p: 'idle' }]], wink = n => [[n, { e: '-' }], [n + 3, { e: 'o' }]];

  const PEEK = roll([...START, ...wink(13), [22, { l: -1 }], [30, { l: 1 }], [38, { l: 0 }],
    [44, { p: 'low' }], [46, { p: 'flat', e: '-' }], [49, { p: 'idle', e: 'o', y: -2 }], [50, { y: -4 }], [51, { y: -6 }], [52, { y: -9 }],
    [64, { x: -8, y: -6, l: 0 }], [65, { y: -4 }], [66, { y: -2 }], [74, { l: 1 }], [84, { e: '-' }], [87, { e: 'o' }], [92, { y: -5 }], [93, { y: -9 }],
    [102, { x: 8, y: -6, l: 0 }], [103, { y: -4 }], [104, { y: -2 }], [110, { l: -1 }], [122, { y: -5 }], [123, { y: -9 }],
    [134, { x: 0, y: -5, l: 0, p: 'tall', e: 'O' }], [135, { y: 0 }], [136, { y: 3 }], [137, { y: 5, p: 'idle' }], [138, { y: 6 }], [142, { y: 5, e: 'o' }], [143, { y: 4, p: 'tall' }], [144, { y: 2 }],
    [145, { y: 0, p: 'flat', e: '-' }], [148, { p: 'low' }], [150, { p: 'tall', e: 'o' }], [152, { p: 'idle' }], ...wink(162), [172, { p: 'low', e: '-' }]]);
  const WORDS = '####.######.###.#####.##'; // el renglón que va dejando
  const A0 = -13;
  const LINE = roll([...START, ...leap(10, { x1: A0, h: [2, 4, 5, 5, 4, 2], l: -1 }), [34, { l: 1 }]]), T1 = 40, T2 = T1 + WORDS.length * 2, BACK = T2 + 22, T3 = BACK + 5 + Math.ceil(WORDS.length / 3);

  const GRID = {
    peek: { len: 174, side: 27, top: 29, draw: (n, L) => { const s = now(PEEK, n), B = []; body(B, s); for (const c of B) if (c[1] >= 0) L.push(c); } },
    line: { len: T3 + 44, side: 43, top: 27, draw(n, L) {
      const m = WORDS.length;
      if (n < T1) return body(L, now(LINE, n));
      // escribe: un paso cada dos imágenes, y el texto sale por detrás
      const k = n < T2 ? (n - T1) / 2 | 0 : n < BACK + 5 ? m : Math.max(0, m - (n - BACK - 5) * 3), x = A0 + k;
      for (let i = 0; i < k; i++) if (WORDS[i] === '#') L.push([A0 + i, 0]);
      const me = [], put = o => { body(me, o); };
      if (n < T2) put({ p: k % 4 < 2 ? 'idle' : 'sag', x: x + 5, l: 1, lean: k % 4 < 2 ? 1 : 0, e: 'o' });
      else if (n < T2 + 4) put({ p: 'low', x: x + 5, l: 0, e: '-' });
      else if (n < BACK) put({ p: 'idle', x: x + 5, l: n < T2 + 9 ? 0 : -1, e: n > T2 + 14 && n < T2 + 17 ? '-' : 'o' });
      else if (n < BACK + 5) put({ p: n < BACK + 2 ? 'low' : 'flat', x: x + 5, l: -1, e: 'o' });
      else if (n < T3) put({ p: 'low', x: x + 5, l: -1, lean: -1, e: 'o' });
      else { const q = roll([[0, { p: 'tall', x: A0 + 5, y: 0, e: '-', l: 0, lean: 0 }], [3, { p: 'low' }], [6, { p: 'idle', e: 'o', l: 1 }], ...leap(10, { x0: A0 + 5, x1: 0, h: [2, 4, 5, 5, 4, 2], l: 1 }), [32, { l: 0 }], [42, { p: 'low', e: '-' }]]); put(now(q, n - T3)); }
      // él va por delante: tapa el renglón
      const seen = new Set(me.map(c => c[0] + ',' + c[1])), ys = {}; for (const [i, j] of me) if (j === 0) { ys.a = Math.min(ys.a ?? 99, i); ys.b = Math.max(ys.b ?? -99, i); }
      for (let q = L.length - 1; q >= 0; q--) if (seen.has(L[q][0] + ',' + L[q][1]) || (ys.a != null && L[q][0] >= ys.a - 1 && L[q][0] <= ys.b + 1)) L.splice(q, 1);
      L.push(...me);
    } },
  };
  // se agacha y sigue en bloques; al acabar, se levanta otra vez como es
  for (const [n, G] of Object.entries(GRID)) ACTS[n] = (f, b, at) => {
    at(0, () => { b.tq = -.3; b.kq = 700; b.cq = 40; b.eye = 'shut'; });
    at(.13, () => { f.grid = G; f.t0 = f.t; });
    at(.13 + G.len / FPS, () => f.up());
    at(.73 + G.len / FPS, () => {});
  };
  // las que cambian de forma: cierra los ojos, se hace una bola, se convierte y vuelve
  for (const [n, F] of Object.entries(FORMS)) ACTS[n] = (f, b, at) => {
    const S = { cr: 1 };
    b.ro = 20;
    at(0, () => { b.eye = 'shut'; b.to = 1; b.tq = -.1; });
    at(.1, () => { b.te = 0; });
    at(.26, () => { b.tq = 0; b.e = 0; b.o = 1; F.go(0, S); b.shape((X, Y) => F.far(X, Y, S), F.bb); const t = f.t; f.each = () => F.go(min(F.len, f.t - t), S); });
    at(.26 + F.len, () => { f.each = null; b.sh = null; b.ro = 11; b.to = 0; b.te = 1; b.vq -= 1.3; });
    at(.42 + F.len, () => { b.eye = 'open'; });
    at(.7 + F.len, () => {});
  };
  const ORDER = ['peek', 'melt', 'line', 'splash'];
  let turn = 0, tint = 0; // tint: cambia con el tema, para volver a mirar el color

  /* ---------- la cara: el dibujo y el reloj ---------- */
  class Face {
    /* cv: el lienzo; u: píxeles por unidad; base: lo que queda por debajo del suelo */
    constructor(cv, u, base) {
      if (!Z) shape();
      Object.assign(this, { cv, u, base, look: [0, 0], clock: Math.random() * 9, cost: 2, busy: () => false });
      this.size();
      this.rest();
    }
    size() {
      const w = this.cv.clientWidth, h = this.cv.clientHeight, r = min(3, devicePixelRatio || 1);
      if (!w || (w === this.w && h === this.h && r === this.dpr)) return;
      Object.assign(this, { w, h, dpr: r, top: (h - this.base) / this.u, side: w / 2 / this.u });
      this.cv.width = Math.round(w * r); this.cv.height = Math.round(h * r);
    }
    rest() { Object.assign(this, { B: [new Body()], D: [], k: 4, tk: 4, t: 0, end: 0, ev: [], act: null, each: null, rope: null, grid: null }); }
    /* un cuerpo o una gota que ya está dentro: mengua y se va */
    gone(o, k = 14) { o.out = 1; o.kr = k; o.tr = 0; if (o instanceof Body) { o.ts = 0; o.ks = 200; o.cs = 28; } }
    play(name) {
      if (this.act || this.rope) return; // la que está en marcha acaba, a su velocidad
      const b = this.B[0], keep = { q: b.q, vq: b.vq, n: b.n, vn: b.vn, lx: b.lx, ly: b.ly, ex: b.ex };
      this.rest();
      Object.assign(this.B[0], keep);
      this.act = name;
      ACTS[name](this, this.B[0], (t, fn) => { this.ev.push([t, fn]); this.ev.sort((x, y) => x[0] - y[0]); this.end = max(this.end, t); });
      this.wake();
    }
    /* el siguiente toque: cada vez una distinta */
    next() {
      if (this.act || this.rope) return;
      this.size();
      const fits = n => !GRID[n] || (this.side >= GRID[n].side && this.top >= GRID[n].top);
      let n; do n = ORDER[turn++ % ORDER.length]; while (!fits(n));
      this.play(n);
    }
    /* de los bloques a su cuerpo de siempre, desde agachado */
    up() { this.grid = null; Object.assign(this.B[0], { q: -.24, vq: 0, tq: 0, kq: 230, cq: 12, eye: 'open', was: 'open', ex: EYE.shut.slice() }); }

    /* ---------- tirar de ella ----------
       El dedo se lleva una punta, unida al cuerpo por un hilo que se afina; cuanto más lejos, más cuesta. */
    grab(x, y) {
      const b = this.B[0];
      if (this.act) return; // primero acaba lo que hacía; si el dedo sigue ahí, se va con él
      if (!this.rope) { this.D = [this.rope = new Drop({ x: b.x, y: 8, r: 3.2, tr: 3, kx: 520, cx: 38 })]; this.tk = 5; }
      const X = x, Y = y - 8, l = hypot(X, Y) || 1, m = l < 22 ? l : 22 + 20 * (1 - Math.exp(-(l - 22) / 20)), d = this.rope;
      d.tx = X / l * m; d.ty = max(2, 8 + Y / l * m); d.kx = 520; d.cx = 38; d.back = 0; d.tr = 3;
      const px = d.tx, py = d.ty - 8;
      b.tx = px * .1; b.kx = 120; b.cx = 16;
      b.tn = cl(px * .34, -11, 11); b.tq = cl(py * .012, -.14, .28); b.ts = cl(1 - m * .004, .84, 1);
      b.tlx = cl(px * .12, -2, 2); b.tly = cl(py * .12, -1.6, 2);
      b.to = cl(m / 30, 0, .6);
      b.eye = m > 14 ? 'wide' : 'open';
      this.wake();
    }
    drop() {
      const b = this.B[0], d = this.rope;
      if (!d || d.back) return;
      d.back = 1; d.tx = 0; d.ty = 8; d.kx = 420; d.cx = 30;
      b.tn = b.tq = b.tlx = b.tly = b.tx = b.to = 0; b.ts = 1; b.kn = 210; b.cn = 9; b.kq = 230; b.cq = 9;
      b.vn -= cl(d.x, -30, 30) * 4; b.vq -= hypot(d.x, d.y - 8) * .07;
      b.eye = 'tight';
      this.eyes = [[.28, 'glad'], [1.05, 'open']];
      this.since = 0;
    }
    /* apretar con el dedo la hunde un poco */
    press(on) { if (this.act || this.rope || RM()) return; this.B[0].tq = on ? -.1 : 0; this.wake(); }

    /* ---------- el paso del tiempo ---------- */
    step(dt) {
      dt = min(dt, .05);
      const n = max(1, Math.ceil(dt * 240)), h = dt / n;
      for (let i = 0; i < n; i++) this.tick(h);
    }
    tick(h) {
      this.clock += h; this.t += h;
      while (this.ev.length && this.ev[0][0] <= this.t) this.ev.shift()[1]();
      this.k += (this.tk - this.k) * min(1, h * 9);
      const b = this.B[0];
      if (!this.act && !this.rope) [b.tlx, b.tly] = this.look;
      for (const x of this.B) x.step(h);
      for (const d of this.D) d.step(h);
      this.each?.(h);
      if (this.B.length > 1) this.B = this.B.filter(x => !x.out || x.s > .04);
      if (this.D.length) this.D = this.D.filter(d => !d.out || d.r > .06);
      const d = this.rope;
      if (d?.back) {
        this.since += h;
        while (this.eyes.length && this.eyes[0][0] <= this.since) b.eye = this.eyes.shift()[1];
        if (d.back === 1 && hypot(d.x - b.x, d.y - 8) < 2.4) { d.back = 2; this.gone(d, 18); }
        if (!this.eyes.length && !this.D.length) { this.rope = null; this.tk = 4; Object.assign(b, { tx: null, kn: 150, cn: 10, kq: 260, cq: 13 }); }
      }
      if (this.act && !this.ev.length && this.t > this.end + .1 && !this.grid && this.B.length === 1 && !this.D.length && !b.out && !b.hit && this.calm(.05)) { this.act = null; this.each = null; this.tk = 4; b.eye = 'open'; }
    }
    calm(e = .004) { const b = this.B[0]; return abs(b.q - b.tq) + abs(b.vq) * .1 + abs(b.n - b.tn) * .1 + abs(b.vn) * .01 + abs(b.s - b.ts) + abs(b.x) * .1 + abs(b.vx) * .01 + abs(b.y) * .1 + abs(b.m) + abs(b.o) < e * 10; }
    still() { const b = this.B[0], E = EYE[b.eye]; return !this.act && !this.rope && this.calm() && b.blink <= 0 && abs(b.lx - b.tlx) + abs(b.ly - b.tly) < .02 && b.ex.every((x, i) => abs(x - E[i]) < .03); }
    /* trabaja mientras algo se mueva; en reposo, un parpadeo de vez en cuando */
    wake() {
      if (this.on) return;
      this.on = 1;
      clearTimeout(this.nap);
      let last = 0;
      const go = now => {
        if (!this.cv.isConnected) { this.on = 0; return this.off?.(); }
        this.step(last ? (now - last) / 1000 : 1 / 60);
        last = now;
        this.draw();
        if (this.still()) { this.on = 0; this.sleep(); this.off?.(); } else requestAnimationFrame(go);
      };
      requestAnimationFrame(go);
    }
    sleep() { clearTimeout(this.nap); if (this.once) return; this.nap = setTimeout(() => { if (!this.cv.isConnected) return; if (document.hidden || this.on) return this.sleep(); this.B[0].blink = .09; this.wake(); }, 2200 + Math.random() * 3600); }

    /* ---------- el dibujo ---------- */
    draw() {
      this.size();
      const { cv, w, h, u, dpr, D } = this;
      if (!w) return;
      if (this.tint !== tint) { this.tint = tint; this.ink = getComputedStyle(cv).color; }
      if (this.grid) return this.cells();
      const t0 = performance.now(), c = cv.getContext('2d'), X = x => w / 2 + x * u, Y = y => h - this.base - y * u, B = this.B.filter(b => b.s > .03);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      B.forEach(b => b.ready());
      // la zona en la que hay algo
      let L = 1e9, R = -1e9, T = -1e9, O = 1e9;
      const box = (x, y, p) => { L = min(L, x - p); R = max(R, x + p); T = max(T, y + p); O = min(O, y - p); };
      for (const b of B) { box(b.x, b.y + 8 * b.s * b.sy, b.s * 11 * max(1, b.sx * (1 + .35 * cl(b.m))) + abs(b.n) + 2); T = max(T, b.y + 18 * b.s * b.sy + 3); O = min(O, b.y - 3); if (b.sh) { const q = b.s * max(b.sx, b.sy); L = min(L, b.x + b.bb[0] * q); R = max(R, b.x + b.bb[1] * q); T = max(T, b.y + b.bb[2] * q); O = min(O, b.y + b.bb[3] * q); } }
      for (const d of D) box(d.x, d.y, d.r * 1.6 + 2);
      const mx = this.side + 3;
      L = max(L, -mx); R = min(R, mx); T = min(T, this.top + 4); O = max(O, -this.base / u - 4);
      if (R <= L || T <= O) return;
      const s = max(.42, sqrt((R - L) * (T - O) / 7000)) * (this.cost > 7 ? 1.4 : 1); // en un móvil modesto, con menos detalle
      L = Math.floor(L / s) * s; O = Math.floor(O / s) * s;
      const nx = Math.ceil((R - L) / s) + 1, ny = Math.ceil((T - O) / s) + 1;
      if (!this.V || this.V.length < nx * ny) this.V = new Float32Array(nx * ny + 600);
      const V = this.V, k = this.k, t = this.clock, rp = this.rope && !this.rope.out ? this.rope : null, hx = B[0]?.x || 0, dx = rp ? rp.x - hx : 0, dy = rp ? rp.y - 8 : 0, l2 = dx * dx + dy * dy, thin = cl(3 - sqrt(l2) * .05, .8, 3);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = L + i * s, y = O + j * s;
        let d = 99;
        for (const b of B) d = melt(d, b.far(x, y, t), k);
        for (const p of D) d = melt(d, p.far(x, y), min(k, .6 + p.r * 2.4));
        if (l2 > .5) { const q = cl(((x - hx) * dx + (y - 8) * dy) / l2), z = 1 - q; d = melt(d, hypot(x - hx - dx * q, y - 8 - dy * q) - (thin + (3.8 - thin) * z ** 4 + (3 - thin) * q ** 6), k); }
        V[j * nx + i] = i === 0 || j === 0 || i === nx - 1 || j === ny - 1 ? max(d, .01) : d;
      }
      const css = this.ink;
      c.save();
      c.fillStyle = css;
      c.beginPath();
      this.edge(V, nx, ny, (i, j) => [X(L + i * s), Y(O + j * s)], c);
      c.fill();
      // los ojos son huecos: se ve lo que hay detrás
      c.globalCompositeOperation = 'destination-out';
      c.lineCap = c.lineJoin = 'round';
      for (const b of B) {
        if (b.eyes) { // cada ojo por su cuenta: w, lo ancho que se ve
          for (const e of b.eyes) { if (e.w < .06) continue; const h = (b.blink > 0 ? .1 : 1.2) * Math.pow(b.sy, .45) * b.s, x = X(b.x + e.x * b.s * b.sx), y = b.y + e.y * b.s * b.sy; c.lineWidth = 2.15 * u * b.s * e.w; c.beginPath(); c.moveTo(x, Y(y + h)); c.lineTo(x, Y(y - h)); c.stroke(); }
          continue;
        }
        if (b.e < .06) continue;
        const z = b.e * mix(1, .5, cl(b.m)), ey = Math.pow(b.sy, .45) * z * b.s, ew = Math.pow(b.sx, .45) * z * b.s, E = b.ex;
        c.lineWidth = 2.15 * u * b.s * z;
        for (const side of [-3.2, 2.8]) {
          const p = b.at(side + b.lx, 8.7 + b.ly), a = -Math.atan(b.n * 2 * (p[1] - b.y) / (289 * b.s * b.sy * b.sy || 1) * .9), ca = cos(a), sa = sin(a), P = i => [X(p[0] + E[i] * ew * ca - E[i + 1] * ey * sa), Y(p[1] + E[i] * ew * sa + E[i + 1] * ey * ca)];
          c.beginPath();
          c.moveTo(...P(0));
          c.quadraticCurveTo(...P(2), ...P(4));
          c.stroke();
        }
      }
      c.restore();
      this.cost += (performance.now() - t0 - this.cost) * .06;
    }
    /* en bloques: cuadrados enteros, siempre a píxeles justos */
    cells() {
      const c = this.cv.getContext('2d'), L = [], r = this.dpr, p = Math.round(CELL * this.u * r), x = Math.round(this.w * r / 2 - p / 2), y = Math.round((this.h - this.base + .7 * this.u) * r);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.cv.width, this.cv.height);
      c.fillStyle = this.ink;
      this.grid.draw(Math.floor((this.t - this.t0) * FPS + 1e-6), L);
      for (const [i, j] of L) c.fillRect(x + i * p, y - (j + 1) * p, p, p);
    }
    /* el contorno: se recorre la cuadrícula y se cose cada trozo con el siguiente */
    edge(V, nx, ny, to, c) {
      const SEG = [0, [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3]], M = new Map();
      const cut = (e, i, j) => { const a = e === 1 ? i + 1 : i, b = e === 2 ? j + 1 : j, flat = e === 0 || e === 2, q = b * nx + a, v = V[q], u = v / (v - V[flat ? q + 1 : q + nx]); return [q * 2 + (flat ? 0 : 1), flat ? a + u : a, flat ? b : b + u]; };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const q = j * nx + i, g = (V[q] < 0 ? 1 : 0) | (V[q + 1] < 0 ? 2 : 0) | (V[q + nx + 1] < 0 ? 4 : 0) | (V[q + nx] < 0 ? 8 : 0);
        if (!g || g === 15) continue;
        for (let z = 0; z < SEG[g].length; z += 2) { const a = cut(SEG[g][z], i, j), b = cut(SEG[g][z + 1], i, j); M.set(a[0], [b[0], ...to(a[1], a[2])]); }
      }
      while (M.size) {
        const l = [];
        for (let q = M.keys().next().value; M.has(q);) { const v = M.get(q); M.delete(q); l.push(v); q = v[0]; }
        const n = l.length;
        if (n < 3) continue;
        for (let i = 0; i <= n; i++) { const a = l[i % n], b = l[(i + 1) % n], x = (a[1] + b[1]) / 2, y = (a[2] + b[2]) / 2; i ? c.quadraticCurveTo(a[1], a[2], x, y) : c.moveTo(x, y); }
        c.closePath();
      }
    }
  }

  /* ---------- en el chat ---------- */
  let big = null;
  /* la grande, en un chat vacío: se toca, se estira y sigue al dedo con la mirada. hello: entra desde un charco */
  function put(btn, view, hello) {
    const cv = btn.querySelector('canvas'), U = 3.5, base = 30;
    const fit = () => { if (!cv.isConnected) return; const r = btn.getBoundingClientRect(), v = view.getBoundingClientRect(), w = min(view.clientWidth, 720), up = max(100, r.bottom - 4 - v.top + view.scrollTop); cv.style.cssText = `width:${w}px;height:${up + base}px;left:${(r.width - w) / 2}px;bottom:${4 - base}px`; };
    fit();
    const f = big = new Face(cv, U, base), pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - r.width / 2) / U, (r.bottom - base - e.clientY) / U]; };
    f.refit = () => { fit(); f.draw(); };
    if (hello && !RM()) { const b = f.B[0]; b.m = 1; b.km = 150; b.cm = 17; b.vq = 6; b.ex = EYE.shut.slice(); }
    f.draw();
    let from = null, pulled = false;
    const end = () => { from = null; f.press(0); f.drop(); };
    btn.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, e.clientY]; pulled = false; try { btn.setPointerCapture(e.pointerId); } catch (x) { /* ya no está */ } if (!RM()) f.press(1); });
    btn.addEventListener('pointermove', e => { if (!from || RM()) return; if (!pulled && hypot(e.clientX - from[0], e.clientY - from[1]) < 6) return; pulled = true; f.grab(...pos(e)); });
    btn.addEventListener('touchmove', e => { if (from && e.cancelable) e.preventDefault(); }, { passive: false }); // el dedo tira de ella, no de la pantalla
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('click', e => { e.stopPropagation(); if (pulled) { pulled = false; return; } if (RM()) { f.B[0].ex = EYE.glad.slice(); f.draw(); clearTimeout(f.g); f.g = setTimeout(() => { f.B[0].ex = EYE.open.slice(); f.draw(); }, 900); return; } f.next(); });
    if (!RM()) f.wake();
    return f;
  }
  /* mira hacia el dedo, el ratón o lo que se escribe */
  function look(x, y) {
    if (!big?.cv.isConnected || RM()) return;
    const r = big.cv.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = r.bottom - big.base - 8 * big.u - y, l = hypot(dx, dy) || 1, m = min(1.5, l / 60);
    big.look = [dx / l * m, dy / l * m];
    if (hypot(big.look[0] - big.B[0].lx, big.look[1] - big.B[0].ly) > .12) big.wake();
  }
  /* la pequeña, junto a una respuesta: al tocarla se derrite y revive, encima del dibujo */
  function live(av, act, busy) {
    if (RM() || av.face) return;
    const cv = document.createElement('canvas'), f = (av.append(cv), av.face = new Face(cv, 28 / 24, 12));
    f.once = 1;
    if (busy) f.busy = busy;
    f.off = () => { if (!f.act) { av.classList.remove('on'); cv.remove(); av.face = null; } };
    f.draw();
    av.classList.add('on');
    f.play(act);
  }
  const poke = av => live(av, 'melt');
  /* mientras se espera la respuesta */
  const think = av => { if (av) live(av, 'lava', () => !!av.closest('.wait')); };
  const retint = () => { tint++; if (big?.cv.isConnected) big.draw(); };
  /* mientras la IA trabaja en una nota: hace lo que dice data-k, y cuando cambia pasa a lo siguiente */
  function wait(el, u = 2) {
    if (!el || RM() || el.face) return;
    const cv = document.createElement('canvas'), f = (el.append(cv), el.face = new Face(cv, u, u * 7.3)), next = () => { if (cv.isConnected) f.play(f.kind = el.dataset.k || 'dots'); };
    f.once = 1;
    f.off = () => { if (!cv.isConnected || f.act) return; if (!el.dataset.end) return next(); el.classList.remove('on'); cv.remove(); el.face = null; };
    f.draw();
    el.classList.add('on');
    next();
  }
  /* cambia lo que está haciendo; lo de antes acaba a su velocidad */
  function turnTo(el, k) { if (!el || el.dataset.k === k) return; el.dataset.k = k; }
  new MutationObserver(retint).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', retint);
  addEventListener('resize', () => { if (big?.cv.isConnected) big.refit(); });
  /* ya no hace falta: termina lo que hacía y se queda quieta */
  function rest(el) { const f = el?.face; if (!f) return; el.dataset.end = 1; f.wake(); }
  return { svg, put, look, poke, think, wait, rest, turnTo, Face, ACTS, ORDER, get big() { return big; } };
})();
