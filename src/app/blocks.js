/* ---------- selección de varios bloques ---------- */
let BS=null;
function bselIds(){if(!BS||!S.notes[cur])return [];const n=S.notes[cur];const vis=visible(n).filter(i=>i>0).map(i=>n.blocks[i].id);let a=vis.indexOf(BS.a),f=vis.indexOf(BS.f);if(a<0||f<0)return [];if(a>f)[a,f]=[f,a];return vis.slice(a,f+1)}
function paintBsel(){setTimeout(()=>document.body.classList.toggle('bs-on',!$('#bsbar').hidden),0);document.querySelectorAll('#blocks .bsel').forEach(x=>x.classList.remove('bsel'));const ids=bselIds();ids.forEach(id=>blockEl(id)?.classList.add('bsel'));const p=$('#bsbar');if(ids.length){p.hidden=false;p.innerHTML=`<b>${ids.length} ${ids.length===1?'bloque':'bloques'}</b><span><kbd>Supr</kbd> borrar</span><span><kbd>${MOD}C</kbd> copiar</span><span><kbd>Tab</kbd> sangría</span><span><kbd>${ALT}↑↓</kbd> mover</span><span><kbd>↵</kbd> editar</span>`;EXT.bsbar&&EXT.bsbar(p,ids)}else p.hidden=true;imFrame()}
function selectBlocks(a,f){if(READ.on)return;if(editing)commitEdit();const n=S.notes[cur];if(!n)return;const i=n.blocks.findIndex(b=>b.id===a);if(i<1)return;BS={a,f:f||a};const ae=document.activeElement;if(ae&&ae!==document.body)ae.blur();getSelection()?.removeAllRanges();paintBsel()}
function clearBsel(){if(TS)clearTS();if(!BS)return;BS=null;paintBsel()}
function blocksToMd(n,ids){const bs=n.blocks.filter(b=>ids.includes(b.id));const mn=Math.min(...bs.map(b=>b.indent||0));return bs.map(b=>'  '.repeat((b.indent||0)-mn)+b.text).join('\n')}
function moveRange(ids,dir){const n=S.notes[cur];const i=n.blocks.findIndex(b=>b.id===ids[0]);let e=n.blocks.findIndex(b=>b.id===ids.at(-1))+1;const li=n.blocks[e-1].indent||0;while(e<n.blocks.length&&(n.blocks[e].indent||0)>li)e++;const seg=n.blocks.slice(i,e);
 if(dir<0){if(i<=1)return;let p=i-1;const ind=n.blocks[i].indent||0;while(p>1&&(n.blocks[p].indent||0)>ind)p--;n.blocks.splice(i,seg.length);n.blocks.splice(p,0,...seg)}
 else{if(e>=n.blocks.length)return;let ne=e+1;const ind=n.blocks[e].indent||0;while(ne<n.blocks.length&&(n.blocks[ne].indent||0)>ind)ne++;n.blocks.splice(i,seg.length);n.blocks.splice(i+(ne-e),0,...seg)}touch();renderNote()}
function delBS(){const n=S.notes[cur],ids=bselIds(),k=ids.length;if(!k)return;const all=withKids(n,ids),first=n.blocks.findIndex(b=>b.id===ids[0]);n.blocks=n.blocks.filter(b=>!all.has(b.id));if(n.blocks.length<2)n.blocks.push({id:uid(),text:'',indent:0});BS=null;touch();renderNote();paintBsel();undoHint(k);const prev=n.blocks[Math.max(1,first-1)]||n.blocks.at(-1);if(prev)editBlock(prev.id,'end')}
function bselKey(e){const ids=bselIds();if(!ids.length){clearBsel();return false}const n=S.notes[cur],mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();const vis=visible(n).filter(i=>i>0).map(i=>n.blocks[i].id);
 if(e.key==='Escape'){clearBsel();return true}
 if(e.key==='Backspace'||e.key==='Delete'){delBS();return true}
 if(mod&&(k==='c'||k==='x'))return false;
 if(e.key==='Tab'){ids.forEach(id=>{const b=n.blocks.find(x=>x.id===id);b.indent=Math.max(0,Math.min(6,(b.indent||0)+(e.shiftKey?-1:1)))});touch();renderNote();paintBsel();return true}
 if((e.altKey||(mod&&e.shiftKey))&&(e.key==='ArrowUp'||e.key==='ArrowDown')){moveRange(ids,e.key==='ArrowUp'?-1:1);paintBsel();return true}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){const k2=vis.indexOf(BS.f)+(e.key==='ArrowUp'?-1:1);if(k2>=0&&k2<vis.length){BS.f=vis[k2];if(!e.shiftKey)BS.a=BS.f}paintBsel();blockEl(BS.f)?.scrollIntoView({block:'nearest'});return true}
 if(e.key==='Enter'){const id=BS.f,md=MEDIA.test(n.blocks.find(x=>x.id===id)?.text||'');clearBsel();editBlock(id,md?'name':'end');return true}
 if(mod&&k==='a'){BS={a:vis[0],f:vis.at(-1)};paintBsel();return true}
 return false}
addEventListener('mousedown',e=>{if(BS&&!e.target.closest('#bsbar,.bsel,#imt,#pop:has(.im-p),#toast'))clearBsel()},true);
