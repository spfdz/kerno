/* ---------- almacenamiento local ---------- */
const KEY='kerno.v1',VKEY='kerno.vault.v1',ITER=310000;
let S=null,vaultKey=null,vaultSalt=null,cur=null,editing=null,mode='write',assetsDirty=false;
const LS=(()=>{try{const t='__k';localStorage.setItem(t,t);localStorage.removeItem(t);return localStorage}catch(e){return null}})();
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function deriveKey(pw,salt,iter=ITER){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function sealWith(key,salt,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj)));return {kerno:1,alg:'AES-256-GCM',kdf:'PBKDF2-SHA256',iter:ITER,salt:b64(salt),iv:b64(iv),ct:b64(new Uint8Array(ct))}}
async function sealPw(pw,obj){const salt=crypto.getRandomValues(new Uint8Array(16));return sealWith(await deriveKey(pw,salt),salt,obj)}
async function openSealed(v,pw){const key=await deriveKey(pw,unb64(v.salt),v.iter||ITER);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(v.iv)},key,unb64(v.ct));return {key,data:JSON.parse(new TextDecoder().decode(pt))}}
const store={db:null,
 async init(){if(DESK){this.desk=true;return}try{this.db=await new Promise((res,rej)=>{const r=indexedDB.open('kerno',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}catch(e){this.db=null}try{navigator.storage?.persist?.().catch(()=>{})}catch(e){}},
 tx(m,f){return new Promise((res,rej)=>{const t=this.db.transaction('kv',m);const q=f(t.objectStore('kv'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
/* load() also says if the file was damaged and an older copy was used instead */
 async load(k){if(this.desk){const r=await window.__TAURI__.core.invoke('kv_load',{key:k});return {...r,value:r.value==null?undefined:JSON.parse(r.value)}}if(this.db)return {value:await this.tx('readonly',x=>x.get(k))};let v=null;try{v=LS?.getItem('kerno.'+k)}catch(e){}return {value:v==null?undefined:JSON.parse(v)}},
 async get(k){return (await this.load(k)).value},
 async set(k,v){if(this.desk)return window.__TAURI__.core.invoke('kv_set',{key:k,value:JSON.stringify(v)});if(this.db)return this.tx('readwrite',x=>x.put(v,k));LS?.setItem('kerno.'+k,JSON.stringify(v))},
 async del(k){if(this.desk)return window.__TAURI__.core.invoke('kv_del',{key:k});if(this.db)return this.tx('readwrite',x=>x.delete(k));LS?.removeItem('kerno.'+k)},
 async wipe(){if(this.desk)return window.__TAURI__.core.invoke('kv_wipe');for(const k of ['data','versions','assets','vault','vaultV','vaultA'])await this.del(k)}};
async function openWithKey(v,key){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(v.iv)},key,unb64(v.ct));return JSON.parse(new TextDecoder().decode(pt))}

/* ---------- guardado ----------
   Four parts, each written only when it changes: the notes, their version
   history, the images/recordings, and the leftovers of the other mode when
   encryption is turned on or off. One write at a time; the last state wins. */
const FILES={ids:null,key:undefined,vers:null,holdV:false,holdA:false,clean:null}; // what is already on disk
const versSig=v=>{let a=0,b=0,c=0;for(const k in v||{}){a++;b+=v[k].length;c+=v[k].at(-1)?.t||0}return a+'.'+b+'.'+c};
const deskInv=(c,a)=>window.__TAURI__.core.invoke(c,a);
async function saveAssets(key,salt){const A=lkAssets();const enc=!!key;if(!store.desk){if(!FILES.holdA)await store.set(enc?'vaultA':'assets',enc?await sealWith(key,salt,A):A);return []}
 if(FILES.key!==key||!FILES.ids){FILES.ids=new Set();FILES.key=key}
 for(const id of Object.keys(A)){if(FILES.ids.has(id)||!A[id]||!/^[\w-]{1,64}$/.test(id))continue;await deskInv('asset_set',{id,value:JSON.stringify(enc?await sealWith(key,salt,A[id]):A[id]),enc});FILES.ids.add(id)}
 return [...FILES.ids].filter(id=>!A[id])}
async function persistNow(){if(!S)return true;try{await lkSeal()}catch(e){saveFailed(e);return false}if(!S)return true;const da=assetsDirty,at=CHG;assetsDirty=false;const key=vaultKey,salt=vaultSalt,mode=key?'enc':'plain';
 try{const drop=da?await saveAssets(key,salt):[];if(!S)return true;
  const {assets,versions,...rest}=lkOut();const sig=mode+versSig(versions)+(key?b64(salt):'');
  if(sig!==FILES.vers&&!FILES.holdV){await store.set(key?'vaultV':'versions',key?await sealWith(key,salt,versions||{}):versions||{});FILES.vers=sig}
  await store.set(key?'vault':'data',key?await sealWith(key,salt,rest):rest);
  if(FILES.clean!==mode){for(const k of key?['data','versions','assets']:['vault','vaultV','vaultA'])await store.del(k);if(store.desk){await deskInv('assets_clear',{enc:!key});await store.del(key?'vaultA':'assets')}FILES.clean=mode}
  for(const id of drop){await deskInv('asset_del',{id,enc:!!key});FILES.ids.delete(id)}
  KEPT=at;saveOk();EXT.onSave?.();return true}
 catch(e){assetsDirty=assetsDirty||da;saveFailed(e);return false}}
let saveT=0,saveAt=0,PQ=Promise.resolve(true),pend=null;
function persist(){clearTimeout(saveT);saveT=0;if(pend)return pend;return PQ=pend=PQ.then(()=>{pend=null;return persistNow()})}
/* waits for a short pause, but never more than 2,5 s while typing non-stop */
let CHG=0,KEPT=0; // cambios pedidos y cambios ya escritos
function save(){CHG++;const now=Date.now();if(!saveT)saveAt=now;clearTimeout(saveT);saveT=setTimeout(persist,Math.max(0,Math.min(350,2500-(now-saveAt))))}
const flushSave=()=>saveT?persist():PQ;
let SAVEERR=null,retryT=0;
function saveOk(){if(!SAVEERR)return;SAVEERR=null;clearTimeout(retryT);$('#savebar').hidden=true;toast(tr('Los cambios ya están guardados'))}
function saveFailed(e){const m=String(e?.message||e||'');const code=m.split('|')[0];SAVEERR=/quota/i.test(m+(e?.name||''))||code==='disk-full'?'full':code==='no-permission'?'perm':'io';console.warn('save',e);
 const why={full:'No queda espacio. Libera algo y Kerno lo intentará de nuevo.',perm:'Otro programa no deja escribir en la carpeta de Kerno.',io:'Kerno lo sigue intentando. No cierres la app.'}[SAVEERR];
 const el=$('#savebar');el.innerHTML=`<span><b>${tr('Tus cambios no se están guardando')}</b><small>${tr(why)}</small></span><button class="btn sm" data-sv="retry">${tr('Reintentar')}</button><button class="btn sm pri" data-sv="copy">${tr('Guardar una copia')}</button>`;el.hidden=false;clearTimeout(retryT);retryT=setTimeout(persist,5000)}
$('#savebar').addEventListener('click',e=>{const b=e.target.closest('[data-sv]');if(!b)return;b.dataset.sv==='retry'?persist():backupDialog()});
/* after the notes themselves: version history and images. A part that cannot be read is left alone on disk, never replaced by an empty one */
async function loadRest(){const enc=!!vaultKey;const open=x=>enc?openWithKey(x,vaultKey):x;let lost=0;Object.assign(FILES,{ids:null,key:undefined,vers:null,holdV:false,holdA:false,clean:null});
 if(S.versions==null)try{const r=await store.load(enc?'vaultV':'versions');S.versions=r.value?await open(r.value):{};if(r.value&&!r.from)FILES.vers=(enc?'enc':'plain')+versSig(S.versions)+(enc?b64(vaultSalt):'')}catch(e){S.versions={};FILES.holdV=true}
 S.assets={};
 try{if(!store.desk){let v=await store.get(enc?'vaultA':'assets');S.assets=v?await open(v):{}}
  else{const r=await deskInv('assets_load',{enc});lost+=r.damaged;const got=JSON.parse(r.json);FILES.ids=new Set();FILES.key=vaultKey;for(const id in got)try{S.assets[id]=await open(got[id]);FILES.ids.add(id)}catch(e){lost++}
   // before 0.5.1 all the images were in one file: split it
   const old=await store.load(enc?'vaultA':'assets');if(old.damaged&&!old.value)lost++;if(old.value){const o=await open(old.value);for(const id in o)if(!S.assets[id])S.assets[id]=o[id];assetsDirty=true}
   // encryption was turned on and the computer stopped before the images were moved
   if(enc&&!old.value){const p=await store.load('assets').catch(()=>({}));const q=JSON.parse((await deskInv('assets_load',{enc:false})).json);for(const o of [p.value||{},q])for(const id in o)if(!S.assets[id]){S.assets[id]=o[id];assetsDirty=true}}}}
 catch(e){FILES.holdA=true;lost++;console.warn('assets',e)}
 return lost}
const readVault=()=>store.get('vault');
