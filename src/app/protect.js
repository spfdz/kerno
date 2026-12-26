/* ---------- notas con contraseña ----------
   Una misma contraseña para todas o una por nota (Ajustes › Privacidad). Cada nota protegida lleva dentro todo lo que hace
   falta para abrirla con ella:
     n.lk = { k: { s, i, v, x }   la llave de las notas, cifrada con la contraseña (sal, vueltas, iv, cifrado)
                   p, q           la pareja de llaves para proteger otra nota sin pedir la contraseña: con p, que no es secreta,
                                  se cierra; para abrir hace falta q, que está cifrada con la llave de las notas
                   o: 1 }         esta contraseña es solo de su nota
              w: { e, v, x }      si se protegió sin escribir la contraseña: la llave de esta nota, cerrada con p
              v, x                lo que dice la nota, cifrado con su llave
              r, u                qué versión es y de cuándo: así otro dispositivo sabe si ha cambiado
              a: [...] }          sus fotos y archivos, que también se guardan cifrados
   Mientras está cerrada, la nota solo tiene su título: buscar, Inicio, Repaso, la IA y las copias no pueden ver más
   porque no hay más. Abierta, su contenido está en memoria y solo lo ve el editor: a las listas va lkPub(n), y al
   disco, siempre cifrada. */
const LK = { D: new Map(), on: new Set(), hold: new Map(), ap: new Map(), j: new Map(), as: new WeakMap(), hx: new Map(), ex: new Map(), seen: null, busy: 0, card: null };
Object.assign(I18N, { 'Proteger con contraseña': 'Protect with a password', 'Quitar la contraseña': 'Remove the password', 'Nota protegida': 'Protected note', 'Solo se abre con tu contraseña': 'It only opens with your password' });
const LKIT = 600000; // vueltas de PBKDF2-SHA256, lo que recomienda OWASP
const LKOPEN = new Set(['id', 'folder', 'pinned', 'created', 'updated', 'ed', 'arch', 'icon', 'hx', 'lk', 'blocks']); // lo que se ve sin la contraseña; de blocks, solo el título
const LKREF = /(?:img|aud|file):([\w-]+)/g;
const LKI = {
  // el arco se dibuja con trazo a rayas: abrir y cerrar el candado es el mismo dibujo, y por eso se puede animar
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path class="lk-a" d="M8 12.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.6v1.8"/>',
  open: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path class="lk-a op" d="M8 12.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.6v1.8"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  no: '<path d="M4 4l16 16M9.900 5.700A9.600 9.600 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-2.900 3.600M6.300 7.600A15.600 15.600 0 0 0 2.500 12S6 18.500 12 18.500a9.300 9.300 0 0 0 4.200-1M9.900 9.900a3 3 0 0 0 4.200 4.200"/>',
};
const lkShut = n => !!n?.lk && (!!n.$pub || !LK.on.has(n.id));
const lkRefs = t => [...String(t).matchAll(LKREF)].map(m => m[1]);
const lkStub = n => [{ id: n.blocks[0].id, text: titleOf0(n), indent: 0 }];
const titleOf0 = n => (n.blocks[0]?.text || '').replace(/^#+\s*/, '').trim();
/* la nota tal como la puede ver el resto de Kerno */
function lkPub(n) {
  if (!n.lk) return n;
  const o = { $pub: 1 };
  for (const k in n) if (LKOPEN.has(k)) o[k] = n[k];
  o.blocks = lkStub(n);
  return o;
}
const lkAll = () => (S ? [...Object.values(S.notes), ...S.trash.map(x => x.note)].filter(n => n.lk) : []);
// la llave que comparten las notas: la de la protegida más reciente
const lkK = () => lkAll().filter(n => !n.lk.k.o).sort((a, b) => b.updated - a.updated)[0]?.lk.k || null;
const lkKid = lk => (lk.w || lk.k).x;
// ¿se puede abrir ahora mismo, sin escribir nada?
const lkCan = n => LK.D.has(lkKid(n.lk)) || LK.D.has(n.lk.k.x);
const lkTake = n => { const p = {}; for (const k of Object.keys(n).sort()) if (k === 'blocks' || !LKOPEN.has(k)) p[k] = n[k]; return p; };
const lkSig = p => JSON.stringify(p, (k, v) => (k === 'ref' ? undefined : v)); // «ref» lo pone Kerno al dibujar: no es un cambio

/* ---------- cifrar y descifrar ---------- */
async function lkEnc(D, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { v: b64(iv), x: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, D, new TextEncoder().encode(text)))) };
}
const lkDec = async (D, e) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.v) }, D, unb64(e.x)));
const lkRaw = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt']);
async function lkWrap(pw, raw) {
  const s = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), K = await deriveKey(pw, s, LKIT);
  return { s: b64(s), i: LKIT, v: b64(iv), x: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, K, raw))) };
}
async function lkUnwrap(pw, k) {
  const K = await deriveKey(pw, unb64(k.s), k.i);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(k.v) }, K, unb64(k.x)));
}
/* prueba la contraseña con una llave: true si es la buena */
async function lkTry(pw, k) {
  try { LK.D.set(k.x, await lkRaw(await lkUnwrap(pw, k))); return true; } catch (e) { return false; }
}

