/* ---------- los modos y las piezas ----------
   Kerno está hecho de piezas que se encienden y se apagan. Un modo es una forma de empezar: Completo las trae todas y Simple,
   lo esencial. Lo que cada uno cambia a su gusto se guarda aparte, en S.settings.pc = { pieza: 0 | 1 },
   y apagar una pieza no borra nada: solo deja de verse. */
const PIECES = [
  ['home', 'Tareas y calendario', 'Tasks and calendar', 'Inicio, con lo de hoy, el mes y lo pendiente.', 'Home, with today, the month and what is pending.', '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>'],
  ['rev', 'Repaso', 'Review', 'Tarjetas que vuelven justo antes de que las olvides.', 'Cards that come back just before you forget them.', '<rect x="4" y="7.500" width="12.500" height="12.500" rx="2.500"/><path d="M8.500 4H17a3 3 0 0 1 3 3v8.500"/>'],
  ['tpl', 'Plantillas', 'Templates', 'Notas ya preparadas que calculan y avisan.', 'Ready-made notes that calculate and remind.', '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>'],
  ['ai', 'KernoAI', 'KernoAI', 'Escribir, resumir y preguntar a tus notas.', 'Write, summarise and ask your notes.', null],
  ['voice', 'Dictado', 'Dictation', 'Hablas y Kerno lo escribe.', 'You speak and Kerno writes it.', '<rect x="9" y="3" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'],
  ['more', 'Más bloques', 'More blocks', 'Gráficos, tableros, fórmulas, código y recuadros en el menú +.', 'Charts, boards, formulas, code and callouts in the + menu.', '<path d="M5 20V11M12 20V4M19 20v-6"/>'],
  ['ideas', 'Ideas y sugerencias', 'Ideas and suggestions', 'Etiquetas junto a lo que Kerno detecta y la lista de ideas.', 'Labels next to what Kerno finds, and the list of ideas.', '<path d="M9 18h6M10 21h4M8.500 15c-1.600-1.200-2.500-3-2.500-5a6 6 0 0 1 12 0c0 2-.900 3.800-2.500 5z"/>'],
  ['tags', 'Etiquetas', 'Tags', 'Agrupar notas con #palabras.', 'Group notes with #words.', '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>'],
];
const MODES = {
  full: ['Completo', 'Full', 'Todo lo que sabe hacer Kerno.', 'Everything Kerno can do.', PIECES.map(p => p[0])],
  simple: ['Simple', 'Simple', 'Abres y escribes. Una hoja y tus notas, nada más.', 'Open it and write. A page and your notes, nothing else.', ['home', 'rev', 'tpl', 'voice']],
};
const modeOf = () => (S && MODES[S.settings.mode] ? S.settings.mode : 'full');
const uses = k => { const v = S?.settings.pc?.[k]; return v == null ? MODES[modeOf()][4].includes(k) : !!v; };
const pieceOn = k => (k !== 'ai' || !!EXA.chat) && (k !== 'voice' || !!EXA.dictate); // en la web no hay ni IA ni dictado
const PCI = p => p[5] || AIC.agent;

/* lo que añade la app de escritorio se quita entero cuando se apaga: el resto de Kerno ya sabe estar sin ello */
const EXA = {}, EXK = { ai: ['chat', 'askNote', 'askSel', 'askNotes', 'bsbar'], voice: ['dictate', 'say', 'audBtn', 'afterVoice'] };
function pcApply() {
  for (const k in EXK) for (const f of EXK[k]) { if (EXT[f]) EXA[f] = EXT[f]; if (!EXA[f]) continue; if (uses(k)) EXT[f] = EXA[f]; else delete EXT[f]; }
  for (const [k] of PIECES) document.body.classList.toggle('no-' + k, !uses(k));
  document.body.dataset.kmode = modeOf();
}
/* los comandos de una pieza apagada no estorban en los menús; si se escribe su nombre, aparecen */
const PCMD = { rev: 'card cloze review queue exam', tpl: 'tpl', ai: 'chat aiask2 aiwrite aisum aiorg aiask aicards aipdf', voice: 'dictate', more: 'board chart progress toggle cinfo ctip cwarn code math imath hr h3 icode audio file time up down' };
const POFF = Object.fromEntries(Object.entries(PCMD).flatMap(([k, l]) => l.split(' ').map(c => [c, k])));
const cmdOn = (c, q) => { const k = POFF[c.id]; return !k || uses(k) || (!!q && k !== 'ai' && k !== 'voice'); };

