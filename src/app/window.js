/* ---------- barra lateral: ancho a medida y cierre automático en ventanas estrechas ---------- */
function sbWidth(w,keep){w=sbClamp(w||SB0);document.documentElement.style.setProperty('--sbw',w+'px');$('#sbR').setAttribute('aria-valuenow',w);if(keep&&S){S.settings.sbw=w===SB0?undefined:w;save()}return w}
{const R=$('#sbR');R.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();R.setPointerCapture(e.pointerId);document.body.classList.add('sbz');let w=0;const mv=x=>{w=sbWidth(x.clientX)};const up=()=>{R.removeEventListener('pointermove',mv);document.body.classList.remove('sbz');if(w)sbWidth(w,true)};R.addEventListener('pointermove',mv);R.addEventListener('pointerup',up,{once:true});R.addEventListener('pointercancel',up,{once:true})});
 R.addEventListener('dblclick',()=>sbWidth(SB0,true));R.addEventListener('keydown',e=>{const d={ArrowLeft:-8,ArrowRight:8}[e.key];if(d){e.preventDefault();sbWidth((S.settings.sbw||SB0)+d,true)}else if(e.key==='Home'){e.preventDefault();sbWidth(SB0,true)}})}
// por debajo de 760 px la nota necesita el sitio; al ampliar, la barra vuelve como estaba
addEventListener('resize',()=>{const nar=innerWidth<760;if(nar===SBN)return;SBN=nar;const c=document.body.classList;if(nar&&c.contains('sb-open')&&!$('#sb').contains(document.activeElement)){const was={lp:c.contains('lp-open')};toggleSidebar(false);SBA=was}else if(!nar&&SBA&&!c.contains('sb-open')){const w=SBA;toggleSidebar(true);if(w.lp){c.add('lp-open');renderList();renderSidebar()}}});

function demoQR(){const N=25,c=11;let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;let r='';const fin=(x,y)=>{r+=`<rect x="${x}" y="${y}" width="7" height="7" rx="1.6" fill="none" stroke="currentColor" stroke-width="1"/><rect x="${x+2}" y="${y+2}" width="3" height="3" rx=".8"/>`};
 const inF=(x,y)=>(x<8&&y<8)||(x>N-9&&y<8)||(x<8&&y>N-9);for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(inF(x,y))continue;if(Math.abs(x-12)<=2&&Math.abs(y-12)<=2)continue;if(rnd()<.47)r+=`<rect x="${x+.08}" y="${y+.08}" width=".84" height=".84" rx=".25"/>`}
 fin(.5,.5);fin(N-7.5,.5);fin(.5,N-7.5);return `<svg viewBox="-1 -1 ${N+2} ${N+2}" width="148" height="148" fill="currentColor">${r}<svg x="10.2" y="10.2" width="4.6" height="4.6" viewBox="0 0 236 236"><use href="#logo"/></svg></svg>`}

