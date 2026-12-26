/* ---------- notas ---------- */
function openNote(id,o={}){if(!S)return;ocSoon();if($('#cx'))EXT.chatClose();selEnd(true);
 // la nota se ha borrado mientras tanto: nunca se queda Kerno sin una nota abierta
 if(!S.notes[id]){if(S.notes[cur])return toast(LX('Esa nota ya no está','That note is gone'));id=mkNote(['']).id;o={}}
 phFrom(id);
 S.settings.lastOpen=id;
 if(typeof VW!=='undefined'&&VW.open)closeView(true);
 if(editing)commitEdit();clearBsel();clearTS();$('#tipB:not([data-k=list])')?.remove();
 if(cur&&cur!==id){const prev=S.notes[cur],pid=cur;if(prev&&isEmpty(prev)){if(dropNote(pid))toast('Nota movida a la papelera',{label:'Deshacer',fn:()=>restoreNote(pid)})}else if(prev)maybeVersion(prev,true)}
 if(cur&&cur!==id){const P0=S.settings.pos=S.settings.pos||{};P0[cur]=$('#main').scrollTop;const ks=Object.keys(P0);if(ks.length>60)delete P0[ks[0]]}
 const swap=cur!==id;cur=id;if(READ.on&&(o.focus||isEmpty(S.notes[id])))readSet(false,true);S.recent=[id,...S.recent.filter(x=>x!==id&&S.notes[x])].slice(0,15);histReset();
 if(mode!=='write')setMode('write',true);
 if(S.notes[id].blocks.some(b=>b.ct?.includes?.('calc'))){syncCalcs(S.notes[id]);syncLinks(S.notes[id])}
 renderNote();{const sp=(!o.focus&&!o.block&&S.settings.pos&&S.settings.pos[id])||0;$('#main').scrollTop=sp}if(swap&&!RM()){const ed=$('#ed');ed.classList.remove('swap');void ed.offsetWidth;ed.classList.add('swap');clearTimeout(ed._sw);ed._sw=setTimeout(()=>ed.classList.remove('swap'),400)}save();
 renderSidebar();if(document.body.classList.contains('lp-open')){if(innerWidth<1000&&!onTab())closeList();else renderList()}
 if(innerWidth<=700){document.body.classList.remove('sb-open','lp-open')}
 if(!$('#find').hidden)runFind();
 const n=S.notes[id];
 if(lkShut(n))return void((!onPhone()||navigator.userActivation?.isActive)&&lkFocus());
 if(o.focus)editBlock(n.blocks[0].id,'end');
 if(o.block){const b=n.blocks.find(x=>x.id===o.block);if(b){ensureVisible(n,b);renderNote();const e2=blockEl(o.block);if(e2){e2.scrollIntoView({block:'center'});e2.classList.add('flash')}}}}
function ensureVisible(n,b){const i=n.blocks.indexOf(b);let ind=b.indent||0;for(let j=i-1;j>=0&&ind>0;j--){const p=n.blocks[j];if((p.indent||0)<ind){if(p.toggle)p.collapsed=false;ind=p.indent||0}}}
/* al salir, una nota vacía no se guarda. Devuelve cómo recuperarla, por si al final no se sale */
function dropEmpty(){const id=cur,n=S?.notes[id];if(!n||!isEmpty(n))return()=>{};dropNote(id);return()=>{if(S&&cur===id&&!S.notes[id]){S.trash=S.trash.filter(x=>x.note.id!==id);S.notes[id]=n}}}
function newNoteOpen(folder){const f=folder??(filt.kind==='folder'?filt.val:'');const n=mkNote([''],{folder:f});openNote(n.id,{focus:true})}
function openByTitle(t){t=t.trim();const hi=t.indexOf('#');if(hi>0){const nt=t.slice(0,hi).trim(),hd=nrm(t.slice(hi+1).trim());const nn=allNotes().find(x=>titleOf(x).toLowerCase()===nt.toLowerCase());if(nn){const hb=nn.blocks.find((b,i)=>i&&/^h[123]$/.test(blockInfo(b.text).type)&&nrm(stripMd(b.text).trim())===hd);openNote(nn.id,hb?{block:hb.id}:{});return}t=nt}const n=allNotes().find(x=>titleOf(x).toLowerCase()===t.toLowerCase());if(n)return openNote(n.id);const nn=mkNote([t,''],{folder:S.notes[cur]?.folder||''});openNote(nn.id);editBlock(nn.blocks[1].id);toast('Nota creada: '+t)}
function togglePin(){const n=S.notes[cur];if(isEmpty(n))return toast('Escribe algo antes de fijar la nota');if(editing)commitEdit();flagNote(n,'pinned',!n.pinned);save();renderSidebar();if(document.body.classList.contains('lp-open'))renderList();toast(n.pinned?'Nota fijada':'Nota desfijada')}
