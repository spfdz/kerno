/* ---------- Kerno desktop (Tauri): only included in the desktop build ---------- */
{
const T=window.__TAURI__;
const inv=(c,a,o)=>T.core.invoke(c,a,o);
const on=(ev,fn)=>T.event.listen(ev,e=>fn(e.payload));
const WINOS=/Windows/.test(navigator.userAgent); // lo que solo tiene Windows
const DK={info:null,ai:null,sync:null,dl:null,peers:{},busy:{},mdBusy:false};

Object.assign(I18N,{'Este ordenador en la red':'This computer on the network','Los dos dispositivos deben estar en la misma wifi.':'Both devices must be on the same wifi.','Si Windows pregunta, pulsa «Permitir acceso» para que el otro dispositivo pueda conectarse.':'If Windows asks, press "Allow access" so the other device can connect.','Abrir el firewall':'Open the firewall','Cómo solucionarlo':'How to fix it','Conecta los dos dispositivos a la misma wifi (la de invitados suele aislar los equipos).':'Connect both devices to the same wifi (guest networks usually isolate devices).','En el ordenador que muestra el código, permite Kerno en el firewall:':'On the computer showing the code, allow Kerno in the firewall:','Desactiva la VPN si tienes una activa y genera un código nuevo.':'Turn off any active VPN and generate a new code.',
 'KernoAI':'KernoAI','Funciona dentro de tu ordenador, sin internet y gratis. Ninguna nota sale de tu dispositivo.':'Runs inside your computer, offline and free. No note ever leaves your device.',
 'Recomendado para tu ordenador':'Recommended for your computer','Descargar':'Download','Usar':'Use','En uso':'In use','Eliminar':'Delete','Cancelar':'Cancel',
 'Rápido y ligero. Para ordenadores con 4 GB de RAM o más.':'Fast and light. For computers with 4 GB of RAM or more.','Más preciso, sobre todo con textos largos. Para 8 GB de RAM o más.':'More accurate, especially with long texts. For 8 GB of RAM or more.',
 'La descarga es lo único que usa internet. Después, KernoAI funciona sin conexión.':'The download is the only thing that uses the internet. After that, KernoAI works offline.',
 'Qué puede hacer':'What it can do','Crear tarjetas con KernoAI':'Create cards with KernoAI','Resumir la nota':'Summarize the note','Preguntar a tus notas':'Ask your notes','Ordenar con KernoAI':'Organize with KernoAI',
 'Activa KernoAI':'Turn on KernoAI','Para usar KernoAI, descarga primero un modelo. Solo hace falta una vez.':'To use KernoAI, download a model first. You only need to do it once.','Ir a KernoAI':'Go to KernoAI',
 'Pensando…':'Thinking…','Arrancando KernoAI…':'Starting KernoAI…','Detener':'Stop','Insertar al principio':'Insert at the top','Copiar':'Copy','Copiado':'Copied','Añadir a la nota':'Add to the note','Cerrar':'Close',
 'Tarjetas creadas por KernoAI':'Cards created by KernoAI','Elige las que quieras añadir. Puedes editarlas después.':'Choose the ones you want to add. You can edit them later.','No se encontraron tarjetas en esta nota':'No cards found in this note',
 'La nota está casi vacía':'The note is almost empty','Resumen':'Summary','Pendientes':'To do','Tarjetas':'Cards','Pregunta':'Question',
 'Escribe tu pregunta…':'Type your question…','Preguntar':'Ask','Basado en':'Based on','No encontré nada sobre eso en tus notas':'I found nothing about that in your notes',
 'Tareas y fechas encontradas':'Tasks and dates found','No encontré tareas ni fechas nuevas':'No new tasks or dates found','tareas añadidas':'tasks added','tarjetas añadidas':'cards added',
 'Dispositivos':'Devices','Este dispositivo':'This device','Sincronizar en esta red':'Sync on this network','Vincular un dispositivo':'Link a device','Sincronizar ahora':'Sync now','Olvidar':'Forget',
 'Conectado':'Connected','Sin conexión':'Offline','Nunca':'Never','Mostrar mi código':'Show my code','Tengo un código':'I have a code','Vincular':'Link',
 'Escribe este código en el otro ordenador, en Ajustes › Dispositivos › Tengo un código.':'Type this code on the other computer, in Settings › Devices › I have a code.',
 'Caduca en':'Expires in','Introduce el código que muestra el otro dispositivo':'Enter the code shown on the other device','Buscando el otro dispositivo…':'Looking for the other device…',
 'Dispositivo vinculado':'Device linked','Sincronizado con':'Synced with','Notas como archivos Markdown':'Notes as Markdown files','Elegir carpeta…':'Choose folder…','Cambiar…':'Change…','Abrir carpeta':'Open folder','Dejar de usar':'Stop using',
 'Copias automáticas':'Automatic backups','Una cada media hora mientras usas Kerno y una al día durante dos semanas.':'One every half hour while you use Kerno, and one a day for two weeks.','Abrir':'Open','Carpeta de notas':'Notes folder','Ver copias':'View backups',
 'Carpeta de notas lista':'Notes folder ready','Con el cifrado activado, Kerno no guarda las notas como archivos sin cifrar.':'With encryption on, Kerno does not save notes as unencrypted files.',
 'Archivo guardado':'File saved','Acerca de Kerno':'About Kerno','Versión':'Version','Datos de la app':'App data',
 'Sin cuentas ni servidores. Tus notas se guardan como archivos en este ordenador.':'No accounts or servers. Your notes are saved as files on this computer.',
 'Archivos en este ordenador':'Files on this computer','Tus notas no dependen del navegador: se guardan en la carpeta de datos de Kerno, con copia diaria.':'Your notes do not depend on a browser: they are saved in Kerno\'s data folder, with a daily backup.',
 'Las apps para móvil podrán escanear este QR.':'The phone apps will be able to scan this QR.','Para vincular dos ordenadores, deben estar en la misma red wifi.':'To link two computers, they must be on the same wifi network.'
});

/* ---------- window, links and browser leftovers ---------- */
// opened by Windows at startup, to have the shortcut ready: it waits without a window
const showWin=async()=>{let h=false;try{h=await inv('start_hidden')}catch(e){}if(h===true&&(!S||S.settings.qk||S.settings.rm?.on))return S?0:lockedStart();try{T.window.getCurrentWindow().show()}catch(e){}};
/* abierto con el ordenador y con contraseña: no se ve ninguna ventana, así que se deja a mano junto al reloj y se dice que falta desbloquearlo */
let lockSaid=0;
function lockedStart(){if(lockSaid)return;lockSaid=1;setTimeout(()=>{if(S)return;inv('background_set',{on:true,jot:false,startup:true,words:[LX('Abrir Kerno','Open Kerno'),'',LX('Salir','Quit')]}).catch(()=>{});let r=0;try{r=localStorage.getItem('kerno-rm')==='1'}catch(e){}if(r)inv('notice_show',{id:'lock',title:LX('Kerno está bloqueado','Kerno is locked'),body:LX('Escribe tu contraseña para que pueda avisarte de tus tareas.','Type your password so that it can remind you of your tasks.'),buttons:[]}).catch(()=>{})},5000)}
const bootShow=setInterval(()=>{if(S){clearInterval(bootShow);requestAnimationFrame(()=>requestAnimationFrame(showWin))}},30);
setTimeout(showWin,2500);
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if(/^(https?:|mailto:)/i.test(h)){e.preventDefault();inv('open_external',{url:h}).catch(()=>toast('No se pudo abrir el enlace'))}},true);
window.open=(u)=>{if(u&&/^(https?:|mailto:)/i.test(String(u)))inv('open_external',{url:String(u)});return null};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='f5'||((e.ctrlKey||e.metaKey)&&k==='r')||((e.ctrlKey||e.metaKey)&&e.shiftKey&&k==='i'&&!window.__KERNO_DEV__))e.preventDefault()},true);
addEventListener('contextmenu',e=>{if(!e.defaultPrevented&&!e.target.closest('textarea,input,[contenteditable="true"]'))e.preventDefault()});

/* ---------- closing ----------
   The X asks the page first: save everything, then really close. */
inv('close_ready').catch(()=>{});
on('kerno-close',async()=>{if(DK.closing)return;DK.closing=true;inv('close_hold',{talking:false}).catch(()=>{});
 try{if(!S)return void inv('close_now');try{if(editing)commitEdit()}catch(e){console.warn(e)}
  const back=dropEmpty();
  if(await persist()){clearTimeout(mdT);await Promise.race([mdLast(),new Promise(r=>setTimeout(r,2500))]);return void inv('close_now')}
  back();await inv('close_hold',{talking:true});
  const d=modal(`<h2>${LANG==='en'?'Your last changes could not be saved':'No se han podido guardar los últimos cambios'}</h2><p>${LANG==='en'?'If you close Kerno now, you will lose what you wrote since the last save. You can free up space and try again, or save a copy somewhere else.':'Si cierras Kerno ahora, perderás lo que has escrito desde el último guardado. Puedes liberar espacio e intentarlo de nuevo, o guardar una copia en otro sitio.'}</p><div class="act"><button class="btn dng" id="cx">${LANG==='en'?'Close without saving':'Cerrar sin guardar'}</button><span style="flex:1"></span><button class="btn" id="cc">${LANG==='en'?'Save a copy':'Guardar una copia'}</button><button class="btn pri" id="cr" autofocus>${LANG==='en'?'Try again':'Reintentar'}</button></div>`);
  d.style.width='min(540px,100%)';d.querySelector('#cx').onclick=()=>inv('close_now');d.querySelector('#cc').onclick=()=>{closeModal();setTimeout(backupDialog,200)};
  d.querySelector('#cr').onclick=async()=>{const back=dropEmpty();if(await persist())return inv('close_now');back();toast(LANG==='en'?'Still not possible':'Todavía no se puede')};
  const o=new MutationObserver(()=>{if(!d.isConnected){o.disconnect();inv('close_cancel').catch(()=>{})}});o.observe(document.getElementById('mdl'),{childList:true})}
 finally{DK.closing=false}});

const toB64=async data=>{const blob=data instanceof Blob?data:new Blob([data]);const u=new Uint8Array(await blob.arrayBuffer());return b64(u)};
EXT.saveFile=async(name,data)=>{try{const ok=await inv('save_as',{name,b64:await toB64(data)});if(ok)toast(tr('Archivo guardado'))}catch(e){toast(kerr(e))}};

const css=document.createElement('style');css.textContent=`
.dk-card{border:1px solid var(--line2);border-radius:var(--r3);padding:14px 16px;display:grid;gap:6px;background:light-dark(#fff,#161617)}
.dk-card+.dk-card{margin-top:10px}.dk-card.rec{border-color:color-mix(in srgb,var(--acc) 55%,var(--line2))}
.dk-card h4{margin:0;font:600 14px var(--sans);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dk-card .meta{font-size:13px;color:var(--ink3)}.dk-card .dk-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px}
.dk-tag{font:600 11px var(--sans);color:var(--acc-t);background:var(--mark);border-radius:var(--rf);padding:3px 8px}
.dk-bar{height:6px;border-radius:var(--r2);background:var(--line2);overflow:hidden;margin-top:6px}.dk-bar i{display:block;height:100%;background:var(--acc);border-radius:var(--r2);transition:width var(--t2)}
.dk-net{margin-top:6px;color:var(--ink2)}.dk-fw{color:var(--ink3)}.dk-help{margin-top:10px;padding:10px 12px;border-radius:var(--r2);background:var(--bg2);font-size:13px;color:var(--ink2)}.dk-help ol{margin:6px 0 0;padding-left:18px;display:grid;gap:4px}
.dk-out{white-space:pre-wrap;font:14px/1.6 var(--sans);color:var(--ink-h);max-height:52vh;overflow:auto;padding:2px 2px 4px;min-height:60px}
.dk-out:empty::before{content:attr(data-wait);color:var(--ink3)}
.dk-out.ask:empty{display:none}
.dk-cards{display:grid;gap:8px;max-height:50vh;overflow:auto;margin:6px 0 2px}
.dk-cards label{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line2);border-radius:var(--r2);padding:10px 12px;cursor:pointer}
.dk-cards input{margin-top:3px;accent-color:var(--acc)}.dk-cards b{display:block;font-weight:600}.dk-cards span{color:var(--ink2);font-size:14px}
.dk-all{display:flex!important;gap:8px;align-items:center;font-size:13px;color:var(--ink2);margin:2px 0 4px;cursor:pointer}.dk-all input{accent-color:var(--acc)}


.dk-code{font:600 20px/1.2 var(--mono);letter-spacing:1px;white-space:nowrap;text-align:center;color:var(--ink-h);user-select:all;padding:6px 0}
.dk-pair{display:grid;justify-items:center;gap:10px;text-align:center}.dk-pair svg{width:150px;height:150px;opacity:.9}
.dk-dot{width:8px;height:8px;border-radius:50%;background:var(--ink3);display:inline-block}.dk-dot.on{background:#34c759}
.dk-peer{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line2)}.dk-peer:last-child{border-bottom:0}.dk-peer b{flex:1;font-weight:500}.dk-peer small{color:var(--ink3)}
.dk-spin{width:14px;height:14px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--acc);animation:dkspin .8s linear infinite;display:inline-block;vertical-align:-2px}
@keyframes dkspin{to{transform:rotate(1turn)}}
.bkl{max-height:min(46vh,420px);overflow:auto;margin:10px 0 4px;border:1px solid var(--line2);border-radius:var(--r3);padding:4px}.bkl>p{padding:8px 10px;margin:0}.bkr,.bkn{display:flex;align-items:center;gap:10px;width:100%;padding:8px 12px;border:0;border-radius:var(--r2);background:none;font:500 14px var(--sans);color:var(--ink);text-align:left;cursor:pointer}.bkr:hover,.bkn:hover{background:var(--hov)}.bkr b{flex:1;font-weight:500;color:var(--ink-h)}.bkn span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bkr small,.bkn small{color:var(--ink3);font-size:13px;flex:none}
#dkpill{position:fixed;left:16px;bottom:16px;z-index:var(--z-panel);display:flex;align-items:center;gap:8px;font:500 13px var(--sans);color:var(--ink2);background:var(--bg3);border:1px solid var(--line2);border-radius:var(--rf);padding:8px 14px;box-shadow:var(--shadow);cursor:pointer}#dkpill[hidden]{display:none}
.dkbad{color:var(--dng)}
`;document.head.append(css);