document.addEventListener('click',e=>{if(e.target===document.body&&document.body.classList.contains('sb-open')&&innerWidth<=700){closeList&&document.body.classList.contains('lp-open')?closeList():null;toggleSidebar(false)}});
{let lt=null,lx=0,ly=0,fired=false;const lpEl=$('#lp');
 lpEl.addEventListener('touchstart',e=>{const li=e.target.closest('.li[data-id]');if(!li||SEL.on||e.touches.length>1)return;fired=false;const t=e.touches[0];lx=t.clientX;ly=t.clientY;clearTimeout(lt);lt=setTimeout(()=>{fired=true;navigator.vibrate?.(8);noteMenu({x:lx,y:ly},li.dataset.id)},480)},{passive:true});
 lpEl.addEventListener('touchmove',e=>{const t=e.touches[0];if(Math.hypot(t.clientX-lx,t.clientY-ly)>10)clearTimeout(lt)},{passive:true});
 lpEl.addEventListener('touchend',e=>{clearTimeout(lt);if(fired){e.preventDefault();fired=false}});
 lpEl.addEventListener('contextmenu',e=>{if(fired||matchMedia('(pointer:coarse)').matches&&e.target.closest('.li[data-id]')){e.preventDefault();e.stopImmediatePropagation()}},true)}
{let lt=null,sx=0,sy=0;const B=$('#blocks');const fire=(t,x,y)=>window.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,bubbles:true,pointerType:'touch'}));
 B.addEventListener('touchstart',e=>{if(e.touches.length>1||mode!=='write')return;const blk=e.target.closest('.blk');if(!blk||blk.querySelector('textarea,input')||e.target.closest('button,a,.cz,.tbl,.bdw,input,textarea,.aud,.fil'))return;const n=S.notes[cur];if(!n||n.blocks[0].id===blk.dataset.id)return;const t=e.touches[0];sx=t.clientX;sy=t.clientY;clearTimeout(lt);
  lt=setTimeout(()=>{lt=null;if(editing)commitEdit();DR={id:blk.dataset.id,x:sx,y:sy-20,on:false,h:blk,touch:true};const b2=blockEl(blk.dataset.id);b2&&b2.classList.add('lift');navigator.vibrate?.(10);fire('pointermove',sx,sy)},380)},{passive:true});
 B.addEventListener('touchmove',e=>{const t=e.touches[0];if(lt&&Math.hypot(t.clientX-sx,t.clientY-sy)>8){clearTimeout(lt);lt=null}if(DR&&DR.touch){e.preventDefault();fire('pointermove',t.clientX,t.clientY)}},{passive:false});
 const end=e=>{clearTimeout(lt);lt=null;if(DR&&DR.touch){e.preventDefault();const t=e.changedTouches[0];fire('pointerup',t.clientX,t.clientY)}};B.addEventListener('touchend',end,{passive:false});B.addEventListener('touchcancel',end,{passive:false})}
/* ---------- control total con el teclado ---------- */
function fKey(el){for(const a of ['id','data-nav','data-folder','data-pn','data-tag','data-id','data-fmenu','data-act'])if(el.getAttribute(a))return `[${a}="${CSS.escape(el.getAttribute(a))}"]`;return null}
function keepFocus(root,fn){const ae=document.activeElement,k=ae&&ae!==root&&root.contains(ae)?fKey(ae):null;fn();if(k){const n=root.querySelector(k);if(n&&document.activeElement!==n)n.focus({preventScroll:true})}}
/* hidden panels must not be reachable with Tab */
function syncInert(){const c=document.body.classList,ob=$('#onb'),sp=$('#setp'),setOpen=!!sp&&!sp.hidden,block=(!ob.hidden&&!ob.classList.contains('out'))||!$('#lock').hidden||setOpen;
 if(sp)sp.inert=!$('#mdl').hidden||!$('#lock').hidden;
 ['#main','#tbar .tb-l','#tbar .tb-c','#tbar .tb-r','#sbR','#toc','#bsbar','#find','#vw','#dkpill'].forEach(q=>{const e=document.querySelector(q);if(e)e.inert=block||(q==='#main'&&!!$('#cx'))});
 const sb=$('#sb'),lp=$('#lp');if(sb)sb.inert=block||!c.contains('sb-open');if(lp)lp.inert=block||!c.contains('lp-open')}
