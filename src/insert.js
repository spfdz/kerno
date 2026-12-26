/* ---------- añadir algo a la nota ----------
   El botón + (arriba en el ordenador, abajo a la derecha en el móvil y la tableta, o sobre el teclado) abre el mismo menú
   que «/», con lo que más se busca dibujado arriba. Y un gráfico empieza por lo que se quiere enseñar, no por su nombre. */
const insP = d => `<svg viewBox="0 0 72 44" aria-hidden="true">${d}</svg>`;
const insBars = (L, w = 8) => L.map(([x, h, c]) => `<rect x="${x}" y="${38 - h}" width="${w}" height="${h}" rx="2" class="${c || 'a'}"/>`).join('');
const INSP = {
  chart: insP(insBars([[15, 13], [27, 22], [39, 17], [51, 30]])),
  table: insP('<rect x="13" y="8" width="46" height="28" rx="4" class="l"/><path d="M13 17h46M13 26.500h46M30 8v28" class="l"/><path d="M14 9h44v7.500H14z" class="s"/>'),
  img: insP('<rect x="14" y="7" width="44" height="30" rx="5" class="s"/><circle cx="27" cy="17" r="3.500" class="b"/><path d="M16 35l12-11 8 7 9-10 13 13a4 4 0 0 1-3 2H19a4 4 0 0 1-3-1z" class="a"/>'),
  task: insP('<rect x="16" y="9" width="10" height="10" rx="3" class="a"/><path d="m18.600 14 1.900 1.900 3.300-3.700" class="w"/><path d="M32 14h24" class="l"/><rect x="16.750" y="25.750" width="8.500" height="8.500" rx="2.500" class="l"/><path d="M32 30h17" class="l"/>'),
  ul: insP('<circle cx="18" cy="12" r="2.500" class="a"/><circle cx="18" cy="22" r="2.500" class="a"/><circle cx="18" cy="32" r="2.500" class="a"/><path d="M27 12h28M27 22h20M27 32h25" class="l"/>'),
  repeat: insP('<rect x="14" y="14" width="14" height="14" rx="4" class="a"/><path d="m18 21 2.400 2.400 4-4.800" class="w"/><path d="M38 17a8 8 0 0 1 14-2M53 27a8 8 0 0 1-14 2" class="l"/><path d="M52.500 9.500V15H47M38.500 34.500V29H44" class="l"/>'),
  board: insP('<rect x="11" y="8" width="15" height="28" rx="3.500" class="s"/><rect x="28.500" y="8" width="15" height="28" rx="3.500" class="s"/><rect x="46" y="8" width="15" height="28" rx="3.500" class="s"/><rect x="14" y="12" width="9" height="7" rx="1.500" class="a"/><rect x="14" y="21.500" width="9" height="7" rx="1.500" class="a"/><rect x="31.500" y="12" width="9" height="7" rx="1.500" class="a"/>'),
  progress: insP('<rect x="12" y="18" width="48" height="8" rx="4" class="s"/><rect x="12" y="18" width="31" height="8" rx="4" class="a"/>'),
  tpl: insP('<rect x="24" y="5" width="26" height="34" rx="4" class="l"/><path d="M29 12h11M29 18h16" class="l"/><rect x="29" y="24" width="16" height="9" rx="2" class="a"/>'),
};
const INS_TOP = ['chart', 'table', 'img', 'board', 'task', 'tpl'];
// sin gráficos o sin plantillas, su sitio es para lo que más se usa
const insTop = () => { const L = INS_TOP.filter(id => cmdOn({ id })), more = ['ul', 'repeat', 'h1']; while (L.length < 6) L.push(more.shift()); return L; };
const INS_N = { tpl: () => LX('Plantilla', 'Template') };

