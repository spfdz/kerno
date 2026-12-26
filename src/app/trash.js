/* ---------- papelera ---------- */

const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function collapse(li,ms=260){return new Promise(r=>{if(!li||!li.isConnected)return r();const h=li.offsetHeight;li.style.height=h+'px';li.style.overflow='hidden';li.offsetHeight;li.style.transition=`height ${ms}ms cubic-bezier(.4,0,.2,1),margin ${ms}ms,padding ${ms}ms,opacity ${ms}ms`;li.style.height='0px';li.style.paddingTop=li.style.paddingBottom='0px';li.style.marginTop=li.style.marginBottom='0px';li.style.opacity='0';setTimeout(r,ms)})}
let animBusy=false;
async function animRestore(id,li){if(animBusy)return;if(RM()||!li){restoreNote(id);return}animBusy=true;
 const r=li.getBoundingClientRect();const g=li.cloneNode(true);g.querySelector('.tra')?.remove();g.className='li rsg';Object.assign(g.style,{position:'fixed',left:'0',top:'0',width:r.width+'px',margin:'0',zIndex:99,pointerEvents:'none',transform:`translate(${r.left}px,${r.top}px)`});document.body.append(g);
 li.classList.add('rs-out');
 const tb=$('#trashB');if(tb&&document.body.classList.contains('sb-open')){tb.classList.add('release');setTimeout(()=>tb.classList.remove('release'),700)}
 const dest=document.body.classList.contains('sb-open')?$('#sb [data-nav=all]'):null;const dr=dest?.getBoundingClientRect();
 requestAnimationFrame(()=>{g.classList.add('lift');g.style.transform=`translate(${r.left}px,${r.top-10}px) scale(1.03)`});
 await new Promise(z=>setTimeout(z,170));
 if(dr&&dr.width){g.classList.add('fly');g.style.transform=`translate(${dr.left+12}px,${dr.top+dr.height/2-r.height*.18}px) scale(.36)`}
 else{g.classList.add('fly');g.style.transform=`translate(${innerWidth/2-r.width/2}px,${r.top-40}px) scale(.9)`}
 collapse(li,300);
 await new Promise(z=>setTimeout(z,420));g.remove();
 if(dest){dest.classList.remove('flash-nav');dest.offsetWidth;dest.classList.add('flash-nav');setTimeout(()=>dest.classList.remove('flash-nav'),900)}
 animBusy=false;restoreNote(id)}
async function animKill(lis,done){lis=lis.filter(Boolean);if(RM()||!lis.length){done();return}animBusy=true;
 lis.forEach((li,i)=>setTimeout(()=>{const r=li.getBoundingClientRect();li.classList.add('kill');burst(r);setTimeout(()=>collapse(li,240),300)},i*70));
 const tb=$('#trashB');if(tb){setTimeout(()=>{tb.classList.add('gulp');setTimeout(()=>tb.classList.remove('gulp'),600)},260)}
 await new Promise(z=>setTimeout(z,(lis.length-1)*70+560));animBusy=false;done()}
function burst(r){const cx=r.left+r.width/2,cy=r.top+r.height/2;const n=14;for(let i=0;i<n;i++){const p=document.createElement('i');p.className='kp';const a=(i/n)*Math.PI*2+Math.random()*.4,d=r.width*.28+Math.random()*r.width*.22;const x0=cx+(Math.random()-.5)*r.width*.7,y0=cy+(Math.random()-.5)*r.height*.6;p.style.left=x0+'px';p.style.top=y0+'px';p.style.setProperty('--dx',Math.cos(a)*d*.5+'px');p.style.setProperty('--dy',Math.sin(a)*d*.35-14+'px');p.style.animationDelay=Math.random()*80+'ms';document.body.append(p);setTimeout(()=>p.remove(),900)}}

