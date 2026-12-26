/* ---------- barra lateral ---------- */
let filt={kind:'all'};
let SBA=null,SBN=innerWidth<760;const SB0=272,SBMIN=220,SBMAX=360,sbClamp=w=>Math.round(Math.max(SBMIN,Math.min(SBMAX,w)));
// al abrir la app se ve antes la nota; la barra, que mira todas las notas, se prepara justo después
let SBW=0;function renderSidebar(){if(SBW||!S)return;if(onPhone()){const k=dueCards().length;$('#mRn').textContent=k||'';return}keepFocus($('#sb'),renderSidebar0)}
function renderSidebar0(){
 const due=dueCards();
 $('#mRn').textContent=due.length?due.length:'';moveInd();
 const lpOn=document.body.classList.contains('lp-open');
 const chev=(f,open)=>`<span class="chev${open?' open':''}" data-fold="${esc(f)}">${IC.chev}</span>`;
 const cx=!!$('#cx'),inV=VW.open&&!cx,on=(k,v)=>(lpOn&&!cx&&!inV&&filt.kind===k&&(v==null||filt.val===v))||(k==='folder'&&inV&&VW.tab==='books'&&VW.f===v)?' on':'';
 const tops=S.folders.filter(f=>!f.includes('/')).sort((a,b)=>a.localeCompare(b,'es'));
 const fRow=f=>{const kids=S.folders.filter(k=>k.startsWith(f+'/')).sort((a,b)=>a.localeCompare(b,'es'));const open=S.settings.open[f]!==false;
  return `<div class="row f${on('folder',f)}" role="button" tabindex="0" data-folder="${esc(f)}"${kids.length?` aria-expanded="${open}"`:''}>${folIco(f)}<span class="nm" title="${esc(f)}">${esc(f)}</span><button class="mini" data-fmenu="${esc(f)}" aria-label="Opciones de ${esc(f)}" title="Opciones">${IC.dots}</button>${kids.length?chev(f,open):''}</div>`+(open?kids.map(k=>`<div class="row f sub${on('folder',k)}" role="button" tabindex="0" data-folder="${esc(k)}">${folIco(k)}<span class="nm" title="${esc(folderName(k))}">${esc(folderName(k))}</span><button class="mini" data-fmenu="${esc(k)}" aria-label="Opciones de ${esc(folderName(k))}" title="Opciones">${IC.dots}</button></div>`).join(''):'')};
 const fh=tops.map(fRow).join('');
 const tags=allTags(),tOpen=S.settings.tagsOpen;
 $('#sb').innerHTML=`<div class="brand"></div>
 <div class="sbt"><button class="row" id="sbNew">${IC.plus}<span class="nm">Nueva nota</span><kbd>${ALT}N</kbd></button><button class="row" id="sbSearch">${IC.search}<span class="nm">Buscar</span><kbd>${MOD}K</kbd></button></div>
 <div class="sbm">
 ${hasHome()?`<div class="row${VW.open&&!cx&&VW.tab!=='books'?' on':''}" role="button" tabindex="0" data-nav="today">${sv('<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>')}<span class="nm">${sbOn()?LX('Estudio','Study'):'Inicio'}</span>${(()=>{const t0=+startOf(Date.now());const c=FOUND?allItems().filter(x=>!x.done&&x.d&&(x.k==='task'?x.d<=t0:x.k==='event'&&x.d===t0)).length:0;return c?`<span class="badge">${c}</span>`:''})()}</div>`:''}
 <div class="row${on('all')}" role="button" tabindex="0" data-nav="all">${IC.all}<span class="nm">${sbHas()?LX('Apuntes','Class notes'):'Todas las notas'}</span></div>
 <div class="row${on('pinned')}" role="button" tabindex="0" data-nav="pinned">${IC.pin}<span class="nm">Fijadas</span></div>
 ${Object.values(S.notes).some(n=>n.arch)?`<div class="row${on('arch')}" role="button" tabindex="0" data-nav="arch">${sv(ARCI)}<span class="nm">Archivadas</span></div>`:''}
 ${uses('rev')?`<div class="row${mode==='review'&&!cx?' on':''}" role="button" tabindex="0" data-nav="queue">${IC.cards}<span class="nm">Repaso</span>${due.length?`<span class="badge">${due.length}</span>`:''}</div>`:''}
 ${EXT.chat?`<div class="row${$('#cx')?' on':''}" role="button" tabindex="0" data-nav="chat">${sv(AIC.agent)}<span class="nm">${LX('Preguntar a KernoAI','Ask KernoAI')}</span></div>`:''}
 ${uses('tpl')?`<div class="row" role="button" tabindex="0" data-nav="tpl">${sv('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>')}<span class="nm">Plantillas</span></div>`:''}
 ${sbOn()?sbSide(on,fRow):`<div class="sec bk-sec"><div class="bk-hd"><div class="row${inV&&VW.tab==='books'&&!VW.f?' on':''}" role="button" tabindex="0" data-nav="books">${sv(BKI)}<span class="nm">${LX('Carpetas','Folders')}</span></div><button class="mini" id="addF" aria-label="${LX('Nueva carpeta','New folder')}" title="${LX('Nueva carpeta','New folder')}">${IC.plus}</button></div>${fh}</div>`}
 ${tags.length&&uses('tags')?`<div class="sec"><button class="sech" id="tagT" aria-expanded="${tOpen}"><span class="sp">Etiquetas</span><span class="chev${tOpen?' open':''}">${IC.chev}</span></button>${tOpen?`<div class="chips">${tags.map(([t])=>`<button class="chip${on('tag',t)}" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>`:''}</div>`:''}
 </div>
 <div class="sbf"><button class="ib" id="setB" aria-label="Ajustes" title="Ajustes">${IC.gear}</button><button class="ib${on('trash')}" id="trashB" aria-label="Papelera" title="Papelera">${IC.trash}</button><button class="ib" id="helpB" aria-label="Ayuda y atajos" title="Ayuda y atajos">${IC.help}</button><button class="ib" id="themeB" aria-label="Cambiar tema" title="Cambiar tema">${effDark()?IC.sun:IC.moon}</button>${vaultKey?`<button class="ib" id="lockNow" aria-label="Bloquear ahora" title="Bloquear ahora">${IC.lock}</button>`:''}</div>`}
$('#sb').addEventListener('click',e=>{const t=e.target;
 if(t.closest('#sbNew'))return newNoteOpen();
 if(t.closest('#sbSearch'))return openPalette();
 if(t.closest('#addF'))return folderDialog('');
 if(t.closest('#tagT')){S.settings.tagsOpen=!S.settings.tagsOpen;save();return renderSidebar()}
 if(t.closest('#themeB'))return toggleTheme(t.closest('#themeB'));
 if(t.closest('#setB'))return settingsDialog();
 if(t.closest('#helpB'))return helpDialog();
 if(t.closest('#trashB'))return showList({kind:'trash'},true);
 if(t.closest('#lockNow'))return lockNow();
 const fm=t.closest('[data-fmenu]');if(fm)return folderMenu(fm);
 const fo=t.closest('[data-fold]');if(fo){const f=fo.dataset.fold;S.settings.open[f]=S.settings.open[f]===false;save();return renderSidebar()}
 const nav=t.closest('[data-nav]');if(nav&&nav.dataset.nav==='tpl'){return templateDialog()}if(nav&&nav.dataset.nav==='chat')return EXT.chat();if(nav&&nav.dataset.nav==='books'){if(document.body.classList.contains('lp-open'))closeList();return openView('books')}if(nav&&nav.dataset.nav==='today'){if(document.body.classList.contains('lp-open'))closeList();return openView()}if(nav&&nav.dataset.nav==='queue'){if(document.body.classList.contains('lp-open'))closeList();if(VW.open)closeView(true);if($('#cx'))EXT.chatClose();return setMode('review')}if(nav)return showList({kind:nav.dataset.nav},true);
 const f=t.closest('[data-folder]');if(f)return VW.open&&VW.tab==='books'&&!onPhone()&&!$('#cx')?(document.body.classList.contains('lp-open')&&closeList(),openView('books',{f:f.dataset.folder})):showList({kind:'folder',val:f.dataset.folder},true);
 const tg=t.closest('[data-tag]');if(tg)return showList({kind:'tag',val:tg.dataset.tag},true)});
$('#sb').addEventListener('dragover',e=>{const r=e.target.closest?.('[data-folder],[data-nav=all]');if(!r)return;e.preventDefault();document.querySelectorAll('#sb .drop').forEach(x=>x.classList.remove('drop'));r.classList.add('drop')});
$('#sb').addEventListener('dragleave',e=>{const r=e.target.closest?.('.drop');if(r&&!r.contains(e.relatedTarget))r.classList.remove('drop')});
$('#sb').addEventListener('drop',e=>{const r=e.target.closest('[data-folder],[data-nav=all]');if(!r)return;e.preventDefault();const id=e.dataTransfer.getData('text/kerno-note');const n=S.notes[id];if(!n)return;bkPut([n],r.dataset.folder||'')});
function toggleSidebar(force){if(onPhone()){if(force!==false)showList(filt.kind==='trash'?{kind:'all'}:filt);return}SBA=null;const on=force??!document.body.classList.contains('sb-open');if(SBW){SBW=0;renderSidebar()}if(on)markStep('sidebar');document.body.classList.toggle('sb-open',on);if(!on)document.body.classList.remove('lp-open');if(simOn()){S.settings.simL=on?1:0;save();if(on&&!document.body.classList.contains('lp-open')){document.body.classList.add('lp-open');renderList()}}$('#sbBtn').setAttribute('aria-label',on?'Ocultar barra lateral':'Mostrar barra lateral');if(on)renderSidebar()}
$('#sbBtn').addEventListener('click',()=>toggleSidebar());

function listNotes(){const ns=notesList();let r,label;
 switch(filt.kind){case 'pinned':r=ns.filter(n=>n.pinned);label='Fijadas';break;
  case 'other':r=ns.filter(n=>!sbUp(n.folder));label=LX('Otras notas','Other notes');break;
  case 'every':r=ns;label='Todas las notas';break;
  case 'folder':r=onPhone()&&!simOn()&&!SEL.on?bkNotes(filt.val,1):bkNotes(filt.val);label=folderName(filt.val);break;
  case 'arch':r=allNotes().filter(n=>n.arch);label='Archivadas';break;
  case 'tag':r=ns.filter(n=>tagsOf(n).includes(filt.val));label='#'+filt.val;break;
  default:r=onPhone()&&!simOn()?bkLoose():ns;label=sbHas()?LX('Apuntes','Class notes'):'Todas las notas'}
 const so=S.settings.sort;const OI=so==='manual'?new Map((S.order||[]).map((id,i)=>[id,i])):null;r.sort((a,b)=>so==='manual'?((OI.has(a.id)?OI.get(a.id):-1)-(OI.has(b.id)?OI.get(b.id):-1))||edOf(b)-edOf(a):so==='name'?titleOf(a).localeCompare(titleOf(b),'es'):so==='created'?b.created-a.created:edOf(b)-edOf(a));if(filt.kind==='arch'&&so==='updated')r.sort((a,b)=>b.arch-a.arch);return {r,label}}
const LCH=150;let LR=[];
// de qué va la nota: su primera línea con texto; si solo hay tablas, lo que tienen; las etiquetas y los títulos, al final
function sumUp(n){if(n.lk)return lkCan(n)?LX('Protegida','Protected'):LX('Bloqueada','Locked');let hd='',tb='',tg='',in0=-1;for(let i=1;i<n.blocks.length&&i<80;i++){const b=n.blocks[i],t=b.text.trim();if(in0>=0&&(b.indent||0)>in0)continue;in0=b.toggle?b.indent||0:-1;if(!t||CHRE.test(t)||/^(?:(?:[-*]\s)?\[[ xX]\]|[-*>])$/.test(t))continue;
 if(isTbl(b)){if(!tb)tb=parseTable(t).slice(1).map(r=>stripMd(r.find(x=>/\p{L}{3}/u.test(x))||r[0]||'').trim()).filter(x=>x&&!/^total\b/i.test(x)).slice(0,6).join(', ');continue}
 if(/^#{1,3} /.test(t)||b.toggle){hd=hd||stripMd(t).trim();continue}if(/^(#[\p{L}\d_/-]+\s*)+$/u.test(t)){tg=tg||t;continue}
 const x=stripMd(t).replace(/\u0001.*?\u0002/g,'•••').trim().replace(/([?!.:…])?\s*:{2,3}\s*/,(m,a)=>a?a+' ':': ');if(x)return x}
 return tb||hd||tg}
function liHTML(n,ix){const body=sumUp(n)||tr('Sin contenido');return `<button class="li${n.id===cur?' on':''}" style="--i:${Math.min(ix,14)}" data-id="${n.id}" tabindex="0">${selBox(n.id)}<b title="${esc(titleOf(n))}">${isIco(n.icon)?`<span class="folic">${icoHTML(n.icon,16)}</span>`:''}${esc(titleOf(n))}${n.pinned&&filt.kind!=='pinned'?sv('<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',12):''}</b><span>${lkTag(n)}${esc(body)}</span><small>${fmtDate(S.settings.sort==='created'?n.created:edOf(n))}${n.folder&&filt.kind!=='folder'?' · '+esc(folderName(n.folder)):''}</small></button>`}
function moreList(){const l=$('#lp .lpl');if(!l||filt.kind==='trash')return;if(simOn())return simMoreList();const have=l.querySelectorAll('.li[data-id]').length;if(have>=LR.length)return;const sc=l.scrollHeight>l.clientHeight+4?l:$('#lp');if(sc.scrollTop+sc.clientHeight<sc.scrollHeight-600)return;l.insertAdjacentHTML('beforeend',LR.slice(have,have+200).map((n,k)=>onPhone()?phLi(n):liHTML(n,have+k+20)).join(''));selPaint()}
$('#lp').addEventListener('scroll',moreList,true);
function renderList(){keepFocus($('#lp'),renderList0);selPaint()}
function renderList0(){
 if(onPhone()&&filt.kind!=='trash'){const {r}=listNotes(),el=$('#lp'),k=filt.kind+filt.val,y=el._k===k?el.scrollTop:k==='allundefined'?PH.ly||0:0;if(el._k==='allundefined'&&el._k!==k)PH.ly=el.scrollTop;LR=r;if(el._k!==k)SIMC=90;el._k=k;el.innerHTML=phListHTML(r);el.scrollTop=y;phChips();return}
 if(filt.kind==='trash'){const tr=S.trash;$('#lp').innerHTML=`<div class="lph"><span>Papelera</span><span class="ct">${tr.length}</span><span class="sp"></span>${tr.length?'<button class="lnk2" id="lpEmpty">Vaciar</button>':''}<button class="ib" id="lpX" aria-label="Cerrar lista" title="Cerrar">${onPhone()?sv('<path d="M15 5l-7 7 7 7"/>',22):IC.x}</button></div><div class="lpl">${tr.length?tr.map((x)=>{const left=Math.max(1,30-Math.floor((Date.now()-x.t)/DAY));return `<div class="li tr" style="--i:${S.trash.indexOf(x)}"><b>${esc(titleOf(x.note))}</b><small>Borrada ${fmtDate(x.t).toLowerCase()} · se elimina en ${left} ${left===1?'día':'días'}</small><div class="tra"><button data-res="${x.note.id}">Restaurar</button><button data-kill="${x.note.id}">Eliminar</button></div></div>`}).join(''):'<div class="empty" style="padding:12px">La papelera está vacía. Las notas que borres se guardan aquí 30 días.</div>'}</div>`;return}
 const {r,label}=listNotes();
 const sim=simOn()&&!SEL.on;if(sim)LR=r;$('#lp').innerHTML=`${SEL.on?`<div class="lph"><span id="selT"></span><span class="sp"></span><button class="lnk2" id="selA"></button><button class="ib" id="selX" aria-label="${LX('Dejar de seleccionar','Stop selecting')}" title="${LX('Dejar de seleccionar','Stop selecting')}">${IC.x}</button></div>`:sim?'':`<div class="lph"><span${/^(folder|tag)$/.test(filt.kind)?' translate="no"':''}>${esc(label)}</span><span class="ct">${r.length}</span><span class="sp"></span><button class="ib" id="lpSort" aria-label="Ordenar" title="Ordenar">${IC.sort}</button><button class="ib" id="lpNew" aria-label="Nueva nota aquí" title="Nueva nota">${IC.plus}</button><button class="ib" id="lpX" aria-label="Cerrar lista" title="Cerrar">${IC.x}</button></div>`}${sim?simHead():''}
 <div class="lpl">${sim?(r.length?simList(r):simNone()):''}${sim?'':r.length?(LR=r,LR.slice(0,LCH)).map(liHTML).join(''):`<div class="empty" style="padding:12px">${filt.kind==='pinned'?'Fija una nota con el comando «Fijar nota» para tenerla siempre a mano.':filt.kind==='arch'?tr('Lo que archives se guarda aquí.'):'No hay notas aquí todavía.'}</div>`}</div>${sim?simFoot():''}`;}
function showList(f,toggle){if($('#cx'))EXT.chatClose();if(f.kind==='trash')selEnd(true);if(onPhone()){if(editing)commitEdit();closePalette();if(mode!=='write')setMode('write',true);if(VW.open)closeView(true);filt={kind:f.kind,val:f.val};document.body.classList.add('lp-open');markStep('sidebar');renderList();$('#lp .lpl')?.classList.add('in');phSync();return}const was=document.body.classList.contains('lp-open')&&filt.kind===f.kind&&filt.val===f.val;if(was&&toggle){closeList();return}filt=f;toggleSidebar(true);document.body.classList.add('lp-open');const lp=$('#lp');if(!was){lp.classList.remove('anim');void lp.offsetWidth;lp.classList.add('anim');clearTimeout(lp._t);lp._t=setTimeout(()=>lp.classList.remove('anim'),900)}renderList();renderSidebar()}
function closeList(){selEnd(true);if(simOn()&&!onPhone()){if(filt.kind==='trash')return showList({kind:'all'});return toggleSidebar(false)}$('#tipB[data-k=list]')?.remove();document.body.classList.remove('lp-open');renderSidebar()}
$('#lp').addEventListener('click',e=>{if(ndJustDropped)return;const t=e.target;if(t.closest('#lpX'))return onPhone()?showList({kind:'all'}):closeList();if(t.closest('#lpNew'))return newNoteOpen(filt.kind==='folder'?filt.val:'');
 const so=t.closest('#lpSort');if(so){const cur2=S.settings.sort;return popMenu(so,[['updated','Última edición'],['created','Fecha de creación'],['name','Nombre (A–Z)'],['manual','Manual (arrastrando)']].map(([v,l])=>({label:(cur2===v?'✓ ':'')+l,fn:()=>setSetting('sort',v)})))}
 const rs=t.closest('[data-res]');if(rs)return animRestore(rs.dataset.res,rs.closest('.li'));
 const kl=t.closest('[data-kill]');if(kl){const x=S.trash.find(y=>y.note.id===kl.dataset.kill);const d=modal(`<h2>Eliminar para siempre</h2><p>«${esc(titleOf(x.note))}» se borrará de este dispositivo. No se puede deshacer.</p><div class="act"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="ok">Eliminar</button></div>`);d.querySelector('#ok').addEventListener('click',()=>{closeModal();animKill([kl.closest('.li')],()=>{killNote(x.note.id);toast('Nota eliminada')})});return}
 if(t.closest('#lpEmpty')){const d=modal(`<h2>Vaciar la papelera</h2><p>Se borrarán ${S.trash.length} ${S.trash.length===1?'nota':'notas'} de este dispositivo. No se puede deshacer.</p><div class="act"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="ok">Vaciar papelera</button></div>`);d.querySelector('#ok').addEventListener('click',()=>{closeModal();animKill([...document.querySelectorAll('#lp .li.tr')],()=>{S.trash.forEach(x=>{delete S.versions[x.note.id];bury(x)});S.trash=[];gcAssets();save();renderList();renderSidebar()})});return}
 const li=t.closest('.li[data-id]');if(li){PH.lpTap=1;try{openNote(li.dataset.id)}finally{PH.lpTap=0}}});
$('#lp').addEventListener('dragstart',e=>{const li=e.target.closest?.('.li');if(li){e.dataTransfer.setData('text/kerno-note',li.dataset.id);e.dataTransfer.effectAllowed='move'}});
$('#lp').addEventListener('dragend',()=>document.querySelectorAll('#sb .drop').forEach(x=>x.classList.remove('drop')));
