/* ---------- Kerno desktop (Tauri): only included in the desktop build ---------- */
{
const T=window.__TAURI__;
const inv=(c,a)=>T.core.invoke(c,a);
const on=(ev,fn)=>T.event.listen(ev,e=>fn(e.payload));
const DK={info:null,ai:null,sync:null,dl:null,peers:{},busy:{},mdBusy:false};

Object.assign(I18N,{
 'IA local':'Local AI','Funciona dentro de tu ordenador, sin internet y gratis. Ninguna nota sale de tu dispositivo.':'Runs inside your computer, offline and free. No note ever leaves your device.',
 'Recomendado para tu ordenador':'Recommended for your computer','Descargar':'Download','Usar':'Use','En uso':'In use','Eliminar':'Delete','Cancelar':'Cancel',
 'Rápido y ligero. Para ordenadores con 4 GB de RAM o más.':'Fast and light. For computers with 4 GB of RAM or more.','Más preciso, sobre todo con textos largos. Para 8 GB de RAM o más.':'More accurate, especially with long texts. For 8 GB of RAM or more.',
 'La descarga es lo único que usa internet. Después, la IA funciona sin conexión.':'The download is the only thing that uses the internet. After that, the AI works offline.',
 'Qué puede hacer':'What it can do','Crear tarjetas con IA':'Create cards with AI','Resumir la nota':'Summarize the note','Preguntar a tus notas':'Ask your notes','Ordenar con IA':'Organize with AI',
 'Activa la IA local':'Turn on local AI','Para usar la IA, descarga primero un modelo. Solo hace falta una vez.':'To use the AI, download a model first. You only need to do it once.','Ir a IA local':'Go to Local AI',
 'Pensando…':'Thinking…','Arrancando la IA…':'Starting the AI…','Detener':'Stop','Insertar al principio':'Insert at the top','Copiar':'Copy','Copiado':'Copied','Añadir a la nota':'Add to the note','Cerrar':'Close',
 'Tarjetas creadas por la IA':'Cards created by the AI','Elige las que quieras añadir. Puedes editarlas después.':'Choose the ones you want to add. You can edit them later.','No se encontraron tarjetas en esta nota':'No cards found in this note',
 'La nota está casi vacía':'The note is almost empty','Resumen':'Summary','Pendientes':'To do','Tarjetas':'Cards','Pregunta':'Question',
 'Escribe tu pregunta…':'Type your question…','Preguntar':'Ask','Basado en':'Based on','No encontré nada sobre eso en tus notas':'I found nothing about that in your notes',
 'Tareas y fechas encontradas':'Tasks and dates found','No encontré tareas ni fechas nuevas':'No new tasks or dates found','tareas añadidas':'tasks added','tarjetas añadidas':'cards added',
 'Dispositivos':'Devices','Este dispositivo':'This device','Sincronizar en esta red':'Sync on this network','Vincular un dispositivo':'Link a device','Sincronizar ahora':'Sync now','Olvidar':'Forget',
 'Conectado':'Connected','Sin conexión':'Offline','Nunca':'Never','Mostrar mi código':'Show my code','Tengo un código':'I have a code','Vincular':'Link',
 'Escribe este código en el otro ordenador, en Ajustes › Dispositivos › Tengo un código.':'Type this code on the other computer, in Settings › Devices › I have a code.',
 'Caduca en':'Expires in','Introduce el código que muestra el otro dispositivo':'Enter the code shown on the other device','Buscando el otro dispositivo…':'Looking for the other device…',
 'Dispositivo vinculado':'Device linked','Sincronizado con':'Synced with','Notas como archivos Markdown':'Notes as Markdown files','Elegir carpeta…':'Choose folder…','Cambiar…':'Change…','Abrir carpeta':'Open folder','Dejar de usar':'Stop using',
 'Copias automáticas':'Automatic backups','Una copia al día de los últimos 14 días, en tu ordenador.':'One copy a day for the last 14 days, on your computer.','Ver copias':'View backups',
 'Carpeta de notas lista':'Notes folder ready','Con el cifrado activado, Kerno no guarda las notas como archivos sin cifrar.':'With encryption on, Kerno does not save notes as unencrypted files.',
 'Archivo guardado':'File saved','Acerca de Kerno':'About Kerno','Versión':'Version','Datos de la app':'App data',
 'Sin cuentas ni servidores. Tus notas se guardan como archivos en este ordenador.':'No accounts or servers. Your notes are saved as files on this computer.',
 'Archivos en este ordenador':'Files on this computer','Tus notas no dependen del navegador: se guardan en la carpeta de datos de Kerno, con copia diaria.':'Your notes do not depend on a browser: they are saved in Kerno\'s data folder, with a daily backup.',
 'Las apps para móvil podrán escanear este QR.':'The phone apps will be able to scan this QR.','Para vincular dos ordenadores, deben estar en la misma red wifi.':'To link two computers, they must be on the same wifi network.'
});

/* ---------- window, links and browser leftovers ---------- */
const showWin=()=>{try{T.window.getCurrentWindow().show()}catch(e){}};
const bootShow=setInterval(()=>{if(S){clearInterval(bootShow);requestAnimationFrame(()=>requestAnimationFrame(showWin))}},30);
setTimeout(showWin,2500);
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if(/^(https?:|mailto:)/i.test(h)){e.preventDefault();inv('open_external',{url:h}).catch(()=>toast('No se pudo abrir el enlace'))}},true);
window.open=(u)=>{if(u&&/^(https?:|mailto:)/i.test(String(u)))inv('open_external',{url:String(u)});return null};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='f5'||((e.ctrlKey||e.metaKey)&&k==='r')||((e.ctrlKey||e.metaKey)&&e.shiftKey&&k==='i'&&!window.__KERNO_DEV__))e.preventDefault()},true);
addEventListener('contextmenu',e=>{if(!e.defaultPrevented&&!e.target.closest('textarea,input,[contenteditable="true"]'))e.preventDefault()});

const toB64=async data=>{const blob=data instanceof Blob?data:new Blob([data]);const u=new Uint8Array(await blob.arrayBuffer());return b64(u)};
EXT.saveFile=async(name,data)=>{try{const ok=await inv('save_as',{name,b64:await toB64(data)});if(ok)toast(tr('Archivo guardado'))}catch(e){toast(String(e))}};

const css=document.createElement('style');css.textContent=`
.dk-card{border:1px solid var(--line2);border-radius:12px;padding:14px 16px;display:grid;gap:6px;background:var(--bg3)}
.dk-card+.dk-card{margin-top:10px}.dk-card.rec{border-color:color-mix(in srgb,var(--acc) 55%,var(--line2))}
.dk-card h4{margin:0;font:600 15px var(--sans);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dk-card .meta{font-size:12.5px;color:var(--ink3)}.dk-card .dk-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px}
.dk-tag{font:600 11px var(--sans);letter-spacing:.2px;color:var(--acc);background:var(--mark);border-radius:99px;padding:3px 8px}
.dk-bar{height:6px;border-radius:9px;background:var(--line2);overflow:hidden;margin-top:6px}.dk-bar i{display:block;height:100%;background:var(--acc);border-radius:9px;transition:width .25s}
.dk-out{white-space:pre-wrap;font:15px/1.6 var(--sans);color:var(--ink-h);max-height:52vh;overflow:auto;padding:2px 2px 4px;min-height:60px}
.dk-out:empty::before{content:attr(data-wait);color:var(--ink3)}
.dk-out.ask:empty{display:none}.dk-hint{margin-top:10px}
.dk-cards{display:grid;gap:8px;max-height:50vh;overflow:auto;margin:6px 0 2px}
.dk-cards label{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line2);border-radius:10px;padding:10px 12px;cursor:pointer}
.dk-cards input{margin-top:3px;accent-color:var(--acc)}.dk-cards b{display:block;font-weight:600}.dk-cards span{color:var(--ink2);font-size:14px}
.dk-all{display:flex!important;gap:8px;align-items:center;font-size:13.5px;color:var(--ink2);margin:2px 0 4px;cursor:pointer}.dk-all input{accent-color:var(--acc)}
.dk-ask{display:flex;gap:8px}.dk-ask .inp{flex:1}
.dk-src{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;font-size:12.5px;color:var(--ink3)}.dk-src button{font:inherit;color:var(--link);background:none;border:0;padding:0;cursor:pointer}
.dk-code{font:600 22px/1.2 var(--mono);letter-spacing:1px;white-space:nowrap;text-align:center;color:var(--ink-h);user-select:all;padding:6px 0}
.dk-pair{display:grid;justify-items:center;gap:10px;text-align:center}.dk-pair svg{width:150px;height:150px;opacity:.9}
.dk-dot{width:8px;height:8px;border-radius:50%;background:var(--ink3);display:inline-block}.dk-dot.on{background:#34c759}
.dk-peer{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line2)}.dk-peer:last-child{border-bottom:0}.dk-peer b{flex:1;font-weight:560}.dk-peer small{color:var(--ink3)}
.dk-spin{width:14px;height:14px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--acc);animation:dkspin .8s linear infinite;display:inline-block;vertical-align:-2px}
@keyframes dkspin{to{transform:rotate(1turn)}}
#dkpill{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:8px;font:500 13px var(--sans);color:var(--ink2);background:var(--bg3);border:1px solid var(--line2);border-radius:99px;padding:8px 14px;box-shadow:0 6px 24px rgba(0,0,0,.08);cursor:pointer}#dkpill[hidden]{display:none}
`;document.head.append(css);

