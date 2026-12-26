/* ---------- avisar antes ---------- */
/* «Dentista el viernes a las 5 =2h=»: al lado de una tarea, con cuánto tiempo se avisa. «=2d=» son dos días, «=30m=» media
   hora, «=1s=» una semana, «=0=» a su hora y «=no=» nunca; pueden ir varios. Sin decir nada, un día antes. */
const LEADU = { m: 'm|min|mins|minutos?|minutes?', h: 'h|hs|hrs?|horas?|hours?', d: 'd|d[ií]as?|days?', w: 's|sem|semanas?|w|wk|wks|weeks?', mo: 'mes|meses|months?' };
const LEADW = String.raw`(?:no|0|\d{1,3}\s?(?:${Object.values(LEADU).join('|')})(?:\s?\d{1,2}(?:\s?(?:min|m))?)?(?:\s(?:antes|before))?)`;
// no es un aviso si forma parte de una cuenta («x=2h=…») ni de un ==resaltado==
const LEADRE = new RegExp(String.raw`(?<![=\d])(?<!(?<![\p{L}\d])\p{L})=\s?(${LEADW})\s?=(?![=\p{L}\d])`, 'giu');
const leadOne = x => {
  const t = nrm(x).trim();
  if (t === 'no') return { u: 'no', n: 0 };
  if (t === '0') return { u: 'm', n: 0 };
  const m = t.match(/^(\d+)\s?([a-z]+)(?:\s?(\d+))?/), u = m && Object.keys(LEADU).find(k => new RegExp(`^(?:${LEADU[k].replace('[ií]', 'i')})$`).test(m[2]));
  if (!u) return null;
  return m[3] && u === 'h' ? { u: 'm', n: +m[1] * 60 + +m[3] } : { u, n: +m[1] };
};
/* los avisos que dice una línea, del más lejano al más cercano; null si no dice ninguno */
function leadsOf(text) {
  if (!text?.includes('=')) return null;
  const L = [...text.matchAll(LEADRE)].map(m => leadOne(m[1])).filter(Boolean);
  if (!L.length) return null;
  const min = l => l.n * { no: 0, m: 1, h: 60, d: 1440, w: 10080, mo: 43200 }[l.u], got = L.filter(l => l.u !== 'no');
  return got.length ? got.sort((a, b) => min(b) - min(a)).filter((l, i, A) => !i || min(l) !== min(A[i - 1])).slice(0, 4) : [];
}
const noLead = t => (t.includes('=') && t.search(LEADRE) >= 0 ? t.replace(LEADRE, ' ').replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/^\s+|\s+$/g, '') : t);
/* «2 horas antes», «un día antes». timed: la tarea tiene hora */
function leadText(l, short) {
  if (!l || l.u === 'no') return LX('sin aviso', 'no reminder');
  if (!l.n) return LX('a su hora', 'at its time');
  if (l.u === 'm' && l.n > 59) { const h = Math.floor(l.n / 60), m = l.n % 60; return LX(`${h} h${m ? ` ${m} min` : ''} antes`, `${h} h${m ? ` ${m} min` : ''} before`); }
  if (short && /^[mh]$/.test(l.u)) return LX(`${l.n} ${l.u === 'm' ? 'min' : 'h'} antes`, `${l.n} ${l.u === 'm' ? 'min' : 'h'} before`);
  const one = l.n === 1, w = { m: LX(['minuto', 'minutos'], ['minute', 'minutes']), h: LX(['hora', 'horas'], ['hour', 'hours']), d: LX(['día', 'días'], ['day', 'days']), w: LX(['semana', 'semanas'], ['week', 'weeks']), mo: LX(['mes', 'meses'], ['month', 'months']) }[l.u][one ? 0 : 1];
  return LX(`${l.n} ${w} antes`, `${l.n} ${w} before`);
}
const leadsText = (L, short) => (L.length ? L.map((l, i) => { const t = leadText(l, short); return i < L.length - 1 ? t.replace(/ (?:antes|before)$/, '') : t; }).join(LX(' y ', ' and ')) : LX('sin aviso', 'no reminder'));
const leadMark = l => (l.u === 'no' ? '=no=' : l.n ? `=${l.n}${l.u === 'w' ? LX('sem', 'w') : l.u === 'mo' ? LX('mes', 'month') : l.u === 'm' ? 'min' : l.u}=` : '=0=');
const LEADI = '<path d="M6.200 10a5.800 5.800 0 0 1 11.600 0c0 4.600 1.700 5.800 1.700 6.700H4.500c0-.9 1.700-2.100 1.700-6.700z"/><path d="M10 19.700a2.200 2.200 0 0 0 4 0"/>';
const leadChip = x => { const l = leadOne(x); return l ? `<span class="ld" data-ld title="${esc(LX('Aviso: ', 'Reminder: ') + leadText(l))}">${sv(LEADI, 13)}<span>${esc(leadText(l, 1))}</span></span>` : null; };
/* pone o quita los avisos de una línea sin tocar lo demás. L = null: el de siempre */
function leadPut(text, L) {
  const head = (text.match(PREF) || [''])[0], T = noLead(text.slice(head.length));
  return head + T + (L ? (T ? ' ' : '') + (L.length ? L.map(leadMark).join(' ') : '=no=') : '');
}
/* it: una línea de allItems(). Devuelve cómo deshacerlo. */
function leadSet(it, L) {
  const n = it && S.notes[it.n], b = n?.blocks.find(x => x.id === it.b);
  if (!b) return null;
  const old = b.text, put = t => { b.text = t; if (it.tbl) { syncCalcs(n); syncLinks(n); } stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); renderSidebar(); };
  if (it.tbl) {
    const { rows, ct } = tblData(b), R = rows.map(x => x.slice()), dc = ct.indexOf('date'), c = Math.max(0, ct.findIndex((t, k) => k !== dc && (t === 'text' || t === 'select')));
    if (!R[it.r]) return null;
    R[it.r] = R[it.r].map((x, k) => (k === c ? leadPut(x, L) : noLead(x)));
    if (!Array.isArray(b.ct) || !b.ct.length) b.ct = ct.slice();
    put(tableToMd(R));
  } else put(leadPut(old, L));
  return () => put(old);
}