/* pone el cursor en una línea que admita cosas y abre el menú */
function openAdd() {
  const n = S.notes[cur];
  if (!n || mode !== 'write') return;
  if (M.mode && M.ctx?.btn) return closeMenu();
  let t = document.querySelector('#blocks .editing textarea.ed');
  if (!t || t._wrap || !t._i) {
    if (editing) commitEdit();
    const at = LASTED && LASTED.note === cur ? n.blocks.findIndex(x => x.id === LASTED.id) : -1, was = at > 0 ? n.blocks[at] : null, end = n.blocks.at(-1);
    let b = was && !SOLID(was.text) && !was.toggle ? was : n.blocks.length > 1 && !end.text.trim() && !end.toggle ? end : null;
    if (!b) { b = { id: uid(), text: '', indent: 0 }; n.blocks.splice(at > 0 ? at + 1 : n.blocks.length, 0, b); touch(); renderNote(); }
    editBlock(b.id, 'end');
    t = document.querySelector('#blocks .editing textarea.ed');
    if (!t) return;
  }
  openInsert(t);
}
function openInsert(t) {
  openSlash(t, t.selectionStart);
  M.ctx.btn = 1;
  filterSlash('');
  const p = caretXY(t, t.selectionStart);
  place($('#menu'), p.x - 8, p.y, p.h);
}

/* ---------- un gráfico nuevo ---------- */
const CH_ASK = [
  ['bar', 'Barras', 'Bars', 'Comparar cantidades', 'Compare amounts', '<rect x="10" y="7" width="50" height="7" rx="2" class="a"/><rect x="10" y="18.500" width="34" height="7" rx="2" class="a"/><rect x="10" y="30" width="22" height="7" rx="2" class="a"/>'],
  ['col', 'Columnas', 'Columns', 'Por meses o por días', 'By month or by day', insBars([[10, 14], [22, 20], [34, 16], [46, 27], [58, 31]])],
  ['line', 'Línea', 'Line', 'Ver si sube o baja', 'See if it goes up or down', '<path d="M8 32 21 23l11 5 14-16 18-3v28H8z" class="s"/><path d="M8 32 21 23l11 5 14-16 18-3" class="k"/>'],
  ['donut', 'Anillo', 'Ring', 'Repartir un total', 'Share out a total', '<g fill="none" stroke-width="7"><circle cx="36" cy="22" r="13.500" class="ks"/><path d="M36 8.500a13.500 13.500 0 1 1-12.900 17.500" class="ka"/><path d="M23.100 26A13.500 13.500 0 0 1 30 10" class="kb"/></g>'],
  ['compare', 'Comparar', 'Compare', 'Dos cosas a la vez', 'Two things at once', insBars([[12, 20, 'b'], [20, 27], [33, 13, 'b'], [41, 22], [54, 25, 'b'], [62, 17]], 7).replace(/x="(\d+)"/g, (m, x) => `x="${x - 4}"`)],
  ['kpi', 'Cifras', 'Figures', 'Números en grande', 'Numbers, big', '<text x="10" y="29" class="n">128</text><path d="M52 13h13M52 22h9M52 31h11" class="l"/>'],
  ['progress', 'Progreso', 'Progress', 'Lo que llevas hecho', 'What is done so far', '<rect x="8" y="17" width="56" height="9" rx="4.500" class="s"/><rect x="8" y="17" width="37" height="9" rx="4.500" class="a"/>'],
];
/* «Luz 40, agua 25 y gas 30»: cada cosa con su número */
function chWords(s) {
  const R = String(s).split(/[\n;]+|,(?!\d)|\s+(?:y|and)\s+/i).map(x => x.trim()).filter(Boolean).map(x => x.match(/^(.*?\S)[\s:=\t]+([-+]?[€$£]?\s?\d[\d.,]*\s*(?:k?€|%|\$|£|kg|km|cm|min|h|g|l)?)\.?$/i)).filter(m => m && chNum(m[2]) != null).map(m => [m[1].replace(/[:=]$/, '').trim().replace(/^./, c => c.toUpperCase()), m[2].trim()]);
  return R.length ? [chHead(), ...R] : null;
}
function chartAsk(b) {
  const n = S.notes[cur], T = n.blocks.filter(x => isTbl(x) && dataRows(tblData(x).rows).some(r => r.some(y => y.trim()))).slice(0, 6);
  const d = modal(`<h2>${LX('¿Qué quieres enseñar?', 'What do you want to show?')}</h2><div class="ck">${CH_ASK.map(([k, es, en, e2, n2, p], i) => `<button type="button" data-ck="${k}"${i ? '' : ' autofocus'}>${insP(p)}<b>${LX(es, en)}</b><small>${LX(e2, n2)}</small></button>`).join('')}</div>${T.length ? `<h4>${LX('Con los datos de una tabla de esta nota', 'With the data of a table in this note')}</h4><div class="ck-t">${T.map(t => `<button type="button" data-ckt="${t.id}">${sv(CMDI.table, 17)}<span>${esc(tableName(n, t))}</span></button>`).join('')}</div>` : ''}<h4>${LX('O escribe los datos seguidos', 'Or write the data in a row')}</h4><form class="ck-w"><input class="inp" maxlength="1000" autocomplete="off" enterkeyhint="done" placeholder="${onPhone() ? LX('Luz 40, agua 25', 'Power 40, water 25') : LX('Luz 40, agua 25, internet 30', 'Power 40, water 25, internet 30')}" aria-label="${LX('Los datos', 'The data')}"><button class="btn pri" disabled>${LX('Crear', 'Create')}</button></form><p class="ck-e" hidden></p>`);
  d.classList.add('ckm');
  const I = d.querySelector('.ck-w input'), go = d.querySelector('.ck-w .btn'), er = d.querySelector('.ck-e');
  const say = () => { const R = chWords(I.value), v = I.value.trim(); go.disabled = !v; er.hidden = !v; er.textContent = R ? LX(`${R.length - 1} ${R.length === 2 ? 'dato' : 'datos'}: ${R.slice(1, 5).map(r => r[0]).join(', ')}${R.length > 5 ? '…' : ''}`, `${R.length - 1} ${R.length === 2 ? 'item' : 'items'}: ${R.slice(1, 5).map(r => r[0]).join(', ')}${R.length > 5 ? '…' : ''}`) : v ? LX('Pon cada cosa con su número: Luz 40, agua 25', 'Each thing with its number: Power 40, water 25') : ''; return R; };
  I.addEventListener('input', say);
  I.addEventListener('paste', e => { const t = e.clipboardData?.getData('text') || ''; if (!/[\n\t]/.test(t)) return; e.preventDefault(); I.value = t.trim().split(/\r?\n/).map(x => x.replace(/\t+/g, ' ')).join('; '); say(); });
  d.querySelector('.ck-w').addEventListener('submit', e => { e.preventDefault(); const R = say(); if (!R) return I.focus(); closeModal(true); const id = chNew(b, bestChart(R).type || 'bar', R); setTimeout(() => blockEl(id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); });
  d.addEventListener('click', e => {
    const k = e.target.closest('[data-ck]'), t = e.target.closest('[data-ckt]');
    if (k) { closeModal(true); chNew(b, k.dataset.ck); }
    if (t) { closeModal(true); chartFrom(n.blocks.find(x => x.id === t.dataset.ckt), b); }
  });
  // con las flechas se va de una a otra
  d.querySelector('.ck').addEventListener('keydown', e => {
    const L = [...d.querySelectorAll('[data-ck]')], i = L.indexOf(document.activeElement), c = Math.max(1, Math.round(d.querySelector('.ck').clientWidth / (L[0].offsetWidth + 10))), s = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: c, ArrowUp: -c }[e.key];
    if (i < 0 || !s) return;
    e.preventDefault();
    L[Math.max(0, Math.min(L.length - 1, i + s))].focus();
  });
}

