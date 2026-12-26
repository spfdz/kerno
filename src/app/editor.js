/* ---------- note icon ---------- */
/*@ icons.js */
function iconHTML(n){if(n&&!n.icon)return `<div class="ncov no"><button class="nia" data-icn>${sv('<circle cx="12" cy="12" r="8.5"/><path d="M8.6 14.2c1.8 2.3 5 2.3 6.8 0M9.3 9.6v.5M14.7 9.6v.5"/>',15)}${tr('Añadir icono')}</button></div>`;return n?`<div class="ncov hasi"><button class="nic${String(n.icon).startsWith('i:')?' svg':''}" data-icn aria-label="${tr('Cambiar icono')}">${icoHTML(n.icon,46)}</button></div>`:''}
function paintIcon(){const n=S.notes[cur];let el=$('#ncov');if(!el){el=document.createElement('div');el.id='ncov';$('#blocks').before(el)}el.innerHTML=iconHTML(n)+(n?.per?perHTML(n):'')+lkHTML(n)}
function iconMenu(at){const n=S.notes[cur];if(!n)return;iconPick(at,n.icon,v=>{n.icon=v||undefined;touch();paintIcon();if(document.body.classList.contains('lp-open'))renderList()})}
document.addEventListener('click',e=>{const b=e.target.closest('#ncov [data-icn]');if(b){e.preventDefault();iconMenu(b)}});

const firstHint=read=>onPhone()?read?LX('Toca aquí para escribir','Tap here to write'):LX('Escribe, o pulsa + para añadir algo','Write, or tap + to add something'):LX('Empieza a escribir, o pulsa / para ver comandos','Start writing, or press / for commands');
const SDH=()=>LX('Escribe al lado','Write beside it');
function blockHTML(n,b,i,L){if(b.co)clFix(b);const h=blockHTML0(n,b,i,L);return b.co&&i>0?clHTML(h,b,i):h}
function blockHTML0(n,b,i,L){
 let info=infoOf(b,i);if(info.type==='task'&&!info.checked&&repOn(b))info={...info,checked:true};let isCh=false,body;const C=x=>`<div class="c">${x}</div>`;
 switch(info.type){
  case 'title':body=`<h1 class="c" data-ph="${simOn()&&isEmpty(S.notes[cur]||n)?tr('Empieza a escribir…'):LANG==='en'?'Untitled':'Sin título'}">${inline(info.content)}</h1>`;break;
  case 'h1':body=`<h2 class="c">${rc(info.content)}</h2>`;break;
  case 'h2':body=`<h3 class="c">${rc(info.content)}</h3>`;break;
  case 'h3':body=`<h4 class="c">${rc(info.content)}</h4>`;break;
  case 'task':body=`<button class="cb${info.checked?' on':''}" role="checkbox" aria-checked="${info.checked}" aria-label="${tr('Completar tarea')}" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l2.9 2.9 5.9-6.6"/></svg></button><div class="c${info.checked?' done':''}">${rc(info.content)}</div>`;break;
  case 'callout':{const k=coKind(info.kind);if(k==='sum'){const ls=String(info.content).split('\n');const pts=ls.slice(1).map(x=>x.trim()).filter(Boolean);body=`<div class="c co co-sum"><span class="coi" aria-hidden="true">${COI.sum}</span><div class="cot"><span class="cosh">${tr('Resumen')}</span><p class="cosy">${rc(ls[0]||'')}</p>${pts.length?`<ul class="cosl">${pts.map(x=>`<li>${rc(x.replace(/^[-*•]\s*/,''))}</li>`).join('')}</ul>`:''}</div></div>`;break}body=`<div class="c co co-${k}"><span class="coi" aria-hidden="true">${COI[k]}</span><span class="cot">${rc(info.content)}</span></div>`;break}
  case 'quote':body=`<blockquote class="c">${rc(info.content)}</blockquote>`;break;
  case 'bullet':body=`<span class="mk">•</span>${C(rc(info.content))}`;break;
  case 'num':body=`<span class="mk num">${esc(info.n)}.</span>${C(rc(info.content))}`;break;
  case 'hr':body=`<hr class="c">`;break;
  case 'math':body=`<div class="c mathb">${tex2mml(mathBody(b.text),true)}</div>`;break;
  case 'img':body=imgHTML(b.text);break;
  case 'table':body=bdOn(b)?boardHTML(b):tableHTML(b.text,b);break;
  case 'aud':body=audHTML(info);break;
  case 'file':body=fileHTML(info);break;
  case 'code':{const p=parseCode(b.text);if(/^(chart|grafico|gráfico)$/i.test(p.lang||'')){body=chartHTML(n,i,p.body);isCh=true;break}body=`<pre class="c code"><code>${hlCode(p.body)||' '}</code></pre>${p.lang?`<span class="lang">${esc(p.lang)}</span>`:''}<button class="cpy" aria-label="Copiar código" title="Copiar código">${sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',14)}</button>`;break}
  default:body=C(rc(info.content))}
 if(['p','bullet','num','task','quote','callout'].includes(info.type)){const ch=chipFor(n,b,i);// la fecha del final ya se ve en la etiqueta: no se repite
  if(ch&&info.type==='task'&&/kc-d/.test(ch))body=body.replace(/ · \d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}(?=<\/div>$)/,'');if(ch)body=body.replace(/<\/(div|blockquote|span)>(?![\s\S]*<\/(?:div|blockquote)>)/,ch+'</$1>')}
 if(b.ph&&i>0&&!(info.content||'').trim()&&/^(p|bullet|num|task|quote|h[123])$/.test(info.type))body=body.replace(/class="c("| )/,`data-ph="${esc(b.ph)}" class="c hasph$1`);
 if(i===1&&!b.ph&&info.type==='p'&&!b.text.trim())body=body.replace('class="c"',`class="c" data-fh="${firstHint(1)}"`);if(L.sd&&info.type==='p'&&!b.text.trim())body=body.replace(/class="c"( data-fh="[^"]*")?/,`class="c" data-fh="${SDH()}"`);// una nota con solo el título dice qué hacer
 if(b.ph&&info.type==='callout'&&!info.content.trim())body=body.replace('<span class="cot">',`<span class="cot hasph" data-ph="${esc(b.ph)}">`);
 const cls=['blk','t-'+info.type];if(L.hidden)cls.push('hid');if(L.inT)cls.push('int');if(L.z)cls.push('intz');if(isCh)cls.push('hasch');if(b.toggle)cls.push('is-toggle');if(/^(task|bullet|num)$/.test(info.type)&&RTL.test(b.text)&&isRtl(stripMd(b.text)))cls.push('rtl');
 const iw=info.type==='img'?imWrap(b.text):null;if(iw)cls.push(iw.cls);if(L.sd)cls.push('im-sd '+L.sd.f);
 const tg=b.toggle?`<button class="tg${b.collapsed?'':' open'}" aria-label="${tr(b.collapsed?'Desplegar':'Plegar')}">${IC.chev}</button>`:'';
 const hd=i>0?`<button class="hd" tabindex="-1" aria-label="${tr('Arrastrar o ver opciones del bloque')}" title="${tr('Arrastra para mover · clic para opciones')}">${IC.grip}</button>`:'';
 return `<div class="${cls.join(' ')}" data-id="${b.id}" style="--ind:${b.indent||0}${iw?iw.st:L.sd?`;--iw:${L.sd.w}%`:''}">${i>0?`<button class="ad" tabindex="-1" aria-label="${tr('Añadir un bloque debajo')}" title="${tr('Clic para añadir un bloque debajo')}">${sv('<path d="M12 5v14M5 12h14"/>',15)}</button>`:''}${hd}${tg}${body}</div>`}