/* una contraseña nueva. own: solo para una nota */
async function lkNew(pw, own) {
  const raw = crypto.getRandomValues(new Uint8Array(32)), D = await lkRaw(raw), k = await lkWrap(pw, raw);
  if (own) k.o = 1;
  else {
    const P = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    k.p = b64(new Uint8Array(await crypto.subtle.exportKey('raw', P.publicKey)));
    k.q = await lkEnc(D, b64(new Uint8Array(await crypto.subtle.exportKey('pkcs8', P.privateKey))));
  }
  LK.D.set(k.x, D);
  return k;
}
/* la llave que sale de juntar una mitad secreta con una pública */
async function lkJoin(priv, pub, salt) {
  const P = await crypto.subtle.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, false, []), z = await crypto.subtle.deriveBits({ name: 'ECDH', public: P }, priv, 256);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: new TextEncoder().encode('kerno-note') }, await crypto.subtle.importKey('raw', z, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/* proteger sin la contraseña: una llave solo para esta nota, que se cierra con la mitad pública */
async function lkPut(k) {
  const raw = crypto.getRandomValues(new Uint8Array(32)), E = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']), e = new Uint8Array(await crypto.subtle.exportKey('raw', E.publicKey));
  const w = { e: b64(e), ...await lkEnc(await lkJoin(E.privateKey, unb64(k.p), e), b64(raw)) };
  LK.D.set(w.x, await lkRaw(raw));
  return w;
}
/* y al revés: con la contraseña ya puesta, saca la llave de esa nota */
async function lkGet(lk) {
  const { k, w } = lk, D = LK.D.get(k.x);
  if (!w || LK.D.has(w.x) || !D) return;
  const priv = await crypto.subtle.importKey('pkcs8', unb64(await lkDec(D, k.q)), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']), e = unb64(w.e);
  const key = await lkRaw(unb64(await lkDec(await lkJoin(priv, e, e), w)));
  if (LK.D.has(k.x)) LK.D.set(w.x, key);
}

/* Pone al día lo cifrado de cada nota abierta. Se llama antes de guardar, de copiar y de sincronizar. */
async function lkSeal() {
  if (!S) return;
  for (const n of lkAll()) {
    const open = LK.on.has(n.id), p = open ? lkTake(n) : LK.hold.get(n.id), D = LK.D.get(lkKid(n.lk)), at = n.updated;
    if (!p) continue; // cerrada: ya está cifrada
    if (!D) throw new Error('lk-key');
    const s = JSON.stringify(p), sig = lkSig(p), vs = S.versions[n.id] || [], refs = new Set(lkRefs(s));
    for (const v of vs) if (v.s) lkRefs(v.s).forEach(id => refs.add(id));
    (open ? lkExtra(n, refs) : LK.ex.get(n.id) || []).forEach(id => refs.add(id));
    for (const id of refs) {
      const a = S.assets[id];
      if (!a || a.lk || LK.as.has(a)) continue;
      const lk = { lk: await lkEnc(D, JSON.stringify(a)) };
      if (!S) return;
      LK.as.set(a, lk); FILES.ids?.delete(id); assetsDirty = true;
    }
    for (const v of vs) if (v.s && !v.e) { v.e = await lkEnc(D, v.s); v.a = lkRefs(v.s); }
    if (LK.j.get(n.id) !== sig || !n.lk.x) {
      const e = await lkEnc(D, s);
      if (!S) return;
      if (!n.lk || (S.notes[n.id] !== n && !S.trash.some(x => x.note === n))) continue; // mientras tanto ha dejado de estar protegida
      n.lk = { k: n.lk.k, ...(n.lk.w && { w: n.lk.w }), v: e.v, x: e.x, r: n.lk.x && n.lk.u === at ? n.lk.r : uid(), u: at, a: [...refs] };
      LK.j.set(n.id, sig);
    }
    if (!LK.on.has(n.id)) lkSwap(refs);
  }
}
/* lo que se ha pegado y se ha quitado antes de guardarse también es de esta nota */
function lkExtra(n, refs) {
  if (!LK.seen) return [];
  const L = Object.keys(S.assets).filter(id => !LK.seen.has(id) && !refs.has(id));
  if (!L.length) return L;
  const used = lkUsed(n.id);
  return L.filter(id => !used.has(id) || !LK.seen.add(id));
}
/* qué fotos y archivos usan las demás notas */
function lkUsed(but) {
  const used = new Set(), scan = t => lkRefs(t).forEach(id => used.add(id));
  for (const n of [...Object.values(S.notes), ...S.trash.map(x => x.note)]) if (n.id !== but) { n.blocks.forEach(b => scan(blkRefs(b))); n.lk?.a?.forEach(id => used.add(id)); }
  for (const id in S.versions) if (id !== but) S.versions[id].forEach(v => { scan(v.s || ''); v.a?.forEach(x => used.add(x)); });
  S.templates.forEach(t => t.blocks.forEach(b => scan(b.text)));
  return used;
}
/* En S.assets, las de una nota cerrada están cifradas. Con only, solo esas; las que use una nota abierta se quedan como están:
   una copia comparte sus fotos con la original. */
function lkSwap(only) {
  const keep = new Set([...LK.on].flatMap(id => { const n = S.notes[id]; return n?.lk ? [...lkRefs(JSON.stringify(lkTake(n))), ...n.lk.a || []] : []; }));
  for (const id of only || Object.keys(S.assets)) {
    if (keep.has(id) || !S.assets[id]) continue;
    const a = S.assets[id], c = LK.as.get(a);
    if (c) { LK.ap.set(id, a); S.assets[id] = c; }
  }
}
const lkAsset = a => LK.as.get(a) || a;
function lkAssets() { const A = S.assets || {}, o = {}; for (const id in A) o[id] = lkAsset(A[id]); return o; }
/* S como se guarda: con las notas protegidas cifradas */
function lkOut() {
  const L = lkAll();
  if (!L.length) return S;
  const notes = {}, versions = { ...S.versions };
  for (const id in S.notes) notes[id] = lkClean(lkPub(S.notes[id]));
  for (const n of L) if (versions[n.id]) versions[n.id] = versions[n.id].filter(v => v.e).map(({ t, e, a }) => ({ t, e, a }));
  return { ...S, notes, versions, assets: lkAssets(), trash: S.trash.map(x => (x.note.lk ? { ...x, note: lkClean(lkPub(x.note)) } : x)) };
}
/* una copia de una nota protegida también lo está */
function lkDup(n) {
  const p = lkShut(n) ? LK.hold.get(n.id) : lkTake(n);
  let c;
  if (p) {
    const o = { ...lkPub(n), ...p };
    delete o.lk; delete o.$pub;
    c = dupNote(o); c.lk = { k: n.lk.k, ...(n.lk.w && { w: n.lk.w }), a: [...n.lk.a || []] };
    LK.on.add(c.id); lkHide(c);
  } else {
    c = mkNote([titleOf(n) + LX(' (copia)', ' (copy)')], { folder: n.folder });
    if (n.icon) c.icon = n.icon;
    c.lk = { ...n.lk, r: uid() };
  }
  return c;
}
const lkIds = n => [...n.blocks.flatMap(b => lkRefs(blkRefs(b))), ...n.lk?.a || []];
const lkClean = o => { if (o.$pub) delete o.$pub; return o; };

/* ---------- abrir y cerrar ---------- */
function lkHide(n) {
  if (!n?.lk || !LK.on.has(n.id)) return;
  const p = lkTake(n);
  LK.ex.set(n.id, lkExtra(n, new Set(lkRefs(JSON.stringify(p)))));
  LK.hold.set(n.id, p);
  n.blocks = lkStub(n);
  for (const k in p) if (k !== 'blocks') delete n[k];
  LK.on.delete(n.id);
  lkSwap();
  DET.delete(n.id); NC.delete(n.id);
}
/* al momento si ya se ha descifrado antes; si no, false */
function lkShow(n) {
  const p = LK.hold.get(n.id);
  if (!p || (n.lk.a || []).some(id => S.assets[id]?.lk && !LK.ap.has(id))) return false;
  const t = titleOf0(n);
  Object.assign(n, p);
  if (titleOf0(n) !== t) n.blocks[0].text = t; // le han cambiado el nombre estando cerrada
  (n.lk.a || []).forEach(id => { if (S.assets[id]?.lk && LK.ap.get(id)) S.assets[id] = LK.ap.get(id); });
  LK.hold.delete(n.id); LK.on.add(n.id); LK.ex.delete(n.id);
  LK.seen = new Set(Object.keys(S.assets));
  DET.delete(n.id); NC.delete(n.id);
  return true;
}
async function lkLoad(n) {
  const lk = n.lk;
  await lkGet(lk);
  const D = LK.D.get(lkKid(lk));
  if (!D || !S) return false;
  const p = JSON.parse(await lkDec(D, lk));
  for (const id of lk.a || []) {
    const c = S?.assets[id];
    if (!c?.lk) continue;
    try { const a = JSON.parse(await lkDec(D, c.lk)); LK.as.set(a, c); LK.ap.set(id, a); } catch (e) { LK.ap.set(id, null); } // dañada: la nota se abre igual
  }
  for (const v of S?.versions[n.id] || []) if (v.e && !v.s) try { v.s = await lkDec(D, v.e); } catch (e) { /* no se puede leer: no sale en el historial */ }
  if (!S || S.notes[n.id] !== n || n.lk !== lk || !LK.D.has(lkKid(lk))) return false;
  LK.hold.set(n.id, p); LK.j.set(n.id, lkSig(p));
  return true;
}
/* olvida lo descifrado de una nota que ha venido de fuera */
function lkForget(id) { LK.on.delete(id); LK.hold.delete(id); LK.j.delete(id); NC.delete(id); DET.delete(id); }
function lkWipe() { LK.D.clear(); LK.on.clear(); LK.hold.clear(); LK.ap.clear(); LK.j.clear(); LK.hx.clear(); LK.ex.clear(); LK.seen = null; LK.card = null; }
/* bloquea todas: hay que volver a poner la contraseña */
/* desde el botón: el candado se cierra a la vista y luego se va la nota */
function lkShutNow() {
  const b = document.querySelector('#ncov [data-lkp] .lk-a.op'), n = S?.notes[cur];
  if (!b || RM()) return lkLock(1);
  b.classList.remove('op');
  const A = [...$('#blocks').children].slice(1).map(x => x.animate([{ opacity: 1, filter: 'none' }, { opacity: 0, filter: 'blur(6px)' }], { duration: 260, delay: 90, easing: 'ease-in', fill: 'forwards' }));
  setTimeout(async () => { if (S?.notes[cur] === n) await lkLock(1); A.forEach(a => a.cancel()); }, 360);
}
async function lkLock(say) {
  if (!S || !LK.D.size || LK.busy) return;
  LK.busy = 1;
  try {
    const n = S.notes[cur], here = !!n?.lk && LK.on.has(cur);
    if (here) { if (editing) commitEdit(); if (!$('#mdl').hidden) closeModal(true); closeFind(); EXT.closeAI?.(); if (IV) ivClose(); if (!$('#pop').hidden) closePop(false); if (TS) clearTS(); BS = null; }
    [...LK.on].forEach(id => lkHide(S.notes[id] || S.trash.find(x => x.note.id === id)?.note));
    await lkSeal();
    if (!S) return;
    for (const x of lkAll()) { delete HIST[x.id]; for (const v of S.versions[x.id] || []) if (v.e) delete v.s; }
    lkWipe();
    if (here) { hideTb(); LK.anim = !!say; renderNote(); LK.anim = false; }
    renderSidebar(); if (document.body.classList.contains('lp-open')) renderList(); refreshView(); save();
    if (say && !here) toast(LX('Notas bloqueadas', 'Notes locked')); // en la nota ya se ve el candado cerrarse
  } catch (e) { console.warn('lock', e); } finally { LK.busy = 0; }
}
const lkIdle = () => { if (S && LK.D.size && Date.now() - lastAct > 5 * 6e4 && !document.body.classList.contains('rec')) lkLock(); };
setInterval(lkIdle, 15000);
document.addEventListener('visibilitychange', lkIdle);

/* ---------- la pantalla de una nota cerrada ---------- */
// el ojo dice cómo está: abierto, se ve; tachado, no
const lkEye = () => `<button type="button" class="lk-eye" data-lkeye aria-label="${LX('Ver la contraseña', 'Show the password')}" aria-pressed="false">${sv(LKI.no, 20)}</button>`;
function lkDraw(n) {
  const root = $('#blocks'), t = titleOf(n), here = LK.card?.id === n.id && root.querySelector('.lkc');
  document.body.classList.add('lkd');
  editing = null;
  $('#bl').hidden = true; $('#toc').hidden = true; $('#hint').hidden = true; $('#selbar').hidden = true;
  if (!$('#find').hidden) closeFind();
  paintIcon();
  const D = lkCan(n);
  if (here) { root.querySelector('h1').textContent = t; if (LK.card.k === D) return; }
  RN.note = null; RN.els = new Map();
  LK.card = { id: n.id, k: D };
  $('#main').scrollTop = 0;
  root.innerHTML = `<div class="t-title lkt"><h1 class="c">${esc(t)}</h1></div>${D ? '' : `<form class="lkc${LK.anim ? ' shut' : ''}" novalidate>
    <span class="lk-i">${sv(LKI.lock, 30)}<svg class="lk-o" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30.5"/></svg></span>
    ${n.lk.k.o ? `<small>${LX('Tiene su propia contraseña', 'It has its own password')}</small>` : ''}
    <span class="lk-r"><span class="lk-f"><input class="inp" type="password" autocomplete="current-password" enterkeyhint="go" placeholder="${tr('Contraseña')}" aria-label="${tr('Contraseña')}" aria-describedby="lke">${lkEye()}</span><button class="btn pri">${tr('Abrir')}</button></span>
    <span class="err" id="lke" role="alert"></span>
    <button type="button" class="lk-l" data-lkfor>${LX('No recuerdo la contraseña', 'I don’t remember the password')}</button></form>`}`;
  RMO.takeRecords(); RN.dirty.clear();
  if (D) lkLoad(n).then(ok => { if (!S || cur !== n.id) return; LK.card = null; ok ? lkIn() : renderNote(); }, () => lkBad(n));
}
/* no se puede descifrar aunque la contraseña sea buena: el archivo está dañado */
function lkBad(n) {
  if (!S || cur !== n.id) return;
  $('#blocks').insertAdjacentHTML('beforeend', `<div class="lkc"><b>${LX('Esta nota está dañada y no se puede abrir', 'This note is damaged and cannot be opened')}</b></div>`);
}
/* enseña lo que hay dentro, recién abierto: el título no se mueve y las líneas entran una detrás de otra */
function lkIn() {
  LK.card = null; renderNote(); $('#main').scrollTop = S.settings.pos?.[cur] || 0;
  if (!RM()) {
    let k = 0;
    for (const b of [...$('#blocks').children].slice(1)) {
      const r = b.getBoundingClientRect();
      if (!r.height || r.bottom < 0) continue;
      if (r.top > innerHeight || k > 16) break;
      b.animate([{ opacity: 0, transform: 'translateY(14px)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 460, delay: 34 * k++, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }
  }
  phSync();
}
function lkFocus() { const i = document.querySelector('.lkc input'); if (i) { $('#toast').classList.remove('on'); if (document.activeElement !== i) i.focus({ preventScroll: true }); } return true; }
/* lo que no se puede hacer con una nota cerrada */
function lkStop() {
  if (!lkShut(S?.notes[cur])) return false;
  toast(LX('Abre antes la nota con su contraseña', 'Open the note with its password first'));
  if (!onPhone()) lkFocus();
  return true;
}
const LKFREE = new Set('home tpl import arch pin move queue new theme privacy today lang intro random newfolder backup zipall importmd lock settings help trash del chat icon protect zin zout copylink focus aipdf aiask'.split(' '));
const lkCmd = c => c.id && ((!LKFREE.has(c.id) && lkStop()) || (c.id === 'savetpl' && S?.notes[cur]?.lk && (toast(LX('Quítale antes la contraseña', 'Remove its password first')), true)));

document.addEventListener('submit', async e => {
  const f = e.target.closest('form.lkc');
  if (!f) return;
  e.preventDefault();
  const n = S?.notes[cur], i = f.querySelector('input'), er = f.querySelector('.err'), b = f.querySelector('.btn.pri');
  if (!n?.lk || b.disabled) return;
  er.textContent = '';
  if (!i.value) return i.focus();
  b.disabled = true; f.classList.add('go');
  const ok = await lkTry(i.value, n.lk.k);
  b.disabled = false; f.classList.remove('go');
  if (!S || cur !== n.id || !f.isConnected) return;
  if (!ok) {
    er.textContent = tr('Contraseña incorrecta.');
    i.focus(); i.select();
    if (!RM()) f.querySelector('.lk-f').animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    return;
  }
  lastAct = Date.now();
  i.blur();
  let got = false;
  try { got = await lkLoad(n); } catch (x) { f.remove(); return lkBad(n); }
  if (!got || !S || cur !== n.id) return;
  if (!RM() && f.isConnected) { f.classList.add('ok'); document.querySelector('#ncov .lkp .lk-a')?.classList.add('op'); await new Promise(r => setTimeout(r, 540)); }
  if (S && cur === n.id && lkShut(n)) lkIn();
  renderSidebar(); if (document.body.classList.contains('lp-open')) renderList();
});
document.addEventListener('mousedown', e => { if (e.target.closest('[data-lkeye]')) e.preventDefault(); }, true); // el teclado sigue abierto
document.addEventListener('click', e => {
  const y = e.target.closest('[data-lkeye]');
  if (y) {
    const on = y.getAttribute('aria-pressed') !== 'true';
    y.setAttribute('aria-pressed', on); y.innerHTML = sv(on ? LKI.eye : LKI.no, 20);
    y.setAttribute('aria-label', on ? LX('Ocultar la contraseña', 'Hide the password') : LX('Ver la contraseña', 'Show the password'));
    y.parentElement.querySelector('input').type = on ? 'text' : 'password';
    return;
  }
  if (e.target.closest('[data-lkfor]')) return lkForgot();
  const p = e.target.closest('[data-lkp]');
  if (p) { e.preventDefault(); popMenu(p, lkItems(S.notes[cur], 1)); }
});
// con la nota cerrada, tocar la hoja no escribe en ella
for (const ev of ['mousedown', 'touchstart', 'click', 'dblclick', 'contextmenu', 'drop', 'pointerdown']) document.addEventListener(ev, e => {
  if (!S || !document.body.classList.contains('lkd') || !lkShut(S.notes[cur])) return;
  const t = e.target;
  if (!t.closest?.('#main') || t.closest('.lkc,#ncov,button,a')) return;
  e.stopImmediatePropagation();
  if (ev === 'drop' || ev === 'contextmenu') e.preventDefault();
}, true);
document.addEventListener('paste', e => { if (S && document.body.classList.contains('lkd') && lkShut(S.notes[cur]) && !e.target.closest?.('input,textarea')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

document.addEventListener('input', e => { const f = e.target.closest?.('.lkc,.lk-d'); if (f) f.querySelector('.err').textContent = ''; });

function lkForgot() {
  const own = S.notes[cur]?.lk?.k.o, k = lkAll().filter(n => !n.lk.k.o).length;
  modal(`<h2>${LX('No se puede recuperar', 'It cannot be recovered')}</h2><p>${LX('Kerno no guarda tu contraseña en ningún sitio, así que nadie puede abrir una nota protegida sin ella.', 'Kerno does not keep your password anywhere, so nobody can open a protected note without it.')}</p>${own ? '' : `<p>${k === 1 ? LX('Si borras esta nota, también de la papelera, podrás elegir otra contraseña para las siguientes.', 'If you delete this note, from the trash too, you can choose another password for the next ones.') : LX(`Si borras las ${k} notas protegidas, también de la papelera, podrás elegir otra contraseña para las siguientes.`, `If you delete the ${k} protected notes, from the trash too, you can choose another password for the next ones.`)}</p>`}<div class="act"><button class="btn pri" data-close>${tr('Entendido')}</button></div>`);
}

/* ---------- proteger, quitar y cambiar ---------- */
const lkPw = (id, label, first, now) => `<span class="lk-f"><input class="inp lk-pw" type="password" id="${id}" autocomplete="${now ? 'current' : 'new'}-password" enterkeyhint="${first ? 'next' : 'go'}" placeholder="${label}" aria-label="${label}" aria-describedby="pe">${lkEye()}</span>`;
const lkWarn = () => `<div class="lk-w">${sv('<path d="M12 4 2.500 20h19z"/><path d="M12 10v4M12 17h.01"/>', 18)}<span>${LX('Si la olvidas, no se puede recuperar.', 'If you forget it, it cannot be recovered.')}</span></div>`;
// en el móvil, el teclado taparía el aviso: primero se lee y luego se toca el campo
const lkGo = (label, read) => `<div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri"${read && onPhone() ? ' autofocus' : ''}>${label}</button></div>`;
const lkNotes = () => (onPhone() ? '' : EXT.lkNote?.() || ''); // las copias automáticas son del ordenador
function lkProtect(id) {
  const n = S.notes[id];
  if (!n || n.lk) return;
  if (isEmpty(n)) return toast(LX('Escribe algo antes de protegerla', 'Write something before protecting it'));
  if (n.tplOf) return toast(LX('Una plantilla no se puede proteger', 'A template cannot be protected'));
  if (!globalThis.crypto?.subtle) return toast(LX('Aquí no se puede cifrar', 'Encryption is not available here'));
  const own = !!S.settings.lkEach, k = own ? null : lkK();
  if (k) { // la de siempre, sin preguntar
    if (LK.D.has(k.x)) return lkDo(id, k);
    return lkPut(k).then(w => lkDo(id, k, w));
  }
  const d = modal(`<h2>${LX('Proteger con contraseña', 'Protect with a password')}</h2><p>${own ? LX('Solo para esta nota. Sin ella no se ve más que el título.', 'Only for this note. Without it, only the title can be seen.') : LX('Kerno la pondrá sola en las demás notas que protejas. Sin ella no se ve más que el título.', 'Kerno will use it by itself for the next notes you protect. Without it, only the title can be seen.')}</p>${lkNotes()}${lkWarn()}<form class="lk-d">${lkPw('p1', tr('Contraseña'), 1)}${lkPw('p2', LX('Repítela', 'Repeat it'))}<div class="err" id="pe" role="alert"></div>${lkGo(LX('Proteger', 'Protect'), 1)}</form>`);
  d.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const b = d.querySelector('.btn.pri');
    if (b.disabled) return;
    const pw = lkRead(d);
    if (!pw) return;
    b.disabled = true;
    const kk = await lkNew(pw, own);
    if (!S || !d.isConnected) return;
    closeModal(true);
    lkDo(id, kk);
  });
}
function lkRead(d) {
  const a = d.querySelector('#p1').value, er = d.querySelector('#pe');
  if (a.length < 4) { er.textContent = tr('Usa al menos 4 caracteres.'); d.querySelector('#p1').focus(); return null; }
  if (a !== d.querySelector('#p2').value) { er.textContent = tr('Las contraseñas no coinciden.'); d.querySelector('#p2').select(); return null; }
  return a;
}
/* Sus fotos pasan a llamarse de otra forma. Así la copia sin cifrar que haya en otro dispositivo se queda sin uso y se borra,
   y si otra nota usa la misma foto, cada una tiene la suya. Devuelve las que ya no usa nadie. */
function lkRename(n) {
  const vs = S.versions[n.id] || [], ids = new Set([...lkRefs(JSON.stringify(lkTake(n))), ...vs.flatMap(v => lkRefs(v.s || ''))]), used = lkUsed(n.id), R = new Map(), old = [];
  for (const id of ids) {
    const a = S.assets[id];
    if (!a || a.lk) continue;
    const to = uid();
    R.set(id, to); S.assets[to] = { ...a };
    if (!used.has(id)) { old.push([id, { w: a.w, h: a.h, d: String(a.d || '').split(',')[0] }]); delete S.assets[id]; LK.ap.delete(id); }
  }
  if (!R.size) return old;
  const re = t => t.replace(LKREF, (m, id) => (R.has(id) ? m.slice(0, -id.length) + R.get(id) : m));
  n.blocks.forEach(b => { b.text = re(b.text); });
  if (n.props) n.props = JSON.parse(re(JSON.stringify(n.props)));
  vs.forEach(v => { if (v.s) v.s = re(v.s); });
  assetsDirty = true;
  return old;
}
const lkStamp = n => { const e = edOf(n); stamp(n); n.ed = e; }; // proteger no es escribir: la nota sigue en su sitio
async function lkDo(id, k, w) {
  const n = S.notes[id];
  if (!n || n.lk) return;
  if (id === cur && editing) commitEdit();
  const old = lkRename(n);
  if (n.hx) { LK.hx.set(id, n.hx); delete n.hx; } // las huellas de lo que decía no se quedan guardadas
  delete n.seed;
  const again = !k.o && lkAll().length;
  n.lk = { k, ...(w && { w }), a: [] };
  LK.on.add(id); LK.j.delete(id); LK.seen = new Set(Object.keys(S.assets));
  delete HIST[id]; DET.delete(id); NC.delete(id);
  FILES.vers = null; assetsDirty = true;
  lkStamp(n);
  EXT.lkDone?.(n, old);
  if (id === cur) { histReset(); renderNote(); } else lkHide(n);
  renderSidebar(); if (document.body.classList.contains('lp-open')) renderList(); refreshView();
  if (!(await persist()) || !S) return;
  const C = (S.chats || []).filter(c => c.notes?.includes(id) || c.msgs.some(m => m.src?.includes(id) || m.ed?.n === id || m.mk?.id === id));
  if (!C.length) return toast(again ? LX('Protegida con tu contraseña', 'Protected with your password') : LX('Nota protegida', 'Note protected'));
  const d = modal(`<h2>${LX('Nota protegida', 'Note protected')}</h2><p>${C.length === 1 ? LX('Has hablado de ella en una conversación del chat, que puede repetir parte de lo que dice. ¿Quieres borrarla?', 'You talked about it in a chat conversation, which may repeat part of what it says. Do you want to delete it?') : LX(`Has hablado de ella en ${C.length} conversaciones del chat, que pueden repetir parte de lo que dice. ¿Quieres borrarlas?`, `You talked about it in ${C.length} chat conversations, which may repeat part of what it says. Do you want to delete them?`)}</p><div class="act"><button class="btn" data-close>${LX('Dejar el chat', 'Keep the chat')}</button><button class="btn pri" id="lkch">${LX('Borrar del chat', 'Delete from chat')}</button></div>`);
  d.querySelector('#lkch').onclick = () => { S.chats = S.chats.filter(c => !C.includes(c)); save(); closeModal(); toast(LX('Borrado del chat', 'Deleted from chat')); };
}
async function lkFree(id) {
  const n = S.notes[id];
  if (!n?.lk || lkShut(n)) return;
  if (id === cur && editing) commitEdit();
  const { k, w } = n.lk, was = n.lk.a || [];
  lkRename(n);
  delete n.lk;
  const used = lkUsed(''); was.forEach(x => { if (!used.has(x)) delete S.assets[x]; });
  LK.on.delete(id); LK.j.delete(id); LK.hold.delete(id);
  if (S.versions[id]) S.versions[id] = S.versions[id].filter(v => v.s).map(({ t, s }) => ({ t, s }));
  delete HIST[id]; DET.delete(id); NC.delete(id);
  FILES.vers = null; assetsDirty = true;
  lkStamp(n);
  if (id === cur) { histReset(); renderNote(); }
  renderSidebar(); if (document.body.classList.contains('lp-open')) renderList(); refreshView();
  if (await persist()) toast(LX('Ya no tiene contraseña', 'It no longer has a password'), { label: 'Deshacer', fn: () => { if (S?.notes[id] !== n) return; LK.D.has(w ? w.x : k.x) ? lkDo(id, k, w) : lkProtect(id); } });
}
/* quitarla desde fuera de la nota: si está bloqueada, pide la contraseña */
async function lkOff(id) {
  const n = S.notes[id];
  if (!n?.lk) return;
  const go = async () => { if (lkShut(n) && !((LK.hold.has(id) || await lkLoad(n)) && S?.notes[id] === n && lkShow(n))) return; await lkFree(id); };
  if (!lkShut(n) || lkCan(n)) return go();
  const d = modal(`<h2>${LX('Quitar la contraseña', 'Remove the password')}</h2><p>${LX(`Escribe la contraseña de «${esc(titleOf(n))}». Después se verá como las demás notas.`, `Write the password of “${esc(titleOf(n))}”. After that, it will be like the other notes.`)}</p><form class="lk-d">${lkPw('p1', tr('Contraseña'), 1, 1)}<div class="err" id="pe" role="alert"></div>${lkGo(LX('Quitar', 'Remove'))}</form>`);
  d.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const b = d.querySelector('.btn.pri'), i = d.querySelector('#p1'), { k, w } = n.lk;
    if (b.disabled) return;
    b.disabled = true;
    const ok = await lkTry(i.value, k);
    b.disabled = false;
    if (!ok) { d.querySelector('#pe').textContent = tr('Contraseña incorrecta.'); i.focus(); i.select(); return; }
    if (!S || !d.isConnected) return;
    closeModal(true);
    const see = id === cur;
    try { await go(); } catch (x) { toast(LX('Esta nota está dañada', 'This note is damaged')); }
    // solo se ha abierto esta: las demás siguen bloqueadas
    if (S && ![...LK.on, ...LK.hold.keys()].some(x => S.notes[x]?.lk?.k.x === k.x)) { LK.D.delete(k.x); if (w) LK.D.delete(w.x); renderSidebar(); if (document.body.classList.contains('lp-open')) renderList(); }
    if (see && S && cur === id) phSync();
  });
}
/* own: la de una nota que tiene la suya; si no, la que comparten todas */
function lkChange(n) {
  const own = n?.lk?.k.o ? n.lk.k.x : 0, mine = x => (own ? x.lk.k.x === own : !x.lk.k.o);
  const d = modal(`<h2>${LX('Cambiar la contraseña', 'Change the password')}</h2><p>${own ? LX(`Solo la de «${esc(titleOf(n))}».`, `Only the one for “${esc(titleOf(n))}”.`) : LX('La que comparten tus notas protegidas.', 'The one your protected notes share.')}</p>${lkWarn()}<form class="lk-d">${lkPw('p0', LX('La de ahora', 'Current one'), 1, 1)}${lkPw('p1', LX('La nueva', 'New one'))}${lkPw('p2', LX('Repite la nueva', 'Repeat the new one'))}<div class="err" id="pe" role="alert"></div>${lkGo(LX('Cambiar', 'Change'), 1)}</form>`);
  d.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const b = d.querySelector('.btn.pri'), er = d.querySelector('#pe'), old = d.querySelector('#p0').value;
    if (b.disabled) return;
    er.textContent = '';
    b.disabled = true;
    const Ks = new Map(lkAll().filter(mine).map(n => [n.lk.k.x, n.lk.k])), got = new Map();
    for (const k of Ks.values()) try { got.set(k.x, await lkUnwrap(old, k)); } catch (x) { /* esa nota vino con otra contraseña */ }
    b.disabled = false;
    if (!got.size) { er.textContent = LX('La de ahora no es correcta.', 'The current one is not right.'); d.querySelector('#p0').select(); return; }
    const pw = lkRead(d);
    if (!pw) return;
    b.disabled = true;
    const N = new Map();
    for (const [x, raw] of got) { const { p, q, o } = Ks.get(x), k = { ...await lkWrap(pw, raw), ...(p && { p, q }), ...(o && { o }) }; N.set(x, k); LK.D.set(k.x, await lkRaw(raw)); }
    if (!S) return;
    for (const n of lkAll()) { const k = N.get(n.lk.k.x); if (k) { n.lk = { ...n.lk, k }; if (S.notes[n.id] === n) lkStamp(n); } }
    for (const x of got.keys()) LK.D.delete(x);
    closeModal();
    if (await persist()) toast(LX('Contraseña cambiada', 'Password changed'));
    if (SETDRAW) SETDRAW('privacidad');
  });
}

/* ---------- dónde sale en la app ---------- */
/* en el menú de una nota */
const lkItems = (n, all) => (!n.lk ? [{ label: LX('Proteger con contraseña', 'Protect with a password'), ic: LKI.lock, fn: () => lkProtect(n.id) }]
  : lkShut(n) ? []
    : [{ label: LX('Bloquear ahora', 'Lock now'), ic: LKI.lock, fn: lkShutNow },
      ...(all ? [{ label: LX('Cambiar la contraseña', 'Change the password'), ic: PI.pen, fn: () => lkChange(n) }] : []),
      { label: LX('Quitar la contraseña', 'Remove the password'), ic: LKI.open, fn: () => lkOff(n.id) }]);
/* el menú de una nota cerrada: lo que se puede hacer sin abrirla */
function lkMenu(id) {
  const n = S.notes[id], here = id === cur && !document.body.classList.contains('lp-open'), list = document.body.classList.contains('lp-open');
  return [
    ...(here ? [] : [{ label: tr('Abrir'), ic: PI.notes, fn: () => openNote(id) }]),
    { label: n.pinned ? tr('Desfijar') : tr('Fijar'), ic: PI.pin, fn: () => { flagNote(n, 'pinned', !n.pinned); save(); renderList(); renderSidebar(); toast(n.pinned ? 'Nota fijada' : 'Nota desfijada'); } },
    { label: LX('Mover', 'Move'), ic: BKIN, fn: () => moveDialog(id) },
    ...(list ? [{ label: LX('Seleccionar notas', 'Select notes'), ic: PI.sel, fn: () => selStart(id) }] : []),
    { label: LX('Quitar la contraseña', 'Remove the password'), ic: LKI.open, fn: () => lkOff(id) },
    { label: n.arch ? tr('Sacar del archivo') : tr('Archivar'), ic: n.arch ? ARCO : ARCI, fn: () => archNote(id, !n.arch) },
    { label: tr('Mover a la papelera'), ic: PI.bin, danger: 1, sep: 1, fn: () => trashNote(id) }];
}
const lkSay = () => LX('Protegida con contraseña', 'Password protected');
const lkTag = (n, s = 13) => (n.lk ? sv(lkCan(n) ? LKI.open : LKI.lock, s).replace('<svg', '<svg class="lk-t"') : ''); // abierto hasta que se bloquea
/* debajo del icono de la nota abierta */
const lkHTML = n => (!n?.lk ? '' : lkShut(n) ? `<span class="lkp shut">${sv(LKI.lock, 15)}<span>${LX('Bloqueada', 'Locked')}</span></span>` : `<button class="lkp" data-lkp aria-haspopup="menu">${sv(LKI.open, 15)}<span>${LX('Protegida', 'Protected')}</span></button>`);
/* en Ajustes › Privacidad */
function lkSet(row) {
  const L = lkAll(), k = L.filter(n => S.notes[n.id] === n).length, same = !S.settings.lkEach;
  return `<h3>${LX('Notas protegidas', 'Protected notes')}</h3>${L.length
    ? row(k === 1 ? LX('1 nota con contraseña', '1 note with a password') : LX(`${k} notas con contraseña`, `${k} notes with a password`), LK.D.size ? `<button class="btn sm" data-act="lklock">${LX('Bloquear ahora', 'Lock now')}</button>` : '', LX('Se bloquean al cerrar Kerno y a los 5 minutos sin usarlo.', 'They lock when you close Kerno and after 5 minutes without using it.'))
    : row(LX('Contraseña en una nota', 'Password on a note'), '', onPhone() ? LX('Mantén pulsada una nota y elige «Proteger con contraseña».', 'Hold down a note and choose “Protect with a password”.') : LX('Haz clic derecho en una nota y elige «Proteger con contraseña».', 'Right-click a note and choose “Protect with a password”.'))}
    <label class="sw"><span><b>${LX('La misma para todas', 'The same for all')}</b><small>${same ? LX('Se pone sola al proteger otra nota.', 'It is used by itself when you protect another note.') : LX('Ahora cada nota que protejas tendrá la suya.', 'Now each note you protect will have its own.')}</small></span><input type="checkbox" data-lksame ${same ? 'checked' : ''}><i></i></label>
    ${lkK() ? row(LX('Contraseña de tus notas', 'Password of your notes'), `<button class="btn sm" data-act="lkchg">${tr('Cambiar…')}</button>`, LX('Si la olvidas, no se puede recuperar.', 'If you forget it, it cannot be recovered.')) : ''}`;
}
document.addEventListener('change', e => { if (!e.target.matches?.('[data-lksame]')) return; S.settings.lkEach = !e.target.checked; save(); e.target.closest('label').querySelector('small').textContent = e.target.checked ? LX('Se pone sola al proteger otra nota.', 'It is used by itself when you protect another note.') : LX('Ahora cada nota que protejas tendrá la suya.', 'Now each note you protect will have its own.'); });