function pcSet(k, on) {
  const s = S.settings, pc = (s.pc ||= {});
  if (on === MODES[modeOf()][4].includes(k)) delete pc[k]; else pc[k] = on ? 1 : 0;
  if (!Object.keys(pc).length) delete s.pc;
  pcRun();
}
function modeSet(m) { S.settings.mode = m; delete S.settings.pc; pcRun(); }
/* se ve al momento en todo lo que está a la vista */
function pcRun() {
  save();
  pcApply();
  if (!uses('ai')) EXT.closeAI?.();
  if (!uses('ai') && $('#cx')) EXT.chatClose?.();
  if (!uses('rev') && mode === 'review') setMode('write', true);
  if (VW.open && ((VW.tab === 'ideas' && !uses('ideas')) || (VW.tab === 'study') !== (homeTab() === 'study') || (!onPhone() && !hasHome()))) hasHome() && !simOn() ? openView() : closeView(true);
  if (filt.kind === 'tag' && !uses('tags')) filt = { kind: 'all' };
  DET.clear();
  renderSidebar();
  if (!editing) renderNote();
  if (VW.open) renderView();
  if (document.body.classList.contains('lp-open')) renderList();
  if (onPhone()) { PH.lang = ''; phSync(); }
  setTimeout(moveInd, 0);
}

/* ---------- elegir ---------- */
/* cada modo se reconoce por cómo queda la pantalla */
const MDP = {
  full: '<rect class="p" x="6" y="8" width="26" height="54" rx="3"/><path class="i" d="M11 16h12M11 23h15M11 30h11M11 37h14M11 44h10"/><rect class="p" x="37" y="8" width="77" height="54" rx="3"/><path class="t" d="M44 18h30"/><path class="i" d="M44 26h56M44 32h48"/><rect class="s" x="44" y="38" width="30" height="17" rx="2"/><path class="a" d="M49 51v-5M55 51v-9M61 51v-6M67 51v-10"/><rect class="s" x="79" y="38" width="28" height="17" rx="2"/><path class="i" d="M84 44h17M84 49h12"/>',
  simple: '<rect class="p" x="24" y="8" width="72" height="54" rx="3"/><path class="t" d="M34 20h30"/><path class="i" d="M34 31h50M34 38h44M34 45h48M34 52h22"/>',
};
const modeCards = cur => `<div class="mds" role="radiogroup" aria-label="${LX('Modo', 'Mode')}">${Object.entries(MODES).map(([k, [es, en, d, e]]) => `<button type="button" class="md${k === cur ? ' on' : ''}" role="radio" aria-checked="${k === cur}" data-mode="${k}"><svg viewBox="0 0 120 70" aria-hidden="true">${MDP[k]}</svg><span><b>${LX(es, en)}</b><small>${LX(d, e)}</small></span></button>`).join('')}</div>`;
SET_GROUPS[0][1].unshift(['modo', 'Tu Kerno']);
SET_DESC.modo = 'Elige cómo empezar y quédate solo con lo que usas.';
SET_ICON.modo = '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.500 13.500v6M13.500 16.500h6"/>';
const setModo = () => `${modeCards(modeOf())}<h3>${LX('Qué quieres ver', 'What you want to see')}</h3><p class="small mdn">${LX('Apagar algo no borra nada: vuelve tal como estaba al encenderlo.', 'Turning something off deletes nothing: turn it on and it is back as it was.')}</p>${PIECES.filter(p => pieceOn(p[0])).map(p => `<label class="sw pc"><i class="pci">${sv(PCI(p), 20)}</i><span><b>${LX(p[1], p[2])}</b><small>${LX(p[3], p[4])}</small></span><input type="checkbox" data-pc="${p[0]}" ${uses(p[0]) ? 'checked' : ''}><i></i></label>`).join('')}${S.settings.pc ? `<button class="lnk2 mdr" data-act="pcreset">${LX(`Dejar «${MODES[modeOf()][0]}» como venía`, `Put “${MODES[modeOf()][1]}” back as it was`)}</button>` : ''}`;
EXT.act.pcreset = (a, redraw) => { delete S.settings.pc; pcRun(); redraw(); };
