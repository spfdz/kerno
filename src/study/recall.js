/* ---------- comprobar lo que se sabe ----------
     explicar   se cuenta con palabras propias y Kerno dice qué ideas de los apuntes faltan
     fallos     las tarjetas que se han fallado, con el camino a su sitio
     chuleta    una nota con lo importante de una asignatura, lista para imprimir */

/* ---------- explicarlo con palabras propias ---------- */
const EXSTOP = new Set('para como pero este esta estos estas esto cuando donde desde hasta entre sobre porque tambien cada todo toda todos todas otro otra otros otras cual cuales quien quienes algo nada mismo misma solo puede pueden tiene tienen hacer hace hacen sido eran fueron unos unas muy mas menos segun durante mediante aunque mientras ademas entonces luego antes despues with that this these those from have been were they them then than when where which while what your into also each other only some such very more most does done their there about after before between because through during'.split(' '));
const exKeys = t => [...new Set(nrm(stripMd(String(t))).split(/[^\p{L}\p{N}]+/u).filter(w => /\d/.test(w) || (w.length > 3 && !EXSTOP.has(w))).map(w => (/\d/.test(w) ? w : w.replace(/(?:es|s)$/, '').slice(0, 6))))];
/* las líneas de una nota, o solo las que hay debajo de un título */
function exBlocks(n, b) {
  const i = b ? n.blocks.findIndex(x => x.id === b) : 0;
  if (i < 1) return n.blocks.slice(1);
  const d = n.blocks[i].text.match(/^#+/)?.[0].length || 0, e = n.blocks.findIndex((x, j) => j > i && /^#{1,6} /.test(x.text) && x.text.match(/^#+/)[0].length <= d);
  return n.blocks.slice(i + 1, e < 0 ? undefined : e);
}
/* las ideas: cada línea con algo que contar */
function exIdeas(n, b) {
  const out = [], seen = new Set(), add = (t, id, hd) => { const s = stripMd(t).replace(/^#+\s*/, '').replace(/[\u0001\u0002]/g, '').replace(/\s+/g, ' ').trim(), k = exKeys(s), h = k.join(); if (hd ? k.length : k.length > 1 && s.length > 12) if (!seen.has(h)) { seen.add(h); out.push({ t: s, b: id, k, hd }); } };
  for (const x of exBlocks(n, b)) {
    const m = x.text.match(CARD3) || x.text.match(CARD), o = blkText(x);
    if (o) { for (const l of o.split('\n')) add(l, x.id); continue; }
    if (/^(?:```|\$\$|\||@|\[\[)/.test(x.text) || x.step) continue;
    if (m) add(m[1].trim() + (/[?:.]$/.test(m[1].trim()) ? ' ' : ': ') + m[2].trim(), x.id);
    else if (/^#/.test(x.text)) add(x.text, x.id, 1);
    else for (const s of x.text.replace(/\{\{|\}\}/g, '').replace(/^(?:[-*]|\d+\.|>)\s+(?:\[[ x]\]\s*)?(?:\[![^\]]*\]\s*)?/i, '').split(/(?<=[.!?;])\s+(?=\p{Lu})/u)) add(s, x.id);
  }
  // un título solo cuenta si debajo no hay nada más que comparar
  const L = out.filter(x => !x.hd);
  return (L.length ? L : out).slice(0, 40);
}
function exMatch(I, said) {
  const K = new Set(exKeys(said));
  return I.map(x => { const m = x.k.filter(k => K.has(k)).length; return { ...x, ok: m >= Math.max(1, Math.ceil(x.k.length * (x.k.length > 7 ? 0.36 : 0.5))) }; });
}
const EXD = new Map(); // lo que se estaba contando de cada tema, por si se va a mirar algo
function exOpen(nid, bid = '', then) {
  const n = S.notes[nid], b = bid && n?.blocks.find(x => x.id === bid), I = n && !n.lk ? exIdeas(n, bid) : [];
  if (!n) return;
  if (I.length < 2) return toast(LX('Ahí hay muy poco que explicar todavía', 'There is too little to explain there yet'));
  const what = b ? stripMd(b.text).replace(/^#+\s*/, '').trim() : titleOf(n), key = nid + '|' + bid;
  if (editing) commitEdit();
  const d = modal(`<h2 translate="no">${esc(LX(`Explica «${what}»`, `Explain “${what}”`))}</h2><p>${LX('Como se lo contarías a alguien que no sabe nada. Sin mirar.', 'As you would tell someone who knows nothing about it. No peeking.')}</p><div class="exw"><textarea class="inp" id="exT" rows="8" maxlength="8000" aria-label="${LX('Tu explicación', 'Your explanation')}" placeholder="${LX('Empieza por lo más importante…', 'Start with what matters most…')}">${esc(EXD.get(key) || '')}</textarea>${EXT.say ? `<button type="button" class="ex-m" aria-label="${tr('Dictar')}" title="${tr('Dictar')}">${sv(EXT.say.ic, 20)}</button>` : ''}</div><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" data-go disabled>${LX('Comparar con mis apuntes', 'Compare with my notes')}</button></div>`);
  d.classList.add('exm');
  const T = d.querySelector('#exT'), go = d.querySelector('[data-go]'), sync = () => { EXD.set(key, T.value); go.disabled = T.value.trim().length < 12; };
  T.addEventListener('input', sync);
  sync();
  setTimeout(() => T.isConnected && T.focus(), onPhone() ? 260 : 0);
  d.querySelector('.ex-m')?.addEventListener('mousedown', e => e.preventDefault());
  d.querySelector('.ex-m')?.addEventListener('click', () => { T.focus({ preventScroll: true }); EXT.say.go(); });
  go.onclick = () => exResult(d, { n, bid, what, key, I, said: T.value.trim(), then });
}
function exResult(d, o) {
  const R = exMatch(o.I, o.said), ok = R.filter(x => x.ok), no = R.filter(x => !x.ok), p = Math.round((ok.length / R.length) * 100), C = cardsIn(o.n).filter(c => exBlocks(o.n, o.bid).some(b => b.id === c.block));
  (S.expl ||= []).push({ t: Date.now(), n: o.n.id, b: o.bid, m: ok.length, k: R.length });
  if (S.expl.length > 200) S.expl.shift();
  save();
  const li = (x, i) => `<li><button data-i="${i}" translate="no">${esc(x.t.length > 150 ? x.t.slice(0, 148) + '…' : x.t)}</button></li>`;
  d.innerHTML = `<div class="ex-t">${sbRing(p, 88)}<div><h2>${p >= 85 ? LX('Lo tienes', 'You have it') : p >= 50 ? LX('Vas bien, falta algo', 'Going well, something is missing') : LX('Aún faltan cosas', 'There is still a lot missing')}</h2><p>${LX(`Has contado ${ok.length} de ${R.length} ideas de tus apuntes.`, `You covered ${ok.length} of the ${R.length} ideas in your notes.`)}</p></div></div>
  ${no.length ? `<h3>${LX('Te ha faltado', 'What you missed')}</h3><ul class="ex-l no">${no.slice(0, 8).map(x => li(x, R.indexOf(x))).join('')}</ul>${no.length > 8 ? `<p class="small">${LX(`Y ${no.length - 8} más.`, `And ${no.length - 8} more.`)}</p>` : ''}` : ''}
  ${ok.length ? `<details class="ex-d"${no.length ? '' : ' open'}><summary>${LX('Lo que has contado', 'What you covered')} · ${ok.length}</summary><ul class="ex-l">${ok.map(x => li(x, R.indexOf(x))).join('')}</ul></details>` : ''}
  <div class="ex-ai">${EXT.explain ? `<button class="btn" data-ai>${sv(AIC.agent, 18)} ${LX('Que lo lea KernoAI', 'Let KernoAI read it')}</button>` : ''}<p class="small">${LX('Kerno busca las palabras clave de cada idea. Si lo has dicho de otra forma, dalo por bueno.', 'Kerno looks for the key words of each idea. If you said it another way, count it as right.')}</p></div>
  <div class="act"><button class="btn" data-again>${LX('Cambiarla', 'Edit it')}</button>${C.length ? `<button class="btn" data-rev>${tr('Repasar')} · ${C.length}</button>` : ''}<button class="btn pri" data-keep>${LX('Guardar', 'Keep it')}</button></div>`;
  d.scrollTop = 0;
  d.querySelector('[data-keep]').focus({ preventScroll: true, focusVisible: false });
  d.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.i) { closeModal(true); return openNote(o.n.id, { block: R[+b.dataset.i].b }); }
    if ('again' in b.dataset) { closeModal(true); return setTimeout(() => exOpen(o.n.id, o.bid, o.then), 60); }
    if ('rev' in b.dataset) { closeModal(true); return startReview({ cards: C, label: o.what, sb: sbUp(o.n.folder) }); }
    if ('keep' in b.dataset) {
      const m = mkNote([LX(`Lo que sé de ${o.what}`, `What I know about ${o.what}`), ...o.said.split(/\n+/).map(t => t.trim()).filter(Boolean), ...(no.length ? ['## ' + LX('Me ha faltado', 'What I missed'), ...no.slice(0, 12).map(x => '- ' + x.t)] : [])], { folder: o.n.folder });
      EXD.delete(o.key); save(); closeModal(true); renderSidebar();
      return toast(LX('Guardada', 'Saved'), { label: LX('Abrir', 'Open'), fn: () => openNote(m.id) });
    }
    if ('ai' in b.dataset) {
      const box = d.querySelector('.ex-ai');
      box.innerHTML = `<p class="ex-w"><span>${LX('KernoAI está leyendo tu explicación…', 'KernoAI is reading your explanation…')}</span></p>`;
      let x = null, err = '';
      try { x = await EXT.explain(o.what, o.I.map(i => '- ' + i.t).join('\n').slice(0, 7000), o.said); } catch (q) { err = q?.message === 'no-model' ? '-' : LX('KernoAI no ha podido leerlo. Prueba otra vez.', 'KernoAI could not read it. Try again.'); }
      if (!box.isConnected) return;
      const sec = (t, L, c) => (L?.length ? `<h3>${t}</h3><ul class="ex-l ${c}">${L.map(y => `<li><span translate="no">${esc(y)}</span></li>`).join('')}</ul>` : '');
      box.innerHTML = x ? `<div class="ex-r">${sv(AIC.agent, 18)}<b>KernoAI</b></div>${sec(LX('Revisa esto', 'Check this'), x.mal, 'mal')}${sec(LX('Le falta', 'It is missing'), x.falta, 'no')}${sec(LX('Muy bien', 'Very good'), x.bien, '')}${x.mal?.length || x.falta?.length || x.bien?.length ? '' : `<p>${LX('No tiene nada que corregir.', 'It has nothing to correct.')}</p>`}` : err && err !== '-' ? `<p class="small">${err}</p>` : '';
    }
  };
}

/* ---------- lo que más se falla ---------- */
/* cada tarjeta fallada en el último mes, con cuántas veces; lo que ya se ha recuperado dos veces seguidas se va */
function flList(f) {
  const M = new Map(), ok = new Map(), from = Date.now() - 30 * DAY;
  for (const l of S.log) { if (l.t < from) continue; if (l.g === 0) { M.set(l.id, (M.get(l.id) || 0) + 1); ok.set(l.id, 0); } else ok.set(l.id, (ok.get(l.id) || 0) + 1); }
  const C = sbNotes(f).flatMap(n => (n.lk ? [] : cardsIn(n)));
  return C.filter(c => (M.get(c.id) && (ok.get(c.id) || 0) < 2) || S.srs[c.id]?.f).map(c => ({ c, k: Math.max(1, M.get(c.id) || 0), t: S.srs[c.id]?.last || 0 })).sort((a, b) => b.k - a.k || b.t - a.t);
}
const flRow = ({ c, k }) => `<li><button data-fl="${c.note}|${c.block}"><span><b translate="no">${c.kind === 'tape' ? esc(c.text) : c.kind === 'qa' ? inline(c.q) : clozeHTML(c.text, c.idx, true)}</b>${c.kind === 'qa' && !c.multi ? `<small translate="no">${inline(c.a)}</small>` : ''}</span><em>${k} ${k === 1 ? LX('fallo', 'miss') : LX('fallos', 'misses')}</em></button></li>`;

/* ---------- la chuleta ----------
   Lo que tú has marcado como importante, en una nota corta: títulos, lo subrayado, lo que está en negrita, las notas
   adhesivas y las tarjetas; lo que más se falla, primero. */
/* lo que hay debajo del marcador en una hoja de un PDF */
function chuMarked(b) {
  const x = b.text && imParse(b.text)[0], a = x && S.assets[x.id];
  if (!a?.ink) return [];
  const W = a.w || 800, H = a.h || 1131, T = b.pg?.p === 'pdf' ? pdLines(b.pg) : [], out = [];
  for (const [t, R] of T) for (const [lx, ly, lw, lh] of R) {
    const S1 = a.ink.s.filter(s => s.t === 'm').map(s => dwBox(s).map((v, i) => (v / (i % 2 ? H : W)) * 1000)).filter(q => Math.min(q[3], ly + lh) - Math.max(q[1], ly) > lh * 0.35);
    if (!S1.length) continue;
    const p = Math.max(0, (Math.min(...S1.map(q => q[0])) - lx) / lw), e = Math.min(1, (Math.max(...S1.map(q => q[2])) - lx) / lw);
    if (e - p < 0.04) continue;
    let i = Math.round(p * t.length), j = Math.round(e * t.length);
    while (i > 0 && /\S/.test(t[i - 1])) i--;
    while (j < t.length && /\S/.test(t[j])) j++;
    const s = t.slice(i, j).trim();
    if (s.length > 2) out.push(s);
  }
  // lo que sigue en la línea de abajo es la misma frase
  const J = out.reduce((L, s) => { if (L.length && !/[.:;!?]$/.test(L.at(-1)) && /^\p{Ll}/u.test(s)) L[L.length - 1] += ' ' + s; else L.push(s); return L; }, []);
  return [...J, ...a.ink.s.filter(s => s.t === 'n' && s.s?.trim()).map(s => s.s.replace(/\s+/g, ' ').trim())];
}
function chuLines(f, o) {
  const N = sbNotes(f).filter(n => !n.lk && !n.chs).sort((a, b) => a.created - b.created), out = [], bad = new Map(flList(f).map(x => [x.c.id, x.k])), have = new Set(), put = (L, t) => { const k = nrm(stripMd(t)); if (k && !have.has(k)) { have.add(k); L.push(t); } };
  if (o.bad) { const L = []; for (const [id] of bad) { const c = N.flatMap(cardsIn).find(x => x.id === id); if (c && c.kind !== 'tape' && !c.multi && !c.rev && L.length < 8) put(L, '- ' + (c.kind === 'qa' ? `**${c.q}** ${c.a}` : c.text.replace(/\{\{(.+?)\}\}/g, '**$1**'))); } if (L.length) out.push('## ' + LX('Lo que más fallas', 'What you miss most'), ...L); }
  for (const n of N) {
    const L = [];
    for (const b of n.blocks.slice(1)) {
      if (b.pg || /^!\[/.test(b.text)) { if (o.mark) for (const t of chuMarked(b)) put(L, '- ' + t.replace(/::/g, ':')); continue; }
      if (/^(?:```|\$\$|\|)/.test(b.text)) { if (/^\$\$/.test(b.text) && o.mark) put(L, b.text); continue; }
      if (/^#{1,6} /.test(b.text)) { if (o.head) { if (L.length && /^### /.test(L.at(-1))) L.pop(); L.push('### ' + b.text.replace(/^#+\s*/, '')); } continue; }
      const m = b.text.match(CARD3) || b.text.match(CARD);
      if (m) { if (o.card) put(L, `- **${m[1].trim()}** ${m[2].trim()}`); continue; }
      if (/\{\{.+?\}\}/.test(b.text)) { if (o.card) put(L, '- ' + b.text.replace(/^(?:[-*]|\d+\.)\s+/, '').replace(/\{\{(.+?)\}\}/g, '**$1**')); continue; }
      if (o.mark) { const s = b.text.replace(/^(?:[-*]|\d+\.)\s+(?:\[[ x]\]\s*)?/i, ''); if (/==.+?==/.test(s) || /^> \[!/.test(b.text)) put(L, '- ' + s.replace(/^> \[![^\]]*\]\s*/, '').replace(/\n+/g, ' ')); else if (/\*\*.+?\*\*/.test(s) && s.length < 220) put(L, '- ' + s); }
    }
    if (L.length && /^### /.test(L.at(-1))) L.pop();
    if (L.some(t => !/^### /.test(t))) out.push('## ' + titleOf(n).replace(/^#+\s*/, ''), ...L);
  }
  return out;
}
function chuOpen(f) {
  const v = (S.settings.chs ||= { head: 1, mark: 1, card: 1, bad: 1 }), name = folderName(f), K = [['bad', LX('Lo que más fallas, primero', 'What you miss most, first')], ['head', LX('Los títulos', 'The headings')], ['mark', LX('Lo subrayado, en negrita y las notas adhesivas', 'What is highlighted, bold or on sticky notes')], ['card', LX('Las tarjetas, con su respuesta', 'The cards, with their answers')]];
  const d = modal(`<h2>${LX('Chuleta de', 'Cheat sheet for')} <span translate="no">${esc(name)}</span></h2><p>${LX('Lo importante de todos tus apuntes en una sola nota, para leerla o imprimirla.', 'What matters from all your notes in a single one, to read or to print.')}</p><div class="chu-o">${K.map(([k, l]) => `<label class="sw"><span><b>${l}</b></span><input type="checkbox" data-k="${k}"${v[k] ? ' checked' : ''}><i></i></label>`).join('')}</div><p class="small chu-n" role="status"></p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" data-go autofocus>${LX('Crear', 'Make it')}</button></div>`);
  let L = [];
  const sum = () => { L = chuLines(f, v); const k = L.filter(t => !/^#{2,3} /.test(t)).length; const h = Math.max(1, Math.ceil(L.join('\n').length / 2600)); d.querySelector('.chu-n').textContent = k ? `${k} ${k === 1 ? LX('punto', 'point') : LX('puntos', 'points')} · ${h === 1 ? LX('cabe en una hoja', 'fits on one page') : LX(`unas ${h} hojas`, `about ${h} pages`)}` : LX('Aún no hay nada marcado: subraya o haz tarjetas en tus apuntes.', 'Nothing is marked yet: highlight or make cards in your notes.'); d.querySelector('[data-go]').disabled = !k; };
  sum();
  d.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; v[k] = e.target.checked ? 1 : 0; save(); sum(); });
  d.querySelector('[data-go]').onclick = () => {
    const old = notesList().find(n => n.chs === f), t = LX(`Chuleta de ${name}`, `Cheat sheet for ${name}`), n = old || mkNote([t], { folder: f });
    if (old) maybeVersion(old, true); // la de antes queda en su historial
    n.chs = f;
    n.blocks = [n.blocks[0], ...L.map(text => ({ id: uid(), text, indent: 0 })), { id: uid(), text: '', indent: 0 }];
    NC.delete(n.id); stamp(n);
    save(); closeModal(true); renderSidebar(); openNote(n.id);
    toast(old ? LX('Chuleta puesta al día', 'Cheat sheet updated') : LX('Chuleta lista', 'Cheat sheet ready'), { label: 'PDF', fn: () => exportPdf() });
  };
}
