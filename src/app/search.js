/* ---------- buscador central ----------
   Cada nota sale una vez, con las líneas donde está lo que se busca. Qué encaja y en qué orden lo dice search-match.js; lo que
   pasa al tocar un resultado, seek.js. Los filtros van en P.f y se ponen con un toque; escritos (#etiqueta, in:, is:) también. */
const P={cmd:false,idx:0,res:[],words:[],K:[],f:{},open:new Set(),cap:30};
const pfOn=()=>Object.keys(P.f).filter(k=>P.f[k]).length;
function openPalette(q='',f=null){selEnd();if(editing)commitEdit();markStep('search');P.cmd=f==='cmds';P.f=f&&typeof f==='object'?{...f}:{};P.open.clear();P.cap=30;$('#pal').hidden=false;const i=$('#pq');i.placeholder=onPhone()?LX('Busca en tus notas','Search your notes'):tr('Busca notas, tareas o comandos');i.value=q;i.focus();i.select();runSearch()}
function closePalette(stay){const was=!$('#pal').hidden;$('#pal').hidden=true;if(was&&onPhone()){$('#pq').blur();PH.q={q:$('#pq').value,f:P.cmd?'cmds':{...P.f}}}if(was&&stay!==1&&$('#mdl').hidden&&!editing&&(!document.activeElement||document.activeElement===document.body||document.activeElement.closest('#pal')))setTimeout(()=>{const a=document.activeElement;if(!editing&&$('#mdl').hidden&&$('#pal').hidden&&(!a||a===document.body||a.closest('#pal')))backToEditor()},0)}
function fuzzy(q,t){let i=0;for(const ch of t)if(ch===q[i])i++;return i===q.length&&q.length>2}
const nf=s=>nrm(s).replace(/\s+/g,'');
function parseQ(raw){const q={words:[],tags:[],folder:null,is:new Set()};const r=raw.replace(/"([^"]+)"/g,(_,p)=>{q.words.push({w:nrm(p).trim(),ph:1});return ' '});
 for(const t of r.split(/\s+/).filter(Boolean)){let m;if(m=t.match(/^#(.+)/))q.tags.push(nrm(m[1]));else if(m=t.match(/^in:(.+)$/i))q.folder=nf(m[1]);else if(m=t.match(/^is:(.+)$/i))q.is.add(nrm(m[1]));else if(!/^(#|in:|is:)$/i.test(t))for(const w of nrm(t).split(/[^\p{L}\p{N}\-_/.@+%€$]+/u)){const x=w.replace(/^[-_/.]+|[-_/.]+$/g,'');if(x)q.words.push(x)}}return q}
const qIs=(q,re)=>[...q.is].some(x=>re.test(x));
function noteOk(n,q){if(!n)return false;if(q.folder&&!nf(n.folder).includes(q.folder))return false;if(qIs(q,/^(fijad|pin|favorit)/)&&!n.pinned)return false;
 if(q.tags.length){const ts=tagsOf(n).map(nrm);if(!q.tags.every(t=>ts.some(x=>x.startsWith(t))))return false}
 if(qIs(q,/^(tarjet|card)/)&&!cardsOf(n).length)return false;return true}
function openTasks(){const out=[];for(const n of notesList())n.blocks.forEach((b,i)=>{if(i===0||ofGuide(n,b))return;const inf=blockInfo(b.text);if(inf.type==='task'&&!inf.checked&&!repOn(b))out.push({n,b,t:inf.content})});return out.sort((a,b)=>b.n.updated-a.n.updated)}
const NC=new Map();function ntext(n){let sl=0;for(const b of n.blocks)sl+=b.text.length;let c=n.lk?null:NC.get(n.id);if(!c||c.u!==n.updated||c.sl!==sl||c.len!==n.blocks.length){const pl=n.blocks.map(b=>{const o=blkText(b);return o?[...imParse(b.text).map(x=>x.alt),...o.split('\n')].filter(Boolean).join(' · '):stripMd(b.text)});c={u:n.updated,sl,len:n.blocks.length,pl,nb:pl.map(nrm),t:nrm(titleOf(n))};c.all=nrm(pl.join(' ')+' '+n.folder);if(!n.lk)NC.set(n.id,c)}return c}
function warmNC(){const ids=Object.keys(S.notes);let k=0;const step=dl=>{if(!S)return;const end=performance.now()+12;while(k<ids.length&&performance.now()<end){const n=S.notes[ids[k++]];if(n)ntext(n)}if(k<ids.length)(window.requestIdleCallback||setTimeout)(step)};(window.requestIdleCallback||setTimeout)(step)}

/* ---------- los filtros ---------- */
const PDATE={today:['Hoy','Today',0],week:['Últimos 7 días','Last 7 days',6],month:['Últimos 30 días','Last 30 days',29],year:['Este año','This year',-1]};
const pfSince=k=>k==='year'?+new Date(new Date().getFullYear(),0,1):dayStart()-PDATE[k][2]*DAY;
/* lo que puede contener una nota: cómo se llama, su icono y qué líneas lo son */
const PHAS={task:['Tareas sin hacer','Open tasks','<rect x="5" y="5" width="14" height="14" rx="4"/>',(n,b)=>{if(ofGuide(n,b)||repOn(b))return false;const f=blockInfo(b.text);return f.type==='task'&&!f.checked}],
 pic:['Fotos','Photos','<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="9" cy="10" r="1.500"/><path d="M5 17l4.500-4 3 2.500L16 12l4 4"/>',(n,b)=>blockInfo(b.text).type==='img'],
 tab:['Tablas','Tables','<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="M4 10h16M10 10v9"/>',(n,b)=>isTbl(b)],
 chart:['Gráficos','Charts','<path d="M6 19v-6M12 19V6M18 19v-9"/>',(n,b)=>CHRE.test(b.text)],
 aud:['Audios','Recordings','<rect x="9.250" y="4" width="5.500" height="10" rx="2.750"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500V20"/>',(n,b)=>blockInfo(b.text).type==='aud'],
 file:['Archivos','Files','<path d="M7 4h6l5 5v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM13 4v5h5"/>',(n,b)=>blockInfo(b.text).type==='file'],
 card:['Tarjetas de repaso','Review cards','<rect x="4" y="7" width="13" height="12" rx="2.500"/><path d="M8 4h9.500A2.500 2.500 0 0 1 20 6.500V15"/>',(n,b)=>cardsOf(n).some(c=>c.block===b.id)]};
const phasUse=k=>k==='card'?uses('rev'):true;
const phasN=k=>allNotes().filter(n=>!n.lk&&pfNote(n,{...P.f,has:''})&&n.blocks.some((b,i)=>i&&PHAS[k][3](n,b,i))).length;
/* si una nota pasa los filtros puestos (lo que contiene se mira línea a línea) */
function pfNote(n,f=P.f){if(f.dir&&n.folder!==f.dir&&!n.folder.startsWith(f.dir+'/'))return false;if(f.tag&&!tagsOf(n).includes(f.tag))return false;if(f.date&&edOf(n)<pfSince(f.date))return false;if(f.pin&&!n.pinned)return false;return true}
const PFX=sv('<path d="M7 7l10 10M17 7 7 17"/>',15),PFV=sv('<path d="M8 10.500l4 4 4-4"/>',15);
function renderFilters(){const f=P.f,b=(k,on,label,ic='',raw)=>`<button data-f="${k}" class="${on?'on':''}"${/^(pin|cmds)$/.test(k)?` aria-pressed="${!!on}"`:' aria-haspopup="menu"'}>${ic}<span${raw?' translate="no"':''}>${esc(label)}</span>${/^(pin|cmds)$/.test(k)?'':PFV}</button>`;
 const h=[];
 if(pfOn()&&!P.cmd)h.push(`<button data-f="x" class="px" aria-label="${LX('Quitar los filtros','Clear the filters')}" title="${LX('Quitar los filtros','Clear the filters')}">${PFX}</button>`);
 if(!P.cmd){if(S.folders.length)h.push(b('dir',f.dir,f.dir?folderName(f.dir):LX('Carpeta','Folder'),'',f.dir));
  if(uses('tags')&&allTags().length)h.push(b('tag',f.tag,f.tag?'#'+f.tag:LX('Etiqueta','Tag'),'',f.tag));
  h.push(b('date',f.date,f.date?LX(...PDATE[f.date]):LX('Fecha','Date')),b('has',f.has,f.has?LX(...PHAS[f.has]):LX('Contiene','Contains')));
  if(f.pin||notesList().some(n=>n.pinned))h.push(b('pin',f.pin,tr('Fijadas')))}
 h.push(b('cmds',P.cmd,tr('Comandos')));
 $('#pf').innerHTML=h.join('')}
function filterMenu(btn){const k=btn.dataset.f,f=P.f,set=v=>{P.f[k]=v;P.open.clear();P.cap=30;P.idx=0;runSearch();if(!onPhone())$('#pq').focus()};
 if(k==='x'){P.f={};runSearch();if(!onPhone())$('#pq').focus();return}
 if(k==='pin')return set(f.pin?'':1);
 if(k==='cmds'){P.cmd=!P.cmd;if($('#pq').value.startsWith('>'))$('#pq').value='';runSearch();$('#pq').focus();return}
 const any=(l)=>({label:l,ck:!f[k],fn:()=>set('')});
 if(k==='dir'){const F=S.folders.slice().sort((a,b)=>a.localeCompare(b));return popMenu(btn,[any(LX('Todas','All')),...F.map(x=>({label:x.replace('/',' › '),raw:1,ck:f.dir===x,n:bkNotes(x).length,fn:()=>set(x)}))])}
 if(k==='tag')return popMenu(btn,[any(LX('Todas','All')),...allTags().slice(0,60).map(([t,c])=>({label:'#'+t,raw:1,ck:f.tag===t,n:c,fn:()=>set(t)}))]);
 if(k==='date')return popMenu(btn,[any(LX('Cualquier fecha','Any date')),...Object.keys(PDATE).map(d=>({label:LX(...PDATE[d]),ck:f.date===d,n:allNotes().filter(n=>!isEmpty(n)&&pfNote(n,{...f,date:d})).length,fn:()=>set(d)}))]);
 const H=Object.keys(PHAS).filter(phasUse).map(h=>[h,phasN(h)]).filter(x=>x[1]||f.has===x[0]);
 popMenu(btn,[any(LX('Lo que sea','Anything')),...H.map(([h,n])=>({label:LX(...PHAS[h]),ck:f.has===h,n,fn:()=>set(h)}))])}

/* ---------- buscar ---------- */
function runSearch(keep){
 let raw=$('#pq').value,cmd=P.cmd;
 if(/^[>/]/.test(raw)){cmd=true;raw=raw.slice(1)}
 const q=parseQ(raw.trim()),hasF=q.tags.length||q.folder||q.is.size||pfOn(),res=[],G=(g,x)=>res.push({g,...x});
 const last=/\s$/.test(raw)?'':(raw.trim().split(/\s+/).pop()||'');
 let has=P.f.has;if(qIs(q,/^(tarea|pendiente|todo|task)/))has='task';if(qIs(q,/^(tarjet|card)/)&&!has)has='card';
 $('#pal .pal').classList.toggle('np',cmd);renderFilters();P.K=[];P.note='';let first=false;
 if(cmd){const w=raw.trim();CMDS.filter(c=>c.note&&cmdOn(c,1)).map(c=>[c,scoreCmd(c,w)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).forEach(([c])=>G('Comandos',{kind:'cmd',c}))}
 else if(!q.words.length&&!hasF&&!/^(#|in:)/i.test(last)){
  (S.settings.recentQ||[]).slice(0,4).forEach(t=>G('Búsquedas recientes',{kind:'rq',t}));
  S.recent.map(noteById).filter(n=>n&&!n.arch&&!isEmpty(n)&&n.id!==cur).slice(0,5).forEach(n=>G('Recientes',{kind:'note',n,L:[]}));
  openTasks().slice(0,4).forEach(x=>G('Tareas pendientes',{kind:'task',...x}))}
 else{
  if(last.startsWith('#')){const p=nrm(last.slice(1));allTags().filter(([t])=>nrm(t).includes(p)&&nrm(t)!==p).slice(0,8).forEach(([t,c])=>G('Etiquetas',{kind:'tag',t,c}))}
  if(/^in:/i.test(last)){const p=nf(last.slice(3));S.folders.filter(x=>nf(x).includes(p)&&nf(x)!==p).sort().forEach(x=>G('Carpetas',{kind:'infold',f:x}))}
  if(q.words.length||hasF){
   const ns=allNotes().filter(n=>!isEmpty(n)&&noteOk(n,q)&&pfNote(n)),only=has?PHAS[has][3]:null,K=q.words.length?sqTerms(q.words,ns.map(ntext)):[];P.K=K;
   let N,part=false;
   if(K.length)({L:N,part}=sqNotes(ns,K,only));
   else N=ns.map(n=>({n,L:only?n.blocks.map((b,i)=>({b,i})).filter(x=>x.i&&only(n,x.b,x.i)):[]})).filter(x=>!only||x.L.length).sort((a,b)=>edOf(b.n)-edOf(a.n));
   if(has&&K.length)N.forEach(x=>{if(!x.L.length)x.L=x.n.blocks.map((b,i)=>({b,i})).filter(y=>y.i&&only(x.n,y.b,y.i))});
   const bad=K.filter(k=>k.typo);
   P.note=!N.length?'':bad.length?LX(`Nada con «${bad.map(k=>k.w).join(' ')}». Se muestra «${bad.map(k=>k.typo).join(' ')}».`,`Nothing with “${bad.map(k=>k.w).join(' ')}”. Showing “${bad.map(k=>k.typo).join(' ')}”.`):part?LX('Ninguna nota lo tiene todo. Estas tienen una parte.','No note has all of it. These have a part.'):'';
   if(K.length&&!hasF){S.folders.filter(x=>K.every(k=>sqLvl(nrm(folderName(x)),k)>1)).slice(0,3).forEach(x=>G('Carpetas',{kind:'fold',f:x}));
    if(uses('tags'))allTags().filter(([t])=>K.every(k=>sqLvl(nrm(t),k)>2)).slice(0,3).forEach(([t,c])=>G('Etiquetas',{kind:'tag',t,c}))}
   const lim=onPhone()&&!onTab()?2:3;P.total=N.length;
   for(const x of N.slice(0,P.cap)){const all=x.L.length,show=P.open.has(x.n.id)?all:all===lim+1?all:Math.min(all,lim);G('Notas',{kind:'note',n:x.n,L:x.L});
    for(let j=0;j<show;j++)G('Notas',{kind:'line',n:x.n,b:x.L[j].b,i:x.L[j].i,has});
    if(all>show)G('Notas',{kind:'more',n:x.n,c:all-show})}
   if(N.length>P.cap)G('Notas',{kind:'rest',c:N.length-P.cap});
   if(!N.length&&K.length){const T=S.trash.filter(t=>!t.note.lk&&K.every(k=>sqLvl(nrm(t.note.blocks.map(b=>b.text).join(' ')),k)>1)).length;if(T)G('Papelera',{kind:'bin',c:T})}
   if(q.words.length&&!pfOn())CMDS.filter(c=>c.note&&cmdOn(c,1)).map(c=>[c,scoreCmd(c,q.words.map(w=>w.w||w).join(' '))]).filter(x=>x[1]>=60).sort((a,b)=>b[1]-a[1]).slice(0,3).forEach(([c,s],i)=>{const l=nrm(tr(lab(c))),w=nrm(raw.trim());if(!i&&(l===w||l.replace(/[….]+$/,'')===w||(s===100&&w.includes(' ')&&(part||!N.length))))first=true;G('Comandos',{kind:'cmd',c})}); // quien escribe el nombre de un comando quiere el comando
   const qt=q.words.length&&!hasF?raw.trim():'';
   if(qt&&EXT.askNotes){const qn=/^[¿?]|\?$/.test(qt)||/^(que|como|cuando|donde|cual|cuales|quien|por que|cuanto|cuanta|cuantos|cuantas|what|how|when|where|which|who|why)\b/.test(nrm(qt))||qt.split(/\s+/).length>4;G(qn?'Preguntar':'Tus notas',{kind:'ask',t:qt})}
   if(qt&&!allNotes().some(n=>titleOf(n).toLowerCase()===qt.toLowerCase()))G('Crear',{kind:'create',t:qt})}}
 const ord=[...(first?['Comandos']:[]),'Preguntar','Etiquetas','Carpetas','Búsquedas recientes','Recientes','Notas','Papelera','Tareas pendientes','Comandos','Tus notas','Crear'];
 res.forEach((r,i)=>{r.o=i});res.sort((a,b)=>ord.indexOf(a.g)-ord.indexOf(b.g)||a.o-b.o);
 P.res=res;P.words=P.K.flatMap(k=>k.alts);P.idx=keep?Math.min(P.idx,Math.max(0,res.length-1)):Math.max(0,res.findIndex(r=>r.kind==='note'||r.kind==='line'));
 if(!keep&&res[0]&&/^(tag|infold|ask)$/.test(res[0].kind)&&res[0].g!=='Tus notas'&&(res[0].kind!=='tag'||/^#/.test(last)))P.idx=0;if(first&&!keep)P.idx=0;
 renderResults();if(!keep)$('#pr').scrollTop=0}

/* ---------- los resultados ---------- */
const IC2={clock:sv('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),box:sv('<rect x="5" y="5" width="14" height="14" rx="4"/>'),done:sv('<rect x="5" y="5" width="14" height="14" rx="4"/><path d="M8.500 12.200l2.500 2.500 4.500-5"/>')};
/* de una tabla se enseña la fila donde está, no la tabla entera seguida */
function rowHit(b,K){const L=parseTable(b.text),t=r=>nrm(r.join(' ')),r=L.find((x,i)=>i&&K.every(k=>sqLvl(t(x),k)))||L.find(x=>K.some(k=>sqLvl(t(x),k)));return r?r.map(x=>stripInline(x).trim()).filter(x=>x&&x!=='✓').join(' · '):''}
const pRoom=()=>onPhone()&&!onTab()?52:innerWidth<1000?44:52;
/* una línea de una nota: su texto recortado, un icono si no es texto y sus fotos en pequeño */
function lineHTML(r){const b=r.b,n=r.n,C=ntext(n),K=P.K,f=blockInfo(b.text);let t=C.pl[r.i]||'',ic='';
 if(isTbl(b)){t=(K.length&&rowHit(b,K))||parseTable(b.text).slice(0,2).map(x=>x.map(y=>stripInline(y).trim()).filter(Boolean).join(' · ')).join(' — ');ic=sv(PHAS.tab[2],15)}
 else if(CHRE.test(b.text)){ic=sv(PHAS.chart[2],15);t=t.replace(/\n/g,' · ')}
 else if(f.type==='img'){const pics=f.L.filter(x=>S.assets[x.id]?.d&&!S.assets[x.id].lk).slice(0,4),in_=K.length&&t.split(' · ').filter(x=>K.some(k=>sqLvl(nrm(x),k))).join(' · ');
  return `<span class="pimg">${pics.map(x=>`<img src="${S.assets[x.id].d}" alt="" loading="lazy" decoding="async">`).join('')}</span><span class="lt">${in_?`<i>${LX('En una foto','In a photo')}:</i> ${sqMark(sqCut(in_,K,pRoom()-14),K)}`:esc(f.L.map(x=>x.alt).filter(Boolean).join(' · ')||(f.L.length>1?LX(`${f.L.length} fotos`,`${f.L.length} photos`):LX('Foto','Photo')))}</span>`}
 else if(f.type==='task')ic=f.checked?IC2.done:IC2.box;else if(PHAS[f.type]&&f.type!=='task')ic=sv(PHAS[f.type][2],15);
 return `${ic?`<span class="li-i">${ic}</span>`:''}<span class="lt${/^h[123]$/.test(f.type)?' lh':''}">${sqMark(sqCut(t,K,pRoom()),K)||esc(tr('Sin contenido'))}</span>`}
function renderResults(){const K=P.K;let g=null,h='';
 if(P.note)h+=`<p class="p-note" role="status">${esc(P.note)}</p>`;
 P.res.forEach((r,i)=>{const at=`role="option" id="po${i}" aria-selected="${i===P.idx}" data-i="${i}" tabindex="-1"`,on=i===P.idx?' on':'';
  if(r.g!==g){g=r.g;const lab=g==='Notas'?`${tr('Notas')}<small>${P.total}</small>`:esc(tr(g));h+=`<div class="pg">${lab}${g==='Búsquedas recientes'?`<button data-prx tabindex="-1">${LX('Borrar','Clear')}</button>`:''}</div>`}
  if(r.kind==='line'){h+=`<button class="pi pl${on}" ${at} translate="no">${lineHTML(r)}</button>`;return}
  if(r.kind==='more'||r.kind==='rest'){const t=r.kind==='more'?LX(r.c===1?'1 línea más':`${r.c} líneas más`,r.c===1?'1 more line':`${r.c} more lines`):LX(r.c===1?'Ver 1 nota más':`Ver ${r.c} notas más`,r.c===1?'See 1 more note':`See ${r.c} more notes`);h+=`<button class="pi ${r.kind==='more'?'pl ':''}pm${on}" ${at}><span class="lt">${t}</span></button>`;return}
  let ic,t1,t2='',t3='';const no=/^(note|task|fold|infold|tag|rq)$/.test(r.kind);
  if(r.kind==='note'){const n=r.n,sum=r.L.length?'':sumUp(n);ic=isIco(n.icon)?`<span class="folic">${icoHTML(n.icon,18)}</span>`:IC.note;t1=sqMark(titleOf(n),K);
   t2=(n.folder?`<span class="pfo">${bkMini(n.folder,14)}<span>${sqMark(n.folder.replace('/',' › '),K)}</span></span>`:'')+(n.arch?`<span class="pfo">${tr('Archivada')}</span>`:'')+(sum?`<span class="psu">${esc(sum)}</span>`:'');t3=(n.pinned?sv(PI.pin,13):'')+esc(phWhen(edOf(n)))}
  else if(r.kind==='task'){ic=IC2.box;t1=esc(stripMd(r.t))||tr('Tarea sin texto');t2=esc(titleOf(r.n))}
  else if(r.kind==='tag'){ic=IC.hash;t1=K.length?sqMark(r.t,K):esc(r.t);t2=notesN(r.c)}
  else if(r.kind==='fold'){ic=bkMini(r.f,20);t1=sqMark(r.f.replace('/',' › '),K);t2=bkCount(r.f)}
  else if(r.kind==='infold'){ic=bkMini(r.f,20);t1=esc(r.f.replace('/',' › '));t2=tr('Buscar dentro de esta carpeta')}
  else if(r.kind==='rq'){ic=IC2.clock;t1=esc(r.t)}
  else if(r.kind==='bin'){ic=sv(PI.bin,17);t1=LX(r.c===1?'Está en una nota de la papelera':`Está en ${r.c} notas de la papelera`,r.c===1?'It is in a note in the trash':`It is in ${r.c} notes in the trash`);t2=LX('Abrir la papelera','Open the trash')}
  else if(r.kind==='ask'){ic=sv(AIC.ask,16);t1=(LANG==='en'?'Ask your notes: ':'Preguntar a tus notas: ')+`«${esc(r.t)}»`;t2=LANG==='en'?'KernoAI answers with what you wrote':'KernoAI responde con lo que has escrito'}
  else if(r.kind==='cmd'){ic=cmdIcon(r.c,16)||IC.cmd;t1=esc(tr(lab(r.c)));t2=esc(tr(r.c.d||''));t3=r.c.hint?esc(r.c.hint):''}
  else{ic=IC.new;t1=(LANG==='en'?'Create note ':'Crear nota ')+`«${esc(r.t)}»`;t2=tr('Nota nueva con este título')}
  h+=`<button class="pi${on}${r.kind==='note'?' pn':''}" ${at}>${ic}<span class="tx"><span class="t1"${no?' translate="no"':''}>${t1}</span>${t2?`<span class="t2${r.kind==='note'?' fx':''}"${no?' translate="no"':''}>${t2}</span>`:''}</span>${t3?`<span class="t3">${t3}</span>`:''}</button>`});
 if(!P.res.some(r=>/^(note|line|task|cmd|tag|fold|infold|rq)$/.test(r.kind))){const t=$('#pq').value.trim();h=`<div class="p-0"><b>${t?esc(LX(`Nada con «${t}»`,`Nothing with “${t}”`)):pfOn()?LX('Ninguna nota con estos filtros','No notes with these filters'):LX('Aquí saldrán tus notas','Your notes will show here')}</b><p>${pfOn()?LX('Prueba a quitar algún filtro.','Try removing a filter.'):t?LX('Prueba con otra palabra o con menos.','Try another word, or fewer.'):LX('Escribe algo que recuerdes de una nota.','Type something you remember from a note.')}</p>${pfOn()?`<button class="btn" data-pfx>${LX('Quitar los filtros','Clear the filters')}</button>`:''}</div>`+h}
 $('#pr').innerHTML=h;$('#pq').setAttribute('aria-activedescendant',P.res.length?'po'+P.idx:'');preview()}
function selectRes(i){P.idx=i;document.querySelectorAll('#pr .pi').forEach(x=>{const on=+x.dataset.i===P.idx;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});$('#pq').setAttribute('aria-activedescendant','po'+i);$('#pr .pi.on')?.scrollIntoView({block:'nearest'});preview()}
function preview(){const pv=$('#pv'),foot=$('#pfoot');if(onPhone()&&!onTab()){pv.innerHTML='';return}const r=P.res[P.idx],k=r?.kind,E=(a,b)=>`<span>${LX(a,b)}</span>`;
 foot.innerHTML=({note:E('↵ abrir','↵ open')+E('⇧↵ enlazar en la nota actual','⇧↵ link in current note'),line:E('↵ ir a la línea','↵ go to line')+E('⇧↵ enlazar su nota','⇧↵ link its note'),more:E('↵ ver las demás','↵ see the rest'),rest:E('↵ ver las demás','↵ see the rest'),task:E('↵ ir a la tarea','↵ go to task')+`<span>${MOD}${LX('↵ marcar como hecha','↵ mark as done')}</span>`,tag:E('↵ filtrar por etiqueta','↵ filter by tag'),infold:E('↵ buscar en la carpeta','↵ search in the folder'),fold:E('↵ abrir la carpeta','↵ open the folder'),rq:E('↵ repetir búsqueda','↵ repeat search'),ask:E('↵ preguntar','↵ ask'),cmd:E('↵ ejecutar','↵ run'),bin:E('↵ abrir la papelera','↵ open the trash'),create:E('↵ crear nota','↵ create note')}[k]||'')+E('↑↓ moverte','↑↓ move')+'<span class="sp"></span>'+`<span>${LX('"frase exacta" · &gt; comandos','"exact phrase" · &gt; commands')}</span>`;
 if(!r){pv.innerHTML='';return}
 const ctx=(n,bid)=>{const L=layout(n);let i=bid?n.blocks.findIndex(b=>b.id===bid):0;const from=Math.max(1,i-3),to=Math.min(n.blocks.length,from+10);let h=`<h3 translate="no">${esc(titleOf(n))}</h3><div class="meta">${fmtDate(n.updated)}${n.folder?' · '+esc(n.folder.replace('/',' › ')):''}</div>`;for(let j=from;j<to;j++){const x=blockHTML(n,n.blocks[j],j,{...L[j],hidden:false});h+=j===i&&bid?x.replace('class="blk','class="blk hl'):x}return h};
 const list=(t,ns)=>`<h3 translate="no">${esc(t)}</h3><div class="meta">${notesN(ns.length)}</div>`+ns.slice(0,12).map(n=>`<p class="pvn"><b translate="no">${esc(titleOf(n))}</b><span>${esc(fmtDate(n.updated))}</span></p>`).join('');
 if(k==='note'||k==='more')pv.innerHTML=ctx(r.n,k==='note'?r.L[0]?.b.id:'');else if(k==='line'||k==='task')pv.innerHTML=ctx(r.n,r.b.id);
 else if(k==='tag')pv.innerHTML=list('#'+r.t,notesList().filter(n=>tagsOf(n).includes(r.t)));
 else if(k==='fold'||k==='infold')pv.innerHTML=list(r.f.replace('/',' › '),bkNotes(r.f));
 else if(k==='cmd')pv.innerHTML=`<h3>${esc(tr(lab(r.c)))}</h3><div class="meta">${LX('Comando','Command')}${r.c.hint?' · '+esc(r.c.hint):''}</div><p class="pvt">${esc(tr(r.c.d||''))}</p>`;
 else if(k==='ask')pv.innerHTML=`<h3 translate="no">${esc(r.t)}</h3><div class="meta">${LANG==='en'?'Ask your notes':'Preguntar a tus notas'}</div><p class="pvt">${LANG==='en'?'KernoAI reads all your notes, answers in a few sentences and tells you which note it comes from. Nothing leaves your computer.':'KernoAI lee todas tus notas, responde en pocas frases y te dice de qué nota sale. Nada sale de tu dispositivo.'}</p>`;
 else if(k==='create')pv.innerHTML=`<h3 translate="no">${esc(r.t)}</h3><div class="meta">${LX('Nota nueva','New note')}</div>`;
 else pv.innerHTML='';
 pv.scrollTop=0;skPaint('seekpv',pv,P.K)}
function insertLink(t){const n=S.notes[cur];if(!n)return;if(titleOf(n).toLowerCase()===t.toLowerCase())return toast('Es la nota actual');const last=n.blocks.at(-1);const txt='[['+t+']]';if(n.blocks.length>1&&!last.text.trim())last.text=txt;else n.blocks.push({id:uid(),text:txt,indent:0});touch();renderNote();toast('Enlace añadido al final de la nota')}
function openResult(i,shift){const r=P.res[i];if(!r)return;const inp=$('#pq');
 if(r.kind==='more'){P.open.add(r.n.id);return runSearch(true)}
 if(r.kind==='rest'){P.cap+=60;return runSearch(true)}
 if(r.kind==='rq'){inp.value=r.t;runSearch();if(!onPhone())inp.focus();return}
 if(r.kind==='tag'||r.kind==='infold'){const v=inp.value;P.f[r.kind==='tag'?'tag':'dir']=r.kind==='tag'?r.t:r.f;inp.value=/(^|\s)(#|in:)\S*$/i.test(v)?v.replace(/(#|in:)\S*$/i,''):'';if(!onPhone())inp.focus();runSearch();return}
 if(shift&&['note','line'].includes(r.kind)){closePalette();insertLink(titleOf(r.n));return}
 const raw=inp.value.trim();if(raw&&!/^[>/]/.test(raw)&&!P.cmd){S.settings.recentQ=[raw,...(S.settings.recentQ||[]).filter(x=>x.toLowerCase()!==raw.toLowerCase())].slice(0,8);save()}
 const K=P.K,has=!!P.f.has;closePalette(/^(note|line|task)$/.test(r.kind)?1:0); // en una nota se queda a la vista lo encontrado, sin ponerse a escribir
 if(r.kind==='note'){const h=r.L[0];openNote(r.n.id,h&&(K.length||has)?{block:h.b.id}:{});skStart(K,h?.b.id)}
 else if(r.kind==='line'){openNote(r.n.id,{block:r.b.id});skStart(K,r.b.id)}
 else if(r.kind==='task')openNote(r.n.id,{block:r.b.id});
 else if(r.kind==='fold')onPhone()?showList({kind:'folder',val:r.f}):openView('books',{f:r.f});
 else if(r.kind==='bin')showList({kind:'trash'});
 else if(r.kind==='cmd'){if(!lkCmd(r.c))r.c.run({})}else if(r.kind==='ask')EXT.askNotes(r.t);else{const n=mkNote([r.t,''],{folder:''});openNote(n.id);editBlock(n.blocks[1].id)}}
let pqT;$('#pq').addEventListener('input',()=>{clearTimeout(pqT);P.open.clear();P.cap=30;const big=Object.keys(S.notes).length>600;if(big)pqT=setTimeout(()=>runSearch(),110);else runSearch()});
$('#pq').addEventListener('keydown',e=>{const mod=e.metaKey||e.ctrlKey;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(P.res.length)selectRes((P.idx+(e.key==='ArrowDown'?1:-1)+P.res.length)%P.res.length)}
 else if(e.key==='Enter'&&mod){e.preventDefault();const r=P.res[P.idx],t=r&&(r.kind==='task'||(r.kind==='line'&&blockInfo(r.b.text).type==='task'&&!blockInfo(r.b.text).checked));if(t){const rd=repDone(r.n,r.b),see=()=>{if(r.n.id===cur&&mode==='write')renderNote();renderSidebar()};if(!rd)r.b.text=r.b.text.replace(/\[( |x|X)\]/,'[x]');stamp(r.n);save();see();rd?repToast(rd,see):toast('Tarea hecha');runSearch(true)}}
 else if(e.key==='Enter'){e.preventDefault();clearTimeout(pqT);if(!P.res[P.idx])return;openResult(P.idx,e.shiftKey)}
 else if(e.key==='Escape'){e.preventDefault();closePalette()}
 else if(e.key==='Backspace'&&!e.target.value&&(pfOn()||P.cmd)){e.preventDefault();P.f={};P.cmd=false;runSearch()}});
for(const id of ['#pr','#pv'])$(id).addEventListener('mousedown',e=>e.preventDefault());
$('#pf').addEventListener('click',e=>{const b=e.target.closest('button');if(b)filterMenu(b)});
$('#pf').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();$('#pq').focus()}});
$('#pr').addEventListener('click',e=>{if(e.target.closest('[data-prx]')){S.settings.recentQ=[];save();return runSearch()}if(e.target.closest('[data-pfx]')){P.f={};return runSearch()}const x=e.target.closest('.pi');if(x)openResult(+x.dataset.i,e.shiftKey)});
$('#pr').addEventListener('mousemove',e=>{const x=e.target.closest('.pi');if(x&&+x.dataset.i!==P.idx){P.idx=+x.dataset.i;document.querySelectorAll('#pr .pi').forEach(y=>y.classList.toggle('on',+y.dataset.i===P.idx));preview()}});
$('#pr').addEventListener('scroll',()=>{if(onPhone()&&document.activeElement===$('#pq')&&P.res.length&&$('#pr').scrollTop>24)$('#pq').blur()},{passive:true}); // al mirar los resultados, el teclado no estorba
$('#pv').addEventListener('click',()=>openResult(P.idx));
$('#pal').addEventListener('mousedown',e=>{if(e.target.id==='pal')closePalette()});
$('#srchBtn').addEventListener('click',()=>openPalette());
