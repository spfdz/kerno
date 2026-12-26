/* ---------- las tarjetas de un cuaderno ----------
   Van en el propio cuaderno, detrás de las hojas: así es un mazo más del repaso. */
const nbDeck = n => n.blocks.slice(1).filter(b => !b.pg && b.text.includes('::'));
function nbCardAdd(n, L) { n.blocks.push(...L.map(c => ({ id: uid(), text: `${c.q.replace(/::/g, ':').replace(/\n+/g, ' ').trim()} :: ${c.a.replace(/::/g, ':').replace(/\n+/g, ' ').trim()}`, indent: 0 }))); NC.delete(n.id); stamp(n); save(); renderSidebar(); if (n.id === cur && !n.nb && !editing) renderNote(); }
function nbCards(n, a0 = '') {
  const d = modal(`<h2>${n.nb ? LX('Tarjetas del cuaderno', 'Notebook cards') : LX('Tarjetas de la nota', 'Note cards')}</h2><form class="nb-cf"><label for="ncq">${LX('Pregunta', 'Question')}</label><input class="inp" id="ncq" maxlength="240" autocomplete="off" autofocus><label for="nca">${LX('Respuesta', 'Answer')}</label><textarea class="inp" id="nca" rows="2" maxlength="400">${esc(a0)}</textarea><button class="btn pri">${LX('Añadir', 'Add')}</button></form><div class="nb-cl"></div><div class="act"></div>`), q = d.querySelector('#ncq'), a = d.querySelector('#nca');
  d.classList.add('nbk-m');
  const draw = () => {
    const L = nbDeck(n);
    d.querySelector('.nb-cl').innerHTML = L.map(b => { const m = b.text.split(/\s*:{2,3}\s*/); return `<div translate="no"><p><b>${inline(m[0])}</b><span>${inline(m[1] || '')}</span></p><button data-cd="${b.id}" aria-label="${LX('Quitar', 'Remove')}">${sv(PI.x, 17)}</button></div>`; }).join('');
    d.querySelector('.act').innerHTML = `${EXT.nbCards && !a0 ? `<button class="btn" data-ca>${sv(AIC.agent, 17)} ${LX('Crear con KernoAI', 'Create with KernoAI')}</button>` : ''}${L.length ? `<button class="btn" data-cx>${LX('Examen', 'Exam')}</button><button class="btn" data-cr>${tr('Repasar')}</button>` : `<button class="btn" data-close>${tr('Cerrar')}</button>`}`;
  };
  draw();
  d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const x = q.value.trim(), y = a.value.trim(); if (!x) return q.focus(); if (!y) return a.focus(); nbCardAdd(n, [{ q: x, a: y }]); q.value = a.value = ''; a0 = ''; draw(); q.focus(); });
  a.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); d.querySelector('form').requestSubmit(); } });
  d.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (b?.dataset.cd) { n.blocks = n.blocks.filter(x => x.id !== b.dataset.cd); stamp(n); save(); renderSidebar(); if (n.id === cur && !n.nb) renderNote(); return draw(); }
    if (b && 'ca' in b.dataset) {
      b.disabled = true;
      b.lastChild.textContent = ' ' + LX('Leyendo las hojas…', 'Reading the pages…');
      if (DW?.nb) await nbSave();
      // lo escrito a mano que aún no se ha leído, para que KernoAI también lo tenga
      if (ocHas() && S.settings.ocr !== false) for (const p of nbPages(n).slice(-30)) { const id = imParse(p.text)[0]?.id; if (id && ocNew(id)) try { await ocRead(id); } catch (x) { if (OC.off) break; } }
      if (!d.isConnected) return;
      if (nbPages(n).map(blkText).join(' ').trim().length < 40) { draw(); return toast(LX('Escribe un poco más en el cuaderno para que KernoAI pueda hacer tarjetas', 'Write a little more in the notebook so KernoAI can make cards')); }
      closeModal(true);
      return setTimeout(() => EXT.nbCards(n), 200);
    }
    if (b && ('cx' in b.dataset || 'cr' in b.dataset)) { closeModal(true); if (DW) await nbClose(); 'cx' in b.dataset ? pxSetup(n.id) : startReview({ note: n.id }); }
  });
}