function reorderNote(id,ref,before,g){const all=Object.values(S.notes).filter(n=>!isEmpty(n)||n.id===cur);
 let base;if(S.settings.sort==='manual'&&S.order){const have=new Set(S.order);base=[...all.filter(n=>!have.has(n.id)).sort((a,b)=>b.updated-a.updated).map(n=>n.id),...S.order.filter(x=>S.notes[x])]}else{base=LR.map(n=>n.id);const inL=new Set(base);base=[...base,...all.filter(n=>!inL.has(n.id)).sort((a,b)=>b.updated-a.updated).map(n=>n.id)]}
 base=base.filter(x=>x!==id);let k=base.indexOf(ref);if(k<0)k=0;if(!before)k++;base.splice(k,0,id);
 const first=new Map([...document.querySelectorAll('#lp .li[data-id]')].map(el=>[el.dataset.id,el.getBoundingClientRect().top]));
 const was=S.settings.sort;S.order=base;S.settings.sort='manual';save();renderList();
 const items=[...document.querySelectorAll('#lp .li[data-id]')];items.forEach(el=>{el.style.animation='none';const t0=first.get(el.dataset.id);if(t0==null||el.dataset.id===id)return;const dy=t0-el.getBoundingClientRect().top;if(!dy)return;el.style.transform=`translateY(${dy}px)`;el.style.transition='none';requestAnimationFrame(()=>{el.style.transition='transform .32s cubic-bezier(.2,.8,.25,1)';el.style.transform=''})});
 const tgt=document.querySelector(`#lp .li[data-id="${id}"]`);if(tgt&&g){const r=tgt.getBoundingClientRect();tgt.style.opacity='0';g.classList.remove('up','totrash','mini');g.classList.add('back');g.style.transform=`translate(${r.left}px,${r.top}px)`;setTimeout(()=>{g.remove();tgt.style.opacity='';tgt.classList.add('settle');setTimeout(()=>tgt.classList.remove('settle'),500)},320)}else g&&g.remove();
 if(was!=='manual')toast('Orden manual activado',{label:'Volver a fecha',fn:()=>setSetting('sort','updated')})}
function trashNote(id){const n=S.notes[id];if(!n)return;if(editing)commitEdit();maybeVersion(n,true);lkHide(n);delete S.notes[id];if(!isEmpty(n))S.trash.unshift({note:n,t:later(n.updated)});save();
 // la lista se usa también desde Inicio y desde Repaso: borrar una nota no saca de ahí
 const stay=VW.open||mode==='review'||(onPhone()&&phWhere()==='notes'),was=id===cur;
 if(was){cur=null;const nn=mkNote(['']);if(stay)behind(nn.id);else openNote(nn.id,{focus:true})}
 renderSidebar();if(document.body.classList.contains('lp-open'))renderList();if(stay)refreshView();
 if(!isEmpty(n))toast(onPhone()?LX('En la papelera','In the trash'):'Nota movida a la papelera',{label:'Deshacer',fn:()=>restoreNote(n.id,stay&&{was})})}
/* varias a la papelera de una vez. Devuelve cómo sacarlas */
function trashNotes(ids){if(editing)commitEdit();const was=ids.includes(cur)?cur:null,L=ids.map(id=>S.notes[id]).filter(Boolean);
 for(const n of L){maybeVersion(n,true);lkHide(n);delete S.notes[n.id];S.trash.unshift({note:n,t:later(n.updated)})}
 if(was){cur=null;const nn=mkNote(['']);if(VW.open||mode==='review'||onPhone())behind(nn.id);else openNote(nn.id)}
 return ()=>{for(const n of L){const k=S.trash.findIndex(x=>x.note===n);if(k<0)continue;const [{t}]=S.trash.splice(k,1),e=edOf(n);n.updated=later(n.updated,t);n.ed=e;S.notes[n.id]=n}if(was&&S.notes[was])VW.open||mode==='review'||onPhone()?behind(was):openNote(was)}}