/* ---------- los botones ---------- */
const addBt = document.createElement('button');
addBt.id = 'addBtn';
addBt.className = 'ib chrome';
addBt.innerHTML = sv('<path d="M12 5v14M5 12h14"/>', 19);
$('#srchBtn').before(addBt);
addBt.addEventListener('mousedown', e => e.preventDefault());
addBt.addEventListener('click', openAdd);
function addLabels() {
  const key = LANG + onPhone() + uses('more') + uses('tpl');
  if (addBt._k === key) return;
  addBt._k = key;
  addBt.title = LX('Añadir a la nota', 'Add to the note');
  addBt.setAttribute('aria-label', addBt.title);
  const h = $('#hint');
  h.innerHTML = `${uses('tpl') ? `<button data-a="tpl">${sv(PI.tpl, 17)}${LX('Plantilla', 'Template')}</button>` : ''}${uses('more') ? `<button data-a="chart">${sv(CMDI.chart, 17)}${LX('Gráfico', 'Chart')}</button>` : ''}<button data-a="img">${sv(PI.img, 17)}${LX('Imágenes', 'Pictures')}</button>${onPhone() ? '' : `<button data-a="add">${sv(PI.plus, 17)}${LX('Más', 'More')}</button><span>${LX('o escribe <kbd>/</kbd>', 'or type <kbd>/</kbd>')}</span>`}`;
}
