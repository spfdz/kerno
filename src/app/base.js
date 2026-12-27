const AFM=__AFM__;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-5);
const isMac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
const MOD=isMac?'⌘':'Ctrl+',ALT=isMac?'⌥':'Alt+';
const DAY=864e5;
const READ={on:false};// el modo lectura, en reading.js
const DESK=!!window.__TAURI_INTERNALS__,DROID=DESK&&/Android/.test(navigator.userAgent),LNX=DESK&&!DROID&&/Linux/.test(navigator.userAgent);const EXT={tab:{},act:{},after:null,saveFile:null,onSave:null};
// minúsculas y sin acentos, siempre con la misma longitud que el original (la búsqueda usa las posiciones)
const NRC=new Map();const nrm=s=>{if(/^[\x00-\x7f]*$/.test(s))return s.toLowerCase();let o='';for(let i=0;i<s.length;i++){const c=s[i];let v=NRC.get(c);if(v===undefined){v=(c.normalize('NFD')[0]||c).toLowerCase()[0];NRC.set(c,v)}o+=v}return o};