new MutationObserver(syncInert).observe(document.body,{attributes:true,attributeFilter:['class']});new MutationObserver(syncInert).observe($('#onb'),{attributes:true,attributeFilter:['hidden','class']});new MutationObserver(syncInert).observe($('#lock'),{attributes:true,attributeFilter:['hidden']});new MutationObserver(syncInert).observe($('#mdl'),{attributes:true,attributeFilter:['hidden']});
/* remember where the caret was, so closing a dialog puts you back exactly there */
let LASTED=null;document.addEventListener('focusout',e=>{const t=e.target;if(t.matches&&t.matches('#blocks textarea.ed')){const bk=t.closest('[data-id]');if(bk)LASTED={id:bk.dataset.id,pos:t.selectionStart,note:cur}}},true);
/* con el chat abierto, se escribe en él: la nota está detrás y no se ve */
function toChat(){const t=$('#cx textarea');if(t&&t.offsetParent)t.focus({preventScroll:true});return !!$('#cx')}
function backToEditor(){if(!onPhone()&&toChat())return;if(onPhone()){if(document.querySelector('#blocks .blk.editing')){renderNote();hideTb()}return}if(mode!=='write'||!S||!S.notes[cur])return;if(LASTED&&LASTED.note===cur&&S.notes[cur].blocks.some(b=>b.id===LASTED.id)){editBlock(LASTED.id,LASTED.pos)}else focusEditor()}
/* any keyboard navigation shows the hidden top buttons again */
addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Escape'||e.key==='F6')document.body.classList.remove('typing')},true);
document.addEventListener('focusin',e=>{if(!(e.target.closest&&e.target.closest('#blocks')))document.body.classList.remove('typing')});
function kbSidebar(force){const on=force??!document.body.classList.contains('sb-open');if(editing)commitEdit();toggleSidebar(on);if(on)setTimeout(sbFocus,70);else focusEditor()}
function sbItems(){const seen=new Set();return [...document.querySelectorAll('#sb button,#sb [tabindex="0"]')].filter(x=>!x.matches('[data-fold],.ibtn,[data-fmenu]')&&x.offsetParent&&!seen.has(x)&&seen.add(x))}
function sbFocus(sel){const it=sbItems();const a=(sel&&document.querySelector(sel))||document.querySelector('#sb .row.on')||it[0];a&&a.focus({preventScroll:false})}
function focusEditor(){if(onPhone()||toChat()||READ.on)return;const n=S.notes[cur];if(!n||mode!=='write')return;const b=n.blocks.length>1?n.blocks[n.blocks.length-1]:n.blocks[0];editBlock(b.id,'end')}
$('#sb').addEventListener('keydown',e=>{const it=sbItems(),el=document.activeElement,i=it.indexOf(el);if(i<0&&!['Escape'].includes(e.key))return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();it[(i+(e.key==='ArrowDown'?1:-1)+it.length)%it.length]?.focus();return}
 if(e.key==='Home'||e.key==='End'){e.preventDefault();(e.key==='Home'?it[0]:it.at(-1))?.focus();return}
 if(e.key==='Enter'||e.key===' '){e.preventDefault();const nav=el.matches('[data-nav]:not([data-nav=today]):not([data-nav=tpl]),[data-folder],[data-tag],#trashB');el.click();if(nav){let n=0;const tryF=()=>{if(!document.body.classList.contains('lp-open')){sbFocus();return}const li=document.querySelector('#lp .li[data-id],#lp .li.tr button');if(li){li.focus();if(document.activeElement===li)return}if(++n<16)setTimeout(tryF,40)};setTimeout(tryF,40)}return}
 if(el.matches('[data-folder]')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){const f=el.dataset.folder,fo=el.querySelector('[data-fold]');const open=S.settings.open[f]!==false;if(fo&&((e.key==='ArrowRight'&&!open)||(e.key==='ArrowLeft'&&open))){e.preventDefault();fo.click();setTimeout(()=>sbFocus(`#sb [data-folder="${CSS.escape(f)}"]`),20);return}}
 if(el.matches('[data-nav=all]')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&(S.settings.open['/']!==false)===(e.key==='ArrowLeft')){e.preventDefault();el.querySelector('[data-fold]').click();setTimeout(()=>sbFocus('#sb [data-nav=all]'),20);return}
 if(e.key==='ArrowRight'&&document.body.classList.contains('lp-open')){e.preventDefault();document.querySelector('#lp .li[data-id],#lp .li.tr button')?.focus();return}
 // fija a un lado, Escape vuelve a lo que hay abierto; solo se cierra si está encima de la nota
 if(e.key==='Escape'){if(innerWidth>1000){el?.blur?.();if(mode!=='write'||VW.open)return;e.preventDefault();e.stopPropagation();focusEditor();return}e.preventDefault();e.stopPropagation();kbSidebar(false)}});
$('#lp').addEventListener('keydown',e=>{const li=e.target.closest&&e.target.closest('.li');if(!li)return;
 if(e.key==='ArrowLeft'){e.preventDefault();sbFocus();return}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(onTab()&&filt.kind!=='trash')return document.activeElement.blur();closeList();sbFocus();return}
 if(e.key==='Enter'&&li.matches('[data-id]')){setTimeout(focusEditor,60)}},true);
// con el dedo no hace falta el marco de lo que tiene el foco: solo ayuda a quien va con el teclado
let TCH=false;const tch=v=>{if(v!==TCH){TCH=v;document.body.classList.toggle('tch',v)}};
addEventListener('pointerdown',e=>tch(e.pointerType==='touch'),{capture:true,passive:true});addEventListener('keydown',e=>{if(['Tab','Escape','Enter'].includes(e.key)||e.key.startsWith('Arrow'))tch(false)},{capture:true,passive:true});