/* ---------- cuándo toca avisar ---------- */
const DAYH = 5; // lo que no tiene hora se dice al ponerse con el ordenador ese día; antes de las 5 aún es la noche anterior
const dueOf = it => { const [h, m] = (it.t || '0:0').split(':').map(Number), d = new Date(it.d); return +new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m); };
/* un aviso: { at, day } — day: no es a una hora fija, sino al empezar ese día */
function leadAt(it, l) {
  const d = new Date(it.d), due = dueOf(it), back = k => new Date(d.getFullYear(), d.getMonth(), d.getDate() - k), dayAt = x => (it.t ? { at: +new Date(x.getFullYear(), x.getMonth(), x.getDate(), ...it.t.split(':').map(Number)), day: 0 } : { at: +new Date(x.getFullYear(), x.getMonth(), x.getDate(), DAYH), day: 1 });
  if (l.u === 'd') return dayAt(back(l.n));
  if (l.u === 'w') return dayAt(back(7 * l.n));
  if (l.u === 'mo') return dayAt(new Date(d.getFullYear(), d.getMonth() - l.n, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() - l.n + 1, 0).getDate())));
  return it.t ? { at: due - l.n * (l.u === 'h' ? 36e5 : 6e4), day: 0 } : dayAt(back(0));
}
/* Los avisos de una línea. def: el de siempre. seen: cuándo se apuntó; si ya había pasado el momento de avisar («mañana a las 9»,
   escrito hoy a las 10), se avisa más cerca: una hora antes, a su hora, o ese mismo día si no tiene hora. */
// lo que se hace cada pocos días no se avisa el día antes, si no se pide
const leadStd = (it, def) => (it.rep && (it.rep.u === 'd' ? it.rep.n < 7 : it.rep.u === 'x' && it.rep.days.length > 1) ? { u: 'no', n: 0 } : def);
function leadPlan(it, def0, seen = 0) {
  if (!it.d || it.done || (it.al && !it.al.length)) return [];
  const def = leadStd(it, def0), L = it.al || (def.u === 'no' ? [] : [def]);
  if (!L.length) return [];
  const P = L.map(l => leadAt(it, l)), ok = P.filter(p => p.at >= seen);
  if (ok.length) return ok;
  return [{ u: 'h', n: 1 }, { u: 'm', n: 0 }].map(l => leadAt(it, l)).filter(p => p.at >= seen).slice(0, 1);
}