function ask(title,text,ok){return new Promise(res=>{let done=false;const d=modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkok">${esc(ok)}</button></div>`);d.querySelector('#dkok').onclick=()=>{done=true;closeModal();res(true)};const o=new MutationObserver(()=>{if(!d.isConnected){o.disconnect();if(!done)res(false)}});o.observe(document.getElementById('mdl'),{childList:true})})}
// sample notes that were never touched stay on each device instead of being duplicated
const pristine=n=>n.seed&&n.updated===n.created;
/* ---------- info ---------- */
/* errores del ordenador en palabras claras y en el idioma de la app */
const kerr=e=>{const m=String(e&&e.message||e).replace(/\s*Detalle:[\s\S]*$/,'').trim().replace(/\b[Ll]a IA\b/g,'KernoAI').replace('motor de IA','motor de KernoAI'),s=m.match(/^nospace(?:\|(\d+)\|(\d+))?$/),E=LANG==='en';if(/^guard:/.test(m))return E?'KernoAI has stopped to protect your phone.':'KernoAI se ha parado para proteger tu teléfono.';
 if(s)return s[1]?(E?`Not enough space: it needs ${fmtGB(+s[1])} free and there are ${fmtGB(+s[2])}.`:`No hay espacio suficiente: hacen falta ${fmtGB(+s[1])} libres y quedan ${fmtGB(+s[2])}.`):(E?'The disk is full. Free some space and try again.':'El disco está lleno. Libera algo y vuelve a intentarlo.');
 const c=m.match(/^No se pudo conectar con (.+)$/);if(c&&E)return `Could not connect to ${c[1]}`;const v=m.match(/^El servidor respondió (\d+)$/);if(v&&E)return `The server answered ${v[1]}`;return tr(m)};
Object.assign(I18N,{'No hay conexión a internet':'There is no internet connection','Se cortó la conexión. Vuelve a intentarlo y seguirá donde lo dejó.':'The connection dropped. Try again and it will pick up where it left off.','El archivo descargado no es correcto. Vuelve a intentarlo.':'The downloaded file is damaged. Try again.','No se ha podido guardar el archivo.':'The file could not be saved.','Ya hay una descarga en curso':'There is already a download in progress','KernoAI no responde.':'KernoAI is not responding.','KernoAI no ha podido responder.':'KernoAI could not answer.','KernoAI tardó demasiado en arrancar.':'KernoAI took too long to start.','Falta el motor de KernoAI en esta instalación':'The KernoAI engine is missing from this install','Falta el motor de voz en esta instalación':'The voice engine is missing from this install','La transcripción tardó demasiado':'The transcription took too long','No se pudo transcribir el audio':'The audio could not be transcribed','El PDF es demasiado grande (máximo 80 MB)':'The PDF is too large (80 MB at most)','No se pudo leer este PDF':'This PDF could not be read','No se pudo leer el texto de este PDF':'The text of this PDF could not be read','Archivo demasiado grande':'The file is too large','No hay carpeta elegida':'No folder chosen','Enlace no permitido':'This link is not allowed','No se pudo descifrar':'It could not be decrypted','No estás conectado a ninguna red':'You are not connected to any network','El código no es válido. Revisa que esté completo.':'The code is not valid. Check that it is complete.','No se encontró el otro dispositivo. Comprueba que los dos estáis en la misma red wifi.':'The other device was not found. Check that both are on the same wifi.','El código no coincide o ha caducado. Genera uno nuevo.':'The code does not match or has expired. Create a new one.','Demasiados intentos. Genera un código nuevo en el otro dispositivo.':'Too many attempts. Create a new code on the other device.','La respuesta no era válida':'The answer was not valid','Dispositivo desconocido':'Unknown device','El otro dispositivo no está conectado':'The other device is not connected','Respuesta caducada':'The answer has expired','No encuentro el otro dispositivo. Comprueba que los dos estáis en la misma wifi (no en la de invitados) y que el otro ordenador permite Kerno en su firewall.':'I can’t find the other device. Check that both are on the same wifi (not the guest one) and that the other computer allows Kerno in its firewall.','El modelo no está descargado':'The model is not downloaded'});
const fmtGB=b=>(b/1e9).toFixed(b<1e10?1:0).replace('.',LANG==='en'?'.':',')+' GB';
const refreshInfo=async()=>{try{DK.info=await inv('app_info');EXT.version=DK.info.version}catch(e){}};
refreshInfo();

/* ---------- Markdown folder ---------- */
const RESERVED=/^(con|prn|aux|nul|com\d|lpt\d)$/i;
const fileName=t=>{let s=safeName(t).replace(/[. ]+$/,'');if(RESERVED.test(s))s+='_';return s||'nota'};
const mdState=()=>S.md||(S.md={map:{}});
const extOf=d=>{const m=/^data:([\w/+.-]+)/.exec(d||'');const t=m?m[1]:'';return ({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg','audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3','application/pdf':'pdf'})[t]||(t.split('/')[1]||'bin').replace(/[^\w]/g,'').slice(0,6)};
const assetRel=(id,a)=>'adjuntos/'+id+'.'+(a?.name&&/\.\w{1,6}$/.test(a.name)?a.name.split('.').pop().toLowerCase().replace(/[^\w]/g,''):extOf(a?.d));
function noteToFile(n){const clone={...n,blocks:n.blocks.map(b=>{let t=b.text;if(/^!\[/.test(t)&&IMLINE.test(t))return {...b,text:imParse(t).map(x=>`![${x.alt}](${assetRel(x.id,S.assets[x.id])})`).join(' ')};const af=t.match(/^!\[(.*?)\]\((aud|file):([\w-]+)\)/);if(af){const a=S.assets[af[3]];return {...b,text:`[${af[2]==='aud'?'🎙':'📎'} ${af[1]}](${assetRel(af[3],a)})`}}return b})};return `---\n${n.fm?n.fm+'\n':''}kerno: ${n.id}\n---\n`+toMd(clone)}
function fileToBlocks(text){const {fm,rest:t,id}=splitProps(text.replace(/^\uFEFF/,'').replace(/\r/g,''));
 const L=t.split('\n');let title='';const hi=L.findIndex(l=>l.trim());if(hi>=0&&/^#\s+/.test(L[hi])){title=L[hi].replace(/^#\s+/,'').trim();L.splice(hi,1)}
 let body=mdToBlocks(L.join('\n')).map(clIn);
 body=body.map(b=>{if(/^(?:!\[[^\]]*\]\(adjuntos\/[\w-]+\.\w+\)\s*)+$/.test(b.text)){let ok=true;const t=b.text.replace(/!\[([^\]]*)\]\(adjuntos\/([\w-]+)\.\w+\)/g,(x,a,id)=>{if(!S.assets[id])ok=false;return `![${a}](img:${id})`}).trim();return ok?{...b,text:t}:b}let m=b.text.match(/^\[(🎙|📎) (.*?)\]\(adjuntos\/([\w-]+)\.\w+\)$/u);if(m&&S.assets[m[3]])return {...b,text:`![${m[2]}](${m[1]==='🎙'?'aud':'file'}:${m[3]})`};return b});
 return {id,title,body,fm}}
function relFor(n,taken){const dir=(n.folder||'').split('/').filter(Boolean).map(fileName).join('/');const base=fileName(titleOf(n));let rel=(dir?dir+'/':'')+base+'.md',k=2;while(taken.has(rel.toLowerCase()))rel=(dir?dir+'/':'')+base+` (${k++}).md`;return rel}
let mdT=null,mdMiss=new Map();
const h53=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)};
const okId=id=>typeof id==='string'&&/^[a-z0-9]{8,24}$/i.test(id)?id:null;
// blocks whose text did not change keep their identity, so review progress and accepted cards survive an outside edit
// a table edited outside stays the same table: its column types, its formulas and the charts that read it
function mdBlocks(n,p){const pool=new Map();for(const b of n?.blocks.slice(1)||[]){const k=CHRE.test(b.text)?linkOut(n,b.text):imClean(b.text).replace(/^\[( |x|X)\]\s/,'- [$1] ');(pool.get(k)||pool.set(k,[]).get(k)).push(b)}
 const has=new Map();for(const b of p.body)has.set(b.text,(has.get(b.text)||0)+1);const same=new Set();for(const [k,l] of pool)l.slice(0,has.get(k)||0).forEach(b=>same.add(b));
 const left=(n?.blocks.slice(1)||[]).filter(b=>isTbl(b)&&!same.has(b)),head=t=>t.split('\n')[0].replace(/\s+/g,'').toLowerCase(),cols=t=>parseTable(t)[0]?.length;
 const tblOf=b=>{if(!isTbl(b)||!left.length)return null;let i=left.findIndex(x=>head(x.text)===head(b.text));if(i<0)i=left.findIndex(x=>cols(x.text)===cols(b.text));return i<0?null:left.splice(i,1)[0]};
 const out=[{...(n?.blocks[0]||{id:uid()}),text:p.title||(n?titleOf(n):''),indent:0},...p.body.map(b=>{const o=pool.get(b.text)?.shift(),k=o?null:tblOf(b);const r={...(o||k||{id:uid()}),text:o?o.text:b.text,indent:b.indent};if(b.co)r.co=b.co;else delete r.co;if(b.toggle)r.toggle=true;else delete r.toggle;return r})];
 if(out.length<2)out.push({id:uid(),text:'',indent:0});return out}
const mdSame=(n,p)=>noteToFile(n)===noteToFile({...n,fm:p.fm,blocks:[{text:p.title||titleOf(n)},...p.body]});
// el mismo texto con otra sangría u otras líneas en blanco: así lo escribía una versión anterior de Kerno
const mdPlain=t=>t.split('\n').map(l=>l.trim().replace(/^\\(?=<)/,'')).filter(Boolean).join('\n'),mdLike=(n,t)=>mdPlain(t)===mdPlain(noteToFile(n));
// both sides changed: Kerno's text stays in the note and the other one becomes a note next to it
function mdCopy(n,p){const c=mkNote([(p.title||titleOf(n))+' ('+TB('cambios de fuera','changed outside')+')'],{folder:n.folder});c.blocks=mdBlocks(null,{title:c.blocks[0].text,body:p.body});setProps(c,p.fm);DK.mdAgain=true;DK.mdConf=(DK.mdConf||0)+1;return c}
function mdTell(){if(DK.mdConf){const k=DK.mdConf;DK.mdConf=0;toast(k===1?TB('Una nota cambió a la vez en Kerno y en su archivo. Se guardan las dos versiones.','A note changed both in Kerno and in its file. Both versions are kept.'):k+' '+TB('notas cambiaron a la vez en Kerno y en su archivo. Se guardan las dos versiones.','notes changed both in Kerno and in their files. Both versions are kept.'),{label:TB('Vale','OK'),fn(){}})}}
const mdErrText=e=>e==='no-folder'?TB('No se encuentra la carpeta de notas. Tus notas siguen guardadas en Kerno.','The notes folder cannot be found. Your notes are still saved in Kerno.'):TB('No se puede escribir en la carpeta de notas. Tus notas siguen guardadas en Kerno.','The notes folder cannot be written to. Your notes are still saved in Kerno.');
function mdFail(e){const was=DK.mdErr;DK.mdErr=e||'';if(e&&was!==DK.mdErr){console.warn('md',e);toast(mdErrText(e),{label:TB('Ver','View'),fn:()=>settingsDialog('copias')})}if(was!==DK.mdErr&&SETDRAW&&document.querySelector('#setp .setn button.on')?.dataset.tab==='copias')SETDRAW('copias')}
const mdOff=()=>!DK.info?.mdRoot||vaultKey||!S;
async function mdFlush(){if(mdOff())return;if(DK.mdBusy){DK.mdAgain=true;return}DK.mdBusy=true;DK.mdAgain=false;let err='';try{const st=mdState(),map=st.map,taken=new Set();
  for(const [id,m] of Object.entries(map))if(S.notes[id]&&!S.notes[id].lk)taken.add(m.rel.toLowerCase());
  for(const n of Object.values(S.notes)){if(n.lk||isEmpty(n)||(pristine(n)&&!map[n.id]))continue;const m=map[n.id];const title=titleOf(n),folder=n.folder||'';
   // a file is renamed or moved only when its title or folder changes in Kerno, never just to match our naming
   const moved=!m||(m.t!=null&&m.t!==title)||(m.f!=null&&m.f!==folder);if(!moved&&m.u>=n.updated)continue;
   try{const upd=n.updated,content=noteToFile(n);let at=m?.rel,exp=m?m.mt:0,done=false;if(moved&&at)taken.delete(at.toLowerCase());
    for(let k=0;k<200&&!done;k++){const rel=moved?relFor(n,taken):at;try{
      if(at&&at!==rel){if(!(await inv('md_rename',{from:at,to:rel})))exp=0;at=rel}
      for(const b of n.blocks)for(const x of /^!\[/.test(b.text)?b.text.matchAll(/\]\((?:img|aud|file):([\w-]+)\)/g):[]){if(S.assets[x[1]]){const a=S.assets[x[1]];const d=a.d||'';const i=d.indexOf(',');if(i>0)await inv('md_write_b64',{rel:assetRel(x[1],a),b64:d.slice(i+1)})}}
      const mt=await inv('md_write',{rel,content,expect:exp});map[n.id]={rel,u:upd,mt,t:title,f:folder,h:h53(content)};DK.mdNew=true;taken.add(rel.toLowerCase());mdMiss.delete(n.id);done=true}
     catch(e){e=String(e);if(e==='exists'){taken.add(rel.toLowerCase());if(!moved)exp=null;continue}
      if(e==='changed'){const txt=await inv('md_read',{rel}).catch(()=>null);if(txt!=null&&h53(txt)!==m?.h&&txt!==content){const p=fileToBlocks(txt);if(!mdSame(n,p))mdCopy(n,p)}exp=null;continue}
      throw e}}
   }catch(e){err=String(e);if(err==='no-folder')break}}
  if(err!=='no-folder')for(const [id,m] of Object.entries(map))if(!S.notes[id]||S.notes[id].lk||isEmpty(S.notes[id])){try{await inv(S.notes[id]?.lk?'md_wipe':'md_remove',{rel:m.rel});delete map[id];DK.mdNew=true}catch(e){err=String(e)}}
  for(const rel of (st.wipe||[]).slice()){try{await inv('md_wipe',{rel});st.wipe=st.wipe.filter(x=>x!==rel);DK.mdNew=true}catch(e){err=String(e)}}
 }catch(e){err=String(e)}finally{DK.mdBusy=false}
 if(DK.mdNew){clearTimeout(DK.mdK);DK.mdK=setTimeout(()=>{if(S&&!DK.closing)mdKeep()},4000)}
 mdFail(err);if(DK.mdConf){mdTell();renderSidebar();if(document.body.classList.contains('lp-open'))renderList()}if(DK.mdAgain&&!err){DK.mdAgain=false;save();return mdFlush()}}
// lo que Kerno sabe de cada archivo cambia al escribirlo, después de guardar las notas: también se guarda.
// Sin esto, un archivo editado con otro programa parecía cambiado en los dos sitios.
const mdKeep=()=>{DK.mdNew=false;return persist()};
async function mdLast(){while(DK.mdBusy)await new Promise(r=>setTimeout(r,30));await mdFlush();if(DK.mdNew)await mdKeep()}
EXT.onStart=async()=>{if(!DK.info)await refreshInfo();await mdPull();mdFlush();EXT.upStart?.()};
EXT.onSave=()=>{clearTimeout(mdT);mdT=setTimeout(()=>{mdFlush();syncSoon()},900)};
async function mdPull(){if(mdOff()||DK.mdBusy)return;DK.mdBusy=true;let changed=0,dirty=0,err='',ask=null;try{const st=mdState(),map=st.map;const {files,complete}=await inv('md_scan');const byRel=new Set(files.map(f=>f.rel));const known=new Map(Object.entries(map).map(([id,m])=>[m.rel,id]));
  const gone=new Set(Object.keys(map).filter(id=>S.notes[id]&&!S.notes[id].lk&&!byRel.has(map[id].rel)));
  const sub=rel=>{const parts=rel.split('/').slice(0,-1).slice(0,8);let acc='';for(const p of parts){acc=acc?acc+'/'+p:p;if(!S.folders.includes(acc))S.folders.push(acc)}return acc};
  const read=async f=>{const txt=await inv('md_read',{rel:f.rel});return {txt,h:h53(txt)}};
  // brings into the note what its file says
  const take=(n,m,f,p,h)=>{if(editing&&cur===n.id)commitEdit();if(n.updated>m.u){mdCopy(n,p);m.mt=f.mtime;m.h=h;changed++;return}
    maybeVersion(n,true);n.blocks=mdBlocks(n,p);setProps(n,p.fm);stamp(n);Object.assign(m,{u:n.updated,mt:f.mtime,h,t:titleOf(n)});changed++;delete HIST[n.id];DET?.delete?.(n.id)};
  for(const f of files){const id=known.get(f.rel);
   if(id){const m=map[id],n=S.notes[id];if(!n||n.lk)continue;
    // hasta la 0.5.10 las propiedades del archivo no se guardaban: se recogen una vez
    if(f.mtime===m.mt){if(!st.fm&&!n.fm){const {fm}=fileToBlocks((await read(f)).txt);if(fm){n.fm=fm;dirty=1}}continue}
    const {txt,h}=await read(f);if(h===m.h){m.mt=f.mtime;dirty=1;continue}
    const p=fileToBlocks(txt);if(p.fm&&!n.fm&&!st.fm)n.fm=p.fm;if(txt===noteToFile(n)||mdSame(n,p)||(n.updated>m.u&&mdLike(n,txt))){m.mt=f.mtime;m.h=h;dirty=1;continue}
    take(n,m,f,p,h);continue}
   const {txt,h}=await read(f);const p=fileToBlocks(txt),pid=okId(p.id);const folder=sub(f.rel);
   if(pid&&S.notes[pid]?.lk)continue;
   if(pid&&S.notes[pid]){const n=S.notes[pid],m=map[pid];if(p.fm&&!n.fm&&!m)n.fm=p.fm;
    if(!m){// known note, folder chosen again: the newer side wins and the other one stays in the note's history
      const mm=map[pid]={rel:f.rel,u:n.updated,mt:f.mtime,t:titleOf(n),f:n.folder||'',h};dirty=1;if(mdSame(n,p)||mdLike(n,txt))continue;
      if(f.mtime>n.updated)take(n,mm,f,p,h);else{const vs=S.versions[pid]||(S.versions[pid]=[]);vs.push({t:f.mtime,s:JSON.stringify(mdBlocks(n,p))});vs.sort((a,b)=>a.t-b.t);mm.u=0;DK.mdAgain=true}continue}
    if(gone.has(pid)){gone.delete(pid);const nm=r=>r.split('/').pop().replace(/\.md$/i,''),old=nm(m.rel),now=nm(f.rel);m.rel=f.rel;m.f=folder;if((n.folder||'')!==folder)n.folder=folder;changed++;if(h!==m.h&&!mdSame(n,p))take(n,m,f,p,h);else{m.mt=f.mtime;m.h=h}
     // renaming the file renames the note too
     if(now!==old&&titleOf(n)===m.t){if(editing&&cur===pid)commitEdit();n.blocks[0].text=now;stamp(n)}continue}}
   const back=pid&&!S.notes[pid]&&S.trash.find(x=>x.note.id===pid);
   if(back){const n=back.note;S.trash=S.trash.filter(x=>x!==back);S.notes[pid]=n;if(!mdSame(n,p)){maybeVersion(n,true);n.blocks=mdBlocks(n,p);setProps(n,p.fm)}n.folder=folder;n.updated=later(n.updated,back.t);map[pid]={rel:f.rel,u:n.updated,mt:f.mtime,t:titleOf(n),f:folder,h};changed++;continue}
   const title=p.title||f.rel.split('/').pop().replace(/\.md$/i,'');const n=mkNote([title],{folder,t:f.mtime||Date.now()});n.blocks=mdBlocks(null,{title,body:p.body});setProps(n,p.fm);if(pid&&!S.notes[pid]&&!S.gone?.[pid]){delete S.notes[n.id];n.id=pid;S.notes[pid]=n}
   map[n.id]={rel:f.rel,u:n.updated,mt:f.mtime,t:titleOf(n),f:folder,h};changed++;
   noteItems(n)} // sus fechas y tareas se buscan ya, nota a nota: todas juntas al final pararían Kerno un momento
  // A missing file means "deleted" only if it is still missing on a second look and it is not half the folder:
  // many programs save by deleting and creating, and cloud folders take a while to fill up.
  if(complete){const now=Date.now(),total=Object.keys(map).length;for(const id of gone)if(!mdMiss.has(id))mdMiss.set(id,now);for(const id of [...mdMiss.keys()])if(!gone.has(id))mdMiss.delete(id);
   if(gone.size&&(!files.length||(gone.size>5&&(gone.size>=total*.2||gone.size>25))))ask=[...gone];
   else{let wait=0;for(const id of gone){if(now-mdMiss.get(id)<4000){wait=1;continue}mdTrash(id);changed++}if(wait)setTimeout(mdPull,4500)}}
  if(complete&&!st.fm){st.fm=1;dirty=1}
  DK.mdGone=ask;
 }catch(e){err=String(e)}finally{DK.mdBusy=false}
 mdFail(err);if(changed||dirty)save();mdTell();
 if(changed){renderSidebar();if(document.body.classList.contains('lp-open'))renderList();if(cur&&S.notes[cur]&&!editing)renderNote()}
 if(!err&&DK.mdAgain){DK.mdAgain=false;save()}
 if(ask&&ask.length>(DK.mdAsked||0)&&$('#mdl').hidden&&$('#onb')?.hidden!==false)mdLost();
 return changed}
function mdTrash(id){const n=S.notes[id];if(!n)return;if(editing&&cur===id)commitEdit();delete S.notes[id];S.trash.unshift({note:n,t:later(n.updated)});delete mdState().map[id];mdMiss.delete(id);if(cur===id){cur=null;openNote(mkNote(['']).id)}}
function mdLost(){const ids=(DK.mdGone||[]).filter(id=>S.notes[id]);if(!ids.length)return;DK.mdAsked=ids.length;const k=ids.length,one=k===1;
 const d=modal(`<h2>${one?TB('Falta un archivo en tu carpeta de notas','A file is missing from your notes folder'):TB(`Faltan ${k} archivos en tu carpeta de notas`,`${k} files are missing from your notes folder`)}</h2><p>${TB('Puede que la carpeta aún se esté sincronizando o que los hayas borrado. Tus notas siguen en Kerno.','The folder may still be syncing, or you may have deleted them. Your notes are still in Kerno.')}</p><div class="act"><button class="btn" id="mdbin">${one?TB('Mover la nota a la papelera','Move the note to the trash'):TB('Mover las notas a la papelera','Move the notes to the trash')}</button><button class="btn pri" id="mdback" autofocus>${one?TB('Volver a crear el archivo','Create the file again'):TB('Volver a crear los archivos','Create the files again')}</button></div>`);d.style.width='min(520px,100%)';
 const end=()=>{DK.mdGone=null;DK.mdAsked=0;closeModal();renderSidebar();if(document.body.classList.contains('lp-open'))renderList();save();if(SETDRAW)SETDRAW('copias')};
 d.querySelector('#mdbin').onclick=()=>{ids.forEach(mdTrash);end();toast(k===1?TB('1 nota en la papelera','1 note in the trash'):k+' '+TB('notas en la papelera','notes in the trash'))};
 d.querySelector('#mdback').onclick=async()=>{for(const id of ids){const m=mdState().map[id];if(m){m.u=0;m.mt=0}mdMiss.delete(id)}end();await mdFlush();toast(TB('Archivos creados de nuevo','Files created again'))}}
addEventListener('focus',()=>{mdPull()});setInterval(()=>{if(document.hasFocus())mdPull()},20000);
async function mdChoose(redraw){if(vaultKey)return toast(tr('Con el cifrado activado, Kerno no guarda las notas como archivos sin cifrar.'));const p=await inv('md_choose').catch(e=>{toast(kerr(e));return null});if(!p)return;S.md={map:{}};mdMiss.clear();DK.mdErr='';DK.mdGone=null;DK.mdAsked=0;await refreshInfo();const k=await mdPull();await mdFlush();save();redraw?.();toast(tr('Carpeta de notas lista')+(k?` · ${k} ${LANG==='en'?'notes imported':k===1?'nota importada':'notas importadas'}`:''))}

/* ---------- local AI ---------- */
const AIN={ligero:'Modelo rápido',avanzado:'Modelo preciso'};const ain=m=>AIN[m.id]?tr(AIN[m.id]):m.name;
const AIM={ligero:'Rápido y ligero. Para ordenadores con 4 GB de RAM o más.',avanzado:'Más preciso, sobre todo con textos largos. Para 8 GB de RAM o más.'};
async function aiStatus(){try{DK.ai=await inv('ai_status')}catch(e){DK.ai=null}return DK.ai}
const aiModel=()=>{const st=DK.ai;if(!st)return null;const inst=st.models.filter(m=>m.installed);if(!inst.length)return null;const pick=inst.find(m=>m.id===S.settings.aiModel)||inst.find(m=>m.recommended)||inst[0];return EXT.aiOff?.(pick.id)?null:pick.id};
const dlTxt=p=>p.checking?tr('Comprobando el archivo…'):p.waiting?tr('Sin conexión. Reintentando…'):`${fmtGB(p.done)} / ${fmtGB(p.total)} · ${Math.min(100,Math.floor(p.done/(p.total||1)*100))} %`;
Object.assign(I18N,{'Comprobando el archivo…':'Checking the file…','Sin conexión. Reintentando…':'No connection. Trying again…','Modelo de voz':'Voice model'});
on('ai-progress',p=>{DK.dl=p;const el=document.querySelector(`[data-dl="${p.id}"]`),pc=p.total?Math.min(100,p.done/p.total*100):0;if(el){el.querySelector('i').style.width=pc.toFixed(1)+'%';const t=el.parentElement.querySelector('.dlt');if(t)t.textContent=dlTxt(p)}
 const end=p.finished||p.cancelled;pill.hidden=!!end;pill.dataset.id=p.id;if(!end)pill.innerHTML=`<span class="dk-spin"></span> ${tr(/^voz/.test(p.id)?'Dictado':'KernoAI')} · ${p.checking||p.waiting?dlTxt(p):Math.floor(pc)+' %'}`;
 if(end){DK.dl=null;aiStatus().then(()=>DK.redrawAI?.())}});
// one download at a time: the next one waits its turn
let dlTurn=Promise.resolve();const getModel=id=>{const go=dlTurn.catch(()=>{}).then(()=>inv('ai_download',{id}));dlTurn=go;return go};
EXT.tab.ia=()=>{const st=DK.ai;if(!st){aiStatus().then(()=>DK.redrawAI?.());return `<h3>${tr('KernoAI')}</h3><p class="small"><span class="dk-spin"></span></p>`}
 const active=aiModel();const cards=st.models.map(m=>{const dl=st.downloading===m.id;const pc=dl&&DK.dl?.total?DK.dl.done/DK.dl.total*100:0;const fits=st.ram_gb>=m.min_ram_gb;
  return `<div class="dk-card${m.recommended?' rec':''}"><h4>${esc(ain(m))}${m.recommended?`<span class="dk-tag">${tr('Recomendado para tu ordenador')}</span>`:''}${active===m.id?`<span class="dk-tag" style="color:var(--pos);background:color-mix(in srgb,var(--pos) 12%,transparent)">${tr('En uso')}</span>`:''}</h4><div class="small">${tr(AIM[m.id])}</div><div class="meta">${fmtGB(m.bytes)} · ${esc(m.name)} · ${LANG==='en'?'Apache 2.0 licence':'Licencia Apache 2.0'}${fits?'':' · '+(LANG==='en'?'may be slow on this computer':'puede ir lento en este ordenador')}</div>
  ${dl?`<div class="dk-bar" data-dl="${m.id}"><i style="width:${pc.toFixed(1)}%"></i></div><div class="dk-row"><span class="meta dlt">${DK.dl&&DK.dl.total?dlTxt(DK.dl):tr('Preparando…')}</span><button class="btn sm" data-act="aicancel">${tr('Cancelar')}</button></div>`
  :m.installed?`<div class="dk-row">${active===m.id?'':`<button class="btn sm" data-act="aiuse" data-id="${m.id}">${tr('Usar')}</button>`}<button class="btn sm" data-act="aidel" data-id="${m.id}">${tr('Eliminar')}</button></div>`
  :`<div class="dk-row"><button class="btn sm${m.recommended?' pri':''}" data-act="aidl" data-id="${m.id}" ${st.downloading?'disabled':''}>${tr('Descargar')} · ${fmtGB(m.bytes)}</button></div>`}</div>`}).join('');
 const eng=st.engine?'':`<p class="small" style="color:var(--dng)">${LANG==='en'?'The KernoAI engine is missing from this installation. Reinstall Kerno.':'Falta el motor de KernoAI en esta instalación. Vuelve a instalar Kerno.'}</p>`;
 return `<p class="small">${LANG==='en'?`This computer: ${st.ram_gb} GB of RAM, ${st.cores} cores${st.gpu?`, graphics card ${esc(st.gpu.name)} (${Math.round(st.gpu.vram_mb/1024)} GB), which KernoAI uses to go much faster`:''}.`:`Este ordenador: ${st.ram_gb} GB de RAM, ${st.cores} núcleos${st.gpu?` y tarjeta gráfica ${esc(st.gpu.name)} (${Math.round(st.gpu.vram_mb/1024)} GB), que KernoAI usa para ir mucho más rápido`:''}.`}</p>${eng}${EXT.aiOffRow?.()||''}<div style="margin-top:14px">${cards}</div><p class="small" style="margin-top:12px">${tr('La descarga es lo único que usa internet. Después, KernoAI funciona sin conexión.')}</p>
 <h3 style="margin-top:22px">${LX('Fotos','Photos')}</h3><label class="sw"><span><b>${LX('Leer el texto de las fotos','Read the text in photos')}</b><small>${LX('Así se encuentran al buscar y KernoAI las tiene en cuenta. Todo pasa en tu dispositivo.','So you can find them when searching, and KernoAI knows what they say. It all happens on your device.')}</small></span><input type="checkbox" data-key="ocr" ${S.settings.ocr===false?'':'checked'}><i></i></label>
 <h3 style="margin-top:22px">${tr('Qué puede hacer')}</h3><ul class="ail">${[['Mejorar, corregir, acortar o alargar un texto','Improve, fix, shorten or lengthen text'],['Cambiar el tono y traducir, también una nota entera','Change the tone and translate, whole notes too'],['Seguir escribiendo y dar ideas','Continue writing and brainstorm'],['Resumir y explicar','Summarise and explain'],['Sacar tareas y crear tarjetas de repaso','Extract tasks and create flashcards'],['Convertir datos en tablas y gráficos','Turn data into tables and charts'],['Responder preguntas sobre tus notas y sumar lo que hay en tus tablas','Answer questions about your notes and add up your tables'],['Decirte qué tienes hoy y cómo se hace algo en Kerno, al momento','Tell you what is on today and how to do something in Kerno, at once']].map(([a,b])=>`<li>${LANG==='en'?b:a}</li>`).join('')}</ul><p class="small">${LANG==='en'?'Press '+MOD+'J, select text and use “Ask KernoAI”, or press space on an empty line. It picks the right assistant for each request.':'Pulsa '+MOD+'J, selecciona un texto y usa «Preguntar a KernoAI», o pulsa espacio en una línea vacía. Elige sola el asistente adecuado para cada petición.'}</p>`};
EXT.act.aidl=async(a,redraw)=>{const id=a.dataset.id;DK.dl={id,done:0,total:0};await aiStatus();DK.ai.downloading=id;redraw();try{await getModel(id);S.settings.aiModel=id;save();toast(LANG==='en'?'KernoAI is ready':'KernoAI ya funciona')}catch(e){if(String(e)!=='cancelled')toast(kerr(e))}DK.dl=null;pill.hidden=true;await aiStatus();redraw()};
EXT.act.aicancel=a=>{a.disabled=true;a.textContent=LANG==='en'?'Cancelling…':'Cancelando…';inv('ai_cancel')};
EXT.act.aiuse=async(a,redraw)=>{S.settings.aiModel=a.dataset.id;save();EXT.aiClear?.();await inv('ai_unload');redraw()};
EXT.act.aidel=async(a)=>{const id=a.dataset.id;const m=DK.ai.models.find(x=>x.id===id);const ok=await ask((LANG==='en'?'Delete ':'Eliminar ')+ain(m),LANG==='en'?'It frees '+fmtGB(m.bytes)+'. You can download it again later.':'Libera '+fmtGB(m.bytes)+'. Puedes volver a descargarlo cuando quieras.',tr('Eliminar'));if(!ok)return setTimeout(()=>settingsDialog('ia'),180);await inv('ai_delete',{id}).catch(e=>toast(kerr(e)));await aiStatus();setTimeout(()=>settingsDialog('ia'),180)};

/* model chosen in the installer: select it, and finish its download if needed */
const pill=document.createElement('button');pill.id='dkpill';pill.hidden=true;pill.addEventListener('click',()=>settingsDialog(/^voz/.test(pill.dataset.id||'')?'dictado':'ia'));document.body.append(pill);
(async()=>{let id;try{id=await inv('ai_pending')}catch(e){return}if(!id)return;await new Promise(r=>{const t=setInterval(()=>{if(S){clearInterval(t);r()}},100)});const st=await aiStatus();const m=st?.models.find(x=>x.id===id);if(!m)return;
 if(m.installed){S.settings.aiModel=id;save();inv('ai_pending_clear');return}
 if(st.downloading)return;pill.hidden=false;pill.innerHTML=`<span class="dk-spin"></span> ${tr('KernoAI')}`;
 try{await getModel(id);S.settings.aiModel=id;save();inv('ai_pending_clear');toast(LANG==='en'?'KernoAI is ready':'KernoAI ya funciona')}catch(e){if(String(e)!=='cancelled')toast(kerr(e))}finally{pill.hidden=true;await aiStatus();DK.redrawAI?.()}})();
let reqN=0;const reqs={};
on('ai-token',p=>{const r=reqs[p.req];if(r)r(p.t)});
async function aiRun(messages,{onToken,max=900,temp=0.3,json=false,schema=null,think=false}={}){await aiStatus();const model=aiModel();if(!model){needAI();throw new Error('no-model')}EXT.aiAsk?.();const req='r'+(++reqN);if(onToken)reqs[req]=onToken;DK.curReq=req;try{const r=await inv('ai_chat',{model,req,messages,maxTokens:max,temperature:temp,json,schema,think});EXT.aiEnd?.(req,model);return r}catch(e){EXT.aiEnd?.(req,model,e);throw e}finally{delete reqs[req];if(DK.curReq===req)DK.curReq=null}}
function needAI(){if(EXT.aiOffSay?.())return;const d=modal(`<h2>${tr('Activa KernoAI')}</h2><p>${tr('Para usar KernoAI, descarga primero un modelo. Solo hace falta una vez.')}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="go">${tr('Ir a KernoAI')}</button></div>`);d.querySelector('#go').onclick=()=>{closeModal();setTimeout(()=>settingsDialog('ia'),180)}}
const langName=()=>LANG==='en'?'English':'español';
function noteText(n,limit=14000){if(DROID)limit=Math.min(limit,roomy());const lines=[];n.blocks.forEach((b,i)=>{if(i===0)return;const o=blkText(b),t=o?`[${LX('Foto con este texto','Photo with this text')}: ${o.replace(/\n/g,' / ').slice(0,900)}]`:stripMd(b.text).replace(/[\u0001\u0002]/g,'');if(t.trim())lines.push('  '.repeat(b.indent||0)+t)});let s=lines.join('\n');if(s.length>limit)s=s.slice(0,limit);return s}
function parseJSON(s){const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(s.slice(a,b+1))}catch(e){return null}}
const SYS=(t)=>{const d=t&&window.__detLang?window.__detLang(t):null;const nm=d?(({es:'español',en:'English',fr:'français',de:'Deutsch',it:'italiano',pt:'português'})[d]||window.__lname(d)||langName()):langName();return `Eres el asistente de Kerno, una app de notas. Respondes siempre en ${nm} (el idioma de la nota), de forma clara y breve, sin inventar datos que no estén en el texto.`};
function streamDialog(title,wait){const d=modal(`<h2>${title}</h2><div class="dk-out" id="dko" data-wait="${tr(wait)}"></div><div id="dkx"></div><div class="act" id="dka"><button class="btn" id="dkstop">${tr('Detener')}</button></div>`);d.classList.add('wide');d.halt=false;const out=d.querySelector('#dko'),end=()=>{clearInterval(iv);d.halt=true;if(DK.curReq)inv('ai_stop',{req:DK.curReq})},iv=setInterval(()=>{if($('#mdl').hidden||!d.contains(out)||!d.isConnected){if(!d.isConnected||$('#mdl').hidden)end();else clearInterval(iv)}},250);d.querySelector('#dkstop').onclick=()=>{end();closeModal()};return d}

async function aiCards(n0){if(editing)commitEdit();const n=n0?.blocks?n0:S.notes[cur];const text=n&&noteText(n,12000);if(!text||text.length<40)return toast(tr('La nota está casi vacía'));await aiStatus();if(!aiModel())return needAI();
 const d=streamDialog(tr('Crear tarjetas con KernoAI'),DK.ai.running?'Pensando…':'Arrancando KernoAI…');const out=d.querySelector('#dko');let k=0;
 try{const r=await aiRun([{role:'system',content:SYS(typeof text==='string'?text:'')+' Devuelves solo JSON válido.'},{role:'user',content:`Crea entre 4 y 12 tarjetas de estudio a partir de esta nota. Cada pregunta debe entenderse sin ver la nota y tener una respuesta corta y concreta (máximo 20 palabras), sacada del texto. Evita preguntas de sí o no.\nResponde con este JSON: {"cards":[{"q":"pregunta","a":"respuesta"}]}\n\nNOTA: ${titleOf(n)}\n${text}`}],{max:1400,temp:0.2,json:true,onToken:()=>{k++;if(k%6===0)out.textContent='· '.repeat(Math.min(30,k/6))}});
  const have=new Set(cardsOf(n).map(c=>c.q.toLowerCase()));const cards=((parseJSON(r)||{}).cards||[]).map(c=>({q:String(c.q||'').replace(/::/g,':').trim(),a:String(c.a||'').replace(/::/g,':').trim()})).filter(c=>c.q&&c.a&&c.q.length<240&&c.a.length<400&&!have.has(c.q.toLowerCase()));
  if(!cards.length){out.textContent=tr('No se encontraron tarjetas en esta nota');d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`;return}
  d.querySelector('h2').insertAdjacentHTML('afterend',`<p>${tr('Elige las que quieras añadir. Puedes editarlas después.')}</p>`);out.remove();
  d.querySelector('#dkx').innerHTML=`<div class="dk-cards">${cards.map((c,i)=>`<label><input type="checkbox" checked data-i="${i}"><div><b>${esc(c.q)}</b><span>${esc(c.a)}</span></div></label>`).join('')}</div>`;
  const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkadd">${tr('Añadir a la nota')}</button>`;
  a.querySelector('#dkadd').onclick=()=>{const pick=[...d.querySelectorAll('.dk-cards input:checked')].map(x=>cards[+x.dataset.i]);if(!pick.length)return closeModal();const last=n.blocks.at(-1);if(last&&!last.text.trim()&&n.blocks.length>1)n.blocks.pop();n.blocks.push({id:uid(),text:'## '+tr('Tarjetas'),indent:0},...pick.map(c=>({id:uid(),text:`${c.q} :: ${c.a}`,indent:0})),{id:uid(),text:'',indent:0});touch();renderNote();renderSidebar();closeModal();toast(pick.length+' '+tr('tarjetas añadidas'),{label:LANG==='en'?'Review':'Repasar',fn:()=>setMode('review')})}}
 catch(e){if(e.message!=='no-model'){out.textContent='';d.querySelector('#dkx').innerHTML=`<p class="small" style="color:var(--dng)">${esc(kerr(e))}</p>`;d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`}}}

async function aiOrganize(){if(editing)commitEdit();const n=S.notes[cur];const text=n&&noteText(n,10000);if(!text||text.length<20)return toast(tr('La nota está casi vacía'));await aiStatus();if(!aiModel())return needAI();
 const d=streamDialog(tr('Ordenar con KernoAI'),DK.ai.running?'Pensando…':'Arrancando KernoAI…');const out=d.querySelector('#dko');const today=new Date();const iso=x=>x.toISOString().slice(0,10);
 try{const r=await aiRun([{role:'system',content:SYS(typeof text==='string'?text:'')+' Devuelves solo JSON válido.'},{role:'user',content:`Hoy es ${today.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (${iso(today)}).\nBusca en la nota las cosas que hay que hacer y las citas o eventos con fecha, aunque estén escritos de forma informal. No incluyas lo que ya está marcado como tarea ([ ] o [x]). Para cada una da un texto corto que empiece por un verbo, la fecha en formato AAAA-MM-DD si se deduce (si no, null) y la hora HH:MM si aparece (si no, null).\nResponde con este JSON: {"items":[{"text":"...","date":"AAAA-MM-DD o null","time":"HH:MM o null"}]}\n\nNOTA:\n${text}`}],{max:900,temp:0.1,json:true,onToken:()=>{}});
  const existing=new Set(n.blocks.map(b=>stripMd(b.text).toLowerCase()));const items=((parseJSON(r)||{}).items||[]).map(x=>{let t=String(x.text||'').trim();const dt=/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')?x.date:null;const tm=/^\d{1,2}:\d{2}$/.test(x.time||'')?x.time:null;if(dt){const [y,m,dd]=dt.split('-');t+=` ${+dd}/${+m}${+y!==today.getFullYear()?'/'+y:''}`}if(tm)t+=' '+tm;return t}).filter(t=>t&&t.length<200&&!existing.has(t.toLowerCase()));
  if(!items.length){out.textContent=tr('No encontré tareas ni fechas nuevas');d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`;return}
  d.querySelector('h2').textContent=tr('Tareas y fechas encontradas');out.remove();d.querySelector('#dkx').innerHTML=`<div class="dk-cards">${items.map((t,i)=>`<label><input type="checkbox" checked data-i="${i}"><div><b>${esc(t)}</b></div></label>`).join('')}</div>`;
  const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkadd">${tr('Añadir a la nota')}</button>`;
  a.querySelector('#dkadd').onclick=()=>{const pick=[...d.querySelectorAll('.dk-cards input:checked')].map(x=>items[+x.dataset.i]);if(!pick.length)return closeModal();const last=n.blocks.at(-1);if(last&&!last.text.trim()&&n.blocks.length>1)n.blocks.pop();n.blocks.push({id:uid(),text:'## '+tr('Pendientes'),indent:0},...pick.map(t=>({id:uid(),text:'- [ ] '+t,indent:0})),{id:uid(),text:'',indent:0});DET?.delete?.(n.id);touch();renderNote();renderSidebar();closeModal();toast(pick.length+' '+tr('tareas añadidas'),{label:LANG==='en'?'Open Home':'Abrir Inicio',fn:()=>openView('today')})}}
 catch(e){if(e.message!=='no-model'){out.textContent='';d.querySelector('#dkx').innerHTML=`<p class="small" style="color:var(--dng)">${esc(kerr(e))}</p>`;d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`}}}

/* PDF -> note + cards */
function pdfParagraphs(raw){const t=raw.replace(/\r/g,'').replace(/\u00ad/g,'').replace(/([a-záéíóúñ])-\n([a-záéíóúñ])/gi,'$1$2').replace(/[ \t\f\v]+/g,' ');
 const out=[];for(const para of t.split(/\n\s*\n+/)){const p=para.split('\n').map(l=>l.trim()).filter(Boolean).join(' ').trim();if(p.length>1)out.push(p)}
 // very long paragraphs are split at sentence ends, so the note stays readable
 return out.flatMap(p=>p.length<=900?[p]:(p.match(/[^.!?]{1,800}[.!?]+(\s|$)|[^.!?]{1,800}$/g)||[p]).map(x=>x.trim()).filter(Boolean))}
async function pdfToCards(pre){if(editing)commitEdit();let r=pre&&pre.text?pre:null;try{if(!r)r=await(EXT.pickPdf?.()??inv('pdf_pick_text'))}catch(e){return toast(kerr(e))}if(!r)return;
 const paras=pdfParagraphs(r.text||'');const chars=paras.join(' ').length;if(chars<60)return toast(LANG==='en'?'This PDF has no text (is it a scan?)':'Este PDF no tiene texto (¿es un escaneo?)');
 const folder=S.notes[cur]?.folder||'';const n=mkNote([r.name,`#pdf · ${LANG==='en'?'Imported on':'Importado el'} ${new Date().toLocaleDateString(LOC())}`],{folder});
 const tog={id:uid(),text:LANG==='en'?'Text from the PDF':'Texto del PDF',indent:0,toggle:true,collapsed:true};n.blocks.push(tog,...paras.map(p=>({id:uid(),text:p,indent:1})));n.blocks.push({id:uid(),text:'',indent:0});touch();openNote(n.id);renderSidebar();
 await aiStatus();if(!aiModel()){toast(LANG==='en'?'PDF imported. Turn on KernoAI to create the cards.':'PDF importado. Activa KernoAI para crear las tarjetas.',{label:tr('Ir a KernoAI'),fn:()=>settingsDialog('ia')});return}
 const full=paras.join('\n');const size=5200,chunks=[];for(let i=0;i<full.length&&chunks.length<10;i+=size){let end=Math.min(full.length,i+size);const nl=full.lastIndexOf('\n',end);if(nl>i+size*.6&&end<full.length)end=nl;chunks.push(full.slice(i,end));i=end-size}
 const d=streamDialog(LANG==='en'?'From PDF to cards':'De PDF a tarjetas',DK.ai.running?'Pensando…':'Arrancando KernoAI…');const out=d.querySelector('#dko');
 const cards=[];const have=new Set();
 for(let k=0;k<chunks.length&&!d.halt;k++){out.textContent=(LANG==='en'?`Reading the PDF… part ${k+1} of ${chunks.length}`:`Leyendo el PDF… parte ${k+1} de ${chunks.length}`)+(cards.length?` · ${cards.length} ${tr('tarjetas')}`:'');
  try{const res=await aiRun([{role:'system',content:SYS(typeof text==='string'?text:'')+' Devuelves solo JSON válido.'},{role:'user',content:`Este es un fragmento de unos apuntes en PDF titulados «${r.name}». Crea entre 3 y 8 tarjetas de estudio con lo más importante. Cada pregunta debe entenderse sola y tener una respuesta corta y concreta (máximo 20 palabras), sacada del texto. Evita preguntas de sí o no y no repitas ideas.\nResponde con este JSON: {"cards":[{"q":"pregunta","a":"respuesta"}]}\n\nFRAGMENTO:\n${chunks[k]}`}],{max:1100,temp:0.2,json:true});
   for(const c of ((parseJSON(res)||{}).cards||[])){const q=String(c.q||'').replace(/::/g,':').trim(),a=String(c.a||'').replace(/::/g,':').trim();const key=norm(q);if(q&&a&&q.length<240&&a.length<400&&!have.has(key)){have.add(key);cards.push({q,a})}}}
  catch(e){if(e.message==='no-model')return;out.textContent=kerr(e);break}}
 if(d.halt||!d.isConnected)return;if(!cards.length){out.textContent=tr('No se encontraron tarjetas en esta nota');d.querySelector('#dka').innerHTML=`<button class="btn pri" data-close>${tr('Cerrar')}</button>`;return}
 d.querySelector('h2').insertAdjacentHTML('afterend',`<p>${tr('Elige las que quieras añadir. Puedes editarlas después.')}</p>`);out.remove();
 d.querySelector('#dkx').innerHTML=`<label class="dk-all"><input type="checkbox" checked id="dkall"> ${LANG==='en'?'Select all':'Seleccionar todas'} (${cards.length})</label><div class="dk-cards">${cards.map((c,i)=>`<label><input type="checkbox" checked data-i="${i}"><div><b>${esc(c.q)}</b><span>${esc(c.a)}</span></div></label>`).join('')}</div>`;
 d.querySelector('#dkall').addEventListener('change',e=>d.querySelectorAll('.dk-cards input').forEach(x=>x.checked=e.target.checked));
 const a=d.querySelector('#dka');a.innerHTML=`<button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="dkadd">${tr('Añadir a la nota')}</button>`;
 a.querySelector('#dkadd').onclick=()=>{const pick=[...d.querySelectorAll('.dk-cards input:checked')].map(x=>cards[+x.dataset.i]);if(!pick.length)return closeModal();const ti=n.blocks.indexOf(tog);n.blocks.splice(ti,0,{id:uid(),text:'## '+tr('Tarjetas'),indent:0},...pick.map(c=>({id:uid(),text:`${c.q} :: ${c.a}`,indent:0})));touch();if(cur===n.id)renderNote();renderSidebar();closeModal();toast(pick.length+' '+tr('tarjetas añadidas'),{label:LANG==='en'?'Review':'Repasar',fn:()=>setMode('review')})}}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const STOP=new Set('el la los las un una unos unas de del al a en y o que es son por para con sin se su sus lo como mas pero ya me mi mis tu te le les the a an of to in on and or is are was for with what how why when where who que cual cuales cuando donde quien como porque hay tengo tiene'.split(' '));
function retrieve(q,k=6,extra=[],only=null){const toks=x=>norm(x).split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>2&&!STOP.has(t));
 // the words of the question count double; related words found by the AI count once. Words match by their stem, so "coche" finds "coches".
 const stem=t=>t.length>5?t.slice(0,t.length-2):t;const W=new Map();for(const t of toks(q))W.set(stem(t),2);for(const e of extra)for(const t of toks(e))if(!W.has(stem(t)))W.set(stem(t),1);if(!W.size)return [];
 const ns=only||allNotes().filter(n=>!n.lk);const N=ns.length;const docs=ns.map(n=>({n,t:' '+norm(titleOf(n)+'\n'+noteText(n,30000)).replace(/[^\p{L}\p{N}]+/gu,' ')+' ',h:norm(titleOf(n))}));const df={};for(const t of W.keys())df[t]=docs.filter(d=>d.t.includes(' '+t)).length;
 return docs.map(d=>{let s=0,hit=0;for(const [t,w] of W){if(!df[t])continue;const c=d.t.split(' '+t).length-1;if(c){hit++;s+=w*Math.log(1+N/df[t])*(1+Math.log(c))*(d.h.includes(t)?2:1)}}return {n:d.n,s:s*(1+.25*hit)}}).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,k).map(x=>x.n)}
// with a graphics card the model reads long notes at once; on the processor, a long wait
const roomy=()=>DK.ai?.gpu?12000:DROID?3000:6000;
const noteCtx=()=>{const n=S.notes[cur];return n&&{type:'note',bid:n.blocks.at(-1).id,text:noteText(n,30000),note:noteText(n,roomy())}};
function openAI(opts){if(editing)commitEdit();if(VW.open)closeView(true);if(mode!=='write')setMode('write');const c=noteCtx();if(c)window.kaiOpen(c,opts)}
const aiAsk=q=>openAI({tab:'ask',q:q||''});
EXT.askNotes=q=>openAI({tab:'ask',q,run:true});
CMDS.push(
 {id:'chat',g:'IA',ai:'ask',note:1,label:'Chat de KernoAI',d:'Pregunta a tus notas y carpetas, o cámbialas',kw:'ia ai chat preguntar conversacion hablar ask conversation',gl:'✦',run:()=>setTimeout(()=>EXT.chat(),30)},
 {id:'aiask2',g:'IA',ai:'agent',label:'Pedir a KernoAI',d:'Escribe, resume, traduce o mejora con KernoAI',kw:'ia ai escribir pedir asistente agente redactar mejorar traducir resumir',gl:'✦',run:c=>{setTimeout(()=>c&&c.b?window.kaiOpen({type:'empty',bid:c.b.id,text:'',note:noteText(S.notes[cur],roomy())}):openAI(),30)}},
 {id:'aiwrite',g:'IA',ai:'write',label:'Continuar escribiendo',d:'KernoAI sigue desde donde lo has dejado',kw:'ia ai continuar seguir escribir redactar continue write',gl:'✦',run:c=>openAI({action:'continue'})},
 {id:'aisum',g:'IA',ai:'sum',note:1,label:'Resumir la nota',d:'Un resumen destacado arriba de la nota',kw:'ia ai resumen summary sintetizar ejecutivo',gl:'✦',run:()=>openAI({action:'execsum'})},
 {id:'aiorg',g:'IA',ai:'struct',note:1,label:'Ordenar con KernoAI',d:'Encuentra tareas y fechas escritas a tu manera',kw:'ia ai tareas fechas organizar ordenar agenda estructura',gl:'✦',run:()=>aiOrganize()},
 {id:'aiask',g:'IA',ai:'ask',note:1,label:'Preguntar a tus notas',d:'Respuestas sacadas de lo que has escrito',kw:'ia ai pregunta buscar chat ask',gl:'✦',run:()=>aiAsk()},
 {id:'aicards',g:'IA',note:1,label:'Crear tarjetas con KernoAI',d:'Preguntas y respuestas de esta nota',kw:'ia ai inteligencia artificial flashcards tarjetas generar',gl:'✦',run:()=>aiCards()},
 {id:'aipdf',g:'IA',note:1,label:'De PDF a tarjetas',d:'Importa unos apuntes en PDF y crea sus tarjetas',kw:'ia ai pdf apuntes importar tarjetas flashcards documento',gl:'✦',run:()=>pdfToCards(null)});
Object.assign(I18N,{'Continuar escribiendo':'Continue writing','KernoAI sigue desde donde lo has dejado':'KernoAI goes on from where you stopped','Un resumen destacado arriba de la nota':'A highlighted summary at the top of the note','Preguntar':'Ask','Preguntas y respuestas de esta nota':'Questions and answers from this note','Las ideas principales en viñetas':'The main ideas as bullet points','Respuestas sacadas de lo que has escrito':'Answers drawn from what you wrote','Encuentra tareas y fechas escritas a tu manera':'Finds tasks and dates written your way','Preparando…':'Preparing…','De PDF a tarjetas':'From PDF to cards','Importa unos apuntes en PDF y crea sus tarjetas':'Import class notes in PDF and create their cards'});
function aiMenu(){if(document.getElementById('kai'))return document.getElementById('kai').querySelector('#kaiq')?.focus();openAI()}
function addAIButton(){const s=document.getElementById('srchBtn');if(!s||document.getElementById('aiBtn'))return;const b=document.createElement('button');b.id='aiBtn';b.className=s.className;const t=LANG==='en'?'KernoAI':'KernoAI';b.setAttribute('aria-label',t);b.title=`${t} (${MOD}J)`;b.innerHTML=sv(AIC.agent,19);b.addEventListener('click',()=>aiMenu(b));s.after(b);}
const aiBtnT=setInterval(()=>{if(document.getElementById('srchBtn')){addAIButton();clearInterval(aiBtnT)}},200);

/* ---------- sync ---------- */
async function syncStatus(){try{DK.sync=await inv('sync_status')}catch(e){DK.sync=null}return DK.sync}
syncStatus();
/* Linaje de una nota (n.hx): la huella de cada texto suyo que ha pasado por otro ordenador. Si el texto de aquí está
   en el linaje de lo que llega, quien lo escribió ya lo había visto. Si no, la nota ha cambiado en los dos a la vez y
   se guardan las dos versiones. */
const PR=new WeakMap();
function printOf(n){if(n.lk)return '*'+(n.lk.r||'');const c=PR.get(n);if(c&&c[0]===n.updated&&c[1]===n.blocks.length)return c[2];const h=h53(n.blocks.map(b=>(b.indent||0)+(b.toggle?'>':' ')+b.text).join('\n'));PR.set(n,[n.updated,n.blocks.length,h]);return h}
function mark(n){const h=printOf(n),L=n.hx||(n.hx=[]);if(L.at(-1)?.[0]===h)return;L.push([h,n.updated]);DK.marked=true;
 // con más de 40 se quita la que menos duró: es la que menos puede tener otro ordenador
 if(L.length>40){let k=1;for(let i=1;i<L.length-1;i++)if(L[i+1][1]-L[i][1]<L[k+1][1]-L[k][1])k=i;L.splice(k,1)}}
const saw=(n,h)=>!!n?.hx?.some(x=>x[0]===h);
EXT.onGone=x=>{(S.goneH||(S.goneH={}))[x.note.id]=printOf(x.note)};
function twin(o){const c=dupNote(o);c.blocks[0].text=`${titleOf(o)} (${TB('de','from')} ${DK.sync?.name||TB('este ordenador','this computer')})`;return c}
/* lo que se envía de una nota protegida: cifrada, y con las huellas de antes de protegerla, para que el otro dispositivo sepa que es la suya */
const lkSend=n=>n.lk?{...lkClean(lkPub(n)),hx:[...(LK.hx.get(n.id)||[]),...(n.hx||[])]}:n;
function manifest(){const notes={},trash={},srs={};for(const n of Object.values(S.notes))if(!pristine(n)&&(n.hx||!isEmpty(n)))notes[n.id]=n.updated||0;for(const x of S.trash)trash[x.note.id]=x.t;for(const [id,s] of Object.entries(S.srs))srs[id]=s.last||s.due||0;return {notes,trash,gone:S.gone||{},srs,assets:Object.keys(S.assets),folders:S.folders,fic:S.fic||{}}}
function evTime(m,id){return Math.max(m.notes[id]??-1,m.trash[id]??-1,m.gone?.[id]??-1)}
function recordOf(id){const n=S.notes[id];if(n&&!pristine(n)){mark(n);return {k:'note',note:lkSend(n)}}const t=S.trash.find(x=>x.note.id===id);if(t){mark(t.note);return {k:'trash',note:lkSend(t.note),t:t.t}}if(S.gone?.[id])return {k:'gone',id,t:S.gone[id],h:S.goneH?.[id]};return null}
function deltaFor(rm){const mine=manifest();const ids=new Set([...Object.keys(mine.notes),...Object.keys(mine.trash),...Object.keys(mine.gone),...Object.keys(rm.notes||{}),...Object.keys(rm.trash||{}),...Object.keys(rm.gone||{})]);const R={notes:rm.notes||{},trash:rm.trash||{},gone:rm.gone||{}};const send=[],want=[];
 for(const id of ids){const a=evTime(mine,id),b=evTime(R,id);if(a>b){const r=recordOf(id);if(r)send.push(r)}else if(b>a)want.push(id);else if(S.notes[id])mark(S.notes[id])}
 const srs={},wantSrs=[];const rs=rm.srs||{};for(const [id,t] of Object.entries(mine.srs))if(!(id in rs)||t>rs[id])srs[id]=S.srs[id];for(const [id,t] of Object.entries(rs))if(!(id in mine.srs)||t>mine.srs[id])wantSrs.push(id);
 const have=new Set(rm.assets||[]),assets={};for(const r of send){if(!r.note)continue;for(const id of lkIds(r.note))if(!have.has(id)&&S.assets[id])assets[id]=lkAsset(S.assets[id])}
 return {send,want,srs,wantSrs,assets,folders:S.folders,fic:S.fic||{},have:Object.keys(S.assets)}}
function packWanted(ids,srsIds,theirAssets){const send=ids.map(recordOf).filter(Boolean);const srs={};for(const id of srsIds||[])if(S.srs[id])srs[id]=S.srs[id];const have=new Set(theirAssets||[]),assets={};for(const r of send){if(!r.note)continue;for(const id of lkIds(r.note))if(!have.has(id)&&S.assets[id])assets[id]=lkAsset(S.assets[id])}return {send,srs,assets,folders:S.folders,fic:S.fic||{}}}
function applyRemote(p){let k=0,curHit=false;const two=[];if(!p)return 0;if(editing&&p.send?.some(r=>(r.note?.id||r.id)===cur))commitEdit();const mine=manifest();
 for(const r of p.send||[]){const id=r.note?.id||r.id;if(!id||typeof id!=='string')continue;const their=r.k==='note'?r.note.updated:r.t;if(evTime(mine,id)>=their)continue;
  const o=S.notes[id],h=o&&!isEmpty(o)&&!pristine(o)?printOf(o):null; // h: la huella de lo que hay aquí
  if(r.k==='note'){if(!r.note||!Array.isArray(r.note.blocks))continue;
   if(h&&printOf(r.note)!==h&&!saw(r.note,h)){if(o.hx&&r.note.hx)two.push(twin(o));else if(!r.note.lk)maybeVersion(o,true)}
   if(r.note.lk){if(!o?.lk)delete S.versions[id];if(r.note.hx)r.note.hx=r.note.hx.filter(x=>String(x[0])[0]==='*')}lkForget(id);
   S.trash=S.trash.filter(x=>x.note.id!==id);if(S.gone)delete S.gone[id];S.notes[id]=r.note;if(r.note.folder&&!S.folders.includes(r.note.folder))S.folders.push(r.note.folder)}
  // allí se borró sin haber visto lo que se escribió aquí: la nota se queda
  else if(r.k==='trash'){if(h&&o.hx&&r.note?.hx&&!saw(r.note,h)){o.updated=later(r.t);k++;continue}
   delete S.notes[id];S.trash=S.trash.filter(x=>x.note.id!==id);S.trash.unshift({note:h&&printOf(r.note)!==h?o:r.note,t:r.t});S.trash.sort((a,b)=>b.t-a.t)}
  else if(r.k==='gone'){delete S.notes[id];S.trash=S.trash.filter(x=>x.note.id!==id);
   if(h&&h!==r.h)S.trash.unshift({note:o,t:later(r.t)});else{(S.gone||(S.gone={}))[id]=r.t;if(r.h)(S.goneH||(S.goneH={}))[id]=r.h}}
  DET?.delete?.(id);if(id===cur)curHit=true;k++}
 for(const [id,s] of Object.entries(p.srs||{})){const a=S.srs[id];if(!a||(s.last||0)>(a.last||0))S.srs[id]=s}
 if(p.assets&&Object.keys(p.assets).length){for(const [id,a] of Object.entries(p.assets))if(!S.assets[id])S.assets[id]=a;assetsDirty=true}
 for(const f of p.folders||[])if(typeof f==='string'&&!S.folders.includes(f))S.folders.push(f);
 if(two.length)DK.two=two;
 const fi=mergeFic(p.fic);if(fi&&!k){save();renderSidebar()}
 if(k){save();k>200?findItems(renderSidebar):renderSidebar();if(document.body.classList.contains('lp-open'))renderList();if(curHit){if(S.notes[cur]){if(!editing)renderNote()}else{cur=null;openNote(mkNote(['']).id)}}if(VW?.open)renderView()}return k}
on('sync-request',async r=>{let data;try{if(S)await lkSeal();if(!S)data={locked:true};else if(r.op==='manifest'){data=deltaFor(r.data||{});keepMarks()}else if(r.op==='push'){const k=applyRemote(r.data);syncTell(r.name,k);data={ok:true,k}}else data={error:'op'}}catch(e){data={error:String(e)}}inv('sync_reply',{rid:r.rid,data})});
const keepMarks=()=>{if(DK.marked){DK.marked=false;save()}};
function syncTell(name,k,loud){const t=DK.two;DK.two=null;
 if(t?.length)toast(t.length===1?TB('Una nota cambió en los dos ordenadores a la vez. Se guardan las dos versiones.','A note changed on both computers at once. Both versions are kept.'):t.length+' '+TB('notas cambiaron en los dos ordenadores a la vez. Se guardan las dos versiones.','notes changed on both computers at once. Both versions are kept.'),{label:TB('Ver','View'),fn:()=>openNote(t[0].id)});
 else if(k||loud)toast(`${tr('Sincronizado con')} ${name||''}`.trim())}
async function syncWith(id,loud){if(!S||DK.busy[id])return;DK.busy[id]=true;try{await lkSeal();if(!S)return;const M=manifest(),reply=await inv('sync_call',{peer:id,op:'manifest',data:M});if(reply?.locked){if(loud)toast(LANG==='en'?'The other device is locked':'El otro dispositivo está bloqueado');return}if(reply?.error)throw new Error(reply.error);
  await lkSeal();if(!S)return;const got=applyRemote(reply);const push=packWanted(reply.want||[],reply.wantSrs||[],reply.have||[]);
  if(push.send.length||Object.keys(push.srs).length)await inv('sync_call',{peer:id,op:'push',data:push});
  // lo que no ha cambiado desde que se preguntó está igual en los dos
  if(S)for(const k in M.notes){const n=S.notes[k];if(n&&n.updated===M.notes[k])mark(n)}keepMarks();
  await inv('sync_mark',{id,t:Date.now()});const p=(DK.sync?.peers||[]).find(x=>x.id===id);syncTell(p?.name,got,loud)}
 catch(e){if(loud)toast(String(e.message||e))}finally{DK.busy[id]=false;await syncStatus();DK.redrawSync?.()}}
async function syncAll(loud){const st=await syncStatus();if(!st?.enabled)return;for(const p of st.peers)if(p.online||loud)await syncWith(p.id,loud)}
let syncT=null;function syncSoon(){if(!DK.sync?.enabled||!DK.sync.peers.length)return;clearTimeout(syncT);syncT=setTimeout(()=>syncAll(false),6000)}
on('sync-online',p=>{setTimeout(()=>syncWith(p.id,false),800)});
on('sync-paired',async p=>{await syncStatus();DK.pairDone?.(p);setTimeout(()=>syncWith(p.id,true),600)});
setInterval(()=>syncAll(false),60000);
const ago=t=>{if(!t)return tr('Nunca');const s=(Date.now()-t)/1000;if(s<60)return LANG==='en'?'just now':'ahora mismo';if(s<3600)return (LANG==='en'?'':'hace ')+Math.floor(s/60)+' min'+(LANG==='en'?' ago':'');return fmtDate(t)};
EXT.tab.dispositivos=({row})=>{const st=DK.sync;if(!st){syncStatus().then(()=>DK.redrawSync?.());return `<h3>${tr('Dispositivos')}</h3><p class="small"><span class="dk-spin"></span></p>`}
 const peers=st.peers.length?st.peers.map(p=>`<div class="dk-peer"><span class="dk-dot${p.online?' on':''}" title="${tr(p.online?'Conectado':'Sin conexión')}"></span><b>${esc(p.name)}</b><small>${ago(p.last)}</small><button class="btn sm" data-act="synnow" data-id="${p.id}" ${st.enabled?'':'disabled'}>${DK.busy[p.id]?'<span class="dk-spin"></span>':tr('Sincronizar ahora')}</button><button class="lnk2" data-act="synforget" data-id="${p.id}">${tr('Olvidar')}</button></div>`).join(''):'';
 return `${row(tr('Este dispositivo'),`<input class="inp sm" id="dkname" value="${esc(st.name)}" maxlength="40" style="max-width:220px" aria-label="${tr('Este dispositivo')}">`)}
 <label class="sw"><span><b>${tr('Sincronizar en esta red')}</b><small>${st.enabled?(LANG==='en'?'Visible to your linked devices on this network.':'Visible para tus dispositivos vinculados en esta red.'):(LANG==='en'?'Off: Kerno is not listening on the network.':'Desactivado: Kerno no escucha en la red.')}</small></span><input type="checkbox" id="dksync" ${st.enabled?'checked':''}><i></i></label>
 <h3>${tr('Vincular otro dispositivo')}</h3>${row(tr('Los dos en la misma wifi'),`<span class="act"><button class="btn sm pri" data-act="synshow">${tr('Mostrar mi código')}</button><button class="btn sm" data-act="synjoin">${tr('Tengo un código')}</button></span>`,tr('Muestra el código en uno y escríbelo en el otro.'))}
 ${st.peers.length?`<h3>${LANG==='en'?'Linked devices':'Dispositivos vinculados'}</h3><div class="sgrp">${peers}</div>`:''}`};
EXT.after=(t,el,redraw)=>{if(t==='dispositivos'){DK.redrawSync=()=>{if(el.isConnected)redraw()};el.querySelector('#dksync')?.addEventListener('change',async e=>{e.stopPropagation();try{DK.sync=await inv('sync_enable',{on:e.target.checked});if(e.target.checked)syncAll(false)}catch(x){toast(kerr(x));e.target.checked=false}redraw()});const nm=el.querySelector('#dkname');nm?.addEventListener('change',()=>inv('sync_rename',{name:nm.value}).then(syncStatus).catch(x=>toast(kerr(x))))}
 if(t==='ia')DK.redrawAI=()=>{if(el.isConnected)redraw()};
};
EXT.act.dkdata=()=>inv('reveal',{what:'data'});
EXT.act.dkbk=()=>backupsDialog();
/* ---------- automatic backups: look inside one and take back what you need ---------- */
const TB=(es,en)=>LANG==='en'?en:es;
const plainN=b=>JSON.stringify((b||[]).map(x=>[x.text,x.indent||0,x.ct||null,x.cx||null]));
async function backupsDialog(){const d=modal(`<h2>${tr('Copias automáticas')}</h2><p class="small">${tr('Una cada media hora mientras usas Kerno y una al día durante dos semanas.')}</p><div class="bkl" id="bkl"><p class="small"><span class="dk-spin"></span></p></div><div class="act"><button class="btn" id="bkf">${tr('Abrir carpeta')}</button><span style="flex:1"></span><button class="btn pri" data-close>${tr('Cerrar')}</button></div>`);
 d.querySelector('#bkf').onclick=()=>inv('reveal',{what:'backups'});let l=[];try{l=await inv('backup_list')}catch(e){}const el=d.querySelector('#bkl');if(!el)return;
 if(!l.length){el.innerHTML=`<p class="small">${TB('Todavía no hay copias. La primera se hace en cuanto escribes algo.','No backups yet. The first one is made as soon as you write something.')}</p>`;return}
 el.innerHTML=l.map((b,i)=>`<button class="bkr" data-i="${i}"><b>${whenTxt(b.time)}</b><small>${b.encrypted?TB('Cifrada','Encrypted'):b.notes+' '+(b.notes===1?TB('nota','note'):TB('notas','notes'))}</small></button>`).join('');
 el.onclick=e=>{const b=e.target.closest('.bkr');if(b)backupOpen(l[+b.dataset.i])}}
async function backupOpen(b){let data;try{const raw=JSON.parse(await inv('backup_read',{name:b.name}));if(!b.encrypted)data=raw;else{try{if(vaultKey)data=await openWithKey(raw,vaultKey)}catch(e){}
   if(!data){const d=modal(`<h2>${TB('Copia cifrada','Encrypted backup')}</h2><p>${TB('Escribe la contraseña que tenías ese día.','Enter the password you had that day.')}</p><form id="bkp">${pwFields(false)}<div class="act"><button type="button" class="btn" id="bkb">${tr('Volver')}</button><button class="btn pri">${tr('Abrir')}</button></div></form>`);d.querySelector('#bkb').onclick=backupsDialog;
    data=await new Promise(res=>{d.querySelector('#bkp').onsubmit=async e=>{e.preventDefault();try{res((await openSealed(raw,d.querySelector('#p1').value)).data)}catch(x){d.querySelector('#pe').textContent=tr('Contraseña incorrecta.')}};const o=new MutationObserver(()=>{if(!d.isConnected){o.disconnect();res(null)}});o.observe(document.getElementById('mdl'),{childList:true})});if(!data)return}}}
 catch(e){return toast(TB('No se puede abrir esa copia','That backup cannot be opened'))}
 if(editing)commitEdit();const old=Object.values(data.notes||{}).filter(n=>Array.isArray(n.blocks)&&!isEmpty(n));
 const miss=old.filter(n=>!S.notes[n.id]),diff=old.filter(n=>{const w=S.notes[n.id];return w&&(n.lk||w.lk?n.lk?.r!==w.lk?.r:plainN(n.blocks)!==plainN(w.blocks))});
 const li=(n,ck,tag)=>`<label class="bkn"><input type="checkbox" value="${esc(n.id)}" ${ck?'checked':''}><span>${esc(titleOf(n))}</span><small>${tag}</small></label>`;
 const d=modal(`<h2>${tr('Copia del')} ${whenTxt(b.time)}</h2><p>${!miss.length&&!diff.length?TB('Tus notas de ahora son iguales a las de esta copia.','Your notes now are the same as in this backup.'):TB('Elige qué quieres recuperar. Lo demás se queda como está.','Choose what to bring back. Everything else stays as it is.')}</p>${miss.length||diff.length?`<div class="bkl">${miss.map(n=>li(n,true,S.trash.some(x=>x.note.id===n.id)?TB('En la papelera','In the trash'):TB('Ya no está','Gone'))).join('')}${diff.map(n=>li(n,false,TB('Ha cambiado','Changed'))).join('')}</div>`:''}<div class="act"><button class="btn" id="bkb">${tr('Volver')}</button><span style="flex:1"></span>${miss.length||diff.length?`<button class="btn" id="bka">${TB('Volver entera a esta copia','Go back to this backup')}</button><button class="btn pri" id="bko">${TB('Recuperar','Recover')}</button>`:''}</div>`);
 const upd=()=>{const o=d.querySelector('#bko');if(!o)return;const k=d.querySelectorAll('.bkn input:checked').length;o.disabled=!k;o.textContent=TB('Recuperar','Recover')+(k?` (${k})`:'')};upd();d.addEventListener('change',upd);
 d.querySelector('#bkb').onclick=backupsDialog;
 const take=n=>{const now=S.notes[n.id]||S.trash.find(x=>x.note.id===n.id)?.note;if(now){maybeVersion(now,true);if(now.hx)mark(now)}lkForget(n.id);S.notes[n.id]={...n,hx:now?.hx||n.hx,updated:later(now?.updated,S.trash.find(x=>x.note.id===n.id)?.t,S.gone?.[n.id])};S.trash=S.trash.filter(x=>x.note.id!==n.id);if(S.gone)delete S.gone[n.id];if(n.folder&&!S.folders.includes(n.folder))S.folders.push(n.folder);for(const [k,v] of Object.entries(data.srs||{}))if(!S.srs[k])S.srs[k]=v;delete HIST[n.id];DET?.delete?.(n.id)};
 const done=async k=>{renderSidebar();if(document.body.classList.contains('lp-open'))renderList();if(!S.notes[cur])openNote(mkNote(['']).id);else renderNote();await persist();closeModal();toast(k===1?TB('1 nota recuperada','1 note recovered'):k+' '+TB('notas recuperadas','notes recovered'))};
 d.querySelector('#bko')?.addEventListener('click',async()=>{const ids=new Set([...d.querySelectorAll('.bkn input:checked')].map(x=>x.value));await flushSave();await inv('backup_now').catch(()=>{});for(const n of [...miss,...diff])if(ids.has(n.id))take(n);await done(ids.size)});
 d.querySelector('#bka')?.addEventListener('click',async()=>{const newer=Object.values(S.notes).filter(n=>!isEmpty(n)&&!data.notes[n.id]);const ok=await ask(TB('Volver a esta copia','Go back to this backup'),TB('Tus notas quedarán como estaban ','Your notes will be as they were ')+whenTxt(b.time)+'. '+(newer.length?TB(`Las ${newer.length} que has creado después irán a la papelera. `,`The ${newer.length} you created later will go to the trash. `):'')+TB('Antes se guarda una copia de cómo están ahora.','A backup of how they are now is saved first.'),TB('Volver a esta copia','Go back'));if(!ok)return;
  await flushSave();await inv('backup_now').catch(()=>{});for(const n of newer){delete S.notes[n.id];S.trash.unshift({note:n,t:later(n.updated)})}for(const n of [...miss,...diff])take(n);S.srs=data.srs||S.srs;await done(old.length)})}
EXT.backups=backupsDialog;
EXT.act.dkmd=(a,redraw)=>mdChoose(redraw);
EXT.act.dkmdlost=mdLost;
// what stays readable or stays on disk is said before, not discovered later
EXT.wipeNote=()=>`<p>${DK.info?.mdRoot?TB('Los archivos de tu carpeta de notas no se borran. ','The files in your notes folder are not deleted. '):''}${TB('También se borran las copias automáticas y se desvinculan tus otros dispositivos.','Automatic backups are deleted too, and your other devices are unlinked.')}</p>`;
EXT.encNote=()=>DK.info?.mdRoot?`<p>${TB('Kerno dejará de actualizar tu carpeta de notas. Los archivos que ya hay en ella siguen sin cifrar: bórralos si no quieres que nadie los lea.','Kerno will stop updating your notes folder. The files already there stay unencrypted: delete them if you do not want anyone to read them.')}</p>`:'';
EXT.lkNote=()=>`<p>${TB('Las copias automáticas que ya hay la guardan sin contraseña durante dos semanas más.','The automatic backups already made keep it without a password for two more weeks.')}</p>`;
// el archivo y las fotos de la carpeta de notas se borran del todo: no van a la papelera de la carpeta
EXT.lkDone=(n,old)=>{const st=mdState();if(old.length&&DK.info?.mdRoot)(st.wipe||(st.wipe=[])).push(...old.map(([id,a])=>assetRel(id,a)))};
EXT.act.dkmdopen=()=>inv('reveal',{what:'md'});
EXT.act.dkmdoff=async(a,redraw)=>{await inv('md_clear');S.md={map:{}};mdMiss.clear();DK.mdErr='';DK.mdGone=null;DK.mdAsked=0;save();await refreshInfo();redraw()};
EXT.act.synnow=(a)=>syncWith(a.dataset.id,true);
EXT.act.synforget=async(a)=>{const p=DK.sync.peers.find(x=>x.id===a.dataset.id);const ok=await ask((LANG==='en'?'Forget ':'Olvidar ')+p.name,LANG==='en'?'Your notes stay on both devices. To sync again you will need to link them.':'Tus notas se quedan en los dos dispositivos. Para volver a sincronizar tendrás que vincularlos de nuevo.',tr('Olvidar'));if(ok){await inv('sync_forget',{id:p.id});await syncStatus()}setTimeout(()=>settingsDialog('dispositivos'),180)};
EXT.act.synshow=async()=>{let info;try{info=await inv('sync_pair_start')}catch(e){return toast(kerr(e))}const parts=info.code.split('-');
 const d=modal(`<h2>${tr('Vincular un dispositivo')}</h2><div class="dk-pair"><div class="dk-qr">${EXT.pairQR?.(info)||''}</div><p class="small">${LX('Desde el móvil: Kerno › Ajustes › Dispositivos › <b>Escanear</b>. Desde otro ordenador, escribe este código:','From your phone: Kerno › Settings › Devices › <b>Scan</b>. From another computer, type this code:')}</p><div class="dk-code">${esc(info.code)}</div><p class="small dk-net">${tr('Este ordenador en la red')}: <b>${esc(info.ip)}</b> · ${tr('Los dos dispositivos deben estar en la misma wifi.')}</p><p class="small" id="dkexp"></p>${WINOS?`<p class="small dk-fw">${tr('Si Windows pregunta, pulsa «Permitir acceso» para que el otro dispositivo pueda conectarse.')} <button class="lnk" id="dkfw">${tr('Abrir el firewall')}</button></p>`:''}</div><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button></div>`);
 d.querySelector('#dkfw')?.addEventListener('click',()=>inv('open_firewall').catch(()=>{}));const end=Date.now()+info.expires*1000;const tick=setInterval(()=>{const s=Math.max(0,Math.round((end-Date.now())/1000));const el=d.querySelector('#dkexp');if(!el||!el.isConnected){clearInterval(tick);inv('sync_pair_cancel');return}el.textContent=`${tr('Caduca en')} ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(!s){clearInterval(tick);closeModal()}},500);
 DK.pairDone=p=>{clearInterval(tick);DK.pairDone=null;closeModal();toast(`${tr('Dispositivo vinculado')}: ${p.name}`);setTimeout(()=>settingsDialog('dispositivos'),200)}};
EXT.act.synjoin=()=>{const d=modal(`<h2>${tr('Vincular un dispositivo')}</h2><p>${tr('Introduce el código que muestra el otro dispositivo')}</p><form id="dkj"><input class="inp" id="dkc" placeholder="042-XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" autofocus style="font-family:var(--mono);letter-spacing:1px;text-transform:uppercase"><p class="small" id="dke" style="margin-top:8px;min-height:18px"></p><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${tr('Vincular')}</button></div></form>`);
 d.querySelector('#dkj').addEventListener('submit',async e=>{e.preventDefault();const code=d.querySelector('#dkc').value.trim();const msg=d.querySelector('#dke');const btn=d.querySelector('.btn.pri');if(!code)return;btn.disabled=true;msg.style.color='';msg.innerHTML=`<span class="dk-spin"></span> ${tr('Buscando el otro dispositivo…')}`;try{const p=await inv('sync_pair_join',{code});closeModal();toast(`${tr('Dispositivo vinculado')}: ${p.name}`);await syncStatus();setTimeout(()=>settingsDialog('dispositivos'),200)}catch(x){let t=String(x);const net=t.startsWith('NET|');if(net)t=t.slice(4);msg.style.color='var(--dng)';msg.textContent=kerr(t);if(net){d.querySelector('.dk-help')?.remove();const h=document.createElement('div');h.className='dk-help';h.innerHTML=`<b>${tr('Cómo solucionarlo')}</b><ol><li>${tr('Conecta los dos dispositivos a la misma wifi (la de invitados suele aislar los equipos).')}</li><li>${tr('En el ordenador que muestra el código, permite Kerno en el firewall:')} ${WINOS?`<button type="button" class="lnk" id="dkfw2">${tr('Abrir el firewall')}</button>`:''}</li><li>${tr('Desactiva la VPN si tienes una activa y genera un código nuevo.')}</li></ol>`;msg.after(h);h.querySelector('#dkfw2')?.addEventListener('click',()=>inv('open_firewall').catch(()=>{}))}btn.disabled=false}})};

/* handle for automated tests and power users' devtools */
/* ===================== Kerno IA =====================
   Guided actions built for small local models: each action has short
   instructions, an example, a strict output format and a repair/retry
   step. Long texts are processed in parts. Everything runs locally. */
(()=>{
const EN=()=>LANG==='en';
const L=(es,en)=>EN()?en:es;
const KAI={open:null};
const AI_TONES=[['pro',L('Profesional','Professional')],['casual',L('Cercano','Friendly')],['simple',L('Más sencillo','Simpler')],['formal',L('Formal','Formal')]];
// the languages it translates into: name in the language itself, in Spanish and in English, and code
const AI_LANGS=[['English','Inglés','English','en'],['español','Español','Spanish','es'],['français','Francés','French','fr'],['Deutsch','Alemán','German','de'],['italiano','Italiano','Italian','it'],['português','Portugués','Portuguese','pt'],['العربية','Árabe','Arabic','ar'],['català','Catalán','Catalan','ca'],['中文','Chino','Chinese','zh'],['한국어','Coreano','Korean','ko'],['galego','Gallego','Galician','gl'],['हिन्दी','Hindi','Hindi','hi'],['日本語','Japonés','Japanese','ja'],['Nederlands','Neerlandés','Dutch','nl'],['polski','Polaco','Polish','pl'],['română','Rumano','Romanian','ro'],['русский','Ruso','Russian','ru'],['svenska','Sueco','Swedish','sv'],['Türkçe','Turco','Turkish','tr'],['українська','Ucraniano','Ukrainian','uk']];

/* ---------- output cleaning and checks ---------- */
/*@ mathtext.js */
function aiClean(s){s=String(s||'').replace(/<think>[\s\S]*?<\/think>/g,'').replace(/<think>[\s\S]*$/,'').replace(/^\s*<\/?think>\s*/g,'').trim();
 const fence=s.match(/^```[a-z]*\n([\s\S]*?)\n```$/i);if(fence)s=fence[1].trim();
 s=s.replace(/^(claro|por supuesto|aquí (tienes|está|va)|te dejo|perfecto|vale|sure|of course|here(?:'s| is)|certainly)[^\n]{0,80}[:.!]\s*\n+/i,'');
 s=s.replace(/^(texto (mejorado|corregido|resumido|traducido|final)|versi[oó]n [^\n:]{0,25}|resultado|respuesta|resumen|traducci[oó]n|improved text|corrected text|translation|summary|result)\s*:\s*/i,'');
 if(/^["“«].*["”»]$/s.test(s)&&!/\n/.test(s))s=s.slice(1,-1).trim();
 s=mthFix(s).replace(/\n{3,}/g,'\n\n');return s.trim()}
// Chinese, Japanese and Thai have no spaces between words
const NOSP=/[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff]/g;
const words=s=>{const n=(s.match(NOSP)||[]).length;return ((n?s.replace(NOSP,' '):s).match(/[\p{L}\p{N}]+/gu)||[]).length+Math.round(n/1.6)};
const size=s=>s.length+(s.match(NOSP)||[]).length*1.8;
function aiJSON(s){s=String(s||'');const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(s.slice(a,b+1))}catch(e){try{return JSON.parse(s.slice(a,b+1).replace(/,\s*([}\]])/g,'$1'))}catch(_){return null}}}
function chunks(text,max=2600){const paras=text.split(/\n{2,}|\n(?=[-*•\d]+[.)]?\s)/);const out=[];let cur='';for(const p of paras){if((cur+'\n\n'+p).length>max&&cur){out.push(cur);cur=p}else cur=cur?cur+'\n\n'+p:p}if(cur)out.push(cur);
 return out.flatMap(c=>{if(c.length<=max*1.4)return [c];const s=c.match(/[^.!?]+[.!?]+\s*/g)||[c];const o=[];let k='';for(const x of s){if((k+x).length>max&&k){o.push(k);k=x}else k+=x}if(k)o.push(k);return o})}

/* ---------- markdown text -> blocks ---------- */
function mdToBlocks(md){const lines=String(md).replace(/\r/g,'').split('\n');const out=[];let i=0;
 while(i<lines.length){const l=lines[i];if(/^\s*```/.test(l)){const buf=[l.trim()];i++;while(i<lines.length&&!/^\s*```/.test(lines[i])){buf.push(lines[i]);i++}buf.push('```');i++;out.push({text:buf.join('\n'),indent:0});continue}
  if(/^\s*\$\$\s*$/.test(l)){const buf=['$$'];i++;while(i<lines.length&&!/^\s*\$\$\s*$/.test(lines[i]))buf.push(lines[i++].trim());buf.push('$$');i++;if(buf.length>2)out.push({text:buf.join('\n'),indent:0});continue}
  if(/^\s*\|/.test(l)){const buf=[];while(i<lines.length&&/^\s*\|/.test(lines[i])){buf.push(lines[i].trim());i++}const rows=parseTable(buf.join('\n'));if(rows.length)out.push({text:tableToMd(rows),indent:0});continue}
  if(!l.trim()){i++;continue}
  const m=l.match(/^(\s*)/);const ind=Math.min(4,Math.floor(m[1].replace(/\t/g,'  ').length/2));let t=l.trim().replace(/^[*•]\s+/,'- ').replace(/^(\d+)\)\s+/,'$1. ');out.push({text:undMarks(t),indent:ind});i++}
 return out}

/* ---------- language: the answer goes in the language of the text ---------- */
const LSW={es:'a el la los las de del que y en un una por para con no es se lo su al como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros mi mis tú te ti tu tus ellas nosotras vosotros os mío mía tuyo suyo nuestro tenemos tiene hacer mañana hoy'.split(' '),
 en:'i we need buy call want the of and to in is you that it he was for on are as with his they at be this have from or one had by but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first been call who its now find long down day did get come made may part tomorrow today'.split(' '),
 fr:'le la les de des du et en un une est que qui dans pour pas sur au avec ce il elle ne se plus par je nous vous ils mais ou son sa ses leur être avoir fait comme tout cette aux été très bien demain'.split(' '),
 de:'der die das und ist nicht ein eine zu den mit von sich des auf für im dem auch es an werden aus er hat dass sie nach wird bei einer um am sind noch wie einem über einen so zum war haben nur oder aber vor zur bis mehr durch man morgen heute wir ich'.split(' '),
 it:'il lo la gli le di del della che e è un una per in con non si da al dei delle sono come più ma anche questo questa ha nel alla tra essere molto domani oggi noi io'.split(' '),
 pt:'o a os as de do da dos das que e em um uma para com não é se na no por mais como mas ao ele ela isso já foi muito também só pelo pela até seu sua nós eu você amanhã hoje está são'.split(' ')};
const LSETS=Object.fromEntries(Object.entries(LSW).map(([k,v])=>[k,new Set(v)]));
// other languages somebody may write or dictate in: enough words to recognise them
const LSW2={ca:'el la els les un una i de del dels que és són en amb per no al als hem han ha avui demà però més molt també aquest aquesta va ser tenir fer nova nou seva meva hi ho com quan',
 gl:'o a os as un unha e de do da dos das que é son en no na con por para non ao á hoxe mañá pero máis moi tamén este esta foi ser ter facer nova novo súa miña xa coa polo pola',
 eu:'eta da ez du bat dira zen zuen gaur bihar baina ere hau hori izan dugu dut egin behar beste oso gure nire',
 nl:'de het een en van ik te dat die in is niet je zijn op aan met als voor er maar om dan zou of wat mijn wij we ook morgen vandaag naar hebben heeft bij nog uit moet',
 pl:'i w na z do się że nie to jest jak ale o po co tak za od przez dla są był była być już tylko może dziś jutro ze przed czy mam',
 ro:'și în de la cu pe nu este sunt un o că ce din pentru mai a au fost dar care să se am azi mâine sau ca acest această foarte',
 sv:'och i att det som en på är av för med den till inte om har de ett men var jag vi så från idag imorgon ska kan eller mycket',
 da:'og i at det er en til på som med for af den ikke der har de et vi jeg men var fra i dag morgen skal kan eller meget også',
 no:'og i det er en til på som med for av den ikke har de et vi jeg men var fra dag morgen skal kan eller også mye å',
 fi:'ja on ei se että hän oli mutta ovat kun niin myös joka ole tai mitä minun meidän tänään huomenna kanssa hyvin',
 cs:'a v na se je že to s z do o jsem i ale jak pro by jsou za co po když byl byla není dnes zítra nebo také musím',
 hu:'a az és hogy nem is egy van de meg ez volt csak már ha mint még ma holnap vagy nagyon kell lesz',
 tr:'ve bir bu için ile da de çok ne var daha gibi ama ben biz olan olarak bugün yarın değil mi ki sonra kadar',
 id:'dan yang di ini itu dengan untuk tidak dari dalam akan pada juga saya kami adalah ke bisa ada hari besok sudah',
 vi:'và là của có không cho một được với trong người này các những đã tôi chúng ngày mai hôm nay để'};
const LSETS2=Object.fromEntries(Object.entries(LSW2).map(([k,v])=>[k,new Set(v.split(' '))]));
const LNAME={es:['español','Spanish'],en:['inglés','English'],fr:['francés','French'],de:['alemán','German'],it:['italiano','Italian'],pt:['portugués','Portuguese'],eu:['euskera','Basque'],da:['danés','Danish'],no:['noruego','Norwegian'],fi:['finés','Finnish'],cs:['checo','Czech'],hu:['húngaro','Hungarian'],id:['indonesio','Indonesian'],vi:['vietnamita','Vietnamese'],el:['griego','Greek'],he:['hebreo','Hebrew'],fa:['persa','Persian'],ur:['urdu','Urdu'],th:['tailandés','Thai'],bn:['bengalí','Bengali']};
for(const [,es,en,c] of AI_LANGS)LNAME[c]||(LNAME[c]=[es.toLowerCase(),en]);
const LCODE=Object.fromEntries(AI_LANGS.map(l=>[l[0],l[3]]));
const SCRIPT=[[/[\u3041-\u30ff]/g,()=>'ja',3],[/[\uac00-\ud7af]/g,()=>'ko',2],[/[\u3400-\u9fff]/g,()=>'zh',2],[/[\u0400-\u04ff]/g,t=>/[іїєґ]/i.test(t)?'uk':'ru',1],[/[\u0370-\u03ff]/g,()=>'el',1],[/[\u0590-\u05ff]/g,()=>'he',1],[/[\u0600-\u06ff]/g,t=>/[ٹڈے]/.test(t)?'ur':/[پچژگ]/.test(t)?'fa':'ar',1],[/[\u0e00-\u0e7f]/g,()=>'th',1],[/[\u0900-\u097f]/g,()=>'hi',1],[/[\u0980-\u09ff]/g,()=>'bn',1]];
function detLang(t){const c=String(t||'').replace(/```[\s\S]*?```/g,' ').replace(/https?:\S+/g,' '),w=c.toLowerCase().match(/[\p{L}']+/gu)||[];if(!w.length)return null;const lat=(c.match(/[a-zÀ-ɏ]/gi)||[]).length;
 for(const [re,f,k] of SCRIPT){const n=(c.match(re)||[]).length;if(n&&n*k*2>lat)return f(c)}
 const sc={};for(const k in LSETS)sc[k]=0;for(const x of w)for(const k in LSETS)if(LSETS[k].has(x))sc[k]++;
 if(/[ñ¿¡]/.test(t))sc.es+=3;if(/[ß]|\b\w+ung\b/.test(t))sc.de+=2;if(/[ãõ]|ção\b/.test(t))sc.pt+=3;if(/[èêç]|\b(l|d|qu)'/.test(t))sc.fr+=2;if(/(^|\s)(è|più|già|può|però|perché|cioè)(?=\s|$)|[ìò]/i.test(c))sc.it+=3;
 const s2={};for(const k in LSETS2){s2[k]=0;for(const x of w)if(LSETS2[k].has(x))s2[k]++}
 if(/l·l|\b(és|això|perquè|hem)\b/i.test(c))s2.ca+=3;if(/\b(unha|hoxe|xa|non|máis)\b/i.test(c)&&!/[ãõ]/.test(c))s2.gl+=2;if(/[ąęłżźś]/i.test(c))s2.pl+=4;if(/[țșă]/i.test(c))s2.ro+=3;if(/[řůě]/i.test(c))s2.cs+=4;if(/[őű]/i.test(c))s2.hu+=4;if(/[ğış]/.test(c))s2.tr+=3;if(/[ơưđ]/i.test(c))s2.vi+=5;if(/å/i.test(c)&&/ø|æ/i.test(c)){s2.da+=1;s2.no+=1}else if(/å/i.test(c)&&/[äö]/i.test(c))s2.sv+=2;
 const r=Object.entries(sc).sort((a,b)=>b[1]-a[1]),q=Object.entries(s2).sort((a,b)=>b[1]-a[1]);if(q[0][1]>=(w.length<6?3:2)&&q[0][1]>r[0][1])return q[0][0];return r[0][1]>=1&&r[0][1]>r[1][1]?r[0][0]:null}
const langName=c=>LNAME[c]?LNAME[c][1]:'';window.__detLang=detLang;window.__lname=c=>LNAME[c]?.[EN()?1:0];
const uiLang=()=>EN()?'en':'es';

/* ---------- the actions ---------- */
const SYS_EDIT=()=>`You are the writing assistant inside Kerno, a notes app. You follow the task exactly and return ONLY the final result: no explanations, no notes, no quotes around it, no added titles and no phrases like "Here is". You keep the Markdown formatting of the original (lists, bold, headings, checkboxes) and you never invent facts, names or figures. You always write in the language the task asks for.`;
const ex=(es,en,lc)=>((lc||uiLang())==='es'?es:(lc||uiLang())==='en'?en:null);
const ACTIONS=[
 {id:'improve',g:'edit',label:()=>L('Mejorar redacción','Improve writing'),ic:'write',kind:'replace',scope:'text',temp:.3,minRatio:.5,maxRatio:1.8,
  task:()=>L('Mejora la redacción del texto: más claro, fluido y correcto. Conserva el significado, el tono y la longitud aproximada.','Improve the writing: clearer, smoother and correct. Keep the meaning, the tone and roughly the same length.'),
  shot:(lc)=>ex(['la reunion fue bastante bien y hablamos de muchas cosas, lo mas importante es que hay que entregar el informe el viernes sin falta','La reunión fue bien y tratamos varios temas. Lo más importante: hay que entregar el informe el viernes sin falta.'],['the meeting went pretty good and we talked about lots of stuff, most important thing is the report has to be sent friday no matter what','The meeting went well and we covered several topics. Most importantly, the report must be sent on Friday without fail.'],lc)},
 {id:'fix',g:'edit',label:()=>L('Corregir ortografía y gramática','Fix spelling and grammar'),ic:'check',kind:'replace',scope:'text',temp:.05,minRatio:.8,maxRatio:1.25,
  task:()=>L('Corrige solo la ortografía, los acentos, la puntuación y la gramática. No cambies palabras que estén bien ni el estilo.','Fix only spelling, punctuation and grammar. Do not change correct words or the style.'),
  shot:(lc)=>ex(['ayer fuimos ha la playa y nos lo pasamos muy bien aunque hacia mucho calor','Ayer fuimos a la playa y nos lo pasamos muy bien, aunque hacía mucho calor.'],['yesterday we go to the beach and had a realy nice time even tho it was very hot','Yesterday we went to the beach and had a really nice time, even though it was very hot.'],lc)},
 {id:'shorter',g:'edit',label:()=>L('Hacer más corto','Make shorter'),ic:'shorter',kind:'replace',scope:'text',temp:.3,minRatio:.12,maxRatio:.9,shot:(lc)=>ex(['Quería comentaros que, después de darle muchas vueltas y de hablarlo con varias personas del equipo, hemos decidido que lo mejor es retrasar el lanzamiento una semana, porque todavía quedan algunos errores importantes por corregir.','Tras hablarlo con el equipo, retrasamos el lanzamiento una semana para corregir errores importantes.'],['I wanted to let you know that, after thinking about it a lot and talking to several people on the team, we have decided that the best thing is to delay the launch by a week, because there are still some important bugs left to fix.','After talking it over with the team, we are delaying the launch by a week to fix important bugs.'],lc),
  task:()=>L('Reescribe el texto mucho más corto (aproximadamente la mitad), conservando las ideas importantes.','Rewrite the text much shorter (about half), keeping the important ideas.')},
 {id:'longer',g:'edit',label:()=>L('Hacer más largo','Make longer'),ic:'longer',kind:'replace',scope:'text',temp:.5,minRatio:1.1,maxRatio:4,
  task:()=>L('Desarrolla el texto con más detalle y ejemplos concretos (aproximadamente el doble de largo), sin inventar datos concretos como cifras o nombres.','Expand the text with more detail and concrete examples (about twice as long), without inventing specific facts like figures or names.')},
 {id:'tone',g:'edit',label:()=>L('Cambiar el tono','Change tone'),ic:'tone',kind:'replace',scope:'text',temp:.4,sub:()=>AI_TONES.map(([k,l])=>({k,l})),
  task:(o)=>{const t={pro:L('profesional y claro','professional and clear'),casual:L('cercano y natural, como hablando con un amigo','friendly and natural, like talking to a friend'),simple:L('muy sencillo, con frases cortas y palabras fáciles','very simple, with short sentences and easy words'),formal:L('formal y respetuoso','formal and respectful')}[o.sub]||'';return L(`Reescribe el texto con un tono ${t}. Conserva todo el contenido.`,`Rewrite the text in a ${t} tone. Keep all the content.`)}},
 {id:'translate',g:'edit',label:()=>L('Traducir','Translate'),ic:'globe',kind:'replace',scope:'text',temp:.15,sub:()=>AI_LANGS.map(([k,es,en])=>({k,l:L(es,en)})),
  task:(o)=>{const tg=LCODE[o.sub]||'en';const src=null;return `Translate the text into ${langName(tg)}. Translate every sentence and every list item: nothing may stay in the original language. Keep names, numbers, dates, links and the Markdown formatting exactly. Write natural ${langName(tg)}, as a native speaker would. Return only the translation.`},lang:(o)=>o.sub,minRatio:.45,maxRatio:2.2,shot:(lc)=>{const T={"es": "La reunión del jueves se pasa al viernes a las 10:00. Trae el informe, por favor.", "en": "Thursday's meeting is moved to Friday at 10:00. Please bring the report.", "fr": "La réunion de jeudi est déplacée à vendredi à 10h00. Apporte le rapport, s'il te plaît.", "de": "Das Meeting am Donnerstag wird auf Freitag um 10:00 Uhr verschoben. Bring bitte den Bericht mit.", "it": "La riunione di giovedì è spostata a venerdì alle 10:00. Porta il rapporto, per favore.", "pt": "A reunião de quinta-feira passa para sexta-feira às 10:00. Traz o relatório, por favor."};const src=lc==='es'?'en':'es';return T[lc]?['- '+T[src],'- '+T[lc]]:null}},
 {id:'continue',g:'write',label:()=>L('Continuar escribiendo','Continue writing'),ic:'continue',kind:'insert',scope:'any',temp:.6,max:400,post:(r,src)=>{const a=String(src||'').trim();if(a&&r.startsWith(a.slice(0,40)))r=r.slice(a.length).trim();return r},
  task:()=>L('Continúa el texto de forma natural con uno o dos párrafos más, con el mismo estilo y tema. Devuelve solo la continuación, no repitas lo anterior.','Continue the text naturally with one or two more paragraphs, in the same style and topic. Return only the continuation; do not repeat what came before.')},
 {id:'summary',g:'write',label:()=>L('Resumen en viñetas','Summary in bullet points'),ic:'summary',kind:'insert',scope:'any',temp:.2,max:450,map:true,
  task:()=>L('Resume el texto en 3 a 6 viñetas que empiecen por "- ". Cada viñeta, una idea importante en una frase. Solo las viñetas.','Summarise the text in 3 to 6 bullets starting with "- ". Each bullet is one important idea in one sentence. Only the bullets.'),
  check:r=>/^- /m.test(r),repair:r=>r.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>/^[-*•]\s|^\d+[.)]\s/.test(x)?'- '+x.replace(/^([-*•]|\d+[.)])\s*/,''):'- '+x).slice(0,8).join('\n'),
  shot:(lc)=>ex(['La fotosíntesis es el proceso por el que las plantas fabrican su alimento. Usan la luz del sol, el agua y el dióxido de carbono, y liberan oxígeno. Ocurre en los cloroplastos, gracias a la clorofila.','- Las plantas fabrican su alimento mediante la fotosíntesis.\n- Necesitan luz solar, agua y dióxido de carbono.\n- Como resultado liberan oxígeno.\n- Ocurre en los cloroplastos gracias a la clorofila.'],['Photosynthesis is how plants make their food. They use sunlight, water and carbon dioxide, and release oxygen. It happens in chloroplasts, thanks to chlorophyll.','- Plants make their food through photosynthesis.\n- They need sunlight, water and carbon dioxide.\n- They release oxygen as a result.\n- It happens in chloroplasts thanks to chlorophyll.'],lc)},
 {id:'execsum',g:'write',label:()=>L('Resumen destacado arriba','Highlighted summary at the top'),ic:'sum',kind:'top',scope:'any',temp:.2,max:600,json:true,
  schema:{type:'object',properties:{sintesis:{type:'string'},puntos:{type:'array',items:{type:'string'}}},required:['sintesis','puntos']},
  task:()=>L('Escribe un resumen ejecutivo del texto completo para alguien que no lo ha leído: "sintesis" es UNA frase con la conclusión o idea principal; "puntos" son de 3 a 5 puntos clave, cada uno una frase corta y concreta (decisiones, cifras, fechas y responsables si aparecen). No inventes nada. Devuelve JSON: {"sintesis":"...","puntos":["..."]}','Write an executive summary of the whole text for someone who has not read it: "sintesis" is ONE sentence with the conclusion or main idea; "puntos" are 3 to 5 key points, each one short and concrete (decisions, figures, dates and owners if they appear). Invent nothing. Return JSON: {"sintesis":"...","puntos":["..."]}'),
  shot:(lc)=>ex(['Reunión del lunes. Las ventas de marzo subieron un 12 %, sobre todo en la tienda online. El almacén sigue con retrasos: Ana hablará con el proveedor antes del viernes. Se aprueba contratar a una persona más para atención al cliente.','{"sintesis":"Las ventas crecen gracias a la tienda online, pero los retrasos del almacén siguen pendientes.","puntos":["Las ventas de marzo subieron un 12 %, impulsadas por la tienda online.","El almacén mantiene retrasos; Ana hablará con el proveedor antes del viernes.","Aprobada la contratación de una persona más para atención al cliente."]}'],['Monday meeting. March sales rose 12%, mainly in the online store. The warehouse still has delays: Ana will talk to the supplier before Friday. Hiring one more person for customer support is approved.','{"sintesis":"Sales are growing thanks to the online store, but warehouse delays remain unresolved.","puntos":["March sales rose 12%, driven by the online store.","The warehouse still has delays; Ana will talk to the supplier before Friday.","Hiring one more customer support person was approved."]}'],lc),
  toMd:j=>{const sy=String(j.sintesis||'').trim().replace(/\n+/g,' ');const pts=(j.puntos||[]).map(x=>String(x).trim().replace(/^[-•*]\s*/,'')).filter(Boolean).slice(0,6);if(!sy&&!pts.length)return '';return '> [!resumen] '+sy+(pts.length?'\n'+pts.map(x=>'- '+x).join('\n'):'')},empty:()=>L('No he podido resumir este texto.','I could not summarise this text.')},
 {id:'structure',g:'org',label:()=>L('Estructurar','Structure'),ic:'struct',kind:'replace',scope:'text',temp:.1,max:900,json:true,
  sub:()=>[{k:'points',l:L('Puntos clave','Key points')},{k:'tasks',l:L('Lista de tareas','Checklist')},{k:'both',l:L('Puntos clave y tareas','Key points and tasks')}],
  schema:{type:'object',properties:{puntos:{type:'array',items:{type:'string'}},tareas:{type:'array',items:{type:'string'}}},required:['puntos','tareas']},
  task:(o)=>{const w=o&&o.sub||'both';return L(`Ordena este texto desordenado. ${w!=='tasks'?'En "puntos" pon las ideas e información importantes, una por elemento, en frases cortas y claras, sin repetir. ':'Deja "puntos" vacío. '}${w!=='points'?'En "tareas" pon las acciones concretas pendientes, cada una empezando por un verbo; añade la fecha o el responsable si aparecen. ':'Deja "tareas" vacío. '}Conserva todos los datos (nombres, cifras, fechas) y no inventes nada. Devuelve JSON: {"puntos":["..."],"tareas":["..."]}`,`Organise this messy text. ${w!=='tasks'?'In "puntos" put the important ideas and information, one per item, in short clear sentences, with no repeats. ':'Leave "puntos" empty. '}${w!=='points'?'In "tareas" put the concrete pending actions, each starting with a verb; add the date or owner if they appear. ':'Leave "tareas" empty. '}Keep every fact (names, figures, dates) and invent nothing. Return JSON: {"puntos":["..."],"tareas":["..."]}`)},
  toMd:(j,o)=>{const w=o&&o.sub||'both';const P=(j.puntos||[]).map(x=>String(x).trim().replace(/^[-•*]\s*/,'')).filter(Boolean),T=(j.tareas||[]).map(x=>String(x).trim().replace(/^[-•*]\s*/,'').replace(/^\[.\]\s*/,'')).filter(Boolean);const out=[];if(w!=='tasks')out.push(...P.map(x=>'- '+x));if(w!=='points')out.push(...T.map(x=>'- [ ] '+x));return out.join('\n')},empty:()=>L('No he sabido ordenar este texto.','I could not organise this text.')},
 {id:'explain',g:'write',label:()=>L('Explicar','Explain'),ic:'bulb',kind:'insert',scope:'text',temp:.3,max:450,
  task:()=>L('Explica el texto de forma sencilla, como a un estudiante, en un párrafo corto. Si aparece un término difícil, defínelo. Empieza directamente con la explicación.','Explain the text simply, as to a student, in one short paragraph. If a hard term appears, define it. Start directly with the explanation.'),
  wrap:r=>'> [!info] '+r.replace(/\n+/g,' ')},
 {id:'ideas',g:'write',label:()=>L('Lluvia de ideas','Brainstorm ideas'),ic:'bulb',kind:'insert',scope:'any',temp:.8,max:350,
  task:()=>L('Propón entre 5 y 8 ideas útiles y concretas relacionadas con el texto. Una por línea, empezando por "- ". Solo la lista.','Suggest 5 to 8 useful, concrete ideas related to the text. One per line, starting with "- ". Only the list.'),
  check:r=>/^- /m.test(r),repair:r=>r.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>'- '+x.replace(/^([-*•]|\d+[.)])\s*/,'')).slice(0,10).join('\n')},
 {id:'tasks',g:'org',label:()=>L('Sacar tareas','Extract tasks'),ic:'tasks',kind:'insert',scope:'any',temp:.1,max:500,json:true,shot:(lc)=>ex(['Hoy hablamos del viaje. Laura reservará el hotel antes del viernes y yo tengo que mirar los trenes. El presupuesto nos pareció bien.','{"tareas":[{"texto":"Reservar el hotel (Laura)","fecha":"antes del viernes"},{"texto":"Mirar los trenes","fecha":""}]}'],['We talked about the trip today. Laura will book the hotel before Friday and I need to check the trains. The budget looked fine.','{"tareas":[{"texto":"Book the hotel (Laura)","fecha":"before Friday"},{"texto":"Check the trains","fecha":""}]}'],lc),
  schema:{type:'object',properties:{tareas:{type:'array',items:{type:'object',properties:{texto:{type:'string'},fecha:{type:'string'}},required:['texto']}}},required:['tareas']},
  task:()=>L(`Lee el texto y saca SOLO las acciones concretas que alguien tiene que hacer. Escribe cada tarea empezando por un verbo (por ejemplo "Enviar el informe"). Si se menciona cuándo, pon la fecha en "fecha" tal como aparece. Hoy es ${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}. Devuelve JSON: {"tareas":[{"texto":"...","fecha":"..."}]}. Si no hay tareas, {"tareas":[]}.`,`Read the text and extract ONLY the concrete actions someone has to do. Start each task with a verb (for example "Send the report"). If a time is mentioned, put it in "fecha" as written. Today is ${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}. Return JSON: {"tareas":[{"texto":"...","fecha":"..."}]}. If there are none, {"tareas":[]}.`),
  toMd:j=>(j.tareas||[]).map(t=>String(t.texto||'').trim()).filter(Boolean).length?(j.tareas||[]).filter(t=>String(t.texto||'').trim()).map(t=>`- [ ] ${String(t.texto).trim().replace(/^[-•*]\s*/,'').replace(/^\[.\]\s*/,'')}${t.fecha&&String(t.fecha).trim()?' · '+String(t.fecha).trim():''}`).join('\n'):'',empty:()=>L('No he encontrado tareas en el texto.','I found no tasks in the text.')},
 {id:'cards',g:'org',label:()=>L('Crear tarjetas de estudio','Create flashcards'),ic:'cards',kind:'insert',scope:'any',temp:.2,max:900,json:true,map:true,shot:(lc)=>ex(['La mitocondria es el orgánulo que produce la energía de la célula en forma de ATP. Tiene su propio ADN.','{"tarjetas":[{"pregunta":"¿Qué orgánulo produce la energía de la célula?","respuesta":"La mitocondria"},{"pregunta":"¿En qué forma produce energía la mitocondria?","respuesta":"En forma de ATP"},{"pregunta":"¿Qué tiene de especial el material genético de la mitocondria?","respuesta":"Tiene su propio ADN"}]}'],['The mitochondrion is the organelle that produces the cell\'s energy as ATP. It has its own DNA.','{"tarjetas":[{"pregunta":"Which organelle produces the cell\'s energy?","respuesta":"The mitochondrion"},{"pregunta":"In what form does the mitochondrion produce energy?","respuesta":"As ATP"},{"pregunta":"What is special about the mitochondrion\'s genetic material?","respuesta":"It has its own DNA"}]}'],lc),
  schema:{type:'object',properties:{tarjetas:{type:'array',items:{type:'object',properties:{pregunta:{type:'string'},respuesta:{type:'string'}},required:['pregunta','respuesta']}}},required:['tarjetas']},
  task:()=>L('Crea entre 3 y 10 tarjetas de estudio con lo más importante del texto. Cada pregunta, clara y concreta; cada respuesta, breve (máximo una frase) y sacada del texto. Devuelve JSON: {"tarjetas":[{"pregunta":"...","respuesta":"..."}]}','Create 3 to 10 flashcards with the most important points of the text. Each question clear and specific; each answer short (one sentence at most) and taken from the text. Return JSON: {"tarjetas":[{"pregunta":"...","respuesta":"..."}]}'),
  toMd:j=>(j.tarjetas||[]).filter(c=>c&&c.pregunta&&c.respuesta).map(c=>`${String(c.pregunta).trim().replace(/::/g,':')} :: ${String(c.respuesta).trim().replace(/::/g,':')}`).join('\n'),empty:()=>L('No he podido crear tarjetas con este texto.','I could not create cards from this text.')},
 {id:'table',g:'org',label:()=>L('Convertir en tabla','Turn into table'),ic:'table',kind:'insert',scope:'text',temp:.1,max:800,json:true,
  schema:{type:'object',properties:{columnas:{type:'array',items:{type:'string'}},filas:{type:'array',items:{type:'array',items:{type:'string'}}}},required:['columnas','filas']},
  task:()=>L('Organiza la información del texto en una tabla. Elige de 2 a 5 columnas con nombres cortos. No inventes datos: si falta algo, deja la celda vacía. Devuelve JSON: {"columnas":["..."],"filas":[["...","..."]]}','Organise the information in the text into a table. Choose 2 to 5 columns with short names. Do not invent data: if something is missing, leave the cell empty. Return JSON: {"columnas":["..."],"filas":[["...","..."]]}'),
  toMd:j=>{const c=(j.columnas||[]).map(x=>String(x).trim()).filter(Boolean);if(c.length<2)return '';const rows=(j.filas||[]).filter(Array.isArray).map(r=>c.map((_,k)=>String(r[k]??'').trim()));if(!rows.length)return '';return tableToMd([c,...rows])},empty:()=>L('No he sabido convertir este texto en una tabla.','I could not turn this text into a table.')},
];
/* ---------- agents: each one is a specialist; a router picks one ---------- */
const AGENTS=[
 {id:'editor',name:()=>L('Editor','Editor'),ic:'pen',col:'#4f7cff',acts:['improve','fix','shorter','longer','tone','translate'],
  persona:()=>L('Eres el Editor de Kerno: reescribes y corriges textos manteniendo su significado.','You are Kerno\'s Editor: you rewrite and fix texts keeping their meaning.'),
  re:/(corrig|correg|mejora|reescrib|reformul|redaccion|acorta|alarga|mas corto|mas largo|traduc|tono|formal|ortograf|gramatic|parafrase|simplifica|improve|rewrite|fix|proofread|translate|shorter|longer|tone|grammar|spelling)/},
 {id:'writer',name:()=>L('Escritor','Writer'),ic:'continue',col:'#a46bff',acts:['continue','ideas'],
  persona:()=>L('Eres el Escritor de Kerno: escribes textos claros, naturales y bien estructurados.','You are Kerno\'s Writer: you write clear, natural, well-structured texts.'),
  re:/(escrib|redact|email|correo|carta|mensaje|post|articulo|historia|cuento|introduccion|conclusion|discurso|continua|lluvia de ideas|ideas para|write|draft|email|letter|essay|story|continue|brainstorm|ideas)/},
 {id:'study',name:()=>L('Estudio','Study'),ic:'cards',col:'#2bb673',acts:['execsum','summary','explain','cards'],
  persona:()=>L('Eres el tutor de estudio de Kerno: explicas con sencillez, resumes lo esencial y preparas material para repasar.','You are Kerno\'s study tutor: you explain simply, summarise what matters and prepare review material.'),
  re:/(resum|explica|tarjeta|flashcard|examen|estudi|aprend|repas|que es|que significa|define|definicion|concepto|esquema|test|quiz|preguntas de|summar|explain|study|exam|learn|what is|define|concept|outline)/},
 {id:'planner',name:()=>L('Organizador','Planner'),ic:'tasks',col:'#ff8a3d',acts:['structure','tasks'],
  persona:()=>L('Eres el Organizador de Kerno: conviertes ideas en planes, pasos y tareas concretas con fechas.','You are Kerno\'s Planner: you turn ideas into plans, steps and concrete tasks with dates.'),
  re:/(tarea|pendiente|to.?do|planifica|plan de|plan para|agenda|calendario|horario|organiza|prioriza|checklist|lista de|pasos|semana|rutina|objetivo|task|plan|schedule|organi[sz]e|prioriti[sz]e|steps|routine|goal)/},
 {id:'data',name:()=>L('Datos','Data'),ic:'table',col:'#1fb5c9',acts:['table'],
  persona:()=>L('Eres el analista de datos de Kerno: ordenas información en tablas limpias y sacas conclusiones de números.','You are Kerno\'s data analyst: you organise information into clean tables and draw conclusions from numbers.'),
  re:/(tabla|grafic|datos|compara|comparativa|presupuesto|gastos|ingresos|calcula|suma|media|promedio|porcentaje|estadist|cifras|table|chart|data|compare|budget|expenses|calculate|average|percent|figures)/},
 {id:'notes',name:()=>L('Tus notas','Your notes'),ic:'ask',col:'#e0a800',acts:[],
  persona:()=>L('Eres el buscador de Kerno: respondes solo con lo que hay en las notas del usuario y citas de dónde sale.','You are Kerno\'s note finder: you answer only from the user\'s notes and cite where it comes from.'),
  re:/(mis notas|mis apuntes|en mis|busca en|donde (escribi|apunte|puse)|que (dije|escribi|apunte)|segun mis|tengo apuntado|my notes|in my notes|where did i|what did i (write|note)|search my)/}];
function route(q,ctx){const k=nrm(q);let best=null,score=0;for(const a of AGENTS){const m=k.match(new RegExp(a.re.source,'g'));const sc=m?m.length:0;if(sc>score){score=sc;best=a}}
 if(!best)best=AGENTS.find(a=>a.id===((ctx.type==='sel'||ctx.type==='blocks'||ctx.type==='block')?'editor':'writer'));return best}
const KIC={pen:'<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/>',check:'<path d="M4 12.5l5 5L20 6.5"/>',shorter:'<path d="M4 7h16M4 12h10M4 17h6"/>',longer:'<path d="M4 6h16M4 10h16M4 14h16M4 18h11"/>',tone:'<path d="M4 15V9M8 18V6M12 15V9M16 20V4M20 15V9"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',continue:'<path d="M4 7h11M4 12h8M4 17h6M16 13l4 4-4 4"/>',summary:'<path d="M5 6h14M5 10h14M5 14h8"/><circle cx="17.5" cy="17.5" r="2.5"/>',bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',tasks:'<rect x="3.5" y="4" width="6" height="6" rx="1.5"/><path d="M5 7l1.2 1.2L8 6M13 7h8M3.5 15.5h6v6h-6zM13 18h8"/>',cards:'<rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/>',table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',ask:AIC.ask,spark:AIC.agent,write:AIC.write,sum:AIC.sum,struct:AIC.struct,voice:AIC.voice,pdf:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',org:'<path d="M3 6h18M7 12h10M10 18h4"/>'};

CMDI.aicards=KIC.cards;CMDI.aipdf=KIC.pdf;
/* ---------- the five things the AI does, each with its icon ---------- */
const FNS=[
 {id:'write',ic:'write',tab:()=>L('Escribir','Write'),name:()=>L('Escribir y mejorar','Write and refine'),acts:['improve','fix','shorter','longer','tone','translate','continue','ideas','edit']},
 {id:'sum',ic:'sum',tab:()=>L('Resumir','Summarise'),name:()=>L('Resumir y entender','Summarise and understand'),acts:['execsum','summary','explain']},
 {id:'struct',ic:'struct',tab:()=>L('Ordenar','Structure'),name:()=>L('Estructura y tareas','Structure and tasks'),acts:['structure','tasks','org','table','data','cards','pdf']},
 {id:'voice',ic:'voice',tab:()=>L('Voz','Voice'),name:()=>L('Habla en vez de escribir','Speak instead of typing'),acts:['voice']},
 {id:'ask',ic:'chat',tab:()=>L('Chat','Chat'),name:()=>L('Preguntar a tus notas','Ask your notes'),acts:['notes']}];
const fnIcon=(a,s=17)=>sv(AIC[(a&&FNS.find(f=>f.acts.includes(a.id))||{ic:'agent'}).ic],s);
const thinking=(z=48)=>`<span class="kai-think" aria-hidden="true">${FACE.svg(z)}</span>`;
/* lo que hace la cara según lo que hace la IA: escribir, ordenar o pensar */
const faceOf=a=>{const f=a&&FNS.find(f=>f.acts.includes(a.id));return f?.id==='struct'?'turn':f?.id==='write'||a?.id==='prompt'?'note':'dots'};

/* ---------- running an action, with checks and retries ---------- */
// «escribe un saludo en japonés»: the language of the request is not the one of the answer
const askedLang=q=>{const m=nrm(q||'').match(/\b(?:en|al|in|into|to) (\p{L}+)\b/gu)||[];for(const x of m){const l=TOLANG.find(([re])=>re.test(x));if(l)return LCODE[l[1]]}return null};
function outLang(a,o,text){if(a.lang)return LCODE[a.lang(o)]||'en';const al=askedLang(a.q);if(al)return al;return (a.q&&words(text)<4?detLang(a.q):null)||detLang(text)||detLang(a.q)||detLang(KAI.noteText)||uiLang()}
function buildMsgs(a,o,text,{strict}={}){const ag=(o&&o.agent)||AGENTS.find(g=>g.acts.includes(a.id));const pers=a.persona?a.persona():ag?ag.persona():'';const lc=outLang(a,o,text),ln=langName(lc);
 const msgs=[{role:'system',content:SYS_EDIT()}];
 const lline=a.lang?'':`\nWrite the result in ${ln}${detLang(text)&&detLang(text)===lc?' (the same language as the text)':''}.`;
 const sh=a.shot&&a.shot(lc);if(sh){msgs.push({role:'user',content:a.task(o)+lline+'\n\nTEXT:\n'+sh[0]});msgs.push({role:'assistant',content:sh[1]})}
 const u=(pers?pers+'\n':'')+a.task(o)+lline+(strict?`\nIMPORTANT: return only the result, complete, in ${ln}, with the requested format.`:'')+'\n\nTEXT:\n'+text;msgs.push({role:'user',content:u});return msgs}
async function runOne(a,o,text,onTok,strict){const max=a.max||Math.min(1800,Math.max(250,Math.round(words(text)*2.2*(a.id==='longer'?2.2:1))+80));
 const think=false;let acc='';const raw=await aiRun(buildMsgs(a,o,text,{strict}),{max,think,temp:strict?Math.min(.15,a.temp):a.temp,json:!!a.json,schema:a.schema,onToken:a.json?null:t=>{acc+=t;const c=aiClean(acc);onTok&&onTok(!c&&/<think>/.test(acc)?L('Pensando…','Thinking…'):c)}});return raw}
async function runAction(a,o,text,onTok,signal){
 if(a.id==='translate'){const tg=LCODE[o.sub],src=detLang(text);if(tg&&src===tg)throw new Error(L(`El texto ya está en ${LNAME[tg][0]}.`,`The text is already in ${LNAME[tg][1]}.`))}
 const want=a.json?null:outLang(a,o,text);const langOk=r=>{if(!want||!r||words(r)<6)return true;const d=detLang(r);return !d||d===want};
 if(a.id==='execsum'&&text.length>5000){const sa=ACTIONS.find(x=>x.id==='summary');const parts=chunks(text,4000);const sums=[];for(const [k,p] of parts.entries()){if(signal.stop)break;onTok&&onTok(L(`Leyendo parte ${k+1} de ${parts.length}…`,`Reading part ${k+1} of ${parts.length}…`));sums.push(aiClean(await runOne(sa,o,p,null,false)))}text=sums.join('\n')}
 // structured actions: JSON, validated; retried once
 if(a.json){const parts=a.map&&text.length>5000?chunks(text,4200):[text];let md=[];for(const p of parts){if(signal.stop)break;let j=aiJSON(await runOne(a,o,p,null,false));let m=j?a.toMd(j,o):'';if(!m&&!signal.stop){j=aiJSON(await runOne(a,o,p,null,true));m=j?a.toMd(j,o):''}if(m){md.push(m);onTok&&onTok(md.join('\n'))}}return md.join('\n')}
 // summary of long texts: summarise parts, then the summaries
 if(a.map&&text.length>5500){const parts=chunks(text,4000);const sums=[];for(const [k,p] of parts.entries()){if(signal.stop)break;onTok&&onTok(L(`Leyendo parte ${k+1} de ${parts.length}…`,`Reading part ${k+1} of ${parts.length}…`));sums.push(aiClean(await runOne(a,o,p,null,false)))}text=sums.join('\n')}
 // replace-type actions on long texts: in parts, streamed together
 const parts=a.kind==='replace'&&text.length>3200?chunks(text,2600):[text];let done=[];
 for(const p of parts){if(signal.stop)break;let r=aiClean(await runOne(a,o,p,t=>onTok&&onTok([...done,t].join('\n\n')),false));
  const ratio=size(r)/Math.max(1,size(p));const bad=!r||!langOk(r)||(a.check&&!a.check(r))||(a.kind==='replace'&&(ratio<(a.minRatio??.35)||ratio>(a.maxRatio??2.6)));
  if(bad&&!signal.stop){const r2=aiClean(await runOne(a,o,p,t=>onTok&&onTok([...done,t].join('\n\n')),true));const ok2=r2&&langOk(r2)&&(!a.check||a.check(r2));if(ok2||!r||(!langOk(r)&&langOk(r2)))r=r2}
  if(a.post)r=a.post(r,p);if(a.repair&&a.check&&!a.check(r))r=a.repair(r);if(a.wrap)r=a.wrap(r);done.push(r);onTok&&onTok(done.join('\n\n'))}
 return done.join('\n\n')}

/* ---------- free prompt ---------- */
function promptAction(q,hasText,ag){return {id:'prompt',q,g:'write',label:()=>q,ic:'spark',kind:'insert',scope:'any',temp:ag&&ag.id==='planner'?.3:.5,max:800,persona:ag&&ag.persona,
 task:()=>{const d=new Date().toLocaleDateString(EN()?'en-GB':'es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return (hasText?L(`Sigue esta instrucción usando el texto: "${q}". Si el texto no tiene la información, dilo en vez de inventarla.`,`Follow this instruction using the text: "${q}". If the text does not have the information, say so instead of making it up.`):L(`Escribe lo que se pide: "${q}".`,`Write what is asked: "${q}".`))+L(` Hoy es ${d}. Responde directamente, sin introducciones ni despedidas, en Markdown sencillo: párrafos cortos, "## " para apartados si es largo, "- " para listas, "- [ ] " para cosas que hay que hacer y tablas solo si comparan datos.`,` Today is ${d}. Answer directly, with no introductions or closings, in simple Markdown: short paragraphs, "## " for sections if it is long, "- " for lists, "- [ ] " for things to do and tables only to compare data.`)}}}
const TOLANG=AI_LANGS.map(([k,es,en])=>[new RegExp(`\\b(${nrm(es)}${k==='español'?'|castellano':''}|${nrm(en)})\\b`),k]);
// «tradúcelo al inglés», «en francés»: goes to the translator, which checks its own work
const toLang=q=>{const k=nrm(q).trim();const m=TOLANG.find(([re])=>re.test(k));return m&&k.split(/\s+/).length<=9&&(/\b(traduc|tradu|translat|pasa|ponlo|put (it|this)|escribelo)/.test(k)||/^(en|al|in|into|to) \w+\W*$/.test(k))?m[1]:null};

function dataAction(q,hasText){const base=ACTIONS.find(a=>a.id==='table');return {...base,id:'data',q,label:()=>q,scope:'any',
 task:()=>L(`${hasText?'Usa la información del texto para':'Crea con datos realistas de ejemplo'} lo que se pide: "${q}". Devuelve una tabla en JSON: {"columnas":["..."],"filas":[["..."]]}. Usa de 2 a 6 columnas con nombres cortos; pon los números sin texto extra (por ejemplo 120 o 15 %).`,`${hasText?'Use the information in the text to do':'Create, with realistic sample data,'} what is asked: "${q}". Return a table as JSON: {"columnas":["..."],"filas":[["..."]]}. Use 2 to 6 short column names; write numbers without extra text (for example 120 or 15%).`)}}
function editAction(q){return {id:'edit',q,g:'edit',label:()=>q,ic:'pen',kind:'replace',scope:'text',temp:.3,minRatio:.1,maxRatio:5,task:()=>L(`Aplica esta instrucción al texto: "${q}". Devuelve solo el texto resultante completo.`,`Apply this instruction to the text: "${q}". Return only the complete resulting text.`)}}
// the parts of a note that talk about the question, in their order, instead of just its beginning
function bestParts(n,q,extra,limit){const full=noteText(n,60000);if(full.length<=limit)return full;const toks=x=>norm(x).split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>2&&!STOP.has(t)).map(t=>t.length>5?t.slice(0,-2):t),W=new Map();for(const e of extra)for(const t of toks(e))W.set(t,1);for(const t of toks(q))W.set(t,2.5);
 const ls=full.split('\n'),sc=ls.map(l=>{const h=' '+norm(l).replace(/[^\p{L}\p{N}]+/gu,' ');let v=0;for(const [t,w] of W)if(h.includes(' '+t))v+=w;return v});const near=sc.map((v,i)=>v+((sc[i-1]||0)+(sc[i+1]||0))*.45+((sc[i-2]||0)+(sc[i+2]||0))*.2),keep=new Set([0]);let used=ls[0].length;
 for(const i of near.map((v,i)=>i).sort((a,b)=>near[b]-near[a]||a-b)){if(near[i]<=0&&used>limit*.5)break;if(keep.has(i)||used+ls[i].length>limit)continue;keep.add(i);used+=ls[i].length+1}
 let out='',prev=-1;for(const i of [...keep].sort((a,b)=>a-b)){out+=(prev>=0&&i>prev+1?'\n…':'')+(out?'\n':'')+ls[i];prev=i}return out}
/*@ know.js */
window.__kernoKnow={mthFix,howTo,agenda,figureAsk,figureDo,figureTables,bestParts};
/* ---------- context: what the AI works on ---------- */
function ctxNow(){const n=S.notes[cur];if(!n)return null;
 const ta=document.activeElement&&document.activeElement.matches&&document.activeElement.matches('#blocks textarea')?document.activeElement:null;
 if(ta&&ta._b&&ta.selectionEnd>ta.selectionStart){const t=ta.value.slice(ta.selectionStart,ta.selectionEnd);if(t.trim())return {type:'sel',ta,s:ta.selectionStart,e:ta.selectionEnd,text:t,bid:ta._b.id}}
 if(TS){const t=tsEnds();if(t[0].i===t[1].i){const b=n.blocks[t[0].i];clearTS();editBlock(b.id,t[0].o,t[1].o);return ctxNow()}tsToBlocks();paintBsel()}
 const ids=typeof bselIds==='function'?bselIds():[];if(ids.length){const bs=n.blocks.filter(b=>ids.includes(b.id));return {type:'blocks',ids,text:bs.map(b=>'  '.repeat(b.indent||0)+b.text).join('\n'),bid:ids.at(-1)}}
 if(ta&&ta._b){const b=ta._b;const i=n.blocks.indexOf(b);if(!ta.value.trim()&&i>0)return {type:'empty',bid:b.id,text:'',note:noteText(n,roomy())};return {type:'block',bid:b.id,text:ta.value,note:noteText(n,roomy())}}
 return noteCtx()}

/* ---------- the panel ---------- */
/*@ ai-note.js */
function closePanel(){const p=document.getElementById('kai');if(p){p.remove()}document.getElementById('aiBtn')?.classList.remove('on');if(!KAI.in){kaiMark(null);if(KAI.stop)KAI.stop();KAI.open=null}removeEventListener('scroll',KAI.reposition,true);removeEventListener('resize',KAI.reposition)}
const kaiErr=m=>{m=String(m||'');let det='';const k=m.search(/\s*Detalle:/);if(k>=0){det=m.slice(k).replace(/^\s*Detalle:\s*/,'');m=m.slice(0,k)}
 const map=[[/^La IA se cerró al arrancar/,L('KernoAI no ha podido arrancar en este ordenador.','KernoAI could not start on this computer.')+' '+L('Prueba otra vez; si sigue fallando, descarga el modelo ligero en Ajustes → KernoAI.','Try again; if it keeps failing, download the light model in Settings → KernoAI.')],[/^El modelo no está descargado/,L('Primero descarga un modelo en Ajustes → KernoAI.','First download a model in Settings → KernoAI.')],[/^Falta el motor de IA/,L('Falta el motor de KernoAI en esta instalación. Reinstala Kerno.','The KernoAI engine is missing from this install. Reinstall Kerno.')]];
 for(const [re,t] of map)if(re.test(m)){m=t;break}
 return `<div class="kai-err">${esc(kerr(m))}${det?`<details class="kai-det"><summary>${L('Ver detalles técnicos','Show technical details')}</summary><pre>${esc(det.slice(-1800))}</pre></details>`:''}</div>`};
function kaiWarm(){if(EXT.aiHot?.()||Date.now()-(KAI.warmT||0)<60000)return;KAI.warmT=Date.now();Promise.resolve(typeof aiStatus==='function'?aiStatus():null).then(()=>{const m=aiModel();if(m)return inv('ai_warm',{model:m})}).catch(()=>{})}
// lo que la IA va a tocar se queda marcado mientras el panel está abierto
function kaiMark(ctx){document.querySelectorAll('.kai-hl').forEach(x=>x.remove());document.querySelectorAll('.blk.kai-on').forEach(x=>x.classList.remove('kai-on'));if(!ctx)return;
 if(ctx.type==='sel'&&ctx.ta?.isConnected){const ta=ctx.ta,cs=getComputedStyle(ta),h=document.createElement('div');h.className='kai-hl';h.setAttribute('aria-hidden','true');for(const p of ['boxSizing','width','fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','lineHeight','paddingTop','paddingRight','paddingBottom','paddingLeft','wordSpacing','tabSize','textIndent'])h.style[p]=cs[p];h.style.left=ta.offsetLeft+'px';h.style.top=ta.offsetTop+'px';
  const m=document.createElement('mark');m.textContent=ta.value.slice(ctx.s,ctx.e);h.append(ta.value.slice(0,ctx.s),m,ta.value.slice(ctx.e));ta.after(h)}
 else if(ctx.type==='block')blockEl(ctx.bid)?.classList.add('kai-on')}
// does for you what the help explains
function doCmd(id,ctx){const c=CMDS.find(x=>x.id===id);if(!c||lkCmd(c))return;if(id==='dictate'){refocus(ctx);return startDictation()}if(c.note)return c.run();const n=S.notes[cur];if(!n)return;let b=ctx?.type==='empty'?n.blocks.find(x=>x.id===ctx.bid):n.blocks.at(-1);if(b&&(b.text.trim()||b===n.blocks[0]&&n.blocks.length>1))b=null;
 if(!b){const i=n.blocks.findIndex(x=>x.id===ctx?.bid);b={id:uid(),text:'',indent:0};n.blocks.splice(i<0?n.blocks.length:i+1,0,b);touch();renderNote()}
 editBlock(b.id,'end');const ta=document.querySelector('#blocks textarea.ed');if(!ta)return;M.mode='slash';M.items=[c];M.ctx={ta,start:0};chooseMenu(0)}
// de la IA a los botones: la línea vuelve a abrirse (el teclado no se mueve), el panel baja y los botones suben en su sitio
function kaiBack(ctx){const p=document.getElementById('kai');if(!p)return;const r=p.getBoundingClientRect(),g=p.cloneNode(true),n=S.notes[cur];
 g.removeAttribute('id');g.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));g.className='kai kai-ghost';g.inert=true;g.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
 closePanel();let id=ctx?.bid,at='end';if(!n?.blocks.some(b=>b.id===id)||ctx.type==='note'){const ok=LASTED&&LASTED.note===cur&&n.blocks.some(b=>b.id===LASTED.id);id=ok?LASTED.id:n.blocks.at(-1).id;at=ok?LASTED.pos:'end'}else if(ctx.type==='sel'){at=ctx.e}else if(LASTED&&LASTED.id===id)at=LASTED.pos;
 editBlock(id,at);phBarIn();document.body.append(g);
 const a=g.animate([{transform:'none',opacity:1},{transform:`translateY(${Math.max(60,r.height-43)}px)`,opacity:0}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?1:260,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});a.onfinish=()=>g.remove();setTimeout(()=>g.remove(),600)}
function kaiOpen(ctx,opts={}){if(!ctx||lkStop())return;kaiWarm();try{KAI.noteText=ctx.note||noteText(S.notes[cur],3000)}catch(e){KAI.noteText=''}if(KAI.in)KAI.result?.res?ainKeep():ainEnd();closePanel();
 // una selección es un trozo de una línea: se guarda lo de antes y lo de después, porque la línea se cierra
 if(ctx.type==='sel'&&ctx.ta?.isConnected)Object.assign(ctx,{was:ctx.ta.value,pre:ctx.ta.value.slice(0,ctx.s),post:ctx.ta.value.slice(ctx.e)});
 $('#selbar').hidden=true;$('#tipB')?.remove();if(ctx.type!=='sel'&&editing)commitEdit();
 const p=document.createElement('div');p.id='kai';p.className='kai';p.setAttribute('role','dialog');p.setAttribute('aria-label',L('KernoAI','KernoAI'));document.body.append(p);KAI.open={ctx,p};document.getElementById('aiBtn')?.classList.toggle('on',ctx.type==='note');kaiMark(ctx);
 // el panel, o lo que ya está dentro de la nota
 const inl=()=>KAI.in?.p===p,shut=()=>inl()?ainEnd():closePanel(),back=()=>{if(!inl()&&!p.classList.contains('ain'))refocus(ctx)};
 const hasText=!!(ctx.text&&ctx.text.trim());
 const noteHas=!!((ctx.note||ctx.text||'').trim());
 const avail=ACTIONS.filter(a=>(a.scope==='any'&&(hasText||noteHas))||(a.scope==='text'&&hasText&&(ctx.type==='sel'||ctx.type==='blocks'||ctx.type==='block'||a.id==='translate')));
 const extra=ctx.type==='note'||ctx.type==='empty'?[{id:'org',label:()=>L('Ordenar tareas y fechas','Sort tasks and dates'),ic:'org',run:()=>{shut();aiOrganize()}},{id:'pdf',label:()=>L('De PDF a tarjetas','From PDF to cards'),ic:'pdf',run:()=>{shut();pdfToCards(null)}}]:[];
 const list=[...avail,...extra];
 const src=ctx.type==='sel'?L('Texto seleccionado','Selected text'):ctx.type==='blocks'?L(`${ctx.ids.length} bloques seleccionados`,`${ctx.ids.length} blocks selected`):ctx.type==='block'?L('Este bloque','This block'):ctx.type==='empty'?L('Escribir aquí','Write here'):L('Toda la nota','Whole note');
 let q=opts.q||'',sel=0,sub=null,tab=opts.tab||(ctx.type==='note'?'sum':'write');
 const filtered=()=>{const nq=nrm(q);return list.filter(a=>nrm(a.label()).includes(nq))};
 const chev=sv('<path d="M9 6l6 6-6 6"/>',14);
 const row=(a,j)=>`<button class="kai-it${j===sel?' on':''}" data-a="${a.id}" role="option">${sv(KIC[a.ic]||AIC.agent,16)}<span>${esc(a.label())}</span>${a.sub?chev:''}</button>`;
 const subs=()=>sub?sub.sub().filter(s=>nrm(s.l).includes(nrm(q.trim()))):[];
 const menuHTML=()=>{const fn=FNS.find(f=>f.id===tab);
  if(sub){const a=sub;return `<div class="kai-sec"><button class="kai-back" data-back aria-label="${L('Volver','Back')}">${sv('<path d="M15 6l-6 6 6 6"/>',14)}</button>${esc(a.label())}</div>`+subs().map((s,j)=>`<button class="kai-it${j===sel?' on':''}" data-sub="${esc(s.k)}" role="option">${esc(s.l)}</button>`).join('')}
  if(tab==='ask')return `<div class="kai-sec">${esc(fn.name())}</div>`+(q.trim()?`<button class="kai-it kai-free on" data-free role="option">${sv(AIC.ask,16)}<span><b>${esc(q)}</b></span><kbd>↵</kbd></button>`:`<p class="kai-tip">${L('Escribe una pregunta. KernoAI lee todas tus notas, responde en pocas frases y te dice de qué nota sale.','Type a question. KernoAI reads all your notes, answers in a few sentences and tells you which note it comes from.')}</p>`);
  if(q.trim()){const notes=route(q,ctx).id==='notes',F=filtered();sel=Math.min(sel,F.length);return `<div class="kai-sec">${notes?L('Preguntar a tus notas','Ask your notes'):L('Tu petición','Your request')}</div><button class="kai-it kai-free${sel===0?' on':''}" data-free role="option">${sv(notes?AIC.ask:AIC.agent,16)}<span><b>${esc(q)}</b></span><kbd>↵</kbd></button>`+(F.length?`<div class="kai-sec">${L('Acciones','Actions')}</div>`+F.map((a,j)=>row(a,j+1)).join(''):'')}
  if(tab==='voice')return `<div class="kai-sec">${esc(fn.name())}</div><button class="kai-it on" data-rec="text" role="option">${sv(AIC.voice,16)}<span>${L('Dictar','Dictate')}</span><kbd>${MOD}D</kbd></button><button class="kai-it" data-rec="audio" role="option">${sv('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/>',16)}<span>${L('Grabar audio','Record audio')}</span></button><p class="kai-tip">${L('Al dictar, lo que dices se escribe en la nota. Si grabas audio, puedes pasarlo a texto cuando quieras.','When you dictate, what you say is written in the note. If you record audio, you can turn it into text whenever you want.')}</p>`;
  const G=fn.acts.map(id=>list.find(a=>a.id===id)).filter(Boolean);sel=Math.min(sel,Math.max(0,G.length-1));
  const tip=ctx.type==='note'||ctx.type==='empty'?(tab==='write'?L('Selecciona un texto para corregirlo, acortarlo o cambiar su tono.','Select some text to fix it, shorten it or change its tone.'):!G.length?L('Esta nota está vacía. Escribe algo y vuelve a abrir KernoAI.','This note is empty. Write something and open KernoAI again.'):''):'';
  return `<div class="kai-sec">${esc(fn.name())}</div>`+G.map(row).join('')+(tip?`<p class="kai-tip">${tip}</p>`:'')};
 const tabsHTML=()=>FNS.map(f=>`<button class="kai-tab" role="tab" data-tab="${f.id}" title="${esc(f.name())}" aria-selected="${f.id===tab&&!(q.trim()&&tab!=='ask'&&!sub)}" tabindex="-1">${sv(AIC[f.ic],20)}<span>${esc(f.tab())}</span></button>`).join('');
 const hint=()=>sub?.id==='translate'?L('Busca un idioma…','Search for a language…'):tab==='ask'?L('¿Qué quieres saber de tus notas?','What do you want to know from your notes?'):hasText&&ctx.type!=='note'?L('Pide un cambio en este texto o elige una acción…','Ask for a change to this text or pick an action…'):L('Pídele algo a KernoAI…','Ask KernoAI for something…');
 const refresh=()=>{p.querySelector('.kai-tabs').innerHTML=tabsHTML();p.querySelector('.kai-list').innerHTML=menuHTML();const i=p.querySelector('#kaiq');i.placeholder=hint();const o=p.querySelector('.kai-src');if(o)o.textContent=tab==='ask'?L('Todas tus notas','All your notes'):src;place()};
 const setTab=t=>{if(tab!==t&&t!=='ask'&&q){q='';p.querySelector('#kaiq').value=''}tab=t;sub=null;sel=0;refresh();p.querySelector('#kaiq').focus()};
 const paintMenu=()=>{p.innerHTML=`<div class="kai-bar">${sv(AIC.agent,20)}<input id="kaiq" aria-label="${L('Pregunta o pide algo a KernoAI','Ask KernoAI')}" autocomplete="off" value="${esc(q)}">${onPhone()?`<button class="kai-bk" data-kback aria-label="${L('Volver a los botones','Back to the buttons')}">${sv('<path d="M20 12H5M11 5.500 4.500 12l6.500 6.500"/>',22)}</button>`:`<span class="kai-src">${esc(src)}</span>`}</div><div class="kai-tabs" role="tablist" aria-label="${L('Funciones de KernoAI','KernoAI functions')}"></div><div class="kai-list" role="listbox" aria-label="${L('Acciones','Actions')}"></div>${onPhone()?'':'<div class="kai-foot"><span><kbd>←→</kbd> <kbd>↑↓</kbd> <kbd>↵</kbd> <kbd>Esc</kbd></span></div>'}`;const i=p.querySelector('#kaiq');refresh();i.focus();i.setSelectionRange(q.length,q.length)};
 // debajo del texto si cabe y, si no, en el lado con más sitio: el panel nunca tapa lo que se está cambiando
 const place=()=>{if(inl())return;const el=blockEl(ctx.bid)||document.getElementById('blocks');if(!el)return;const r=el.getBoundingClientRect(),br=document.getElementById('blocks').getBoundingClientRect(),nar=innerWidth<640;const w=nar?innerWidth-16:Math.min(620,br.width||620,innerWidth-16);p.style.width=w+'px';p.style.maxHeight='';
  if(ctx.type==='note'){const b=document.getElementById('aiBtn')?.getBoundingClientRect(),y=Math.max(60,(b&&b.height?b.bottom:52)+10);p.style.maxHeight=innerHeight-y-16+'px';p.style.top=y+'px';p.style.left=(nar?8:Math.max(8,Math.min(br.width?br.left+(br.width-w)/2:(innerWidth-w)/2,innerWidth-w-8)))+'px';return}
  const h=p.offsetHeight,dn=innerHeight-r.bottom-16,up=r.top-68;let top=h<=dn||dn>=up?Math.min(r.bottom+8,innerHeight-Math.min(h,Math.max(dn,200))-8):Math.max(60,r.top-Math.min(h,up)-8);const mh=Math.min(innerHeight-68,Math.max(200,h<=dn||dn>=up?dn:up));top=Math.max(60,Math.min(top,innerHeight-Math.min(h,mh)-8));p.style.maxHeight=mh+'px';p.style.left=(nar?8:Math.max(8,Math.min(br.left,innerWidth-w-8)))+'px';p.style.top=top+'px'};
 // sin sitio ni arriba ni abajo, se sube el texto antes de abrir
 const room=()=>{const el=blockEl(ctx.bid);if(!el||ctx.type==='note')return;const r=el.getBoundingClientRect(),need=Math.min(360,innerHeight*.5);if(innerHeight-r.bottom-16<need&&r.top-68<need){$('#main').scrollBy({top:Math.min(r.top-76,need-(innerHeight-r.bottom-16))});place()}};
 KAI.reposition=place;addEventListener('scroll',place,true);addEventListener('resize',place);
 // what Kerno knows by itself is answered at once, with no model
 const xbtn=`<button class="ib sm" data-do="close" title="${L('Cerrar (Esc)','Close (Esc)')}" aria-label="${L('Cerrar (Esc)','Close (Esc)')}">${sv('<path d="M6 6l12 12M18 6 6 18"/>',16)}</button>`;
 const card=(title,html,acts,ic)=>{KAI.stop=null;KAI.result={res:''};p.innerHTML=`<div class="kai-run"><div class="kai-rh">${sv(ic||AIC.ask,17)}<b>${esc(title)}</b><span class="kai-st"></span></div><div class="kai-out kai-know">${html}</div><div class="kai-acts" id="kaiacts">${acts}<span class="sp"></span>${xbtn}</div></div>`;place();ainFocus(p.querySelector('.btn.pri')||p.querySelector('.kai-acts button'))};
 const askAI=`<button class="btn sm" data-askai>${L('Preguntar a KernoAI','Ask KernoAI')}</button>`;
 const helpCard=(h,more=[])=>{const e=EN()?1:0,kb=t=>inline(MOD==='Ctrl+'?t:t.replace(/Ctrl\+/g,MOD));card(h.t[e],`<p>${kb(h.a[e])}</p>`+(more.length?`<div class="kai-rel"><span>${L('También','See also')}</span>${more.map(x=>`<button data-kn="${KNOW.indexOf(x)}">${esc(x.t[e])}</button>`).join('')}</div>`:''),(h.c?`<button class="btn pri sm" data-kc2="${h.c}">${/^(home|trash|versions|tpl|pdf|share|focus|move|find)$/.test(h.c)?L('Abrir','Open'):L('Hacerlo ahora','Do it now')}</button>`:h.s?`<button class="btn pri sm" data-ks="${h.s}">${L('Abrir Ajustes','Open Settings')}</button>`:'')+askAI)};
 const known=qq=>{if(ctx.type==='sel'||ctx.type==='blocks')return false;KAI.asked=qq;
  const J=jot(qq),W=J&&capture(J,{said:1});if(W){KAI.undo=W.undo;card(W.items.length>1?L(`${W.items.length} cosas apuntadas`,`${W.items.length} things added`):L('Apuntado','Added'),`<div class="kai-ag">${W.items.map((x,i)=>`<button data-open="${W.n.id}" data-ob="${W.ids[i]}"><i class="${x.k}"></i><span>${esc(x.txt)}</span><small>${x.d?esc(dayLabel(x.d)):L('Sin fecha','No date')}${x.t?' · '+esc(x.t):''}</small></button>`).join('')}</div>`,`<button class="btn pri sm" data-do="close">${L('Vale','OK')}</button><button class="btn sm" data-kund>${L('Deshacer','Undo')}</button><button class="btn sm" data-kc2="home">${L('Abrir Inicio','Open Home')}</button>`,KIC.check);return true}
  const H=howTo(qq);if(H){helpCard(H[0],H.slice(1));return true}
  const A=agenda(qq);if(!A)return false;const n=A.items.length,G=x=>x.d?dayLabel(x.d):L('Sin fecha','No date');
  card(A.name,(n?`<div class="kai-ag">${A.items.slice(0,40).map((x,i)=>(A.byDay&&(!i||G(A.items[i-1])!==G(x))?`<h4>${esc(G(x))}</h4>`:'')+`<button data-open="${x.n}" data-ob="${x.b}"><i class="${x.k}"></i><span>${itemTxt(x)}</span><small>${x.t?esc(x.t)+' · ':''}${esc(titleOf(S.notes[x.n]))}</small></button>`).join('')}</div>${n>40?`<p class="kai-tip">+ ${n-40}</p>`:''}`:`<p>${L('No tienes nada apuntado.','You have nothing noted down.')}</p>`)+(A.late?`<p class="kai-tip">${A.late===1?L('Además hay 1 tarea atrasada.','There is also 1 overdue task.'):L(`Además hay ${A.late} tareas atrasadas.`,`There are also ${A.late} overdue tasks.`)}</p>`:''),(n?`<button class="btn pri sm" data-kins>${L('Insertar en la nota','Insert in the note')}</button>`:'')+`<button class="btn sm" data-kc2="home">${L('Abrir Inicio','Open Home')}</button>`+(n?'':askAI),AIC.org||AIC.ask);KAI.kmd=agendaMd(A);return true};
 // the AI only understands what has to be added up; Kerno does the sum
 const figures=async qq=>{if(ctx.type==='sel'||ctx.type==='blocks')return false;const T=figureTables(qq);if(!T.length)return false;await aiStatus();if(!aiModel())return false;let halt=false;KAI.asked=qq;KAI.stop=()=>{halt=true;if(DK.curReq)inv('ai_stop',{req:DK.curReq})};
  work(qq,{id:'notes'});const ph=phases(p.querySelector('#kaist'));ph.set(DK.ai?.running?PH.think:PH.boot);p.querySelector('#kaistop').onclick=e=>{stopping(e.currentTarget);KAI.stop()};
  let r=null;try{const A=figureAsk(qq,T);r=figureDo(aiJSON(await aiRun(A.messages,{max:220,temp:0,json:true,schema:A.schema})),T,qq)}catch(e){}ph.end();if(!inl())return true;if(halt){shut();back();return true}if(!r)return false;
  const from=`<div class="kai-src2"><span>${L('De la tabla de','From the table in')}</span><button data-open="${r.t.n.id}" data-ob="${r.t.b.id}">${esc(titleOf(r.t.n))}</button></div>`;if(r.none!=null){card(qq,`<p>${L('En esa tabla no hay nada con','That table has nothing with')} «${esc(String(r.none))}».</p>${from}`,askAI);return true}
  const H=r.G?r.G[0]:r.t.rows[0],R=r.G?r.G.slice(1,9):r.R.slice(0,6),more=r.G?r.G.length-9:r.R.length-6,cell=v=>checkCell(v)??esc(stripInline(v||'')),num=H.map((_,c)=>(r.G?c===1:colKind(r.t.rows,r.t.ct,c)==='number')?' class="r"':'');card(qq,`<div class="kai-fig"><b>${esc(r.big)}</b><span>${esc(r.what)}${r.cond?' · '+esc(r.cond):''}${r.n?` · ${r.n} ${r.n===1?L('fila','row'):L('filas','rows')}`:''}</span></div><div class="kai-ft"><table><tr>${H.map((h,c)=>`<th${num[c]}>${esc(stripInline(h))}</th>`).join('')}</tr>${R.map(x=>`<tr>${H.map((_,c)=>`<td${num[c]}>${cell(x[c])}</td>`).join('')}</tr>`).join('')}</table>${more>0?`<p class="kai-tip">+ ${more} ${L('filas','rows')}</p>`:''}</div>${from}`,`<button class="btn pri sm" data-kins>${L('Insertar en la nota','Insert in the note')}</button>`+askAI);KAI.kmd=r.G?tableToMd(r.G):`${r.what}${r.cond?' ('+r.cond+')':''}: **${r.big}**`;return true};
 const runFree=async(qq,o={})=>{const ag=route(qq,ctx);const k=nrm(qq);if(!o.ai&&known(qq))return;
  const tl=toLang(qq);if(tl&&hasText){go(ACTIONS.find(a=>a.id==='translate'),{sub:tl});return}
  if(!o.ai&&(/[?]|^\s*¿?\s*(cu[aá]nt|qu[eé]|cu[aá]l|suma|media|total|how|what|which|who|qui[eé]n|sum|average)/i.test(qq)||figureLead(qq))&&await figures(qq))return;
  if(ag.id==='notes'){await notesAnswer(qq);return}
  if(ag.id==='planner'&&/(tarea|task|pendiente|to.?do|checklist)/.test(k)&&hasText){go(ACTIONS.find(a=>a.id==='tasks'),{agent:ag});return}
  if(ag.id==='study'&&/(tarjeta|flashcard|preguntas de|quiz|test)/.test(k)&&(hasText||ctx.note)){go(ACTIONS.find(a=>a.id==='cards'),{agent:ag});return}
  if(ag.id==='data'){go(dataAction(qq,hasText),{agent:ag});return}
  if(ag.id==='editor'&&hasText&&(ctx.type==='sel'||ctx.type==='blocks'||ctx.type==='block')){go(editAction(qq),{agent:ag});return}
  go(promptAction(qq,hasText,ag),{agent:ag})};
 // la IA se pone a ello, ya dentro de la nota
 const work=(label,a)=>{KAI.result=null;ainOpen(p,ctx,a);p.innerHTML=`<div class="ain-h">${thinking(36)}<div><b>${esc(label)}</b><span class="cx-st" id="kaist" role="status"></span></div><button class="ain-x" id="kaistop" title="${L('Detener','Stop')}" aria-label="${L('Detener','Stop')}">${sv(ainStop,22)}</button></div><div class="ain-b" id="kaiout"></div><div class="kai-src2" id="kaisrc"></div><div class="kai-acts" id="kaiacts" hidden></div>`;if(!onPhone())ainFocus(p.querySelector('#kaistop'))};
 const phases=(st,a)=>{const t0=Date.now(),face=p.querySelector('.kai-think');let txt='',n=0;const paint=()=>{if(!inl()||!txt){clearInterval(iv);return}const s=Math.round((Date.now()-t0)/1000);ainSay(st,txt,s>5?` ${s} s`:'');if(txt===PH.boot&&++n%2===0)aiStatus().then(()=>{if(DK.ai?.running&&txt===PH.boot)set(PH.think)}).catch(()=>{})};const iv=setInterval(paint,500);const set=x=>{txt=x;paint();FACE.turnTo(face,x===PH.boot?'orbit':x===PH.find?'search':faceOf(a));FACE.wait(face,1.5)};return {set,end:x=>{txt='';clearInterval(iv);st.className='ain-ok';st.textContent=x||'';FACE.rest(face)}}};
 const PH={boot:L('Preparando KernoAI…','Getting KernoAI ready…'),find:L('Buscando en tus notas…','Searching your notes…'),think:L('Pensando…','Thinking…'),write:L('Escribiendo…','Writing…')};
 const stopping=b=>{b.disabled=true;const s=p.querySelector('#kaist');if(s)s.textContent=L('Deteniendo…','Stopping…')};
 const notesAnswer=async(qq,o={})=>{if(!o.ai&&!o.prev&&(known(qq)||await figures(qq)))return;await aiStatus();if(!aiModel()){shut();return needAI()}
  let halt=false;KAI.stop=()=>{halt=true;if(DK.curReq)inv('ai_stop',{req:DK.curReq})};const A={kind:'insert',id:'notes',q:qq,label:()=>qq};
  work(qq,{id:'notes'});
  const out=p.querySelector('#kaiout'),st=p.querySelector('#kaist');const ph=phases(st);ph.set(DK.ai?.running?PH.find:PH.boot);p.querySelector('#kaistop').onclick=e=>{stopping(e.currentTarget);KAI.stop()};const stopped=()=>{out.innerHTML=`<p class="kai-tip">${L('Detenido.','Stopped.')}</p>`;ph.end();finishActs('',A,{})};
  // Search by meaning without another model: the AI first lists related words and synonyms (also in Spanish and English, so notes in either language are found).
  let extra=[];try{const ql=langName(detLang(qq)||detLang(KAI.noteText)||uiLang());const r=aiJSON(await aiRun([{role:'system',content:SYS_EDIT()},{role:'user',content:`List 6 to 12 search words for finding notes that answer this question: synonyms, related words, typical words that would appear in the answer, and the main words translated into Spanish and English. Short words only, no explanations. Return JSON: {"palabras":["..."]}\n\nQUESTION (${ql}): ${qq}`}],{max:160,temp:.2,json:true,schema:{type:'object',properties:{palabras:{type:'array',items:{type:'string'}}},required:['palabras']}}));extra=(r&&r.palabras||[]).map(String).slice(0,14)}catch(e){}
  const all=qq+(o.prev?' '+o.prev.q:''),hits=retrieve(all,6,extra);const ag=AGENTS.find(a=>a.id==='notes');
  if(halt){stopped();return}ph.set(PH.think);
  if(!hits.length){out.innerHTML=`<div class="kai-err">${L('No he encontrado nada sobre eso en tus notas.','I found nothing about that in your notes.')}</div>`;ph.end();KAI.asked=qq;finishActs('',A,{});const x=p.querySelector('#kaiacts');x?.insertAdjacentHTML('afterbegin',`<button class="btn pri sm" data-free2>${L('Responder sin mis notas','Answer without my notes')}</button>`);x?.querySelector('button').focus();return}
  const ctxT=hits.map((n,i)=>`[${i+1}] ${titleOf(n)}\n${bestParts(n,all,extra,Math.max(700,Math.floor(roomy()/hits.length)))}`).join('\n\n');let acc='';
  try{let r=aiClean(await aiRun([{role:'system',content:ag.persona()+` You answer in ${langName(detLang(qq)||uiLang())}, the language of the question, using only the notes. You combine information from several notes when needed. If the answer is not in the notes, say so clearly instead of guessing. Today is ${new Date().toDateString()}.`},...(o.prev?[{role:'user',content:o.prev.q},{role:'assistant',content:o.prev.a}]:[]),{role:'user',content:`${L('NOTAS','NOTES')}:\n${ctxT}\n\n${L('PREGUNTA','QUESTION')}: ${qq}\n\n${L('Responde en pocas frases. Cita cada nota que uses con su número entre corchetes, por ejemplo [1].','Answer in a few sentences. Cite each note you use with its number in brackets, e.g. [1].')}`}],{max:500,temp:.2,onToken:t=>{acc+=t;ainText(out,aiClean(acc));ph.set(PH.write);place()}}));
   if(halt&&!r){stopped();return}
   const used=[...new Set([...r.matchAll(/\[(\d+)\]/g)].map(m=>+m[1]-1))].filter(i=>hits[i]);r=used.length===1?r.replace(/\s*\[\d+\]/g,''):r.replace(/(\[\d+\])([.\s]*)\1/g,(m,c,s)=>c+(s.includes('.')?'.':''));r=r.replace(/([.!?])\s*\.+(?=\s|$)/g,'$1').trim();
   await ainText(out,r,1);ph.end(halt?L('Detenido','Stopped'):L('Listo','Done'));const show=used.length?used:hits.map((_,i)=>i).slice(0,3);
   p.querySelector('#kaisrc').innerHTML=`<span>${L('Fuentes','Sources')}</span>`+show.map(i=>`<button data-open="${hits[i].id}">[${i+1}] ${esc(titleOf(hits[i]))}</button>`).join('');p.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>{shut();openNote(x.dataset.open)});
   finishActs(r,A,{})}catch(e){if(String(e.message||e)!=='no-model')out.innerHTML=kaiErr(e.message||e);ph.end();finishActs('',A,{})}};
 const choose=(a,subv)=>{if(a.run)return a.run();if(a.sub&&subv==null){sub=a;sel=0;q='';paintMenu();return}go(a,{sub:subv})};
 const go=async(a,o)=>{await aiStatus();if(!aiModel()){shut();return needAI()}
  const signal={stop:false};KAI.stop=()=>{signal.stop=true;if(DK.curReq)inv('ai_stop',{req:DK.curReq})};
  if(a.id==='translate'&&ctx.type==='note'&&o.text==null)return wholeNote(a,o,signal);
  let text=o.text??ctx.text;if(o.text==null&&(ctx.type==='empty'||(a.id==='continue'&&ctx.type!=='sel')))text=(ctx.note||'')||text;if(o.text==null&&a.id==='prompt'&&ctx.type==='empty')text='';
  if(o.text==null&&a.id==='prompt'&&text&&ctx.type!=='sel'&&ctx.type!=='blocks'&&ctx.type!=='block')text=ctx.note||text;
  const label=a.label()+(o.sub&&a.sub?' · '+((a.sub().find(s=>s.k===o.sub)||{}).l||''):'');
  work(label,a);
  const out=p.querySelector('#kaiout'),st=p.querySelector('#kaist'),ph=phases(st,a);ph.set(DK.ai&&DK.ai.running?PH.think:PH.boot);
  const show=t=>{ainText(out,t);ph.set(PH.write);place()};
  p.querySelector('#kaistop').onclick=e=>{stopping(e.currentTarget);KAI.stop()};
  let res='';try{res=await runAction(a,o,(a.id==='prompt'?text:text)||'',show,signal);if(a.id==='prompt'&&!text)res=aiClean(res)}catch(e){if(String(e.message||e)!=='no-model')out.innerHTML=kaiErr(e.message||e);ph.end();finishActs('',a,o);return}
  if(!res.trim()&&signal.stop){out.innerHTML=`<p class="kai-tip">${L('Detenido.','Stopped.')}</p>`;ph.end();finishActs('',a,o);return}
  if(!res.trim()){out.innerHTML=`<div class="kai-err">${esc(a.empty?a.empty():L('KernoAI no ha devuelto nada. Prueba otra vez o con otro texto.','KernoAI returned nothing. Try again or with another text.'))}</div>`;ph.end();finishActs('',a,o);return}
  await ainText(out,res,1);ph.end(signal.stop?L('Detenido','Stopped'):L('Listo','Done'));finishActs(res,a,o,signal.stop)};
 // the whole note in another language: a new note with the same headings, lists, tables and charts
 const wholeNote=async(a,o,signal)=>{const n=S.notes[cur],lab=(a.sub().find(s=>s.k===o.sub)||{}).l||'';work(a.label()+' · '+lab,{...a,id:'whole'});
  const out=p.querySelector('#kaiout'),ph=phases(p.querySelector('#kaist'),a);ph.set(DK.ai?.running?PH.think:PH.boot);p.querySelector('#kaistop').onclick=e=>{stopping(e.currentTarget);KAI.stop()};
  const T=n.blocks.map(b=>b.text),RAW=/^(```|\$\$|!\[|-{3,}\s*$|\*{3,}\s*$)/,jobs=[];let run=[],size=0;const flush=()=>{if(run.length)jobs.push(run);run=[];size=0};
  T.forEach((t,i)=>{if(!t.trim())return;if(RAW.test(t)){flush();if(CHRE.test(t))jobs.push([i]);return}if(!i||/^\||\n/.test(t)){flush();jobs.push([i]);return}if(size+t.length>1500)flush();run.push(i);size+=t.length});flush();
  const pre=t=>(t.match(PREF)||[''])[0],one=async t=>{try{return aiClean(await runAction(a,o,t,null,signal))||t}catch(e){if(/^(El texto ya|The text is)/.test(e.message||''))return t;throw e}};
  const put=(i,v)=>{v=v.trim();if(v)T[i]=pre(n.blocks[i].text)+v.slice(pre(v).length)};let done=0;
  try{for(const J of jobs){if(signal.stop)break;const t=T[J[0]];
    if(/^\|/.test(t)){const R=parseTable(t),Q=parseTable((await one(t)).split('\n').filter(l=>/^\s*\|/.test(l)).join('\n')||'| |');if(Q.length===R.length&&Q[0].length===R[0].length)T[J[0]]=tableToMd(Q.map((q,y)=>q.map((v,x)=>chNum(R[y][x])!=null||isDateStr(R[y][x])||CT_CHECK.test(R[y][x].trim())||!R[y][x].trim()?R[y][x]:v)))}
    else if(CHRE.test(t)){const m=t.match(/^(titulo|título|title): *(.+)$/im);if(m)T[J[0]]=t.replace(m[0],m[1]+': '+(await one(m[2])).replace(/\n[\s\S]*/,''))}
    else if(J.length===1)put(J[0],await one(t));
    else{const r=(await one(J.map(i=>T[i]).join('\n'))).split('\n').filter(x=>x.trim());if(r.length===J.length)J.forEach((i,k)=>put(i,r[k]));else for(const i of J){if(signal.stop)break;put(i,(await one(T[i])).replace(/\n+/g,' '))}}
    ph.set(`${Math.round(++done/jobs.length*100)} %`);const upto=Math.max(...jobs.slice(0,done).flat());ainText(out,T.slice(0,upto+1).map((t,i)=>RAW.test(t)?'':'  '.repeat(n.blocks[i].indent||0)+(i?t:'# '+t.replace(/^#+ /,''))).join('\n'));place()}}
  catch(e){if(String(e.message||e)!=='no-model')out.innerHTML=kaiErr(e.message||e);ph.end();finishActs('',a,o);return}
  if(signal.stop){out.innerHTML=`<p class="kai-tip">${L('Detenido.','Stopped.')}</p>`;ph.end();finishActs('',a,o);return}
  ph.end(L('Listo','Done'));const acts=p.querySelector('#kaiacts');p.querySelector('#kaistop')?.remove();acts.hidden=false;acts.innerHTML=`<button class="btn pri sm" data-mk>${L('Crear la nota traducida','Create the translated note')} <kbd>↵</kbd></button><span class="sp"></span>${xbtn}`;KAI.result={res:'',a,o};
  acts.querySelector('[data-mk]').onclick=()=>{const c=dupNote({...n,blocks:n.blocks.map((b,i)=>({...b,text:T[i]}))});c.blocks[0].text=T[0];save();shut();openNote(c.id);renderSidebar();toast(L('Nota traducida creada','Translated note created'))};ainFocus(acts.querySelector('button'));ainSee(p)};
 // a change to what it has just written
 const refine=q2=>{const R=KAI.result;q2=q2.trim();if(!R?.res||!q2)return;if(R.a.id==='notes'){notesAnswer(q2,{prev:{q:R.a.q,a:R.res}});return}const tl=toLang(q2),base=tl?ACTIONS.find(a=>a.id==='translate'):editAction(q2),top=R.a.kind==='top';KAI.result=null;go({...base,id:tl?'translate':'edit',kind:R.a.kind,label:()=>q2,sub:null,wrap:top?r=>/^>/.test(r)?r:'> [!resumen] '+r:R.a.wrap&&(r=>/^>/.test(r)?r:R.a.wrap(r)),src:R.a},{...R.o,sub:tl||undefined,agent:AGENTS[0],text:R.res})};
 // a new note with what it has written
 const asNote=R=>{const bs=mdToBlocks(R.res.replace(/^> \[!resumen\] /i,''));if(!bs.length)return;const h=/^#{1,3} /.test(bs[0].text)?bs.shift().text.replace(/^#+ /,''):(R.a.q||R.a.label()).replace(/[¿?¡!.]+$/g,'').replace(/^[¿¡]/,'').slice(0,80),c=mkNote([h[0].toLocaleUpperCase()+h.slice(1),...bs],{folder:S.notes[cur]?.folder});save();shut();openNote(c.id);renderSidebar()};
 const toChart=res=>{const R=res.split('\n').filter(l=>l.trim().startsWith('|'));if(R.length<3)return null;const rows=parseTable(R.join('\n')),o={...bestChart(rows),tbl:tableToMd(rows)};return '```chart\n'+chartBody(o)+'\n```'};
 const finishActs=(res,a,o,half)=>{const acts=p.querySelector('#kaiacts');if(!acts||!inl())return;p.querySelector('#kaistop')?.remove();acts.hidden=false;const canReplace=res&&!half&&a.kind==='replace'&&(ctx.type==='sel'||ctx.type==='blocks'||ctx.type==='block');const insertLabel=a.kind==='top'&&S.notes[cur]?.blocks.some(b=>isSum(b.text))?L('Cambiar el resumen','Update the summary'):canReplace?L('Dejar aparte','Keep both'):L('Quedármelo','Keep it');
  acts.innerHTML=res?`${canReplace?`<button class="btn pri sm" data-do="replace">${L('Reemplazar','Replace')} <kbd>↵</kbd></button><button class="btn sm" data-do="insert">${insertLabel}</button>`:`<button class="btn pri sm" data-do="insert">${insertLabel} <kbd>↵</kbd></button>`}${res&&/^\|/m.test(res)&&typeof chartBody==='function'?`<button class="btn sm" data-do="chart">${L('Insertar como gráfico','Insert as chart')}</button>`:''}<button class="btn sm" data-do="close">${L('Borrar','Delete')}</button>`:`<button class="btn sm" data-do="retry">${L('Reintentar','Retry')}</button><button class="btn sm" data-do="close">${L('Cerrar','Close')}</button>`;
  p.querySelector('.ain-i')?.remove();if(res)p.querySelector('.ain-h').insertAdjacentHTML('beforeend',`<div class="ain-i">${[['copy',L('Copiar','Copy'),'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'],...(a.kind!=='replace'&&words(res)>12?[['note',L('Crear una nota con esto','Make a note from this'),'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>']]:[]),['retry',L('Reintentar','Retry'),'<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/>']].map(([k,l,i])=>`<button class="ib sm" data-do="${k}" title="${l}" aria-label="${l}">${sv(i,18)}</button>`).join('')}</div>`);
  p.querySelector('.kai-fu')?.remove();if(res&&!half)acts.insertAdjacentHTML('beforebegin',`<form class="kai-fu">${sv(AIC.agent,16)}<input aria-label="${L('Pedir un cambio','Ask for a change')}" autocomplete="off" placeholder="${a.id==='notes'?L('Sigue preguntando…','Ask something else…'):onPhone()?L('Pide un cambio…','Ask for a change…'):L('Pide un cambio: más corto, en inglés, con ejemplos…','Ask for a change: shorter, in Spanish, with examples…')}"></form>`);
  KAI.result={res,a,o,canReplace};if(KAI.in.nid!==cur)return ainAway();ainFocus(acts.querySelector('.btn.pri,.btn'));ainSee(p)};
 p.addEventListener('submit',e=>{const f=e.target.closest('.kai-fu');if(!f)return;e.preventDefault();refine(f.querySelector('input').value)});
 if(onPhone())phSheet(p);
 p.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('kback' in b.dataset)return kaiBack(ctx);if(b.dataset.tab==='ask'){if(S.notes[cur]?.lk)return toast(TB('Una nota protegida no entra en el chat','A protected note cannot be used in the chat'));const id=cur,own=!isEmpty(S.notes[id]);if(editing)commitEdit();return chatOpen(own?{notes:[id]}:{fresh:1})}
  if(b.hasAttribute('data-askai')){tab==='ask'?notesAnswer(KAI.asked,{ai:1}):runFree(KAI.asked,{ai:1});return}
  if(b.hasAttribute('data-free2')){const ag=AGENTS.find(a=>a.id==='writer');go(promptAction(KAI.asked,false,ag),{agent:ag,text:''});return}
  if(b.dataset.kn){helpCard(KNOW[+b.dataset.kn]);return}
  if(b.dataset.ks){shut();settingsDialog(b.dataset.ks);return}
  if(b.dataset.kc2){shut();doCmd(b.dataset.kc2,ctx);return}
  if(b.hasAttribute('data-kins')){applyResult(ctx,KAI.kmd,'insert');shut();return}
  if(b.hasAttribute('data-kund')){KAI.undo?.();KAI.undo=null;shut();back();if(VW.open)renderView();toast(L('Deshecho','Undone'));return}
  if(b.dataset.ob){shut();openNote(b.dataset.open,{block:b.dataset.ob});return}
  if(b.dataset.back!=null){sub=null;sel=0;paintMenu();return}
  if(b.dataset.a){const a=list.find(x=>x.id===b.dataset.a);if(a)choose(a);return}
  if(b.dataset.sub){choose(sub,b.dataset.sub);return}
  if(b.dataset.tab){setTab(b.dataset.tab);return}
  if(b.hasAttribute('data-rec')){const rec=b.dataset.rec==='audio';shut();if(rec){if(editing)commitEdit();recordDialog(ctx.bid||S.notes[cur].blocks.at(-1).id)}else{back();startDictation()}return}
  if(b.hasAttribute('data-free')){tab==='ask'?notesAnswer(q):runFree(q);return}
  const d=b.dataset.do;if(!d)return;const R=KAI.result;
  if(d==='close'){shut();back();return}
  if(d==='retry'){KAI.result=null;R.a.id==='notes'?notesAnswer(R.a.q):go(R.a,R.o||{});return}
  if(d==='note'){asNote(R);return}
  if(d==='copy'){navigator.clipboard?.writeText(R.res).then(()=>toast(L('Copiado','Copied')),()=>toast(tr('No se pudo copiar')));return}
  if(d==='chart'){const c=toChart(R.res);if(c){applyResult(ctx,c,'insert');shut()}return}
  if(d==='replace'||d==='insert'){applyResult(ctx,R.res,d);shut();return}});
 p.addEventListener('input',e=>{if(e.target.id==='kaiq'){q=e.target.value;sel=0;if(q&&sub&&!subs().length)sub=null;refresh()}});
 const mark=()=>p.querySelectorAll('.kai-it').forEach((x,j)=>x.classList.toggle('on',j===sel));
 p.addEventListener('mousemove',e=>{const x=e.target.closest('.kai-it');if(!x||x.classList.contains('on'))return;sel=[...p.querySelectorAll('.kai-it')].indexOf(x);mark()});
 p.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(sub){sub=null;sel=0;paintMenu();return}shut();back();return}
  const its=[...p.querySelectorAll('.kai-it')];if(e.target.id==='kaiq'){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!its.length)return;sel=(sel+(e.key==='ArrowDown'?1:-1)+its.length)%its.length;mark();its[sel].scrollIntoView({block:'nearest'});return}
   if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!q&&!sub){e.preventDefault();const i=FNS.findIndex(f=>f.id===tab);setTab(FNS[(i+(e.key==='ArrowRight'?1:-1)+FNS.length)%FNS.length].id);return}
   if(e.key==='Enter'){e.preventDefault();const it=its[sel];if(it)it.click();else if(q.trim())runFree(q);return}
   if(e.key==='Backspace'&&!q&&sub){sub=null;sel=0;paintMenu()}}
  else if(e.target.closest('.kai-fu')){}
  else if(e.key.length===1&&e.key!==' '&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&p.querySelector('.kai-fu input'))p.querySelector('.kai-fu input').focus();
  else if(e.key==='Enter'&&KAI.result&&e.target.closest('#kaiacts')==null&&!e.target.matches('button')){e.preventDefault();p.querySelector('#kaiacts .btn.pri')?.click()}},true);
 setTimeout(()=>{KAI.outside=ev=>{if(!p.isConnected||inl()){document.removeEventListener('mousedown',KAI.outside,true);return}if(!p.contains(ev.target)&&!ev.target.closest?.('#dic,#micBtn')&&!KAI.result){shut();setTimeout(()=>{const t=document.querySelector('#blocks textarea.ed');if(!KAI.open&&editing&&t&&document.activeElement!==t)commitEdit()},0);document.removeEventListener('mousedown',KAI.outside,true)}};document.addEventListener('mousedown',KAI.outside,true)},0);
 KAI.result=null;
 if(opts.action){const a=list.find(x=>x.id===opts.action);if(a){paintMenu();choose(a,opts.sub);return}}
 paintMenu();if(opts.run&&q.trim()){notesAnswer(q);return}room()}
function refocus(ctx){if(ctx.type==='sel'&&ctx.ta&&ctx.ta.isConnected){ctx.ta.focus();ctx.ta.setSelectionRange(ctx.s,ctx.e)}else if(ctx.type==='empty'||ctx.type==='block'){editBlock(ctx.bid,'end')}}
function renderPreview(t){const rm=String(t||'').match(/^>\s?\[!resumen\]\s?([\s\S]*)$/i);if(rm){const ls=rm[1].split('\n');return `<div class="kai-sum"><span class="kai-sumh">${L('Resumen','Summary')}</span><p>${inline(ls[0]||'')}</p>${ls.slice(1).filter(x=>x.trim()).map(x=>`<div class="kai-l"><i class="kai-bu"></i><span>${inline(x.replace(/^[-*]\s*/,''))}</span></div>`).join('')}</div>`}const bs=mdToBlocks(mthFix(t));if(!bs.length)return '';return bs.map(b=>{const x=b.text;if(x.startsWith('$$'))return `<div class="kai-mth">${tex2mml(mathBody(x),true)}</div>`;const pad=b.indent?` style="margin-left:${b.indent*18}px"`:'';
 if(x.startsWith('|')){const rows=parseTable(x);return `<table class="kai-tb">${rows.map((r,k)=>`<tr>${r.map(c=>`<${k?'td':'th'}>${inline(c)}</${k?'td':'th'}>`).join('')}</tr>`).join('')}</table>`}
 if(/^- \[ \] /.test(x))return `<div class="kai-l"${pad}><i class="kai-cb"></i>${inline(x.slice(6))}</div>`;
 if(/^[-*] /.test(x))return `<div class="kai-l"${pad}><i class="kai-bu"></i><span>${inline(x.slice(2))}</span></div>`;
 if(/::/.test(x)){const [qq,aa]=x.split('::');return `<div class="kai-card"><b>${inline(qq.trim())}</b><span>${inline((aa||'').trim())}</span></div>`}
 if(/^#{1,3} /.test(x))return `<div class="kai-h">${inline(x.replace(/^#+ /,''))}</div>`;
 if(/^> \[!\w+\]/.test(x))return `<div class="kai-co">${inline(x.replace(/^> \[!\w+\]\s*/,''))}</div>`;
 return `<p${pad}>${inline(x)}</p>`}).join('')}
function applyResult(ctx,res,how){const n=S.notes[cur];if(!n)return;
 if(/^>\s?\[!resumen\]/i.test(res)){if(editing)commitEdit();const ex=n.blocks.findIndex(b=>/^>\s?\[!(resumen|summary)\]/i.test(b.text));let id;if(ex>=0){n.blocks[ex].text=res;id=n.blocks[ex].id}else{const nb={id:uid(),text:res,indent:0};let at=1;while(at<n.blocks.length&&/^\s*(#[\p{L}\p{N}_-]+\s*)+$/u.test(n.blocks[at].text))at++;n.blocks.splice(at,0,nb);id=nb.id}
  touch();renderNote();const el=blockEl(id);el?.classList.add('flash');el?.scrollIntoView({block:'nearest',behavior:'smooth'});toast(ex>=0?L('Resumen actualizado','Summary updated'):L('Resumen añadido arriba','Summary added at the top'),{label:L('Deshacer','Undo'),fn:()=>undoRedo(false)});return}
 const blocks=mdToBlocks(res);if(!blocks.length)return;
 if(ctx.type==='sel'&&ctx.ta&&ctx.ta.isConnected&&how==='replace'){const ta=ctx.ta;ta.focus();ta.setSelectionRange(ctx.s,ctx.e);if(blocks.length===1&&!/\n/.test(res)){ta.setRangeText(blocks[0].text.replace(/^[-*] /,m=>ctx.text.trim().startsWith(m)?m:''),ctx.s,ctx.e,'select');ta.dispatchEvent(new Event('input',{bubbles:true}))}else insertBlocks(ta,blocks);toast(L('Texto reemplazado','Text replaced'),{label:L('Deshacer','Undo'),fn:()=>undoRedo(false)});return}
 let at=n.blocks.findIndex(b=>b.id===ctx.bid);if(at<0)at=n.blocks.length-1;
 // el trozo elegido, sin tocar lo que tiene al lado
 if(ctx.type==='sel'&&ctx.was!=null&&how==='replace'&&n.blocks[at].text===ctx.was){const J=ainJoin(ctx,blocks),b=n.blocks[at],more=J.slice(1).map(x=>({id:uid(),text:x.text,indent:(b.indent||0)+(x.indent||0)}));b.text=J[0].text;n.blocks.splice(at+1,0,...more);touch();renderNote();[b,...more].forEach(x=>blockEl(x.id)?.classList.add('flash'));toast(L('Texto reemplazado','Text replaced'),{label:L('Deshacer','Undo'),fn:()=>undoRedo(false)});return}
 const base=at>0?(n.blocks[at].indent||0):0;
 const nbs=blocks.map(x=>({id:uid(),text:x.text,indent:(ctx.type==='blocks'||ctx.type==='block'?base:0)+(x.indent||0)}));
 if(ctx.type==='sel'&&ctx.ta&&ctx.ta.isConnected)commitEdit();
 if(how==='replace'&&ctx.type==='blocks'){const first=n.blocks.findIndex(b=>ctx.ids.includes(b.id));n.blocks=n.blocks.filter(b=>!ctx.ids.includes(b.id));n.blocks.splice(first,0,...nbs);if(typeof clearBsel==='function')clearBsel()}
 else if(how==='replace'&&ctx.type==='block'){n.blocks.splice(at,1,...nbs)}
 else if(ctx.type==='empty'){n.blocks.splice(at,1,...nbs)}
 else{n.blocks.splice(at+1,0,...nbs);if(typeof clearBsel==='function')clearBsel()}
 touch();renderNote();nbs.forEach(b=>blockEl(b.id)?.classList.add('flash'));const lastEl=blockEl(nbs.at(-1).id);lastEl?.scrollIntoView({block:'nearest',behavior:'smooth'});
 toast(how==='replace'?L('Texto reemplazado','Text replaced'):L(`${nbs.length} ${nbs.length===1?'bloque añadido':'bloques añadidos'}`,`${nbs.length} ${nbs.length===1?'block added':'blocks added'}`),{label:L('Deshacer','Undo'),fn:()=>undoRedo(false)})}

/* ---------- triggers ---------- */
// the AI is the first button of the selection bar
{const b=document.createElement('button');b.className='sb-ai';b.dataset.ai='';b.title=L('Preguntar a KernoAI','Ask KernoAI')+` (${MOD}J)`;b.setAttribute('aria-label',L('Preguntar a KernoAI','Ask KernoAI'));b.innerHTML=sv(AIC.agent,17)+`<span>KernoAI</span>`;b.addEventListener('click',e=>{e.stopPropagation();kaiOpen(ctxNow())});const s=document.createElement('span');s.className='sx';$('#selbar').prepend(b,s)}
// the model is loaded while the person is still choosing what to ask
document.addEventListener('selectionchange',()=>{clearTimeout(KAI.ct);KAI.ct=setTimeout(()=>{const t=document.activeElement;if(t?.matches?.('#blocks textarea')&&t.selectionEnd-t.selectionStart>2&&!KAI.open)kaiWarm()},300)});
// Ctrl+J and space on an empty line
document.addEventListener('keydown',e=>{if(e.defaultPrevented)return;
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.key==='j'||e.key==='J')){if(!S||mode!=='write'||!$('#mdl').hidden)return;e.preventDefault();kaiOpen(ctxNow());return}
 const ta=e.target;if(e.key===' '&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&ta.matches&&ta.matches('#blocks textarea')&&ta.value===''&&ta._b&&S.notes[cur]&&S.notes[cur].blocks.indexOf(ta._b)>0&&!(ta._b.indent>0)&&S.settings.aiSpace!==false&&aiModel()){e.preventDefault();kaiOpen(ctxNow())}},true);
// selection bar: AI button
EXT.aiBusy=()=>!!(KAI.in&&!KAI.result)||!!CH.run;
EXT.closeAI=()=>{closePanel();if(KAI.in&&S.notes[KAI.in.nid]?.lk)ainEnd()};EXT.askNote=()=>openAI();EXT.askSel=()=>kaiOpen(ctxNow());
EXT.bsbar=(bar,ids)=>{if(!ids.length)return;const b=document.createElement('button');b.className='kai-bsb';b.innerHTML=sv(AIC.agent,15)+`<span>KernoAI</span>`;b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>kaiOpen(ctxNow()));bar.prepend(b)};
/* ---------- smart voice notes: transcribed on this computer, then cleaned by the AI ---------- */
const VOICE_ACT={id:'voice',g:'write',label:()=>L('Nota de voz','Voice note'),ic:'summary',kind:'insert',scope:'any',temp:.15,
 max:1800,
 task:()=>`This is the automatic transcription of a voice note. Turn it into clean written notes: remove filler words and hesitations (for example "eh", "em", "este", "o sea", "bueno", "pues", "um", "uh", "like", "you know"), stutters, repeated words and false starts; fix punctuation and capital letters; split it into short paragraphs by topic. If the speaker lists several things, write them as "- " bullets; if they say something has to be done, write it as a "- [ ] " task. Keep the speaker's words, facts and meaning: do not summarise, do not add anything and do not answer questions in it. Return only the cleaned text.`,
 minRatio:.3,maxRatio:1.4};
KAI.voiceAct=VOICE_ACT;
EXT.audBtn=id=>`<button class="atr" data-tr="${id}" title="${L('Pasar el audio a texto','Turn the audio into text')}">${sv(AIC.voice,14)}<span>${L('Transcribir','Transcribe')}</span></button>`;
EXT.afterVoice=id=>toast(L('Audio añadido','Audio added'),{label:L('Transcribir','Transcribe'),fn:()=>{const b=document.querySelector(`.atr[data-tr="${id}"]`);if(b)transcribeAudio(id,b)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.atr[data-tr]');if(!b)return;e.preventDefault();e.stopPropagation();transcribeAudio(b.dataset.tr,b)},true);
/*@ dictation.js */
/*@ quick.js */
/*@ remind.js */
/*@ face.js */
/*@ chat.js */
/*@ chat-list.js */
/*@ first.js */
/*@ guard.js */
/*@ update.js */
/*@ android.js */
// commands
Object.assign(I18N,{'Chat de KernoAI':'KernoAI chat','Pregunta a tus notas y carpetas, o cámbialas':'Ask your notes and folders, or change them','Pedir a KernoAI':'Ask KernoAI','Escribe, resume, traduce o mejora con KernoAI':'Write, summarise, translate or improve with KernoAI'});
window.kaiOpen=kaiOpen;KAI.apply=applyResult;KAI.retrieve=retrieve;KAI.actions=ACTIONS;KAI.clean=aiClean;KAI.mdToBlocks=mdToBlocks;KAI.chunks=chunks;KAI.runAction=runAction;KAI.promptAction=promptAction;window.__kai=KAI;

css.textContent+=`
.kai-hl{position:absolute;pointer-events:none;color:transparent;white-space:pre-wrap;overflow-wrap:anywhere}.kai-hl mark{color:transparent;border-radius:2px;padding:0;background:color-mix(in srgb,var(--acc) 22%,transparent)}.blk.kai-on{background:var(--flash);box-shadow:0 0 0 4px var(--flash)}
.kai{display:flex;flex-direction:column;position:fixed;z-index:var(--z-panel);background:var(--bg3);border-radius:var(--r3);box-shadow:0 0 0 1px var(--line2),var(--shadow);overflow:hidden;animation:kaiIn var(--t2) var(--e)}
@keyframes kaiIn{from{opacity:0;transform:translateY(-4px)}}
.kai-know p{margin:0;line-height:1.65}.kai-know code{font-size:.9em}.kai-rel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:14px;font-size:12px;color:var(--ink3)}.kai-rel button{border:0;background:var(--bg2);border-radius:var(--rf);padding:5px 10px;font:500 12px var(--sans);color:var(--ink2);cursor:pointer}.kai-rel button:hover{background:var(--hov);color:var(--ink)}
.kai-ag{display:grid;margin:-4px -8px}.kai-ag h4{margin:10px 8px 2px;font:500 12px var(--sans);color:var(--ink3)}.kai-ag h4:first-child{margin-top:0}.kai-ag h4::first-letter{text-transform:uppercase}.kai-ag button{display:flex;align-items:center;gap:10px;border:0;background:none;text-align:left;padding:7px 8px;border-radius:var(--r2);font:14px var(--sans);color:var(--ink-h);cursor:pointer;min-width:0}.kai-ag button:hover,.kai-ag button:focus-visible{background:var(--hov)}.kai-ag i{flex:none;width:14px;height:14px;box-sizing:border-box;border:1.5px solid var(--ctl);border-radius:4px}.kai-ag i.event{width:8px;height:8px;margin:0 3px;border:0;border-radius:50%;background:var(--acc)}.kai-ag span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kai-ag small{flex:none;max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink3);font-size:12px}
.kai-fig{display:grid;gap:2px}.kai-fig b{font:600 26px/1.2 var(--sans);color:var(--ink-h);letter-spacing:-.02em;font-variant-numeric:tabular-nums}.kai-fig span{font-size:13px;color:var(--ink2)}.kai-ft{overflow-x:auto;margin:12px 0 0}.kai-ft table{border-collapse:collapse;width:100%;font-size:13px}.kai-ft th,.kai-ft td{text-align:left;padding:6px 14px 6px 0;border-bottom:1px solid var(--line2);white-space:nowrap}.kai-ft th{font-weight:500;color:var(--ink3)}.kai-know .kai-src2{padding:12px 0 0}.kai-know .kai-tip{margin:10px 0 0;padding:0}.kai-ft .r{text-align:right;font-variant-numeric:tabular-nums}.kai-ft tr>:last-child{padding-right:0}
.kai-fu{display:flex;align-items:center;gap:10px;margin:0;padding:10px 14px;border-top:1px solid var(--line);color:var(--ink3)}.kai-fu input{flex:1;min-width:0;border:0;background:none;outline:none;font:14px var(--sans);color:var(--ink-h)}.kai-fu input::placeholder{color:var(--ink3)}.kai-fu:focus-within svg{color:var(--acc-t)}
.kai-bar{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line)}.kai-bar>svg{color:var(--acc-t);flex:none}
.kai-bar input{flex:1;min-width:0;border:0;background:none;font:14px var(--sans);color:var(--ink-h);outline:none}.kai-bar input::placeholder{color:var(--ink3)}
.kai-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:8px 8px 4px;flex:none}
.kai-tab{display:grid;justify-items:center;gap:5px;border:0;background:none;border-radius:var(--r2);padding:9px 4px 8px;color:var(--ink2);font:500 12px var(--sans);cursor:pointer;min-width:0;transition:background var(--t1),color var(--t1)}
.kai-tab span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kai-tab:hover{background:var(--hov);color:var(--ink)}.kai-tab[aria-selected=true]{background:color-mix(in srgb,var(--acc) 12%,transparent);color:var(--acc-t)}
.kai-tip{margin:0;padding:6px 10px 10px;font-size:13px;line-height:1.5;color:var(--ink3)}
.kai-think{position:relative;display:block;width:48px;height:48px;margin:22px auto 14px;color:var(--acc-t);--bg:var(--bg3)}.kai-think canvas{position:absolute;left:50%;bottom:-8px;width:132px;height:92px;margin-left:-66px;pointer-events:none}.kai-think.on .kf{visibility:hidden}.kai-think.sm{flex:none;width:24px;height:24px;margin:0 8px 0 10px}.kai-think.sm canvas{bottom:-4px;width:60px;height:42px;margin-left:-30px}#aiBtn .ey,.sb-ai .ey{transform-box:view-box;transform-origin:50% 48%}#aiBtn.on{background:var(--hov);color:var(--ink-h)}#aiBtn:hover .ey,.sb-ai:hover .ey{animation:kaiBlink .36s var(--e)}
@keyframes kaiEyes{0%,14%{transform:none}20%,40%{transform:translateX(-1.6px)}46%{transform:translateX(-1.6px) scaleY(.1)}52%,78%{transform:translateX(1.6px)}86%,100%{transform:none}}
@keyframes kaiBlink{50%{transform:scaleY(.1)}}
.kai-bk{flex:none;display:grid;place-items:center;width:44px;height:40px;margin:-8px -8px -8px 0;border:0;border-radius:var(--rf);background:none;color:var(--ink2);cursor:pointer}.kai-bk:active{background:var(--hov);color:var(--ink-h)}.kai-ghost{pointer-events:none;animation:none!important;border-radius:20px 20px 0 0!important}
.kai-src{flex:none;font:500 12px var(--sans);color:var(--ink2);background:var(--bg2);border-radius:var(--r1);padding:3px 8px;white-space:nowrap}
.kai-list{flex:1;min-height:0;max-height:360px;overflow-y:auto;padding:6px}
.kai-sec{display:flex;align-items:center;gap:6px;font:600 12px var(--sans);letter-spacing:0;color:var(--ink3);padding:10px 10px 4px}
.kai-back{border:0;background:none;color:var(--ink2);cursor:pointer;border-radius:var(--r1);padding:2px;display:grid;place-items:center}.kai-back:hover{background:var(--hov)}
.kai-it{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;text-align:left;padding:8px 10px;border-radius:var(--r2);font:14px var(--sans);color:var(--ink);cursor:pointer}
.kai-it svg{color:var(--ink2);flex:none}.kai-it span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kai-it.on{background:var(--hov)}.kai-it.on svg{color:var(--acc-t)}
.kai-it kbd,.kai-foot kbd,.kai-acts kbd{font:500 11px var(--sans);color:var(--ink3);background:var(--bg2);border-radius:2px;padding:1px 5px}

.kai-foot{display:flex;justify-content:flex-end;gap:10px;padding:8px 14px;border-top:1px solid var(--line2);font-size:12px;color:var(--ink3)}.kai-foot span{display:inline-flex;align-items:center;gap:6px}
.kai-run{display:flex;flex-direction:column;flex:1;min-height:0}.kai-rh{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line)}.kai-rh>svg{color:var(--acc-t)}.kai-rh b{font:500 14px var(--sans);color:var(--ink-h);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.kai-st{flex:1 0 auto;white-space:nowrap;font-size:13px;color:var(--ink3)}.kai-stop{flex:none;border:0;background:var(--bg2);color:var(--ink);font:500 13px var(--sans);padding:6px 10px;border-radius:var(--r1);cursor:pointer}.kai-stop:hover{background:var(--hov)}.kai-stop:disabled{opacity:.5;cursor:default}
.kai-out{flex:1;min-height:0;max-height:380px;overflow-y:auto;padding:14px 16px;font:14px/1.6 var(--sans);color:var(--ink-h)}
.kai-out:not(.kai-know){color:var(--ink2)}
.kai-mth{margin:8px 0;overflow-x:auto;scrollbar-width:none}.kai-mth math{font-size:1.1em;text-align:left}.kai-out p{margin:0 0 8px}.kai-out p:last-child{margin:0}.kai-l{display:flex;gap:8px;align-items:baseline;margin:3px 0}.kai-bu{width:5px;height:5px;border-radius:50%;background:var(--ink2);flex:none;transform:translateY(-3px)}
.kai-cb{width:14px;height:14px;border-radius:2px;box-shadow:inset 0 0 0 1.5px var(--ink3);flex:none;transform:translateY(2px)}
.kai-card{display:grid;gap:2px;padding:8px 10px;border-radius:var(--r2);background:var(--bg2);margin:5px 0}.kai-card b{font-weight:600}.kai-card span{color:var(--ink2);font-size:14px}
.kai-h{font:600 17px var(--disp);margin:8px 0 4px}.kai-co{border-radius:var(--r2);background:color-mix(in srgb,var(--acc) 10%,transparent);padding:8px 12px;font-size:14px}
.kai-tb{border-collapse:collapse;width:100%;font-size:13px;margin:4px 0}.kai-tb th,.kai-tb td{border:1px solid var(--line);padding:6px 8px;text-align:left}.kai-tb th{background:var(--bg2);font-weight:600}
.aud .atr{margin-left:8px;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:var(--r2);padding:6px 8px;background:var(--bg2);color:var(--ink);font:500 13px var(--sans);cursor:pointer;flex:none}.aud .atr:hover{background:var(--hov)}.aud .atr.busy{opacity:.7;cursor:progress}.kai-sum{border-radius:var(--r2);padding:10px 12px;background:color-mix(in srgb,var(--acc) 8%,transparent)}.kai-sumh{font:600 12px var(--sans);color:var(--acc-t)}.kai-sum p{margin:4px 0 6px;font-weight:600}.kai-err{color:var(--ink2);font-size:14px;line-height:1.5}.kai-det{margin-top:8px;font-size:12px;color:var(--ink3)}.kai-det summary{cursor:pointer}.kai-det pre{white-space:pre-wrap;word-break:break-word;max-height:140px;overflow:auto;font:11px/1.45 var(--mono);background:var(--bg2);border-radius:var(--r2);padding:8px;margin:6px 0 0}
.kai-acts{display:flex;align-items:center;gap:6px;padding:10px 12px;border-top:1px solid var(--line);flex-wrap:wrap}.kai-acts .sp{flex:1}.kai-acts .btn{display:inline-flex;align-items:center;gap:6px}.kai-acts .btn.pri kbd{background:rgba(255,255,255,.18);color:#fff}
.kai-bsb{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:var(--r1);background:var(--acc);color:#fff;font:600 12px var(--sans);padding:4px 8px;cursor:pointer;margin-right:4px}
@media (max-width:640px){.kai{border-radius:var(--r4)}.kai-foot{display:none}}
.kai-free span:nth-child(2){color:var(--ink-h)}
.kai-src2{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px;align-items:center;font-size:12px;color:var(--ink3)}.kai-src2:empty{display:none}.kai-src2 button{border:0;background:var(--bg2);color:var(--ink);font:500 13px var(--sans);padding:4px 8px;border-radius:var(--r1);cursor:pointer}.kai-src2 button:hover{background:var(--hov)}
`;
})();


/* real full screen (F11) */
EXT.full=()=>toggleFullscreen();
async function toggleFullscreen(){try{const w=window.__TAURI__.window.getCurrentWindow();const on=!(await w.isFullscreen());await w.setFullscreen(on);document.documentElement.classList.toggle('dk-fs',on);if(on&&!S.settings.fsTip){S.settings.fsTip=1;save();toast(LANG==='en'?'Full screen · press F11 to exit':'Pantalla completa · pulsa F11 para salir')}}catch(e){toast(kerr(e))}}
document.addEventListener('keydown',e=>{if(e.key==='F11'){e.preventDefault();toggleFullscreen()}},true);
CMDS.push({id:'fullscreen',g:'Vista',label:'Pantalla completa',d:'Kerno ocupa toda la pantalla (F11)',kw:'pantalla completa fullscreen f11 maximizar ventana enfoque',gl:'⤢',run:()=>toggleFullscreen()});
Object.assign(I18N,{'Pantalla completa':'Full screen','Kerno ocupa toda la pantalla (F11)':'Kerno fills the whole screen (F11)'});
window.__kerno={list:showList,search:runSearch,books:{move:bkMove,merge:p=>{for(const f of p.folders)if(!S.folders.includes(f))S.folders.push(f);return mergeFic(p.fic)}},lead:{of:leadsOf,put:leadPut},get face(){return EXT.face},simOld,cards:allCards,dupNote,openView,modes:{set:o=>{const {mode:m,...pc}=o;if(m)modeSet(m);for(const k in pc)pcSet(k,pc[k])},intro:onboarding},pdf:pdfBlob,tpl:id=>applyTpl(TPLS.find(t=>t.id===id)),trashNote,restoreNote,lk:{K:LK,can:lkCan,off:lkOff,protect:lkProtect,lock:lkLock,free:lkFree,change:lkChange,seal:lkSeal,out:lkOut,idle:()=>{lastAct=0;lkIdle()},gc:gcAssets,hist:HIST},rep:{of:parseEvery,first:repFirst,next:repNext,step:repStep,text:repText,done:repDone,set:repSet},ui:{enable:enableDialog,wipe:wipeDialog,lock:lockNow,rekey:async pw=>{if(pw==null)return rekey(null,null);const salt=crypto.getRandomValues(new Uint8Array(16));return rekey(await deriveKey(pw,salt),salt)}},dirtyAssets:()=>{assetsDirty=true;return persist()},pdfToCards,pdfParagraphs,S:()=>S,cur:()=>cur,mkNote,openNote,trash:trashNote,restore:restoreNote,save,persist,mdFlush,mdPull,mdAge:()=>{for(const k of mdMiss.keys())mdMiss.set(k,0)},md:{toFile:noteToFile,toBlocks:fileToBlocks,merge:mdBlocks,root:refreshInfo,flush:mdLast,pull:mdPull},tpls:()=>TPLS.map(t=>{const n={id:'x',blocks:tplLines(t).map(x=>({...x,id:uid(),text:fillTpl(x.text||''),indent:x.indent||0}))};return n}),syncWith,syncAll,aiRun,aiCards,aiAsk,aiOrganize,settingsDialog,manifest,applyRemote,icons:()=>ICD,pdf:pdfBlob,chartImage,chartSpec,chartBody,when:(t,ref,fut)=>{const w=parseWhen(t,ref||Date.now(),fut);return {d:w.d?+w.d:null,t:w.t,sp:w.sp}},redate,said:(t,day)=>spoken(t).map(l=>readLine(l.x,l.day||day,null,1).text)};
/* ---------- backups tab ---------- */
EXT.tab.copias=({row})=>{const root=DK.info?.mdRoot;return `${row(tr('En este ordenador'),DROID?'':`<button class="btn sm" data-act="dkdata">${tr('Abrir carpeta')}</button>`,storageInfo())}
 ${row(tr('Copias automáticas'),`<button class="btn sm" data-act="dkbk">${tr('Ver copias')}</button>`,tr('Una cada media hora mientras usas Kerno y una al día durante dos semanas.'))}
 ${DROID?'':`<h3>${tr('Carpeta de notas')}</h3>
 ${row(tr('Notas como archivos Markdown'),root?`<span class="act"><button class="btn sm" data-act="dkmdopen">${tr('Abrir carpeta')}</button><button class="btn sm" data-act="dkmd">${tr('Cambiar…')}</button><button class="lnk2" data-act="dkmdoff">${tr('Dejar de usar')}</button></span>`:`<button class="btn sm" data-act="dkmd">${tr('Elegir carpeta…')}</button>`,(root?`<code style="font-size:12px;word-break:break-all">${esc(root)}</code><br>${DK.mdErr&&!vaultKey?`<span class="dkbad">${mdErrText(DK.mdErr)}</span><br>`:''}${DK.mdGone?`<span class="dkbad">${TB('Faltan archivos en la carpeta.','Some files are missing from the folder.')}</span> <button class="lnk2" data-act="dkmdlost">${TB('Revisar','Review')}</button><br>`:''}`:'')+(vaultKey?tr('Con el cifrado activado, Kerno no guarda las notas como archivos sin cifrar.'):(LANG==='en'?'Each note is also a .md file in the folder you choose, compatible with Obsidian and any editor. Changes made outside Kerno come back in.':'Cada nota es también un archivo .md en la carpeta que elijas, compatible con Obsidian y cualquier editor. Los cambios que hagas fuera vuelven a Kerno.')))}`}
 <h3>${tr('Exportar e importar')}</h3>${row(tr('Copia cifrada'),`<button class="btn sm" data-act="bk">${tr('Exportar…')}</button>`,tr('Un solo archivo con notas, imágenes, carpetas y repaso.'))}
 ${row(tr('Restaurar una copia'),`<label class="btn sm">${tr('Importar…')}<input type="file" id="imp" accept=".json,.kerno,application/json" hidden></label>`,tr('Se añade a lo que ya tienes.'))}
 ${row(tr('Todo en Markdown'),`<button class="btn sm" data-act="zip">${tr('Exportar .zip')}</button>`,tr('Con tus mismas carpetas, para abrir en cualquier app.'))}
 ${row(LX('Traer notas de otra app','Bring notes from another app'),`<button class="btn sm" data-act="bring">${tr('Elegir…')}</button>`,LX('Notion, Google Keep, Evernote, Obsidian, Joplin, Word y más.','Notion, Google Keep, Evernote, Obsidian, Joplin, Word and more.'))}`};
}