/* cambia la nota que hay detrás de Inicio o de Repaso */
function behind(id){const e=S.notes[cur];if(e&&isEmpty(e))delete S.notes[cur];cur=id;histReset();renderNote()}
function restoreNote(id,stay){const k=S.trash.findIndex(x=>x.note.id===id);if(k<0)return;const [{note:n,t}]=S.trash.splice(k,1),e=edOf(n);n.updated=later(n.updated,t);n.ed=e;if(n.folder&&!S.folders.includes(n.folder))n.folder='';S.notes[n.id]=n;save();
 if(stay&&(VW.open||mode==='review'||(onPhone()&&phWhere()==='notes'))){if(stay.was)behind(id);renderSidebar();if(document.body.classList.contains('lp-open'))renderList();refreshView()}else openNote(n.id);
 toast('Nota restaurada')}
/* Archivar: la nota se guarda aparte. Fuera de las listas, de Inicio y de Repaso; se encuentra al buscar y en «Archivadas». */
function archNote(id,on=true,quiet){const n=S.notes[id];if(!n||isEmpty(n))return;if(id===cur&&editing)commitEdit();const was={arch:n.arch,ed:edOf(n)};flagNote(n,'arch',on?Date.now():0);save();
 const show=()=>{renderSidebar();if(document.body.classList.contains('lp-open'))renderList();refreshView()};if(on&&onPhone()&&!PH.tab&&id===cur&&phWhere()==='note')phLeave();show();
 if(!quiet)toast(on?LX('Archivada','Archived'):LX('Fuera del archivo','Out of the archive'),{label:'Deshacer',fn:()=>{if(!S.notes[id])return;flagNote(n,'arch',was.arch);n.ed=was.ed;save();show()}})}
function killNote(id){S.trash=S.trash.filter(x=>x.note.id!==id||bury(x));delete S.versions[id];gcAssets();save();renderList();renderSidebar()}
function purgeTrash(){const lim=Date.now()-30*DAY;const old=S.trash.filter(x=>x.t<=lim);old.forEach(bury);S.trash=S.trash.filter(x=>x.t>lim);old.forEach(x=>delete S.versions[x.note.id])}

/* ---------- historial de versiones ---------- */
function versionsDialog(){if(editing)commitEdit();const n=S.notes[cur];if(!n||isEmpty(n))return toast('La nota está vacía');maybeVersion(n,true);const vs=(S.versions[n.id]||[]).filter(v=>v.s).reverse();
 const d=modal(`<h2>Historial de versiones</h2><p>Kerno guarda una versión cada pocos minutos mientras escribes.</p><div class="vers"><div class="vl">${vs.map((v,i)=>`<button class="vhi${i===0?' on':''}" data-i="${i}">${i===0?'Ahora':fmtDate(v.t)}</button>`).join('')}</div><div class="vp" id="vp"></div></div><div class="act"><button class="btn" data-close>Cerrar</button><button class="btn pri" id="vr">Restaurar esta versión</button></div>`);d.classList.add('wide');
 let cur2=0;const show=i=>{cur2=i;const blocks=JSON.parse(vs[i].s);const tmp={...n,blocks};const L=layout(tmp);d.querySelector('#vp').innerHTML=blocks.map((b,j)=>blockHTML(tmp,b,j,{...L[j]})).join('');d.querySelectorAll('.vhi').forEach(x=>x.classList.toggle('on',+x.dataset.i===i));d.querySelector('#vr').hidden=i===0};show(0);
 d.querySelector('.vl').addEventListener('click',e=>{const x=e.target.closest('.vhi');if(x)show(+x.dataset.i)});
 d.querySelector('#vr').addEventListener('click',()=>{const v=vs[cur2];n.blocks=JSON.parse(v.s);touch();maybeVersion(n,true);renderNote();closeModal();toast('Versión restaurada',{label:'Deshacer',fn:()=>undoRedo(false)})})}
