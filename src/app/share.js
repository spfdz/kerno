/* ---------- compartir sin servidor ---------- */
const b64u={enc:buf=>{let s='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}};
async function zip(str){if(!window.CompressionStream)return 'u'+b64u.enc(new TextEncoder().encode(str));const s=new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'));return 'z'+b64u.enc(await new Response(s).arrayBuffer())}
async function unzip(s){const kind=s[0],a=b64u.dec(s.slice(1));if(kind==='u')return new TextDecoder().decode(a);const st=new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(st).text()}
// lo que un bloque lleva aparte del texto, con las tablas citadas por su número
const MKEYS=['ct','cx','ph','rn','ag','add','np','nk','pt','iti','bd','co','collapsed','pg'];
/* lo que llega de fuera (enlace, archivo) solo entra si tiene la forma que toca */
const CTOK=new Set(['auto','text','number','check','status','date','select','money','progress','stars','calc']);
const sTxt=(v,k=200)=>typeof v==='string'?v.slice(0,k):Number.isFinite(v)?v:undefined;
const okW=a=>Array.isArray(a)?a.slice(0,60).map(x=>+x>0?Math.max(56,Math.min(900,Math.round(+x))):0):undefined;
function cleanMeta(m){const o={};if(!m||typeof m!=='object')return o;const L=(a,f,k=60)=>Array.isArray(a)?a.slice(0,k).map(f):undefined;
 if(Array.isArray(m.ct))o.ct=L(m.ct,x=>CTOK.has(x)?x:'text');
 if(Array.isArray(m.cx))o.cx=L(m.cx,x=>{if(!x||typeof x!=='object')return null;const y={};if(Array.isArray(x.op))y.op=L(x.op,v=>String(sTxt(v,80)??''),200).filter(Boolean);if(sTxt(x.def)!=null)y.def=sTxt(x.def);
  if(x.cf&&typeof x.cf==='object'&&/^\w{1,12}$/.test(x.cf.op)){const f={};for(const k in x.cf)if(/^\w{1,12}$/.test(k)&&k!=='__proto__'){const v=x.cf[k];f[k]=Array.isArray(v)?L(v,z=>sTxt(z)||'',12):typeof v==='boolean'?v:sTxt(v)}y.cf=f}return Object.keys(y).length?y:null});
 for(const k of ['ph','add','pt'])if(m[k]&&typeof m[k]==='string')o[k]=sTxt(m[k]);
 if(Array.isArray(m.cw)&&m.cw.some(x=>+x>0))o.cw=okW(m.cw);
 for(const k of ['rn','np'])if(typeof m[k]==='string'&&/^\w{1,12}$/.test(m[k]))o[k]=m[k];
 for(const k of ['ag','iti','nk'])if(Number.isFinite(+m[k])&&m[k]!=='')o[k]=+m[k];
 {const r=clClean(m.co?.r);if(r.length)o.co={r}}
 if(m.bd&&+m.bd.c>=0&&+m.bd.c<60)o.bd={c:Math.floor(+m.bd.c)};

 if(m.collapsed)o.collapsed=true;return o}
function blockMeta(n,b){clFix(b);const m={};for(const k of MKEYS)if(b[k]!=null&&b[k]!==false)m[k]=JSON.parse(JSON.stringify(b[k]));if(m.co)delete m.co.t;if(m.cx)m.cx.forEach(x=>{if(x?.cf?.t)x.cf.t=[].concat(x.cf.t).map(t=>tblNum(n,t))});return Object.keys(m).length?m:null}
function packNote(n,withAssets){const o={v:1,b:n.blocks.map(b=>{const x=[CHRE.test(b.text)?linkOut(n,b.text):b.text,b.indent||0];if(b.toggle)x.push(1);if(b.ac)x[3]=1;const m=blockMeta(n,b);if(m)x[4]=m;return x})};if(n.icon)o.i=n.icon;if(withAssets){const A={};n.blocks.forEach(b=>{for(const m of blkRefs(b).matchAll(/(?:img|aud|file):([\w-]+)/g))if(S.assets[m[1]])A[m[1]]=S.assets[m[1]]});if(Object.keys(A).length)o.a=A}return o}
const hasAssets=n=>n.blocks.some(b=>/\((img|aud|file):[\w-]+\)/.test(b.text));
function shareBase(){const u=location.href.split('#')[0];return /^https?:/.test(u)?u:'https://spfdz.github.io/kerno/app/'}
function qrSVG(text){const data=unescape(encodeURIComponent(text));const ec=data.length<=1150?'H':data.length<=1600?'Q':'L';const Q=QRLIB(0,ec);Q.addData(data,'Byte');Q.make();const N=Q.getModuleCount();
 const logo=ec!=='L';const ls=logo?Math.max(7,Math.round(N*(ec==='H'?.24:.18))|1):0;const l0=(N-ls)/2,l1=l0+ls;
 const inEye=(r,c)=>(r<7&&c<7)||(r<7&&c>=N-7)||(r>=N-7&&c<7);let d='';
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(!Q.isDark(r,c)||inEye(r,c))continue;if(logo&&r>=l0-.5&&r<l1+.5&&c>=l0-.5&&c<l1+.5)continue;d+=`M${c+.33} ${r+.04}h.34a.29 .29 0 0 1 .29 .29v.34a.29 .29 0 0 1-.29 .29h-.34a.29 .29 0 0 1-.29-.29v-.34a.29 .29 0 0 1 .29-.29z`}
 const eye=(x,y)=>`<rect x="${x+.5}" y="${y+.5}" width="6" height="6" rx="1.9" fill="none" stroke="#0a63d8" stroke-width="1"/><rect x="${x+2}" y="${y+2}" width="3" height="3" rx=".95" fill="#0a63d8"/>`;
 const mid=logo?`<rect x="${l0-.3}" y="${l0-.3}" width="${ls+.6}" height="${ls+.6}" rx="${ls*.24}" fill="#fff"/><rect x="${l0+.55}" y="${l0+.55}" width="${ls-1.1}" height="${ls-1.1}" rx="${ls*.2}" fill="#0a63d8"/><svg x="${l0+ls*.2}" y="${l0+ls*.2}" width="${ls*.6}" height="${ls*.6}" fill="#fff" color="#fff"><use href="#logo" width="100%" height="100%"/></svg>`:'';
 return `<svg viewBox="-4 -4 ${N+8} ${N+8}" aria-hidden="true"><rect x="-4" y="-4" width="${N+8}" height="${N+8}" rx="4" fill="#fff"/><path d="${d}" fill="#14161a"/>${eye(0,0)}${eye(N-7,0)}${eye(0,N-7)}${mid}</svg>`}
async function shareDialog(id){id=id||cur;if(editing)commitEdit();const n=S.notes[id];if(!n||isEmpty(n))return toast('La nota está vacía');
 const link=shareBase()+'#k='+await zip(JSON.stringify(packNote(n,false)));let qr='';try{if(link.length<=2300)qr=qrSVG(link)}catch(e){console.warn(e);qr=''}
 const nCards=cardsOf(n).length;
 const d=modal(`<h2>${tr('Compartir nota')}</h2><div class="shr"><div class="shq">${qr||`<p class="small">${tr('Esta nota es demasiado larga para un código QR. Comparte el enlace o el archivo.')}</p>`}</div><div class="shi"><b>${esc(titleOf(n))}</b><small>${n.blocks.length-1} ${LX(n.blocks.length===2?'línea':'líneas',n.blocks.length===2?'line':'lines')}${nCards?` · ${nCards} ${tr(nCards===1?'tarjeta':'tarjetas')}`:''}</small><p class="small">${tr('Quien abra el enlace o escanee el código podrá añadir esta nota a su Kerno. No pasa por ningún servidor: la nota viaja dentro del propio enlace.')}</p>${hasAssets(n)?`<p class="small">${tr('Las imágenes, audios y archivos solo viajan en el archivo .kerno.')}</p>`:''}</div></div>
  <div class="act shact">${navigator.share?`<button class="btn" data-sh="native">${tr('Compartir')}</button>`:''}<button class="btn" data-sh="file">${tr('Descargar archivo')}</button><button class="btn pri" data-sh="link" autofocus>${tr('Copiar enlace')}</button></div>`);
 d.addEventListener('click',async e=>{const b=e.target.closest('[data-sh]');if(!b)return;const k=b.dataset.sh;
  if(k==='link'){try{await navigator.clipboard.writeText(link);toast('Enlace copiado')}catch(er){prompt(tr('Copiar enlace'),link)}}
  if(k==='file'){const blob=new Blob([JSON.stringify(packNote(n,true))],{type:'application/json'});saveBlob(blob,fileSafe(titleOf(n))+'.kerno')}
  if(k==='native'){try{const f=new File([JSON.stringify(packNote(n,true))],fileSafe(titleOf(n))+'.kerno',{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:titleOf(n),text:titleOf(n)});else await navigator.share({title:titleOf(n),url:link})}catch(er){}}})}
const fileSafe=s=>s.replace(/[\\/:*?"<>|#&']+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'nota';
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function shareImportDialog(o){if(!o||!Array.isArray(o.b)||!o.b.length)return toast('No se pudo abrir la nota compartida');const title=String(o.b[0][0]||'').replace(/^#+\s*/,'')||tr('Sin título');
 const tmp={id:'_imp',blocks:o.b.map((x,i)=>({id:'i'+i,text:String(x[0]||''),indent:+x[1]||0,ac:!!x[3]}))};const nc=cardsOf(tmp).length;
 const prev=o.b.slice(1,5).map(x=>`<li>${esc(stripMd(String(x[0]||'')).slice(0,90))}</li>`).join('');
 const d=modal(`<h2>${tr('Te han compartido una nota')}</h2><div class="impc"><b>${esc(title)}</b><small>${o.b.length-1} ${tr(o.b.length-1===1?'bloque':'bloques')} · ${nc} ${tr(nc===1?'tarjeta':'tarjetas')}</small>${prev?`<ul>${prev}</ul>`:''}</div><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" data-imp autofocus>${tr('Añadir a mis notas')}</button></div>`);
 d.querySelector('[data-imp]').onclick=()=>{const map={};if(o.a)for(const k in o.a){const nid=uid();map[k]=nid;S.assets[nid]=o.a[k];assetsDirty=true}
  const fold=tr('Compartidas');if(!S.folders.includes(fold))S.folders.push(fold);
  const n=mkNote(o.b.map(x=>{let t=String(x[0]||'');t=t.replace(/(img|aud|file):([\w-]+)/g,(m,a,k)=>map[k]?a+':'+map[k]:m);const b={text:t,indent:+x[1]||0};if(x[2])b.toggle=true;if(x[3])b.ac=true;Object.assign(b,cleanMeta(x[4]));return b}),{folder:fold});if(typeof o.i==='string'&&/^i:[\w-]+$/.test(o.i))n.icon=o.i;syncCalcs(n);syncLinks(n);save();closeModal();setTimeout(()=>{openNote(n.id);toast('Nota añadida a Compartidas')},200)}}
async function checkShareLink(){const h=location.hash;if(!h.startsWith('#k='))return;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}try{const o=JSON.parse(await unzip(h.slice(3)));const show=()=>{if(!$('#onb').hidden||!$('#mdl').hidden||!$('#lock').hidden){setTimeout(show,500);return}shareImportDialog(o)};setTimeout(show,400)}catch(e){toast('No se pudo abrir la nota compartida')}}
const impIn=document.createElement('input');impIn.type='file';impIn.accept='.kerno,application/json';impIn.hidden=true;document.body.append(impIn);
impIn.addEventListener('change',async()=>{const f=impIn.files[0];impIn.value='';if(!f)return;try{shareImportDialog(JSON.parse(await f.text()))}catch(e){toast('No se pudo abrir la nota compartida')}});
