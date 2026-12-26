/* ---------- teclado global ---------- */
/* Los atajos que llevan a otro sitio funcionan desde cualquiera: antes se cierra lo que haya encima. Una ventana con algo a
   medio escribir no se cierra sola, así que ahí no hacen nada. */
function goKey(e){const mod=(e.metaKey||e.ctrlKey)&&!e.altKey,k=e.key.toLowerCase();return e.key==='F1'||(mod&&(e.key==='/'||e.code==='Slash'))?'help':mod&&!e.shiftKey?({k:'find',',':'set',j:'ai',n:'new'}[k]||''):e.altKey&&!mod&&e.code==='KeyN'?'new':e.altKey&&!mod&&e.code==='KeyR'?'rev':''}
addEventListener('keydown',e=>{
 const g=goKey(e);if(!g||!S||e.repeat||!$('#onb').hidden||DW||IV||ICR||CSH||!$('#lock')?.hidden)return;
 const stop=()=>{e.preventDefault();e.stopImmediatePropagation()},st=$('#setp'),m=$('#mdl'),cx=$('#cx');let again=false;
 if(!m.hidden){if(!m.querySelector('.tg-wrap,.help')&&!m.classList.contains('closing'))return stop();clearTimeout(mdlT);m.hidden=true;m.innerHTML='';m.classList.remove('closing');again=true}
 if(st&&!st.hidden&&g!=='set'){st.hidden=true;st.classList.remove('out');st.innerHTML='';SETDRAW=null;again=true}
 if(!$('#pal').hidden&&g!=='find'){closePalette();again=true}
 if(!$('#pop').hidden)closePop(false);
 if($('#kai')){EXT.closeAI();if(g==='ai')return stop();again=true}
 if(cx&&!onPhone()){if(g==='ai'){stop();return cx.querySelector('textarea')?.focus()}EXT.chatClose();again=true}
 // lo que se ha cerrado puede ser donde estaba el cursor: la tecla se vuelve a dar desde la página
 if(again){stop();document.activeElement?.blur?.();document.body.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,code:e.code,ctrlKey:e.ctrlKey,metaKey:e.metaKey,altKey:e.altKey,shiftKey:e.shiftKey,bubbles:true,cancelable:true}))}
},true);
addEventListener('keydown',e=>{
 if(!S)return;if(!$('#onb').hidden&&!$('#onb').classList.contains('out')){if(e.key==='Escape'&&!$('#mdl').hidden)closeModal();return}const mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
 if($('#setp')&&!$('#setp').hidden&&$('#mdl').hidden&&$('#pal').hidden){if((mod&&k===',')||(e.key==='Escape'&&$('#pop').hidden&&!e.defaultPrevented)){e.preventDefault();closeSettings()}return}
 const inUI=e.target.closest&&e.target.closest('#pal,#mdl,#find,#lock,#pop');
 // arrows reach the sidebar or the list even when they were opened with the mouse
 if(!inUI&&!mod&&!e.altKey&&/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)&&!editing&&!READ.on&&mode==='write'&&$('#vw').hidden&&!(e.target.closest&&e.target.closest('textarea,input,select,[contenteditable="true"],#sb,#lp,#vw,#menu,#setp'))&&!document.querySelector('#blocks .blk.sel')){const c=document.body.classList;
  if(c.contains('lp-open')){const li=document.querySelector('#lp .li.on[data-id]')||document.querySelector('#lp .li[data-id]');if(li){e.preventDefault();li.focus();return}}
  if(c.contains('sb-open')){e.preventDefault();sbFocus();return}}
 if(mod&&k==='k'){e.preventDefault();$('#pal').hidden?openPalette():closePalette();return}
 if(mod&&e.shiftKey&&k==='f'){e.preventDefault();setSetting('focus',!S.settings.focus);return}
 if(mod&&k==='f'){e.preventDefault();if(mode==='write')openFind(false);return}
 if(mod&&(e.key==='/'||e.code==='Slash')){e.preventDefault();helpDialog();return}
 if(mod&&e.key===','){e.preventDefault();settingsDialog();return}
 if(mod&&(k==='z'||k==='y')&&!inUI&&!READ.on&&mode==='write'){e.preventDefault();undoRedo(k==='y'||e.shiftKey);return}
 if(e.altKey&&e.code==='KeyN'){e.preventDefault();newNoteOpen();return}
 if(e.altKey&&!mod&&e.code==='KeyL'){e.preventDefault();readKey();return}
 if(e.altKey&&e.code==='KeyR'){e.preventDefault();setMode(mode==='write'?'review':'write');return}
 if(mod&&!e.altKey&&(e.code==='Period'||e.key==='.'||e.key==='\\'||e.code==='Backslash')){e.preventDefault();const on=!document.body.classList.contains('sb-open');if(editing&&on)commitEdit();toggleSidebar(on);if(on&&!e.target.closest('textarea,input'))setTimeout(sbFocus,70);else if(on)setTimeout(sbFocus,70);else focusEditor();return}
 if(e.key==='F1'){e.preventDefault();helpDialog();return}
 if(mod&&!e.shiftKey&&!e.altKey&&e.code==='KeyS'){e.preventDefault();if(editing)commitEdit();save();toast(tr('Kerno guarda solo, no hace falta pulsar')+' '+MOD+'S');return}
 if(mod&&!e.shiftKey&&!e.altKey&&e.code==='KeyP'){e.preventDefault();exportPdf();return}
 if(mod&&!e.shiftKey&&!e.altKey&&e.code==='KeyN'){e.preventDefault();newNoteOpen();return}
 if(mod&&e.shiftKey&&!e.altKey&&e.code==='KeyL'){e.preventDefault();if(vaultKey)lockNow();else toast(tr('Activa el cifrado en Ajustes → Privacidad para poder bloquear Kerno'));return}
 if((e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))&&mode==='write'&&!READ.on&&!inUI&&$('#pop').hidden){const id=editing||(BS&&BS.f);const el=id&&blockEl(id);if(el){e.preventDefault();const r=el.getBoundingClientRect();if(editing)commitEdit();blockMenu({x:r.left+8,y:Math.min(r.top+22,r.bottom)},id);return}}
 if(TS&&!inUI&&!editing){const d=tsKey(e);if(d==='pass')return;if(d){e.preventDefault();return}}
 if(BS&&!inUI&&!editing&&$('#pop').hidden&&bselKey(e)){e.preventDefault();return}
 if(mod&&!e.shiftKey&&!e.altKey&&k==='a'&&!inUI&&!editing&&!READ.on&&mode==='write'&&!(typeof VW!=='undefined'&&VW.open)&&!e.target.closest('input,textarea')&&!e.target.closest('#sb,#lp')&&selectAllTS()){e.preventDefault();return}
 if(e.key==='Escape'&&onPhone()&&!editing&&$('#pop').hidden&&$('#find').hidden&&!e.defaultPrevented&&phWhere()!=='note'){phBack();return}
 if(e.key==='Escape'){if(!$('#pop').hidden){closePop(true);return}if(VW.open&&$('#mdl').hidden&&$('#pal').hidden){closeView();return}if(!$('#mdl').hidden){closeModal();return}if(!$('#pal').hidden){closePalette();return}if(!$('#find').hidden&&!editing){closeFind();return}if(mode==='review'){setMode('write');return}if(document.body.classList.contains('lp-open')&&!editing&&!onPhone()){closeList();return}}
 if(mode==='review'&&$('#pal').hidden&&$('#mdl').hidden&&!e.target.closest('input,textarea')){const c=RV.cards[RV.i];if(!c){if(k==='z'&&RV.hist.length)undoGrade();return}if(!RV.shown&&(e.key===' '||e.key==='Enter')){e.preventDefault();RV.shown=true;renderReview()}else if(RV.shown&&/^[1-4]$/.test(e.key)){e.preventDefault();grade(+e.key-1)}else if(k==='z'&&!mod&&RV.hist.length){e.preventDefault();undoGrade()}}
 if(mode==='write'&&!READ.on&&!editing&&!BS&&$('#pal').hidden&&$('#mdl').hidden&&!e.target.closest('input,textarea,button,[role=button]')&&e.key.length===1&&!mod&&!e.altKey&&S.notes[cur]){const n=S.notes[cur];if(isEmpty(n))editBlock(n.blocks[0].id);else{const last=n.blocks.at(-1);if(/^(!\[|\||\$\$|```)/.test(last.text)||!last.text.trim()&&false){const nb={id:uid(),text:'',indent:0};n.blocks.push(nb);renderNote();editBlock(nb.id)}else editBlock(last.id,'end')}}
});
addEventListener('mousemove',()=>document.body.classList.remove('typing'));
/* el navegador puede guardar la página y devolverla tal cual al volver atrás: la nota vacía vuelve con ella */
let unhide=null;addEventListener('pagehide',()=>{if(!S)return;unhide=dropEmpty();if(!DESK&&CHG===KEPT)return;clearTimeout(saveT);saveT=0;persistNow()});
addEventListener('pageshow',()=>{unhide?.();unhide=null});
/* leaving the window is a good moment to put on disk whatever is still waiting */
addEventListener('blur',()=>{if(S)flushSave()});document.addEventListener('visibilitychange',()=>{if(S&&document.hidden)flushSave()});
{let w=innerWidth;addEventListener('resize',()=>{$('#selbar').hidden=true;if(!onPhone()||innerWidth!==w)closeMenu();w=innerWidth})}// en el móvil, el teclado que sale o se va también cambia el alto
$('#main').addEventListener('scroll',()=>{document.body.classList.toggle('scrolled',$('#main').scrollTop>12);if(!TS)$('#selbar').hidden=true;if(M.mode&&!(PH.hold>performance.now()))closeMenu()});