const COI={sum:sv('<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>',18),info:sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',18),tip:sv('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',18),warn:sv('<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',18)};
const blockEl=id=>{const e=RN.els.get(id)?.el;return e&&e.parentNode===$('#blocks')?e:document.querySelector(`#blocks .blk[data-id="${id}"]`)};
/* Solo se vuelven a dibujar los bloques que han cambiado. El observador apunta los que alguien ha tocado
   por su cuenta (edición, marcas de búsqueda, selección…): esos se rehacen siempre, como si se dibujara todo. */
const RN={note:null,els:new Map(),dirty:new Set()};
const rnMark=rs=>{for(const r of rs){const t=r.target,e=(t.nodeType===1?t:t.parentElement)?.closest('.blk');if(e)RN.dirty.add(e)}};
const RMO=new MutationObserver(rnMark);RMO.observe($('#blocks'),{subtree:true,childList:true,attributes:true,characterData:true});
function paintBlocks(n,L){const root=$('#blocks');const big=n.blocks.length>250;if(root.classList.contains('big')!==big)root.classList.toggle('big',big);rnMark(RMO.takeRecords());const B=n.blocks,html=B.map((b,i)=>blockHTML(n,b,i,L[i]));
 const keep=new Map(),need=[];if(RN.note===n.id)B.forEach((b,i)=>{const o=RN.els.get(b.id);if(o&&o.h===html[i]&&!keep.has(b.id)&&!RN.dirty.has(o.el)&&o.el.parentNode===root)keep.set(b.id,o.el);else need.push(i)});
 let ok=false;if(keep.size>B.length*.3){const tp=document.createElement('template');tp.innerHTML=need.map(i=>html[i]).join('');const fresh=[...tp.content.children];
  if(fresh.length===need.length){ok=true;const at=new Map(need.map((i,k)=>[i,fresh[k]])),stay=new Set(keep.values());for(const e of [...root.children])if(!stay.has(e))e.remove();
   let ref=root.firstElementChild;const els=new Map();B.forEach((b,i)=>{const el=at.get(i)||keep.get(b.id);if(ref&&ref!==el&&ref.nextElementSibling===el){const x=ref;ref=el;x.remove()}if(ref===el)ref=ref.nextElementSibling;else root.insertBefore(el,ref);els.set(b.id,{el,h:html[i]})});RN.els=els;if(LANG==='en')fresh.forEach(trNode)}}
 if(!ok){root.innerHTML=html.join('');RN.els=new Map();const ch=root.children;if(ch.length===B.length)B.forEach((b,i)=>RN.els.set(b.id,{el:ch[i],h:html[i]}));if(LANG==='en')trNode(root)}
 RN.note=n.id;RMO.takeRecords();RN.dirty.clear()}
// dos líneas no pueden llamarse igual: lo que se hace en una le pasaría a la otra. La copia exacta sobra; si dice otra cosa, se queda con su propio nombre
function ownIds(n){const s=new Map();let bad=0;for(const b of n.blocks){if(s.has(b.id)){bad=1;break}s.set(b.id,b)}if(!bad)return;s.clear();n.blocks=n.blocks.filter(b=>{const o=s.get(b.id);if(o){if(o===b||o.text===b.text)return false;b.id=uid()}s.set(b.id,b);return true})}
function renderNote(){for(const id of LK.on)if(id!==cur)lkHide(S.notes[id]||S.trash.find(x=>x.note.id===id)?.note);const n=S.notes[cur];if(!n)return;if(n.lk&&!LK.on.has(n.id)){if(LK.busy||!lkShow(n))return lkDraw(n);histReset()}if(LK.card||document.body.classList.contains('lkd')){LK.card=null;document.body.classList.remove('lkd')}ownIds(n);const L=layout(n);paintIcon();paintBlocks(n,L);propPaint(n);sbAsk();EXT.aiPut?.();renderBacklinks();editing=null;renderToc();if(BS)paintBsel();if(!$('#find').hidden)applyFind(false);updateHint();chAfter();bdAfter()}
const linksIn=memoN(n=>{const L=[];n.blocks.forEach((b,i)=>{if(b.text.includes('[['))for(const m of b.text.matchAll(/\[\[(.+?)\]\]/g))L.push([m[1].split('#')[0].trim().toLowerCase(),i])});return L});
function renderBacklinks(){const n=S.notes[cur],el=$('#bl');const t=titleOf(n).toLowerCase();const hits=[];if(n.blocks[0].text.trim())for(const o of allNotes()){if(o.id===n.id)continue;const l=linksIn(o).find(x=>x[0]===t);if(l)hits.push({o,b:o.blocks[l[1]]})}
 el.hidden=!hits.length;if(!hits.length){el.innerHTML='';return}
 el.innerHTML=`<h2>Mencionada en ${hits.length} ${hits.length===1?'nota':'notas'}</h2>`+hits.map(h=>`<button class="bli" data-note="${h.o.id}" data-block="${h.b.id}"><b>${esc(titleOf(h.o))}</b><span>${inline(stripMd(h.b.text).replace(/[\u0001\u0002]/g,''))}</span></button>`).join('')}
function touch(kind){const n=S.notes[cur];if(!n)return;clearTimeout(window._rch);window._rch=setTimeout(()=>{if(S?.notes[cur]===n&&!lkShut(n)){refreshTables();refreshCharts()}},280);clearTimeout(window._rsb);window._rsb=setTimeout(()=>{if(S&&document.body.classList.contains('sb-open'))renderSidebar()},600);stamp(n);record(kind);clLive();maybeVersion(n);save();refreshSoon();updateHint()}
let refT;function refreshSoon(){clearTimeout(refT);refT=setTimeout(()=>{if(!S)return;renderSidebar();if(document.body.classList.contains('lp-open'))renderList()},500)}
function visible(n){const L=layout(n);return n.blocks.map((b,i)=>i).filter(i=>!L[i].hidden)}

/* + beside a block, like Notion: a new line below with the command menu open */
document.addEventListener('mousedown',e=>{if(e.target.closest('#blocks .ad'))e.preventDefault()},true);
document.addEventListener('click',e=>{const a=e.target.closest('#blocks .ad');if(!a)return;e.preventDefault();e.stopPropagation();if(editing)commitEdit();const n=S.notes[cur];const id=a.closest('.blk').dataset.id;const i=n.blocks.findIndex(b=>b.id===id);if(i<0)return;let b=n.blocks[i];
 if(b.text.trim()||i===0){const nb={id:uid(),text:'',indent:b.indent||0};n.blocks.splice(i+1,0,nb);b=nb;touch();renderNote()}
 editBlock(b.id,'end');setTimeout(()=>{const ta=document.querySelector('#blocks textarea.ed');if(!ta)return;ta.value='/';ta._b.text='/';ta.setSelectionRange(1,1);ta.dispatchEvent(new Event('input',{bubbles:true}));if(M.mode!=='slash')openSlash(ta,0)},0)},true);
// lo que no es una línea de texto: juntarlo con otra línea lo rompería
const SOLID=t=>/^(```|\$\$|\||!\[.*?\]\((?:img|aud|file):)/.test(t)||/^(-{3,}|\*{3,})\s*$/.test(t);
const MEDIA=/^!\[(.*?)\]\((img|aud|file):/;
// una imagen, un audio o un archivo no enseñan nunca su código: se cambia su nombre
function mediaName(b){const m=b.text.match(MEDIA),im=m[2]==='img';const d=modal(`<h2>${im?LX('Pie de foto','Caption'):LX('Cambiar el nombre','Rename')}</h2><form><input class="inp" maxlength="160" autocomplete="off" autofocus aria-label="${im?LX('Pie de foto','Caption'):LX('Nombre','Name')}" value="${esc(m[1])}"><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${tr('Guardar')}</button></div></form>`);
 d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const v=d.querySelector('input').value.replace(/[\[\]()]/g,' ').replace(/\s+/g,' ').trim();b.text=b.text.replace(/^!\[.*?\]/,()=>`![${v}]`);const a=S.assets[(b.text.match(/\(file:([\w-]+)\)/)||[])[1]];if(a&&v&&a.name!==v){a.name=v;assetsDirty=true}closeModal();touch();renderNote();setTimeout(()=>{if(blockEl(b.id))selectBlocks(b.id)},220)})}
const coKind=k=>({info:'info',nota:'info',note:'info',tip:'tip',consejo:'tip',warning:'warn',aviso:'warn',caution:'warn',important:'warn',resumen:'sum',summary:'sum',abstract:'sum'})[k]||'info';
// un recuadro se escribe dentro de su recuadro: la marca «> [!tip] » sigue en el texto, pero ni se ve ni se puede entrar en ella
const COPRE=/^>\s?\[!\w+\]\s?/,coKeep=ta=>{const k=ta._pre;if(k&&ta.selectionStart<k&&(COPRE.test(ta.value)||HANG.test(ta.value)))ta.setSelectionRange(k,Math.max(k,ta.selectionEnd),ta.selectionDirection)};
document.addEventListener('selectionchange',()=>{const t=document.activeElement;if(t?._pre)coKeep(t)});
function editBlock(id,pos='end',end){if(lkShut(S.notes[cur]))return void(onPhone()||lkFocus());if(READ.on)return;
 {const b0=S.notes[cur]?.blocks.find(x=>x.id===id);if(b0&&MEDIA.test(b0.text)){if(editing)commitEdit();if(pos==='name')return b0.text.includes('](img:')?imCaption(id,0):mediaName(b0);return selectBlocks(id)}}
 if(TS)clearTS();
 if($('#main').inert&&typeof syncInert==='function')syncInert();
 if(editing&&editing!==id)commitEdit();
 if(BS){BS=null;paintBsel()}
 $('#selbar').hidden=true;
 const n=S.notes[cur];const i=n.blocks.findIndex(x=>x.id===id);if(i<0)return;const b=n.blocks[i];
 if(bdOn(b))return bdFocus(b);
 let el=blockEl(id);if(!el){renderNote();el=blockEl(id);if(!el)return}
 editing=id;el.classList.add('editing');
 const info=infoOf(b,i);
 if(info.type==='table'){editTable(b,el,typeof pos==='object'?pos:null);return}
 const tgb=el.querySelector('.tg');el.innerHTML='';if(tgb)el.appendChild(tgb);
 const ta=document.createElement('textarea');ta.className='ed';ta.rows=1;ta.value=b.text;let wpre=0;
 if(info.type==='code'){const pc=parseCode(b.text);ta.value=pc.body;ta._wrap='code';ta._lang=pc.lang;wpre=b.text.indexOf('\n')+1||b.text.length}
 else if(info.type==='math'){ta.value=mathBody(b.text);ta._wrap='math';wpre=b.text.indexOf('\n')+1||2}
 if(wpre&&typeof pos==='number')pos=Math.max(0,pos-wpre);if(wpre&&typeof end==='number')end=Math.max(0,end-wpre);ta.spellcheck=S.settings.spell!==false;
 ta.placeholder=i>0&&b.ph?b.ph:i>0&&el.classList.contains('im-sd')?SDH():tr(i===0?(isEmpty(n)?'Empieza a escribir…':'Sin título'):info.type==='math'?'Escribe la fórmula, por ejemplo E = mc^2':(n.blocks.length<=2?firstHint():onPhone()?'':'Escribe / para comandos'));
 ta.setAttribute('aria-label',tr(i===0?'Título de la nota':'Bloque de texto'));
 if(info.type==='callout'){const k=coKind(info.kind),w=document.createElement('div');w.className='co coed co-'+k;w.innerHTML=`<span class="coi" aria-hidden="true">${COI[k]}</span>`;w.appendChild(ta);w.dataset.ph=b.ph||LX('Escribe aquí','Write here');el.appendChild(w);ta._pre=b.text.match(COPRE)[0].length;ta.placeholder=''}else el.appendChild(ta);
 if(info.type==='math'){const pv=document.createElement('div');pv.className='mprev';el.appendChild(pv);ta._pv=pv;pv.innerHTML=tex2mml(mathBody(b.text),true)}
 if(info.type==='code'){const li=document.createElement('input');li.className='lgin';li.placeholder=tr('lenguaje');li.value=ta._lang||'';li.setAttribute('aria-label',tr('Lenguaje del código'));li.spellcheck=false;el.appendChild(li);li.addEventListener('input',()=>{ta._lang=li.value.replace(/[^\w+#.-]/g,'');b.text='```'+ta._lang+'\n'+ta.value+'\n```';touch('type')});li.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();ta.focus()}});li.addEventListener('blur',()=>setTimeout(()=>{if(editing===b.id&&!el.contains(document.activeElement)&&$('#mdl').hidden&&$('#pal').hidden)commitEdit()},0))}
 ta._b=b;ta._i=i;hang(ta);autosize(ta);if(PH.aa&&PH.pan===1){ta.inputMode='none';PH.pt=ta}ta.focus({preventScroll:true});
 if(typeof pos==='object')pos='end';
 const L=ta.value.length;const p=pos==='end'?L:pos==='start'?0:Math.min(Math.max(0,pos),L);const e2=end==null?p:Math.min(end,L);ta.setSelectionRange(p,e2);
 clLive(ta);bindTA(ta);requestAnimationFrame(()=>{autosize(ta);if(ta._cl)clPlace(ta)});
 const r=ta.getBoundingClientRect();if(r.bottom>innerHeight-40||r.top<70)ta.scrollIntoView({block:'center'});if(document.body.classList.contains('focus'))centerTA(ta)}
function centerTA(ta){const p=caretXY(ta,ta.selectionStart);const dy=p.y-innerHeight*.42;if(Math.abs(dy)>24)$('#main').scrollBy({top:dy,behavior:'smooth'})}
function commitEdit(){{const t=document.querySelector('#blocks textarea.ed');if(t&&document.activeElement===t){const bk=t.closest('[data-id]');if(bk)LASTED={id:bk.dataset.id,pos:t.selectionStart,note:cur}}}if(!editing)return;{const n0=S.notes[cur];const b0=n0&&n0.blocks.find(x=>x.id===editing);editing=null;if(b0){if(b0.text.includes('[[]]')&&!b0.text.startsWith('```')){b0.text=b0.text.replaceAll('[[]]','');touch()}checkSteps(b0.text)}}closeMenu();$('#selbar').hidden=true;renderNote()}
// el navegador ajusta solo la altura si sabe; medirla a mano obliga a recolocar toda la nota en cada tecla
const FSZ=CSS.supports('field-sizing','content');
function autosize(ta){if(FSZ){if(!ta._fs){ta._fs=1;ta.style.height='auto';ta.style.setProperty('field-sizing','content')}return}ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'}
/* Se escribe igual que se lee: la marca («## », «- [ ] », «> ») sigue en el texto, pero en su sitio se ve lo que es
   —el punto, la casilla, la raya de la cita— y el cursor no entra en ella. */
const HANG=/^(#{1,3} |- \[[ xX]\] |[-*] |\d{1,4}\. |> (?!\[!))/;let HCX=null;
const markW=(ta,s)=>{HCX=HCX||document.createElement('canvas').getContext('2d');const cs=getComputedStyle(ta);HCX.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;HCX.letterSpacing=cs.letterSpacing==='normal'?'0px':cs.letterSpacing;return HCX.measureText(s).width};
const MARK_PH={h1:()=>tr('Título 1'),h2:()=>tr('Título 2'),h3:()=>tr('Título 3'),task:()=>LX('Algo que hacer','Something to do'),bullet:()=>tr('Lista'),num:()=>tr('Lista'),quote:()=>tr('Cita')};
function hang(ta){if(ta._wrap)return;const box=ta.closest('.coed'),p=box?COPRE.exec(ta.value):ta._i>0?HANG.exec(ta.value):null,k=p?p[0]:'';ta._pre=k.length;const mt=!!k&&ta.value.length===k.length;
 if(box){box.classList.toggle('mt',mt);if(ta._hk===k)return;ta._hk=k;ta.style.textIndent=k?-markW(ta,k)+'px':'';return}
 const el=ta.closest('.blk');if(!el)return;let inf=k?infoOf(ta._b,ta._i):{};const key=k+'|'+(inf.n||'')+el.className.replace(/ ?mt\b/,'');el.classList.toggle('mt',mt);if(ta._hk===key)return;ta._hk=key;
 el.querySelectorAll('.edm').forEach(x=>x.remove());ta.classList.toggle('edh',!!k);if(inf.type==='task'&&!inf.checked&&repOn(ta._b))inf={...inf,checked:true};ta.classList.toggle('done',!!inf.checked);
 if(k){const h=inf.type==='task'?`<button class="cb edm${inf.checked?' on':''}" role="checkbox" aria-checked="${inf.checked}" aria-label="${tr('Completar tarea')}" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l2.9 2.9 5.9-6.6"/></svg></button>`:inf.type==='bullet'?'<span class="mk edm">•</span>':inf.type==='num'?`<span class="mk num edm">${esc(inf.n)}.</span>`:'';ta.insertAdjacentHTML('beforebegin',h);ta.insertAdjacentHTML('afterend',`<span class="edp edm" aria-hidden="true">${esc(ta._b.ph||MARK_PH[inf.type]?.()||'')}</span>`);const g=ta.nextSibling;g.style.left=ta.offsetLeft+3+'px'}
 ta.style.textIndent=k?-markW(ta,k)+'px':''}
function setTypeClass(ta){const el=ta.closest('.blk');if(!el)return;const t=infoOf(ta._b,ta._i).type;const c=el.className.replace(/\bt-\w+/,'t-'+t);if(el.className!==c)el.className=c;hang(ta)}

/* ---------- los teclados del móvil ----------
   Escriben cada palabra a medias (en composición) y casi todas las teclas llegan sin nombre (229). Aquí se traducen
   a lo que Kerno entiende: Intro aunque la palabra no esté acabada, borrar al principio de una línea, y la última
   letra que ha entrado. */
const imeBusy=e=>e.isComposing&&e.keyCode===229; // de verdad a medias: elegir una palabra en japonés, por ejemplo
const typed=e=>e.inputType==='insertText'&&e.data?.length===1?e:/^insert(Text|CompositionText|ReplacementText)$/.test(e.inputType||'')&&e.data&&!/[\p{L}\p{N}]$/u.test(e.data)?{inputType:'insertText',data:e.data.slice(-1)}:e;
const keyAs=(ta,key)=>onKey({key,code:key,keyCode:key==='Enter'?13:8,shiftKey:false,ctrlKey:false,metaKey:false,altKey:false,isComposing:false,preventDefault(){},stopPropagation(){}},ta);
function phoneKeys(ta){
 let wait=0;
 ta.addEventListener('beforeinput',e=>{if(/^insert(LineBreak|Paragraph)$/.test(e.inputType)&&onPhone()&&!ta._wrap&&!ta._sh){e.preventDefault();keyAs(ta,'Enter')}});
 ta.addEventListener('keydown',e=>{ta._sh=e.shiftKey&&e.key==='Enter';clearTimeout(wait);
  // borrar cuando no hay nada delante: algunos teclados avisan, pero no dicen qué tecla es
  if(e.keyCode===229&&onPhone()&&ta.selectionStart===ta.selectionEnd&&ta.selectionStart<=(ta._pre||0)&&ta._i>0){const v=ta.value;wait=setTimeout(()=>{if(ta.isConnected&&document.activeElement===ta&&ta.value===v&&!ta._cp&&ta.selectionStart===ta.selectionEnd&&ta.selectionStart<=(ta._pre||0))keyAs(ta,'Backspace')},70)}});
 ta.addEventListener('compositionstart',()=>{ta._cp=1;clearTimeout(wait)});ta.addEventListener('compositionend',()=>{ta._cp=0});
 ta.addEventListener('input',()=>clearTimeout(wait))}
function bindTA(ta){
 const b=ta._b;phoneKeys(ta);
 ta.addEventListener('input',ev=>{const e=typed(ev);
  // un salto de línea que se ha colado dentro: es que se ha pulsado Intro
  if(onPhone()&&!ta._wrap&&!ta._sh&&/^insert(Text|CompositionText)$/.test(ev.inputType||'')&&ta.value[ta.selectionStart-1]==='\n'&&/\n$/.test(ev.data||'\n')){const p=ta.selectionStart;ta.setRangeText('',p-1,p,'end');b.text=ta.value;return keyAs(ta,'Enter')}
  if(/^\[\]\s/.test(ta.value)){const p=ta.selectionStart;ta.value='- [ ] '+ta.value.slice(3);ta.setSelectionRange(p+3,p+3)}
  // en un título, una lista o una tarea, otra marca al principio la cambia por la nueva
  else if(e.data===' '&&ta._pre&&!ta.closest('.coed')){const k=ta._pre,m=ta.value.slice(k).match(/^(#{1,3}|[-*]|\[ ?\]|1[.)]|>) /);if(m&&ta.selectionStart===k+m[0].length){const np=m[1][0]==='['?'- [ ] ':m[1][0]==='1'?'1. ':m[1]+' ';ta.value=np+ta.value.slice(k+m[0].length);ta.setSelectionRange(np.length,np.length)}}b.text=ta._wrap==='code'?'```'+(ta._lang||'')+'\n'+ta.value+'\n```':ta._wrap==='math'?'$$\n'+ta.value+'\n$$':ta.value;autosize(ta);setTypeClass(ta);if(ta._pv)ta._pv.innerHTML=tex2mml(ta.value,true);touch('type');document.body.classList.add('typing');if(S.settings.typeHide&&document.body.classList.contains('sb-open'))toggleSidebar(false);if(!ta._wrap){if(autoFmt(ta,e,b))return;handleMenus(ta,e)}if(document.body.classList.contains('focus'))centerTA(ta)});
 ta.addEventListener('keydown',e=>onKey(e,ta));
 ta.addEventListener('paste',e=>onPaste(e,ta));
 ta.addEventListener('blur',()=>setTimeout(()=>{if(downIn||!ta.isConnected)return;if(document.activeElement===ta||editing!==b.id)return;const ae=document.activeElement;if(ae&&ae.closest&&ae.closest('.blk.editing'))return;if(ae&&($('#menu').contains(ae)||$('#selbar').contains(ae)||ae.closest('#kai')))return;if(!$('#mdl').hidden||!$('#pal').hidden){editing=null;return}commitEdit()},0));
 ta.addEventListener('select',()=>showSelbar(ta));ta.addEventListener('mouseup',()=>setTimeout(()=>showSelbar(ta),0));ta.addEventListener('keyup',e=>{if(e.shiftKey||e.key.startsWith('Arrow'))showSelbar(ta)})}

function onKey(e,ta){
 if(ta._pre&&ta.selectionStart===ta.selectionEnd&&ta.selectionStart<=ta._pre&&/^(Backspace|ArrowLeft|ArrowUp)$/.test(e.key)&&!e.shiftKey)ta.setSelectionRange(0,0);
 const n=S.notes[cur],b=ta._b,i=n.blocks.indexOf(b),v=ta.value,s=ta.selectionStart,en=ta.selectionEnd,mod=e.metaKey||e.ctrlKey;
 if(!$('#menu').hidden&&menuKey(e))return;
 if(e.key==='Backspace'&&AUTO&&AUTO.cap&&AUTO.ta===ta&&ta.selectionStart===AUTO.at){NOCAP={ta,at:AUTO.at-1};AUTO=null}
 if(e.key==='Backspace'&&AUTO&&AUTO.ta===ta&&ta.selectionStart===AUTO.at&&ta.selectionEnd===AUTO.at&&ta.value.slice(AUTO.at-AUTO.rep.length,AUTO.at)===AUTO.rep){e.preventDefault();const st=AUTO.at-AUTO.rep.length;ta.setRangeText(AUTO.orig,st,AUTO.at,'end');AUTO=null;b.text=ta.value;autosize(ta);setTypeClass(ta);touch('type');return}
 if(e.key.length===1||e.key==='Enter'||e.key.startsWith('Arrow'))AUTO=null;
 if(!M.mode&&wrapSel(e,ta))return;
 if(e.key==='Enter'&&!M.mode&&!ta._wrap&&ta.selectionStart===ta.selectionEnd){const st0=ta.selectionStart;const m=ta.value.slice(0,st0).match(/(^|[\s(])@([\p{L}]+)$/u);if(m){const w=m[2].toLowerCase();if(w in DWORDS||w in WD){const d=new Date();if(w in DWORDS)d.setDate(d.getDate()+DWORDS[w]);else{let k=(WD[w]-d.getDay()+7)%7;if(k===0)k=7;d.setDate(d.getDate()+k)}const rep=fmtDay(d);ta.setRangeText(rep,st0-m[2].length-1,st0,'end');b.text=ta.value;return onKey(e,ta)}}}
 if(e.key==='Tab'&&!e.shiftKey&&!ta._wrap&&!M.mode){const v0=ta.value,k=v0.indexOf('::');if(k>=0&&ta.selectionStart<=k&&ta.selectionStart===ta.selectionEnd){e.preventDefault();let at=k+2;while(v0[at]===':')at++;if(v0[at]!==' '){ta.setRangeText(' ',at,at);b.text=ta.value}ta.setSelectionRange(at+1,at+1);return}}
 if(ta._wrap&&wrapKey(e,ta,n,b,i))return;
 if(!ta._wrap&&e.key==='Enter'&&!e.shiftKey&&/^(```[\w+#.-]*|\$\$)$/.test(v.trim())&&s===v.length){e.preventDefault();const t0=v.trim();b.text=t0.startsWith('$$')?'$$\n\n$$':t0+'\n\n```';done(b,b.text.indexOf('\n')+1);return}
 const WK=e.shiftKey?{KeyS:['~~','~~'],KeyH:['==','==']}[e.code]:{KeyB:['**','**'],KeyI:['*','*'],KeyE:['`','`']}[e.code];if(mod&&!e.altKey&&WK){e.preventDefault();return applyWrap(ta,WK)}
 if(e.altKey&&!mod&&e.code==='KeyC'){e.preventDefault();return clAgain()}
 if(e.altKey&&e.code==='KeyH'){e.preventDefault();return applyWrap(ta,['{{','}}'])}
 if(mod&&e.shiftKey&&!e.altKey&&!(e.getModifierState&&e.getModifierState('AltGraph'))&&/^Digit[0-3]$/.test(e.code)&&i>0){e.preventDefault();const lv=+e.code.slice(5);const d=setPrefix(b,lv?'#'.repeat(lv)+' ':'');done(b,Math.max(0,s+d));return}
 if(mod&&e.key==='Enter'){e.preventDefault();b.text=v;if(repTick(S.notes[cur],b,ta.closest('.blk')))return;const inf=blockInfo(v);if(inf.type==='task')b.text=v.replace(/\[( |x|X)\]/,(m,c)=>c===' '?'[x]':'[ ]');else{setPrefix(b,'- [ ] ')}touch();renderNote();editBlock(b.id,'end');return}
 if(e.key==='/'&&s!==en){e.preventDefault();return openSlash(ta,null,{s,e:en})}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ta.blur();commitEdit();if(i>0)selectBlocks(b.id);return}
 if(edgeKey(e,ta))return;
 if(mod&&e.key.toLowerCase()==='a'&&i>0&&(v.length===0||((s===0||s===ta._pre)&&en===v.length))){e.preventDefault();e.stopPropagation();selectAllTS();return}
 if((e.altKey||((e.ctrlKey||e.metaKey)&&e.shiftKey))&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&i>0){e.preventDefault();moveBlock(b,e.key==='ArrowUp'?-1:1);editBlock(b.id,s);return}
 if(e.key==='Tab'){e.preventDefault();if(v.startsWith('```')){ta.setRangeText('  ',s,en,'end');b.text=ta.value;touch();return}if(i===0){if(e.shiftKey)return;const n0=S.notes[cur];if(n0.blocks.length<2){n0.blocks.push({id:uid(),text:''});touch();renderNote()}editBlock(n0.blocks[1].id,0);return}
  const prev=n.blocks[i-1];if(e.shiftKey){if(b.indent>0)shiftKids(n,i,-1)}else if(b.indent<=(prev.indent||0)&&b.indent<6)shiftKids(n,i,1);
  touch();renderNote();editBlock(b.id,s);return}
 if(e.key==='Enter'&&!e.shiftKey&&!imeBusy(e)){
  if(v.startsWith('```')&&!(s===v.length&&/\n```$/.test(v))){return}
  if(v.startsWith('$$')&&!(s===v.length&&v.length>3&&/\$\$$/.test(v))){return}
  e.preventDefault();
  const before=v.slice(0,s),after=v.slice(en);const inf=i===0?{type:'title'}:blockInfo(v);
  if(['task','bullet','num','quote','callout'].includes(inf.type)&&!inf.content.trim()&&!after){b.text='';touch();renderNote();editBlock(b.id,0);return}
  const sd=!!layout(n)[i].sd;if(sd&&!v.trim()){delete b.sd;touch();renderNote();editBlock(b.id,0);return}// una línea vacía al lado de la imagen: se sigue debajo
  let pre='';if(inf.type==='task')pre='- [ ] ';else if(inf.type==='bullet')pre=v.match(/^[-*]\s/)[0];else if(inf.type==='num')pre=(+inf.n+1)+'. ';
  let ind=i===0?0:b.indent||0;if(b.toggle&&!b.collapsed)ind++;
  if(b.toggle&&b.collapsed){/* saltar hijos plegados */}
  b.text=before;const nb={id:uid(),text:pre+after,indent:ind};if(sd)b.sd=nb.sd=1;
  let at=i+1;if(b.toggle&&b.collapsed){while(at<n.blocks.length&&n.blocks[at].indent>b.indent)at++}
  n.blocks.splice(at,0,nb);touch();renderNote();editBlock(nb.id,pre.length);return}
 if(e.key==='Backspace'&&s===0&&en===0){
  if(i===0)return;e.preventDefault();
  if(b.indent>0){shiftKids(n,i,-1);touch();renderNote();editBlock(b.id,0);return}
  const pf=v.match(PREF);if(pf&&!b.toggle){b.text=v.slice(pf[0].length);touch();renderNote();editBlock(b.id,0);return}
  if(b.toggle){b.toggle=false;touch();renderNote();editBlock(b.id,0);return}
  const vis=visible(n);const pi=vis[vis.indexOf(i)-1];if(pi==null)return;const prev=n.blocks[pi];
  if(/^(-{3,}|\*{3,})$/.test(prev.text.trim())){n.blocks.splice(pi,1);touch();renderNote();editBlock(b.id,0);return}
  if(SOLID(v)||SOLID(prev.text)){const go=SOLID(v)?b.id:prev.id;if(!v.trim()&&go!==b.id){n.blocks.splice(i,1);touch();renderNote()}else commitEdit();e.stopPropagation();selectBlocks(go);return}
  const at=prev.text.length;prev.text+=v;n.blocks.splice(i,1);touch();renderNote();editBlock(prev.id,at);return}
 if(e.key==='Delete'&&s===v.length&&en===s&&i<n.blocks.length-1){e.preventDefault();const nx=n.blocks[i+1];if(SOLID(v)||(b.toggle&&b.collapsed&&(nx.indent||0)>(b.indent||0)))return;if(SOLID(nx.text)){if(!v.trim()&&i>0){n.blocks.splice(i,1);touch();renderNote()}else commitEdit();e.stopPropagation();selectBlocks(nx.id);return}b.text=v+nx.text.replace(PREF,'');n.blocks.splice(i+1,1);touch();renderNote();editBlock(b.id,s);return}
 if(e.key==='ArrowUp'&&!e.shiftKey&&!v.slice(0,s).includes('\n')&&s===en){const vis=visible(n);const pi=vis[vis.indexOf(i)-1];if(pi!=null){e.preventDefault();e.stopPropagation();editBlock(n.blocks[pi].id,/^\|/.test(n.blocks[pi].text)?{r:Infinity,c:0}:'end')}return}
 if(e.key==='ArrowDown'&&!e.shiftKey&&!v.slice(en).includes('\n')&&s===en){const vis=visible(n);const ni=vis[vis.indexOf(i)+1];if(ni!=null){e.preventDefault();e.stopPropagation();editBlock(n.blocks[ni].id,/^\|/.test(n.blocks[ni].text)?{r:0,c:0}:'start')}return}
}
function shiftKids(n,i,d){const base=n.blocks[i].indent||0;n.blocks[i].indent=Math.max(0,base+d);for(let j=i+1;j<n.blocks.length&&(n.blocks[j].indent||0)>base;j++)n.blocks[j].indent=Math.max(0,n.blocks[j].indent+d)}
function setPrefix(b,p){const old=b.text.match(PREF)?.[0]||'';b.text=p+b.text.slice(old.length);return p.length-old.length}
function applyWrap(ta,[L,R]){const b=ta._b,v=ta.value;let s=ta.selectionStart,e=ta.selectionEnd;
 if(v.slice(s-L.length,s)===L&&v.slice(e,e+R.length)===R){b.text=v.slice(0,s-L.length)+v.slice(s,e)+v.slice(e+R.length);s-=L.length;e-=L.length}
 else{b.text=v.slice(0,s)+L+v.slice(s,e)+R+v.slice(e);s+=L.length;e+=L.length}
 ta.value=b.text;ta.setSelectionRange(s,e);autosize(ta);touch();showSelbar(ta)}

/* clic en bloque: posición del cursor */
function visToRaw(blk,node,off){const n=S.notes[cur];const i=n.blocks.findIndex(x=>x.id===blk.dataset.id);const b=n.blocks[i];const c=blk.querySelector('.c');if(!c||!c.contains(node))return 'end';const M=visMap(blk,b,i);return M&&M.nodes.length?rawFrom(M,visAt(M,node,off)):'end'}
function pointToRaw(blk,x,y){let node,off;if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(p){node=p.offsetNode;off=p.offset}}else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);if(r){node=r.startContainer;off=r.startOffset}}return node?visToRaw(blk,node,off):'end'}

$('#blocks').addEventListener('click',e=>{
 const blk=e.target.closest('.blk');if(!blk||blk.classList.contains('editing'))return;
 const id=blk.dataset.id,t=e.target,n=S.notes[cur],b=n.blocks.find(x=>x.id===id);
 if(e.shiftKey&&BS&&n.blocks[0].id!==id&&BS.a!==id){selectBlocks(BS.a,id);return}
 if(t.closest('.img')){selectBlocks(id);return}
 if(t.closest('.bdw')&&bdClick(e,b,blk))return;
 if(t.closest('[data-bdv]')){bdView(b,true);return}
 if(t.closest('.tck,.tst')&&t.closest('.tbl')){const el=t.closest('.tck,.tst');const [r,c]=(el.dataset.tck||el.dataset.tst).split(',').map(Number);const rows=parseTable(b.text);if(el.dataset.tck!=null){const on=!CT_CHECK.test((rows[r][c]||'').trim());rows[r][c]=on?'✓':'';}else{if(e.shiftKey||e.altKey){editBlock(id,{r,c});return}statusMenu(el,rows,c,v=>{rows[r][c]=v;if(!Array.isArray(b.ct)||!b.ct.length)b.ct=colTypes(b,parseTable(b.text));b.text=tableToMd(rows);touch();const nb=blockEl(id);if(nb)redrawTbl(b);refreshTables();refreshCharts()},b);return}if(!Array.isArray(b.ct)||!b.ct.length)b.ct=colTypes(b,parseTable(b.text));b.text=tableToMd(rows);touch();const nb=blockEl(id);if(nb)redrawTbl(b);refreshTables();refreshCharts();return}
 if(t.closest('[data-sr]')){const [r,c,k]=t.closest('[data-sr]').dataset.sr.split(',').map(Number),rows=parseTable(b.text);rows[r][c]=chNum(rows[r][c])===k?'':String(k);b.text=tableToMd(rows);touch();redrawTbl(b);refreshTables();refreshCharts();return}
 if(t.closest('[data-ro]')){openRow(b,+t.closest('[data-ro]').dataset.ro);return}
 if(t.closest('[data-tadd]')){editBlock(id,{add:1});return}
 if(t.closest('.tblb')){if(editing)commitEdit();tableTools(blockEl(id).querySelector('.tblb')||t.closest('.tblb'),b);return}
 if(t.closest('[data-fx]')){b.fl.splice(+t.closest('[data-fx]').dataset.fx,1);if(!b.fl.length)delete b.fl;touch();renderNote();return}
 if(t.closest('[data-fe]')){tableTools(t.closest('[data-fe]'),b,+t.closest('[data-fe]').dataset.fe);return}
 if(t.closest('.tbf'))return;
 if(t.closest('.tbl')){const cell=t.closest('td,th');let pos=null;if(cell){const tr=cell.parentElement;const rows=[...blk.querySelectorAll('tr')];pos={r:tr.dataset.r?+tr.dataset.r:rows.indexOf(tr),c:[...tr.children].indexOf(cell),x:e.clientX,y:e.clientY}}editBlock(id,pos||{r:1,c:0});return}
 if(t.closest('.mathb')){editBlock(id,'end');return}
 if(t.closest('.ch-tk')){const k=t.closest('.ch-tk');if(k.dataset.pb){const tb=n.blocks.find(x=>x.id===k.dataset.pb);if(tb){if(repTick(n,tb,blockEl(tb.id)))return;const on=!/\[(x|X)\]/.test(tb.text);tb.text=tb.text.replace(/\[( |x|X)\]/,on?'[x]':'[ ]');touch();const L=layout(n),j=n.blocks.indexOf(tb);const el=blockEl(tb.id);if(el)el.outerHTML=blockHTML(n,tb,j,L[j])}}else{const o=chartSpec(parseCode(b.text).body);const tk=o.tasks[+k.dataset.pt];if(tk){tk.done=!tk.done;o.tbl=chartTblText(parseCode(b.text).body);b.text='```chart\n'+chartBody(o)+'\n```';touch()}}refreshCharts();return}
 if(t.closest('.chart')){chClick(e,id);return}
 if(t.closest('.hd'))return;
 if(t.closest('.cpy')){navigator.clipboard?.writeText(parseCode(b.text).body).then(()=>toast('Código copiado'),()=>toast('No se pudo copiar'));return}
 if(t.closest('.cb')){if(repTick(n,b,blk))return;const on=!/\[(x|X)\]/.test(b.text);b.text=b.text.replace(/\[( |x|X)\]/,on?'[x]':'[ ]');const cb=t.closest('.cb');cb.classList.toggle('on',on);cb.setAttribute('aria-checked',String(on));{const et=blk.querySelector('textarea.ed');if(et){const s=et.selectionStart,z=et.selectionEnd;et.value=b.text;et.setSelectionRange(s,z);hang(et)}}blk.querySelector('.c')?.classList.toggle('done',on);touch();refreshCharts();if(b.step&&S.settings.steps&&!S.settings.steps.fin){const nn=S.notes[S.settings.steps.id];if(nn&&!nn.blocks.some(x=>x.step&&!/^(- )?\[[xX]\]/.test(x.text)))finishSteps()}return}
 if(t.closest('.tg')){const n=S.notes[cur],i0=n.blocks.indexOf(b);const kids=[];for(let j=i0+1;j<n.blocks.length&&(n.blocks[j].indent||0)>(b.indent||0);j++)kids.push(n.blocks[j].id);
  if(!b.collapsed){const els=kids.map(blockEl).filter(x=>x&&!x.classList.contains('hid'));blk.querySelector('.tg')?.classList.remove('open');if(RM()||!els.length){b.collapsed=true;touch();renderNote();return}els.forEach(el=>{el.style.height=el.offsetHeight+'px';el.style.overflow='hidden'});void blk.offsetWidth;els.forEach(el=>{el.classList.add('tgout');el.style.height='0px'});setTimeout(()=>{if(S?.notes[cur]!==n)return;const x=n.blocks.find(y=>y.id===b.id);if(x){x.collapsed=true;touch()}renderNote()},200);return}
  b.collapsed=false;touch();renderNote();if(!RM()){blockEl(b.id)?.querySelector('.tg')?.classList.add('just');let k=0;kids.forEach(id=>{const el=blockEl(id);if(el&&!el.classList.contains('hid')){el.style.setProperty('--d',Math.min(k++,8)*28+'ms');el.classList.add('tgin');setTimeout(()=>el.classList.remove('tgin'),600)}})}return}
 if(t.closest('.cz')){t.closest('.cz').classList.toggle('open');return}
 if(t.closest('.wl')){e.preventDefault();openByTitle(t.closest('.wl').dataset.link);return}
 if(t.closest('.tag')){showList({kind:'tag',val:t.closest('.tag').dataset.tag.toLowerCase()});return}
 if(t.closest('a.url'))return;
 const sel=getSelection();
 if(sel&&!sel.isCollapsed&&blk.contains(sel.anchorNode)){let a=visToRaw(blk,sel.anchorNode,sel.anchorOffset),f=visToRaw(blk,sel.focusNode,sel.focusOffset);if(a==='end'||f==='end')return editBlock(id,'end');if(a>f)[a,f]=[f,a];editBlock(id,a,f);return}
 editBlock(id,pointToRaw(blk,e.clientX,e.clientY))});
$('#ed').addEventListener('mousedown',e=>{if(e.target.id!=='ed'&&e.target.id!=='blocks')return;e.preventDefault();const n=S.notes[cur];const r=$('#blocks').getBoundingClientRect();if(e.clientY<r.bottom)return;const last=n.blocks.at(-1);if(n.blocks.length>1&&!last.text.trim()&&!last.toggle&&!(last.indent))editBlock(last.id);else{const nb={id:uid(),text:'',indent:0};n.blocks.push(nb);touch();renderNote();editBlock(nb.id)}});
let downIn=false;$('#blocks').addEventListener('mousedown',()=>{downIn=true},true);
addEventListener('mouseup',()=>setTimeout(()=>{if(!downIn)return;downIn=false;if(editing&&!document.activeElement?.closest?.('.editing')&&!document.activeElement?.closest?.('#pop')&&$('#mdl').hidden&&$('#pal').hidden&&!M.mode)commitEdit()},40));
$('#bl').addEventListener('click',e=>{const x=e.target.closest('.bli');if(x)openNote(x.dataset.note,{block:x.dataset.block})});