function ask(title,text,ok){return new Promise(res=>{let done=false;const d=modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkok">${esc(ok)}</button></div>`);d.querySelector('#dkok').onclick=()=>{done=true;closeModal();res(true)};const o=new MutationObserver(()=>{if(!d.isConnected){o.disconnect();if(!done)res(false)}});o.observe(document.getElementById('mdl'),{childList:true})})}
// sample notes that were never touched stay on each device instead of being duplicated
const pristine=n=>n.seed&&n.updated===n.created;
/* ---------- info ---------- */
const fmtGB=b=>(b/1e9).toFixed(b<1e10?1:0).replace('.',LANG==='en'?'.':',')+' GB';
const refreshInfo=async()=>{try{DK.info=await inv('app_info');EXT.version=DK.info.version}catch(e){}};
refreshInfo();

/* ---------- Markdown folder ---------- */
const RESERVED=/^(con|prn|aux|nul|com\d|lpt\d)$/i;
const fileName=t=>{let s=safeName(t).replace(/[. ]+$/,'');if(RESERVED.test(s))s+='_';return s||'nota'};
const mdState=()=>S.md||(S.md={map:{}});
const extOf=d=>{const m=/^data:([\w/+.-]+)/.exec(d||'');const t=m?m[1]:'';return ({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg','audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3','application/pdf':'pdf'})[t]||(t.split('/')[1]||'bin').replace(/[^\w]/g,'').slice(0,6)};
const assetRel=(id,a)=>'adjuntos/'+id+'.'+(a?.name&&/\.\w{1,6}$/.test(a.name)?a.name.split('.').pop().toLowerCase().replace(/[^\w]/g,''):extOf(a?.d));
function noteToFile(n){const clone={...n,blocks:n.blocks.map(b=>{let t=b.text;const im=t.match(/^!\[(.*?)\]\(img:([\w-]+)\)/);if(im){const a=S.assets[im[2]];return {...b,text:`![${im[1]}](${assetRel(im[2],a)})`}}const af=t.match(/^!\[(.*?)\]\((aud|file):([\w-]+)\)/);if(af){const a=S.assets[af[3]];return {...b,text:`[${af[2]==='aud'?'🎙':'📎'} ${af[1]}](${assetRel(af[3],a)})`}}return b})};return `---\nkerno: ${n.id}\n---\n`+toMd(clone)}
function fileToBlocks(text){let t=text.replace(/^\uFEFF/,'').replace(/\r/g,'');let id=null;const fm=/^---\n([\s\S]*?)\n---\n?/.exec(t);if(fm){const m=/^kerno:\s*([\w-]+)/m.exec(fm[1]);if(m)id=m[1];t=t.slice(fm[0].length)}
 const L=t.split('\n');let title='';const hi=L.findIndex(l=>l.trim());if(hi>=0&&/^#\s+/.test(L[hi])){title=L[hi].replace(/^#\s+/,'').trim();L.splice(hi,1)}
 let body=txtToBlocks(L.filter(l=>!/^\s*<\/?(details|summary)/.test(l)).join('\n')).map(b=>({text:b.text,indent:b.indent}));
 body=body.map(b=>{let m=b.text.match(/^!\[(.*?)\]\(adjuntos\/([\w-]+)\.\w+\)$/);if(m&&S.assets[m[2]])return {...b,text:`![${m[1]}](img:${m[2]})`};m=b.text.match(/^\[(🎙|📎) (.*?)\]\(adjuntos\/([\w-]+)\.\w+\)$/u);if(m&&S.assets[m[3]])return {...b,text:`![${m[2]}](${m[1]==='🎙'?'aud':'file'}:${m[3]})`};return b});
 return {id,title,body}}
function relFor(n,taken){const dir=(n.folder||'').split('/').filter(Boolean).map(fileName).join('/');const base=fileName(titleOf(n));let rel=(dir?dir+'/':'')+base+'.md',k=2;while(taken.has(rel.toLowerCase()))rel=(dir?dir+'/':'')+base+` (${k++}).md`;return rel}
let mdT=null;
async function mdFlush(){if(!DK.info?.mdRoot||vaultKey||!S||DK.mdBusy)return;DK.mdBusy=true;try{const st=mdState(),map=st.map,taken=new Set();
  for(const [id,m] of Object.entries(map))if(S.notes[id])taken.add(m.rel.toLowerCase());
  for(const n of Object.values(S.notes)){if(isEmpty(n)||(pristine(n)&&!map[n.id]))continue;const m=map[n.id];let rel=m?.rel;const title=titleOf(n),folder=n.folder||'';
   // a file is renamed or moved only when its title or folder changes in Kerno, never just to match our naming
   const moved=!rel||(m.t!=null&&m.t!==title)||(m.f!=null&&m.f!==folder);if(!moved&&m.u>=n.updated)continue;
   if(moved){if(rel)taken.delete(rel.toLowerCase());const nrel=relFor(n,taken);taken.add(nrel.toLowerCase());if(rel&&rel!==nrel)await inv('md_remove',{rel}).catch(()=>{});rel=nrel}
   for(const b of n.blocks){const x=b.text.match(/^!\[.*?\]\((?:img|aud|file):([\w-]+)\)/);if(x&&S.assets[x[1]]){const a=S.assets[x[1]];const d=a.d||'';const i=d.indexOf(',');if(i>0)await inv('md_write_b64',{rel:assetRel(x[1],a),b64:d.slice(i+1)}).catch(()=>{})}}
   const mt=await inv('md_write',{rel,content:noteToFile(n)});map[n.id]={rel,u:n.updated,mt,t:title,f:folder}}
  for(const [id,m] of Object.entries(map))if(!S.notes[id]||isEmpty(S.notes[id])){await inv('md_remove',{rel:m.rel}).catch(()=>{});delete map[id]}
 }catch(e){console.warn('md',e)}finally{DK.mdBusy=false}}
EXT.onSave=()=>{clearTimeout(mdT);mdT=setTimeout(()=>{mdFlush();syncSoon()},900)};
async function mdPull(){if(!DK.info?.mdRoot||vaultKey||!S||DK.mdBusy)return;DK.mdBusy=true;let changed=0;try{const st=mdState(),map=st.map;const files=await inv('md_scan');const byRel=new Map(files.map(f=>[f.rel,f]));const known=new Map(Object.entries(map).map(([id,m])=>[m.rel,id]));
  for(const f of files){const id=known.get(f.rel);if(id){const m=map[id];if(f.mtime<=m.mt+1500)continue;const parsed=fileToBlocks(await inv('md_read',{rel:f.rel}));const n=S.notes[id];if(!n)continue;if(noteToFile(n)===noteToFile({...n,blocks:[{text:parsed.title||titleOf(n)},...parsed.body]})){m.mt=f.mtime;continue}
    if(editing&&cur===id)commitEdit();maybeVersion(n,true);n.blocks=[{id:n.blocks[0]?.id||uid(),text:parsed.title||titleOf(n),indent:0},...parsed.body.map(b=>({id:uid(),...b}))];if(n.blocks.length<2)n.blocks.push({id:uid(),text:'',indent:0});n.updated=Date.now();m.u=n.updated;m.mt=f.mtime;m.t=titleOf(n);changed++;DET?.delete?.(id)}
   else{const parsed=fileToBlocks(await inv('md_read',{rel:f.rel}));if(parsed.id&&S.notes[parsed.id]&&!map[parsed.id]){map[parsed.id]={rel:f.rel,u:S.notes[parsed.id].updated,mt:f.mtime,t:titleOf(S.notes[parsed.id]),f:S.notes[parsed.id].folder||''};continue}
    const parts=f.rel.split('/').slice(0,-1);const folder=parts.slice(0,2).join('/');if(folder){let acc='';for(const p of parts.slice(0,2)){acc=acc?acc+'/'+p:p;if(!S.folders.includes(acc))S.folders.push(acc)}}
    const title=parsed.title||f.rel.split('/').pop().replace(/\.md$/i,'');const n=mkNote([title,...parsed.body],{folder,t:f.mtime||Date.now()});if(n.blocks.length<2)n.blocks.push({id:uid(),text:'',indent:0});map[n.id]={rel:f.rel,u:n.updated,mt:f.mtime,t:title,f:folder};changed++}}
  if(files.length||!Object.keys(map).length)for(const [id,m] of Object.entries(map)){if(byRel.has(m.rel)||!S.notes[id])continue;const n=S.notes[id];delete S.notes[id];S.trash.unshift({note:n,t:Date.now()});delete map[id];changed++;if(cur===id){cur=null;openNote(mkNote(['']).id)}}
 }catch(e){console.warn('md pull',e)}finally{DK.mdBusy=false}
 if(changed){save();renderSidebar();if(document.body.classList.contains('lp-open'))renderList();if(cur&&S.notes[cur]&&!editing)renderNote()}return changed}
addEventListener('focus',()=>{mdPull()});setInterval(()=>{if(document.hasFocus())mdPull()},20000);
async function mdChoose(redraw){if(vaultKey)return toast(tr('Con el cifrado activado, Kerno no guarda las notas como archivos sin cifrar.'));const p=await inv('md_choose').catch(e=>{toast(String(e));return null});if(!p)return;S.md={map:{}};await refreshInfo();const k=await mdPull();await mdFlush();save();redraw?.();toast(tr('Carpeta de notas lista')+(k?` · ${k} ${LANG==='en'?'notes imported':k===1?'nota importada':'notas importadas'}`:''))}

/* ---------- local AI ---------- */
const AIM={ligero:'Rápido y ligero. Para ordenadores con 4 GB de RAM o más.',avanzado:'Más preciso, sobre todo con textos largos. Para 8 GB de RAM o más.'};
async function aiStatus(){try{DK.ai=await inv('ai_status')}catch(e){DK.ai=null}return DK.ai}
const aiModel=()=>{const st=DK.ai;if(!st)return null;const inst=st.models.filter(m=>m.installed);if(!inst.length)return null;const pick=inst.find(m=>m.id===S.settings.aiModel)||inst.find(m=>m.recommended)||inst[0];return pick.id};
on('ai-progress',p=>{DK.dl=p;const el=document.querySelector(`[data-dl="${p.id}"]`);if(el){const pc=p.total?Math.min(100,p.done/p.total*100):0;el.querySelector('i').style.width=pc.toFixed(1)+'%';const t=el.parentElement.querySelector('.dlt');if(t)t.textContent=`${fmtGB(p.done)} / ${fmtGB(p.total)} · ${Math.floor(pc)} %`}if(p.finished||p.cancelled){DK.dl=null;aiStatus().then(()=>DK.redrawAI?.())}});
EXT.tab.ia=()=>{const st=DK.ai;if(!st){aiStatus().then(()=>DK.redrawAI?.());return `<h3>${tr('IA local')}</h3><p class="small"><span class="dk-spin"></span></p>`}
 const active=aiModel();const cards=st.models.map(m=>{const dl=st.downloading===m.id;const pc=dl&&DK.dl?.total?DK.dl.done/DK.dl.total*100:0;const fits=st.ram_gb>=m.min_ram_gb;
  return `<div class="dk-card${m.recommended?' rec':''}"><h4>${m.name}${m.recommended?`<span class="dk-tag">${tr('Recomendado para tu ordenador')}</span>`:''}${active===m.id?`<span class="dk-tag" style="color:#34c759;background:rgba(52,199,89,.14)">${tr('En uso')}</span>`:''}</h4><div class="small">${tr(AIM[m.id])}</div><div class="meta">${fmtGB(m.bytes)} · ${LANG==='en'?'Apache 2.0 licence':'Licencia Apache 2.0'}${fits?'':' · '+(LANG==='en'?'may be slow on this computer':'puede ir lento en este ordenador')}</div>
  ${dl?`<div class="dk-bar" data-dl="${m.id}"><i style="width:${pc.toFixed(1)}%"></i></div><div class="dk-row"><span class="meta dlt">${DK.dl?`${fmtGB(DK.dl.done)} / ${fmtGB(DK.dl.total)} · ${Math.floor(pc)} %`:tr('Preparando…')}</span><button class="btn sm" data-act="aicancel">${tr('Cancelar')}</button></div>`
  :m.installed?`<div class="dk-row">${active===m.id?'':`<button class="btn sm" data-act="aiuse" data-id="${m.id}">${tr('Usar')}</button>`}<button class="btn sm" data-act="aidel" data-id="${m.id}">${tr('Eliminar')}</button></div>`
  :`<div class="dk-row"><button class="btn sm${m.recommended?' pri':''}" data-act="aidl" data-id="${m.id}" ${st.downloading?'disabled':''}>${tr('Descargar')} · ${fmtGB(m.bytes)}</button></div>`}</div>`}).join('');
 const eng=st.engine?'':`<p class="small" style="color:var(--warn)">${LANG==='en'?'The AI engine is missing from this installation. Reinstall Kerno.':'Falta el motor de IA en esta instalación. Vuelve a instalar Kerno.'}</p>`;
 return `<p class="small">${tr('Funciona dentro de tu ordenador, sin internet y gratis. Ninguna nota sale de tu dispositivo.')} ${LANG==='en'?`This computer: ${st.ram_gb} GB of RAM, ${st.cores} cores.`:`Este ordenador: ${st.ram_gb} GB de RAM, ${st.cores} núcleos.`}</p>${eng}<div style="margin-top:14px">${cards}</div><p class="small" style="margin-top:12px">${tr('La descarga es lo único que usa internet. Después, la IA funciona sin conexión.')}</p>
 <h3 style="margin-top:22px">${tr('Qué puede hacer')}</h3><ul class="ail"><li>${tr('Crear tarjetas con IA')}</li><li>${tr('Resumir la nota')}</li><li>${tr('Preguntar a tus notas')}</li><li>${tr('Ordenar con IA')}</li></ul><p class="small">${LANG==='en'?'Find them in the command menu (type / or press '+MOD+'K) or in the ✦ button at the top.':'Están en el menú de comandos (escribe / o pulsa '+MOD+'K) y en el botón ✦ de arriba.'}</p>`};
EXT.act.aidl=async(a,redraw)=>{const id=a.dataset.id;DK.dl={id,done:0,total:0};await aiStatus();DK.ai.downloading=id;redraw();try{await inv('ai_download',{id});S.settings.aiModel=id;save();toast(LANG==='en'?'Local AI ready':'IA local lista')}catch(e){if(String(e)!=='cancelled')toast(String(e))}DK.dl=null;await aiStatus();redraw()};
EXT.act.aicancel=()=>inv('ai_cancel');
EXT.act.aiuse=async(a,redraw)=>{S.settings.aiModel=a.dataset.id;save();await inv('ai_unload');redraw()};
EXT.act.aidel=async(a)=>{const id=a.dataset.id;const m=DK.ai.models.find(x=>x.id===id);const ok=await ask((LANG==='en'?'Delete ':'Eliminar ')+m.name,LANG==='en'?'It frees '+fmtGB(m.bytes)+'. You can download it again later.':'Libera '+fmtGB(m.bytes)+'. Puedes volver a descargarlo cuando quieras.',tr('Eliminar'));if(!ok)return setTimeout(()=>settingsDialog('ia'),180);await inv('ai_delete',{id}).catch(e=>toast(String(e)));await aiStatus();setTimeout(()=>settingsDialog('ia'),180)};

/* model chosen in the installer: select it, and finish its download if needed */
const pill=document.createElement('button');pill.id='dkpill';pill.hidden=true;pill.addEventListener('click',()=>settingsDialog('ia'));document.body.append(pill);
on('ai-progress',p=>{if(pill.hidden)return;const pc=p.total?Math.floor(p.done/p.total*100):0;pill.innerHTML=`<span class="dk-spin"></span> ${tr('IA local')} · ${pc} %`});
(async()=>{let id;try{id=await inv('ai_pending')}catch(e){return}if(!id)return;await new Promise(r=>{const t=setInterval(()=>{if(S){clearInterval(t);r()}},100)});const st=await aiStatus();const m=st?.models.find(x=>x.id===id);if(!m)return;
 if(m.installed){S.settings.aiModel=id;save();inv('ai_pending_clear');return}
 if(st.downloading)return;pill.hidden=false;pill.innerHTML=`<span class="dk-spin"></span> ${tr('IA local')}`;
 try{await inv('ai_download',{id});S.settings.aiModel=id;save();inv('ai_pending_clear');toast(LANG==='en'?'Local AI ready':'IA local lista')}catch(e){if(String(e)!=='cancelled')toast(String(e))}finally{pill.hidden=true;await aiStatus();DK.redrawAI?.()}})();
let reqN=0;const reqs={};
on('ai-token',p=>{const r=reqs[p.req];if(r)r(p.t)});
async function aiRun(messages,{onToken,max=900,temp=0.3,json=false}={}){await aiStatus();const model=aiModel();if(!model){needAI();throw new Error('no-model')}const req='r'+(++reqN);if(onToken)reqs[req]=onToken;DK.curReq=req;try{return await inv('ai_chat',{model,req,messages,maxTokens:max,temperature:temp,json})}finally{delete reqs[req];if(DK.curReq===req)DK.curReq=null}}
function needAI(){const d=modal(`<h2>${tr('Activa la IA local')}</h2><p>${tr('Para usar la IA, descarga primero un modelo. Solo hace falta una vez.')}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="go">${tr('Ir a IA local')}</button></div>`);d.querySelector('#go').onclick=()=>{closeModal();setTimeout(()=>settingsDialog('ia'),180)}}
const langName=()=>LANG==='en'?'English':'español';
function noteText(n,limit=14000){const lines=[];n.blocks.forEach((b,i)=>{if(i===0)return;const t=stripMd(b.text);if(t.trim())lines.push('  '.repeat(b.indent||0)+t)});let s=lines.join('\n');if(s.length>limit)s=s.slice(0,limit);return s}
function parseJSON(s){const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(s.slice(a,b+1))}catch(e){return null}}
const SYS=()=>`Eres el asistente de Kerno, una app de notas. Respondes siempre en ${langName()}, de forma clara y breve, sin inventar datos que no estén en el texto.`;
function streamDialog(title,wait){const d=modal(`<h2>${title}</h2><div class="dk-out" id="dko" data-wait="${tr(wait)}"></div><div id="dkx"></div><div class="act" id="dka"><button class="btn" id="dkstop">${tr('Detener')}</button></div>`);d.classList.add('wide');d.querySelector('#dkstop').onclick=()=>{if(DK.curReq)inv('ai_stop',{req:DK.curReq});closeModal()};return d}

async function aiSummary(){if(editing)commitEdit();const n=S.notes[cur];const text=n&&noteText(n);if(!text||text.length<40)return toast(tr('La nota está casi vacía'));await aiStatus();if(!aiModel())return needAI();
 const d=streamDialog(tr('Resumen'),DK.ai.running?'Pensando…':'Arrancando la IA…');const out=d.querySelector('#dko');let acc='';
 try{const r=await aiRun([{role:'system',content:SYS()},{role:'user',content:`Resume esta nota en 3 a 6 viñetas que empiecen por "- ". Solo las viñetas, sin título.\n\nNOTA: ${titleOf(n)}\n${text}`}],{max:500,onToken:t=>{acc+=t;out.textContent=acc.replace(/<\/?think>/g,'').trimStart()}});
  const final=r.trim();out.textContent=final;const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" id="dkc">${tr('Copiar')}</button><button class="btn pri" id="dki">${tr('Insertar al principio')}</button>`;
  a.querySelector('#dkc').onclick=()=>navigator.clipboard.writeText(final).then(()=>toast(tr('Copiado')));
  a.querySelector('#dki').onclick=()=>{const lines=final.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>/^[-*•]\s/.test(l)?'- '+l.replace(/^[-*•]\s+/,''):'- '+l);n.blocks.splice(1,0,{id:uid(),text:'> [!tip] '+tr('Resumen'),indent:0},...lines.map(t=>({id:uid(),text:t,indent:1})));touch();renderNote();closeModal();toast(LANG==='en'?'Summary added':'Resumen añadido')}}
 catch(e){if(e.message!=='no-model'){out.textContent='';d.querySelector('#dkx').innerHTML=`<p class="small" style="color:var(--warn)">${esc(String(e))}</p>`;d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`}}}

async function aiCards(){if(editing)commitEdit();const n=S.notes[cur];const text=n&&noteText(n,12000);if(!text||text.length<40)return toast(tr('La nota está casi vacía'));await aiStatus();if(!aiModel())return needAI();
 const d=streamDialog(tr('Crear tarjetas con IA'),DK.ai.running?'Pensando…':'Arrancando la IA…');const out=d.querySelector('#dko');let k=0;
 try{const r=await aiRun([{role:'system',content:SYS()+' Devuelves solo JSON válido.'},{role:'user',content:`Crea entre 4 y 12 tarjetas de estudio a partir de esta nota. Cada pregunta debe entenderse sin ver la nota y tener una respuesta corta y concreta (máximo 20 palabras), sacada del texto. Evita preguntas de sí o no.\nResponde con este JSON: {"cards":[{"q":"pregunta","a":"respuesta"}]}\n\nNOTA: ${titleOf(n)}\n${text}`}],{max:1400,temp:0.2,json:true,onToken:()=>{k++;if(k%6===0)out.textContent='· '.repeat(Math.min(30,k/6))}});
  const have=new Set(cardsOf(n).map(c=>c.q.toLowerCase()));const cards=((parseJSON(r)||{}).cards||[]).map(c=>({q:String(c.q||'').replace(/::/g,':').trim(),a:String(c.a||'').replace(/::/g,':').trim()})).filter(c=>c.q&&c.a&&c.q.length<240&&c.a.length<400&&!have.has(c.q.toLowerCase()));
  if(!cards.length){out.textContent=tr('No se encontraron tarjetas en esta nota');d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`;return}
  d.querySelector('h2').insertAdjacentHTML('afterend',`<p>${tr('Elige las que quieras añadir. Puedes editarlas después.')}</p>`);out.remove();
  d.querySelector('#dkx').innerHTML=`<div class="dk-cards">${cards.map((c,i)=>`<label><input type="checkbox" checked data-i="${i}"><div><b>${esc(c.q)}</b><span>${esc(c.a)}</span></div></label>`).join('')}</div>`;
  const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkadd">${tr('Añadir a la nota')}</button>`;
  a.querySelector('#dkadd').onclick=()=>{const pick=[...d.querySelectorAll('.dk-cards input:checked')].map(x=>cards[+x.dataset.i]);if(!pick.length)return closeModal();const last=n.blocks.at(-1);if(last&&!last.text.trim()&&n.blocks.length>1)n.blocks.pop();n.blocks.push({id:uid(),text:'## '+tr('Tarjetas'),indent:0},...pick.map(c=>({id:uid(),text:`${c.q} :: ${c.a}`,indent:0})),{id:uid(),text:'',indent:0});touch();renderNote();renderSidebar();closeModal();toast(pick.length+' '+tr('tarjetas añadidas'),{label:LANG==='en'?'Review':'Repasar',fn:()=>setMode('review')})}}
 catch(e){if(e.message!=='no-model'){out.textContent='';d.querySelector('#dkx').innerHTML=`<p class="small" style="color:var(--warn)">${esc(String(e))}</p>`;d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`}}}

async function aiOrganize(){if(editing)commitEdit();const n=S.notes[cur];const text=n&&noteText(n,10000);if(!text||text.length<20)return toast(tr('La nota está casi vacía'));await aiStatus();if(!aiModel())return needAI();
 const d=streamDialog(tr('Ordenar con IA'),DK.ai.running?'Pensando…':'Arrancando la IA…');const out=d.querySelector('#dko');const today=new Date();const iso=x=>x.toISOString().slice(0,10);
 try{const r=await aiRun([{role:'system',content:SYS()+' Devuelves solo JSON válido.'},{role:'user',content:`Hoy es ${today.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (${iso(today)}).\nBusca en la nota las cosas que hay que hacer y las citas o eventos con fecha, aunque estén escritos de forma informal. No incluyas lo que ya está marcado como tarea ([ ] o [x]). Para cada una da un texto corto que empiece por un verbo, la fecha en formato AAAA-MM-DD si se deduce (si no, null) y la hora HH:MM si aparece (si no, null).\nResponde con este JSON: {"items":[{"text":"...","date":"AAAA-MM-DD o null","time":"HH:MM o null"}]}\n\nNOTA:\n${text}`}],{max:900,temp:0.1,json:true,onToken:()=>{}});
  const existing=new Set(n.blocks.map(b=>stripMd(b.text).toLowerCase()));const items=((parseJSON(r)||{}).items||[]).map(x=>{let t=String(x.text||'').trim();const dt=/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')?x.date:null;const tm=/^\d{1,2}:\d{2}$/.test(x.time||'')?x.time:null;if(dt){const [y,m,dd]=dt.split('-');t+=` ${+dd}/${+m}${+y!==today.getFullYear()?'/'+y:''}`}if(tm)t+=' '+tm;return t}).filter(t=>t&&t.length<200&&!existing.has(t.toLowerCase()));
  if(!items.length){out.textContent=tr('No encontré tareas ni fechas nuevas');d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`;return}
  d.querySelector('h2').textContent=tr('Tareas y fechas encontradas');out.remove();d.querySelector('#dkx').innerHTML=`<div class="dk-cards">${items.map((t,i)=>`<label><input type="checkbox" checked data-i="${i}"><div><b>${esc(t)}</b></div></label>`).join('')}</div>`;
  const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkadd">${tr('Añadir a la nota')}</button>`;
  a.querySelector('#dkadd').onclick=()=>{const pick=[...d.querySelectorAll('.dk-cards input:checked')].map(x=>items[+x.dataset.i]);if(!pick.length)return closeModal();const last=n.blocks.at(-1);if(last&&!last.text.trim()&&n.blocks.length>1)n.blocks.pop();n.blocks.push({id:uid(),text:'## '+tr('Pendientes'),indent:0},...pick.map(t=>({id:uid(),text:'- [ ] '+t,indent:0})),{id:uid(),text:'',indent:0});DET?.delete?.(n.id);touch();renderNote();renderSidebar();closeModal();toast(pick.length+' '+tr('tareas añadidas'),{label:LANG==='en'?'Open Today':'Abrir Hoy',fn:()=>openView('today')})}}
 catch(e){if(e.message!=='no-model'){out.textContent='';d.querySelector('#dkx').innerHTML=`<p class="small" style="color:var(--warn)">${esc(String(e))}</p>`;d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`}}}

/* PDF -> note + cards */
function pdfParagraphs(raw){const t=raw.replace(/\r/g,'').replace(/\u00ad/g,'').replace(/([a-záéíóúñ])-\n([a-záéíóúñ])/gi,'$1$2').replace(/[ \t\f\v]+/g,' ');
 const out=[];for(const para of t.split(/\n\s*\n+/)){const p=para.split('\n').map(l=>l.trim()).filter(Boolean).join(' ').trim();if(p.length>1)out.push(p)}
 // very long paragraphs are split at sentence ends, so the note stays readable
 return out.flatMap(p=>p.length<=900?[p]:(p.match(/[^.!?]{1,800}[.!?]+(\s|$)|[^.!?]{1,800}$/g)||[p]).map(x=>x.trim()).filter(Boolean))}
async function pdfToCards(pre){if(editing)commitEdit();let r=pre&&pre.text?pre:null;try{if(!r)r=await inv('pdf_pick_text')}catch(e){return toast(String(e))}if(!r)return;
 const paras=pdfParagraphs(r.text||'');const chars=paras.join(' ').length;if(chars<60)return toast(LANG==='en'?'This PDF has no text (is it a scan?)':'Este PDF no tiene texto (¿es un escaneo?)');
 const folder=S.notes[cur]?.folder||'';const n=mkNote([r.name,`#pdf · ${LANG==='en'?'Imported on':'Importado el'} ${new Date().toLocaleDateString(LOC())}`],{folder});
 const tog={id:uid(),text:LANG==='en'?'Text from the PDF':'Texto del PDF',indent:0,toggle:true,collapsed:true};n.blocks.push(tog,...paras.map(p=>({id:uid(),text:p,indent:1})));n.blocks.push({id:uid(),text:'',indent:0});touch();openNote(n.id);renderSidebar();
 await aiStatus();if(!aiModel()){toast(LANG==='en'?'PDF imported. Turn on local AI to create the cards.':'PDF importado. Activa la IA local para crear las tarjetas.',{label:tr('Ir a IA local'),fn:()=>settingsDialog('ia')});return}
 const full=paras.join('\n');const size=5200,chunks=[];for(let i=0;i<full.length&&chunks.length<10;i+=size){let end=Math.min(full.length,i+size);const nl=full.lastIndexOf('\n',end);if(nl>i+size*.6&&end<full.length)end=nl;chunks.push(full.slice(i,end));i=end-size}
 const d=streamDialog(LANG==='en'?'From PDF to cards':'De PDF a tarjetas',DK.ai.running?'Pensando…':'Arrancando la IA…');const out=d.querySelector('#dko');let stop=false;d.querySelector('#dkstop').addEventListener('click',()=>{stop=true});
 const cards=[];const have=new Set();
 for(let k=0;k<chunks.length&&!stop;k++){out.textContent=(LANG==='en'?`Reading the PDF… part ${k+1} of ${chunks.length}`:`Leyendo el PDF… parte ${k+1} de ${chunks.length}`)+(cards.length?` · ${cards.length} ${tr('tarjetas')}`:'');
  try{const res=await aiRun([{role:'system',content:SYS()+' Devuelves solo JSON válido.'},{role:'user',content:`Este es un fragmento de unos apuntes en PDF titulados «${r.name}». Crea entre 3 y 8 tarjetas de estudio con lo más importante. Cada pregunta debe entenderse sola y tener una respuesta corta y concreta (máximo 20 palabras), sacada del texto. Evita preguntas de sí o no y no repitas ideas.\nResponde con este JSON: {"cards":[{"q":"pregunta","a":"respuesta"}]}\n\nFRAGMENTO:\n${chunks[k]}`}],{max:1100,temp:0.2,json:true});
   for(const c of ((parseJSON(res)||{}).cards||[])){const q=String(c.q||'').replace(/::/g,':').trim(),a=String(c.a||'').replace(/::/g,':').trim();const key=norm(q);if(q&&a&&q.length<240&&a.length<400&&!have.has(key)){have.add(key);cards.push({q,a})}}}
  catch(e){if(e.message==='no-model')return;out.textContent=String(e);break}}
 if(!d.isConnected)return;if(!cards.length){out.textContent=tr('No se encontraron tarjetas en esta nota');d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`;return}
 d.querySelector('h2').insertAdjacentHTML('afterend',`<p>${tr('Elige las que quieras añadir. Puedes editarlas después.')}</p>`);out.remove();
 d.querySelector('#dkx').innerHTML=`<label class="dk-all"><input type="checkbox" checked id="dkall"> ${LANG==='en'?'Select all':'Seleccionar todas'} (${cards.length})</label><div class="dk-cards">${cards.map((c,i)=>`<label><input type="checkbox" checked data-i="${i}"><div><b>${esc(c.q)}</b><span>${esc(c.a)}</span></div></label>`).join('')}</div>`;
 d.querySelector('#dkall').addEventListener('change',e=>d.querySelectorAll('.dk-cards input').forEach(x=>x.checked=e.target.checked));
 const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkadd">${tr('Añadir a la nota')}</button>`;
 a.querySelector('#dkadd').onclick=()=>{const pick=[...d.querySelectorAll('.dk-cards input:checked')].map(x=>cards[+x.dataset.i]);if(!pick.length)return closeModal();const ti=n.blocks.indexOf(tog);n.blocks.splice(ti,0,{id:uid(),text:'## '+tr('Tarjetas'),indent:0},...pick.map(c=>({id:uid(),text:`${c.q} :: ${c.a}`,indent:0})));touch();if(cur===n.id)renderNote();renderSidebar();closeModal();toast(pick.length+' '+tr('tarjetas añadidas'),{label:LANG==='en'?'Review':'Repasar',fn:()=>setMode('review')})}}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const STOP=new Set('el la los las un una unos unas de del al a en y o que es son por para con sin se su sus lo como mas pero ya me mi mis tu te le les the a an of to in on and or is are was for with what how why when where who que cual cuales cuando donde quien como porque hay tengo tiene'.split(' '));
function retrieve(q,k=6){const terms=norm(q).split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>2&&!STOP.has(t));if(!terms.length)return [];const ns=Object.values(S.notes).filter(n=>!isEmpty(n));const N=ns.length;const docs=ns.map(n=>({n,t:norm(titleOf(n)+'\n'+noteText(n,30000))}));const df={};for(const t of terms)df[t]=docs.filter(d=>d.t.includes(t)).length;
 return docs.map(d=>{let s=0;for(const t of terms){if(!df[t])continue;const c=d.t.split(t).length-1;if(c)s+=Math.log(1+N/df[t])*(1+Math.log(c))*(norm(titleOf(d.n)).includes(t)?2:1)}return {n:d.n,s}}).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,k).map(x=>x.n)}
async function aiAsk(){if(editing)commitEdit();await aiStatus();if(!aiModel())return needAI();
 const d=modal(`<h2>${tr('Preguntar a tus notas')}</h2><form class="dk-ask" id="dkf"><input class="inp" id="dkq" placeholder="${tr('Escribe tu pregunta…')}" autocomplete="off" autofocus><button class="btn pri">${tr('Preguntar')}</button></form><p class="small dk-hint" id="dkh">${LANG==='en'?'Kerno searches all your notes and answers with what you wrote. Nothing leaves your computer.':'Kerno busca en todas tus notas y responde con lo que has escrito. Nada sale de tu ordenador.'}</p><div class="dk-out ask" id="dko" data-wait="" style="margin-top:14px"></div><div class="dk-src" id="dks"></div><div class="act"><button class="btn" data-close>${tr('Cerrar')}</button></div>`);d.classList.add('wide');
 d.querySelector('#dkf').addEventListener('submit',async e=>{e.preventDefault();const q=d.querySelector('#dkq').value.trim();if(!q)return;const out=d.querySelector('#dko'),src=d.querySelector('#dks');src.innerHTML='';d.querySelector('#dkh')?.remove();const hits=retrieve(q);if(!hits.length){out.textContent=tr('No encontré nada sobre eso en tus notas');return}
  out.textContent='';out.classList.remove('ask');out.dataset.wait=tr(DK.ai.running?'Pensando…':'Arrancando la IA…');let budget=6500;const ctx=hits.map((n,i)=>{const t=noteText(n,Math.max(600,Math.floor(budget/hits.length)));return `[${i+1}] ${titleOf(n)}\n${t}`}).join('\n\n');let acc='';
  try{const r=await aiRun([{role:'system',content:SYS()+' Usa solo la información de las notas que te doy. Si no está, dilo.'},{role:'user',content:`NOTAS:\n${ctx}\n\nPREGUNTA: ${q}\n\nResponde en pocas frases. Cuando uses una nota, cita su número así: [1].`}],{max:600,onToken:t=>{acc+=t;out.textContent=acc.trimStart()}});out.textContent=r;
   const used=[...new Set([...r.matchAll(/\[(\d+)\]/g)].map(m=>+m[1]-1))].filter(i=>hits[i]);const show=(used.length?used:hits.map((_,i)=>i).slice(0,3));src.innerHTML=`<span>${tr('Basado en')}:</span>`+show.map(i=>`<button data-open="${hits[i].id}">[${i+1}] ${esc(titleOf(hits[i]))}</button>`).join('');
   src.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{closeModal();openNote(b.dataset.open)})}catch(e){if(e.message!=='no-model')out.textContent=String(e)}})}
CMDS.push(
 {id:'aicards',g:'IA',note:1,label:'Crear tarjetas con IA',d:'Preguntas y respuestas de esta nota',kw:'ia ai inteligencia artificial flashcards tarjetas generar',gl:'✦',run:()=>aiCards()},
 {id:'aisum',g:'IA',note:1,label:'Resumir la nota',d:'Las ideas principales en viñetas',kw:'ia ai resumen summary sintetizar',gl:'✦',run:()=>aiSummary()},
 {id:'aiask',g:'IA',note:1,label:'Preguntar a tus notas',d:'Respuestas sacadas de lo que has escrito',kw:'ia ai pregunta buscar chat ask',gl:'✦',run:()=>aiAsk()},
 {id:'aipdf',g:'IA',note:1,label:'De PDF a tarjetas',d:'Importa unos apuntes en PDF y crea sus tarjetas',kw:'ia ai pdf apuntes importar tarjetas flashcards documento',gl:'✦',run:()=>pdfToCards(null)},
 {id:'aiorg',g:'IA',note:1,label:'Ordenar con IA',d:'Encuentra tareas y fechas escritas a tu manera',kw:'ia ai tareas fechas organizar ordenar agenda',gl:'✦',run:()=>aiOrganize()});
Object.assign(I18N,{'Preguntas y respuestas de esta nota':'Questions and answers from this note','Las ideas principales en viñetas':'The main ideas as bullet points','Respuestas sacadas de lo que has escrito':'Answers drawn from what you wrote','Encuentra tareas y fechas escritas a tu manera':'Finds tasks and dates written your way','Preparando…':'Preparing…','De PDF a tarjetas':'From PDF to cards','Importa unos apuntes en PDF y crea sus tarjetas':'Import class notes in PDF and create their cards'});
function aiMenu(btn){const r=btn.getBoundingClientRect();popMenu({x:r.left,y:r.bottom+6},[{label:tr('Crear tarjetas con IA'),fn:aiCards},{label:tr('De PDF a tarjetas'),fn:()=>pdfToCards(null)},{label:tr('Resumir la nota'),fn:aiSummary},{label:tr('Ordenar con IA'),fn:aiOrganize},{label:tr('Preguntar a tus notas'),fn:aiAsk}])}
function addAIButton(){const s=document.getElementById('srchBtn');if(!s||document.getElementById('aiBtn'))return;const b=document.createElement('button');b.id='aiBtn';b.className=s.className;b.setAttribute('aria-label',tr('IA local'));b.title=tr('IA local');b.innerHTML='<svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M10 2.5l1.6 4.3 4.4 1.7-4.4 1.6L10 14.5l-1.6-4.4L4 8.5l4.4-1.7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M15.5 13l.6 1.6 1.6.6-1.6.6-.6 1.7-.6-1.7-1.6-.6 1.6-.6z" fill="currentColor"/></svg>';b.addEventListener('click',()=>aiMenu(b));s.after(b);b.style.cssText='position:fixed;transform:none;transition:none;margin:0';
 // follows the search button wherever the layout moves it
 const place=()=>{const r=s.getBoundingClientRect();const cs=getComputedStyle(s);b.style.left=(r.right+2)+'px';b.style.top=r.top+'px';b.style.opacity=cs.opacity;b.style.zIndex=cs.zIndex==='auto'?'30':cs.zIndex;b.style.pointerEvents=cs.pointerEvents;b.style.visibility=cs.visibility;b.style.display=cs.display;b.inert=s.inert;b.tabIndex=s.tabIndex};
 let until=0;const follow=()=>{place();if(performance.now()<until)requestAnimationFrame(follow)};const kick=()=>{until=performance.now()+420;requestAnimationFrame(follow)};
 new MutationObserver(kick).observe(document.body,{attributes:true,attributeFilter:['class']});new MutationObserver(kick).observe(s,{attributes:true});addEventListener('resize',kick);s.addEventListener('transitionrun',kick);kick()}
const aiBtnT=setInterval(()=>{if(document.getElementById('srchBtn')){addAIButton();clearInterval(aiBtnT)}},200);

/* ---------- sync ---------- */
async function syncStatus(){try{DK.sync=await inv('sync_status')}catch(e){DK.sync=null}return DK.sync}
syncStatus();
function manifest(){const notes={},trash={},srs={};for(const n of Object.values(S.notes))if(!pristine(n))notes[n.id]=n.updated||0;for(const x of S.trash)trash[x.note.id]=x.t;for(const [id,s] of Object.entries(S.srs))srs[id]=s.last||s.due||0;return {notes,trash,gone:S.gone||{},srs,assets:Object.keys(S.assets),folders:S.folders}}
function evTime(m,id){return Math.max(m.notes[id]??-1,m.trash[id]??-1,m.gone?.[id]??-1)}
function recordOf(id){if(S.notes[id]&&!pristine(S.notes[id]))return {k:'note',note:S.notes[id]};const t=S.trash.find(x=>x.note.id===id);if(t)return {k:'trash',note:t.note,t:t.t};if(S.gone?.[id])return {k:'gone',id,t:S.gone[id]};return null}
function deltaFor(rm){const mine=manifest();const ids=new Set([...Object.keys(mine.notes),...Object.keys(mine.trash),...Object.keys(mine.gone),...Object.keys(rm.notes||{}),...Object.keys(rm.trash||{}),...Object.keys(rm.gone||{})]);const R={notes:rm.notes||{},trash:rm.trash||{},gone:rm.gone||{}};const send=[],want=[];
 for(const id of ids){const a=evTime(mine,id),b=evTime(R,id);if(a>b){const r=recordOf(id);if(r)send.push(r)}else if(b>a)want.push(id)}
 const srs={},wantSrs=[];const rs=rm.srs||{};for(const [id,t] of Object.entries(mine.srs))if(!(id in rs)||t>rs[id])srs[id]=S.srs[id];for(const [id,t] of Object.entries(rs))if(!(id in mine.srs)||t>mine.srs[id])wantSrs.push(id);
 const have=new Set(rm.assets||[]),assets={};for(const r of send){if(!r.note)continue;for(const b of r.note.blocks)for(const m of String(b.text).matchAll(/(?:img|aud|file):([\w-]+)/g))if(!have.has(m[1])&&S.assets[m[1]])assets[m[1]]=S.assets[m[1]]}
 return {send,want,srs,wantSrs,assets,folders:S.folders,have:Object.keys(S.assets)}}
function packWanted(ids,srsIds,theirAssets){const send=ids.map(recordOf).filter(Boolean);const srs={};for(const id of srsIds||[])if(S.srs[id])srs[id]=S.srs[id];const have=new Set(theirAssets||[]),assets={};for(const r of send){if(!r.note)continue;for(const b of r.note.blocks)for(const m of String(b.text).matchAll(/(?:img|aud|file):([\w-]+)/g))if(!have.has(m[1])&&S.assets[m[1]])assets[m[1]]=S.assets[m[1]]}return {send,srs,assets,folders:S.folders}}
function applyRemote(p){let k=0,curHit=false;if(!p)return 0;if(editing&&p.send?.some(r=>(r.note?.id||r.id)===cur))commitEdit();const mine=manifest();
 for(const r of p.send||[]){const id=r.note?.id||r.id;if(!id||typeof id!=='string')continue;const their=r.k==='note'?r.note.updated:r.t;if(evTime(mine,id)>=their)continue;
  if(r.k==='note'){if(!r.note||!Array.isArray(r.note.blocks))continue;S.trash=S.trash.filter(x=>x.note.id!==id);if(S.gone)delete S.gone[id];S.notes[id]=r.note;if(r.note.folder&&!S.folders.includes(r.note.folder))S.folders.push(r.note.folder)}
  else if(r.k==='trash'){delete S.notes[id];S.trash=S.trash.filter(x=>x.note.id!==id);S.trash.unshift({note:r.note,t:r.t});S.trash.sort((a,b)=>b.t-a.t)}
  else if(r.k==='gone'){delete S.notes[id];S.trash=S.trash.filter(x=>x.note.id!==id);(S.gone||(S.gone={}))[id]=r.t}
  DET?.delete?.(id);if(id===cur)curHit=true;k++}
 for(const [id,s] of Object.entries(p.srs||{})){const a=S.srs[id];if(!a||(s.last||0)>(a.last||0))S.srs[id]=s}
 if(p.assets&&Object.keys(p.assets).length){for(const [id,a] of Object.entries(p.assets))if(!S.assets[id])S.assets[id]=a;assetsDirty=true}
 for(const f of p.folders||[])if(typeof f==='string'&&!S.folders.includes(f))S.folders.push(f);
 if(k){save();renderSidebar();if(document.body.classList.contains('lp-open'))renderList();if(curHit){if(S.notes[cur]){if(!editing)renderNote()}else{cur=null;openNote(mkNote(['']).id)}}if(VW?.open)renderView()}return k}
on('sync-request',async r=>{let data;try{if(!S)data={locked:true};else if(r.op==='manifest')data=deltaFor(r.data||{});else if(r.op==='push'){const k=applyRemote(r.data);if(k)toast(`${tr('Sincronizado con')} ${r.name}`);data={ok:true,k}}else data={error:'op'}}catch(e){data={error:String(e)}}inv('sync_reply',{rid:r.rid,data})});
async function syncWith(id,loud){if(!S||DK.busy[id])return;DK.busy[id]=true;try{const reply=await inv('sync_call',{peer:id,op:'manifest',data:manifest()});if(reply?.locked){if(loud)toast(LANG==='en'?'The other device is locked':'El otro dispositivo está bloqueado');return}if(reply?.error)throw new Error(reply.error);
  const got=applyRemote(reply);const push=packWanted(reply.want||[],reply.wantSrs||[],reply.have||[]);
  if(push.send.length||Object.keys(push.srs).length)await inv('sync_call',{peer:id,op:'push',data:push});
  await inv('sync_mark',{id,t:Date.now()});const p=(DK.sync?.peers||[]).find(x=>x.id===id);if(got||loud)toast(`${tr('Sincronizado con')} ${p?.name||''}`.trim());}
 catch(e){if(loud)toast(String(e.message||e))}finally{DK.busy[id]=false;await syncStatus();DK.redrawSync?.()}}
async function syncAll(loud){const st=await syncStatus();if(!st?.enabled)return;for(const p of st.peers)if(p.online||loud)await syncWith(p.id,loud)}
let syncT=null;function syncSoon(){if(!DK.sync?.enabled||!DK.sync.peers.length)return;clearTimeout(syncT);syncT=setTimeout(()=>syncAll(false),6000)}
on('sync-online',p=>{setTimeout(()=>syncWith(p.id,false),800)});
on('sync-paired',async p=>{await syncStatus();DK.pairDone?.(p);setTimeout(()=>syncWith(p.id,true),600)});
setInterval(()=>syncAll(false),60000);
const ago=t=>{if(!t)return tr('Nunca');const s=(Date.now()-t)/1000;if(s<60)return LANG==='en'?'just now':'ahora mismo';if(s<3600)return (LANG==='en'?'':'hace ')+Math.floor(s/60)+' min'+(LANG==='en'?' ago':'');return fmtDate(t)};
EXT.tab.dispositivos=({row})=>{const st=DK.sync;if(!st){syncStatus().then(()=>DK.redrawSync?.());return `<h3>${tr('Dispositivos')}</h3><p class="small"><span class="dk-spin"></span></p>`}
 const peers=st.peers.length?st.peers.map(p=>`<div class="dk-peer"><span class="dk-dot${p.online?' on':''}" title="${tr(p.online?'Conectado':'Sin conexión')}"></span><b>${esc(p.name)}</b><small>${ago(p.last)}</small><button class="btn sm" data-act="synnow" data-id="${p.id}" ${st.enabled?'':'disabled'}>${DK.busy[p.id]?'<span class="dk-spin"></span>':tr('Sincronizar ahora')}</button><button class="lnk2" data-act="synforget" data-id="${p.id}">${tr('Olvidar')}</button></div>`).join(''):`<p class="small">${LANG==='en'?'No linked devices yet.':'Todavía no hay dispositivos vinculados.'}</p>`;
 return `<h3>${tr('Dispositivos')}</h3><p class="small">${LANG==='en'?'Sync your notes between your devices directly over your wifi, end-to-end encrypted. No servers, no accounts, nothing goes through the internet.':'Sincroniza tus notas entre tus dispositivos directamente por tu wifi, cifradas de extremo a extremo. Sin servidores, sin cuentas y sin que nada pase por internet.'}</p>
 ${row(tr('Este dispositivo'),`<input class="inp sm" id="dkname" value="${esc(st.name)}" maxlength="40" style="max-width:220px" aria-label="${tr('Este dispositivo')}">`)}
 <label class="sw"><span><b>${tr('Sincronizar en esta red')}</b><small>${st.enabled?(LANG==='en'?'Visible to your linked devices on this network.':'Visible para tus dispositivos vinculados en esta red.'):(LANG==='en'?'Off: Kerno is not listening on the network.':'Desactivado: Kerno no escucha en la red.')}</small></span><input type="checkbox" id="dksync" ${st.enabled?'checked':''}><i></i></label>
 <div style="margin:16px 0 6px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-act="synshow">${tr('Mostrar mi código')}</button><button class="btn sm" data-act="synjoin">${tr('Tengo un código')}</button></div>
 <h3>${LANG==='en'?'Linked devices':'Dispositivos vinculados'}</h3>${st.peers.length?`<div class="sgrp">${peers}</div>`:peers}<p class="small" style="margin-top:14px">${tr('Para vincular dos ordenadores, deben estar en la misma red wifi.')}</p>`};
EXT.after=(t,el,redraw)=>{if(t==='dispositivos'){DK.redrawSync=()=>{if(el.isConnected)redraw()};el.querySelector('#dksync')?.addEventListener('change',async e=>{e.stopPropagation();try{DK.sync=await inv('sync_enable',{on:e.target.checked});if(e.target.checked)syncAll(false)}catch(x){toast(String(x));e.target.checked=false}redraw()});const nm=el.querySelector('#dkname');nm?.addEventListener('change',()=>inv('sync_rename',{name:nm.value}).then(syncStatus).catch(x=>toast(String(x))))}
 if(t==='ia')DK.redrawAI=()=>{if(el.isConnected)redraw()};
 if(t==='privacidad'){const p=el.querySelector('p.small');if(p)p.textContent=tr('Sin cuentas ni servidores. Tus notas se guardan como archivos en este ordenador.');const r=[...el.querySelectorAll('.srow')].find(x=>/Almacenamiento|Storage/.test(x.textContent));const lb=[...el.querySelectorAll('.srow')].find(x=>/Última copia|Last backup/.test(x.textContent));if(lb)lb.innerHTML=`<span><b>${tr('Copias automáticas')}</b><small>${tr('Una copia al día de los últimos 14 días, en tu ordenador.')}</small></span><button class="btn sm" data-act="dkbk">${tr('Ver copias')}</button>`;if(r)r.innerHTML=`<span><b>${tr('Archivos en este ordenador')}</b><small>${tr('Tus notas no dependen del navegador: se guardan en la carpeta de datos de Kerno, con copia diaria.')}</small></span><button class="btn sm" data-act="dkdata">${tr('Abrir carpeta')}</button>`}
};
EXT.act.dkdata=()=>inv('reveal',{what:'data'});
EXT.act.dkbk=()=>inv('reveal',{what:'backups'});
EXT.act.dkmd=(a,redraw)=>mdChoose(redraw);
EXT.act.dkmdopen=()=>inv('reveal',{what:'md'});
EXT.act.dkmdoff=async(a,redraw)=>{await inv('md_clear');S.md={map:{}};save();await refreshInfo();redraw()};
EXT.act.synnow=(a)=>syncWith(a.dataset.id,true);
EXT.act.synforget=async(a)=>{const p=DK.sync.peers.find(x=>x.id===a.dataset.id);const ok=await ask((LANG==='en'?'Forget ':'Olvidar ')+p.name,LANG==='en'?'Your notes stay on both devices. To sync again you will need to link them.':'Tus notas se quedan en los dos dispositivos. Para volver a sincronizar tendrás que vincularlos de nuevo.',tr('Olvidar'));if(ok){await inv('sync_forget',{id:p.id});await syncStatus()}setTimeout(()=>settingsDialog('dispositivos'),180)};
EXT.act.synshow=async()=>{let info;try{info=await inv('sync_pair_start')}catch(e){return toast(String(e))}const parts=info.code.split('-');
 const d=modal(`<h2>${tr('Vincular un dispositivo')}</h2><div class="dk-pair"><div class="dk-code">${esc(info.code)}</div><p class="small">${tr('Escribe este código en el otro ordenador, en Ajustes › Dispositivos › Tengo un código.')}</p>${qrSVG(info.qr)}<p class="small" style="margin-top:-4px">${tr('Las apps para móvil podrán escanear este QR.')}</p><p class="small" id="dkexp"></p></div><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button></div>`);
 const end=Date.now()+info.expires*1000;const tick=setInterval(()=>{const s=Math.max(0,Math.round((end-Date.now())/1000));const el=d.querySelector('#dkexp');if(!el||!el.isConnected){clearInterval(tick);inv('sync_pair_cancel');return}el.textContent=`${tr('Caduca en')} ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(!s){clearInterval(tick);closeModal()}},500);
 DK.pairDone=p=>{clearInterval(tick);DK.pairDone=null;closeModal();toast(`${tr('Dispositivo vinculado')}: ${p.name}`);setTimeout(()=>settingsDialog('dispositivos'),200)}};
EXT.act.synjoin=()=>{const d=modal(`<h2>${tr('Vincular un dispositivo')}</h2><p>${tr('Introduce el código que muestra el otro dispositivo')}</p><form id="dkj"><input class="inp" id="dkc" placeholder="042-XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" autofocus style="font-family:var(--mono);letter-spacing:1px;text-transform:uppercase"><p class="small" id="dke" style="margin-top:8px;min-height:18px"></p><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${tr('Vincular')}</button></div></form>`);
 d.querySelector('#dkj').addEventListener('submit',async e=>{e.preventDefault();const code=d.querySelector('#dkc').value.trim();const msg=d.querySelector('#dke');const btn=d.querySelector('.btn.pri');if(!code)return;btn.disabled=true;msg.style.color='';msg.innerHTML=`<span class="dk-spin"></span> ${tr('Buscando el otro dispositivo…')}`;try{const p=await inv('sync_pair_join',{code});closeModal();toast(`${tr('Dispositivo vinculado')}: ${p.name}`);await syncStatus();setTimeout(()=>settingsDialog('dispositivos'),200)}catch(x){msg.style.color='var(--warn)';msg.textContent=String(x);btn.disabled=false}})};

/* handle for automated tests and power users' devtools */
window.__kerno={pdfToCards,pdfParagraphs,S:()=>S,cur:()=>cur,mkNote,openNote,save,persist,mdFlush,mdPull,syncWith,syncAll,aiRun,aiCards,aiSummary,aiAsk,aiOrganize,settingsDialog,manifest};
/* ---------- backups tab ---------- */
EXT.tab.copias=({row})=>{const root=DK.info?.mdRoot;return `${row(tr('En este dispositivo'),'',storageInfo())}<h3>${tr('Carpeta de notas')}</h3>
 ${row(tr('Notas como archivos Markdown'),root?`<span class="act"><button class="btn sm" data-act="dkmdopen">${tr('Abrir carpeta')}</button><button class="btn sm" data-act="dkmd">${tr('Cambiar…')}</button><button class="lnk2" data-act="dkmdoff">${tr('Dejar de usar')}</button></span>`:`<button class="btn sm" data-act="dkmd">${tr('Elegir carpeta…')}</button>`,(root?`<code style="font-size:12px;word-break:break-all">${esc(root)}</code><br>`:'')+(vaultKey?tr('Con el cifrado activado, Kerno no guarda las notas como archivos sin cifrar.'):(LANG==='en'?'Each note is also a .md file in the folder you choose, compatible with Obsidian and any editor. Changes made outside Kerno come back in.':'Cada nota es también un archivo .md en la carpeta que elijas, compatible con Obsidian y cualquier editor. Los cambios que hagas fuera vuelven a Kerno.')))}
 ${row(tr('Copias automáticas'),`<button class="btn sm" data-act="dkbk">${tr('Ver copias')}</button>`,tr('Una copia al día de los últimos 14 días, en tu ordenador.'))}
 <h3>${tr('Exportar e importar')}</h3>${row(tr('Copia cifrada'),`<button class="btn sm" data-act="bk">${tr('Exportar…')}</button>`,tr('Un solo archivo con notas, imágenes, carpetas y repaso.'))}
 ${row(tr('Restaurar una copia'),`<label class="btn sm">${tr('Importar…')}<input type="file" id="imp" accept=".json,.kerno,application/json" hidden></label>`,tr('Se añade a lo que ya tienes.'))}
 ${row(tr('Todo en Markdown'),`<button class="btn sm" data-act="zip">${tr('Exportar .zip')}</button>`,tr('Una carpeta por cuaderno, para abrir en cualquier app.'))}
 ${row(tr('Importar Markdown'),`<span class="act"><button class="btn sm" data-act="mdf">${tr('Archivos…')}</button><button class="btn sm" data-act="mdd">${tr('Carpeta…')}</button></span>`,tr('Desde Obsidian u otra app. Las subcarpetas se convierten en cuadernos.'))}`};
}
