/* ---------- deshacer y rehacer de toda la nota ---------- */
/* Cada paso guarda solo los bloques que cambian, no la nota entera */
const HIST={};const histOf=id=>{const h=HIST[id]||(HIST[id]={u:[],r:[],last:null,t:0,k:null,b:null});h.used=Date.now();const ks=Object.keys(HIST);if(ks.length>30)delete HIST[ks.reduce((a,b)=>HIST[a].used<HIST[b].used?a:b)];return h};
// «ref» lo pone el detector de fechas al dibujar: no es un cambio de la persona
const sameB=(a,b)=>{if(a.id!==b.id||a.text!==b.text)return false;let k=0;for(const x in b){if(x==='ref'||b[x]===undefined)continue;k++;const v=a[x],w=b[x];if(v!==w&&(typeof w!=='object'||JSON.stringify(v)!==JSON.stringify(w)))return false}let j=0;for(const x in a)if(x!=='ref'&&a[x]!==undefined)j++;return j===k};
const copyB=b=>JSON.parse(JSON.stringify(b));
/* una copia que empieza de cero: sin los días en que se hizo; con all, tampoco cuándo tocaba */
const freshB=(b,all)=>{const x=copyB(b);delete x.dh;delete x.pv;if(all){delete x.nx;delete x.rk;delete x.rd}return x};
function snapB(bs,last){const by=last&&last.length===bs.length?null:last&&new Map(last.map(x=>[x.id,x]));return bs.map((b,i)=>{const o=last&&(by?by.get(b.id):last[i]?.id===b.id?last[i]:last.find(x=>x.id===b.id));return o&&sameB(o,b)?o:copyB(b)})}
function diffB(a,b){let i=0,x=a.length,y=b.length;while(i<x&&i<y&&a[i]===b[i])i++;while(x>i&&y>i&&a[x-1]===b[y-1]){x--;y--}return i===x&&i===y?null:{i,a:a.slice(i,x),b:b.slice(i,y)}}
function histReset(){const n=S.notes[cur];if(n){const h=histOf(cur);h.last=snapB(n.blocks,h.last)}}
function record(kind){const n=S.notes[cur];if(!n)return;syncCalcs(n);syncLinks(n);const h=histOf(cur);clTouch(n,h.last);const now=snapB(n.blocks,h.last);if(h.last==null){h.last=now;return}const d=diffB(h.last,now);if(!d)return;
 const co=kind==='type'&&h.k==='type'&&Date.now()-h.t<1500&&h.b===editing;const top=co&&h.u.at(-1);
 // seguir escribiendo es un solo paso, aunque de paso cambien otras líneas que dependen de esta
 if(top){const was=h.last.slice();was.splice(top.i,top.b.length,...top.a);const m=diffB(was,now);if(m)Object.assign(top,m);else h.u.pop()}else{h.u.push({...d,e:h.b||editing});if(h.u.length>500)h.u.shift()}
 h.r=[];h.last=now;h.t=Date.now();h.k=kind;h.b=editing}
function undoRedo(red){const n=S.notes[cur];if(!n)return;record();const h=histOf(cur);const from=red?h.r:h.u,to=red?h.u:h.r;if(!from.length){toast(red?'Nada que rehacer':'Nada que deshacer');return}const st=from.pop();to.push({...st,e:editing||st.e});const w=red?st.b:st.a,cut=(red?st.a:st.b).length,last=h.last.slice();last.splice(st.i,cut,...w);h.last=last;const cu=new Map(n.blocks.map(b=>[b.id,b]));n.blocks=last.map(o=>{const c=cu.get(o.id);return c&&sameB(o,c)?c:copyB(o)});h.k=null;stamp(n);DET?.delete?.(n.id);editing=null;closeMenu();BS=null;clearTS();renderNote();save();refreshSoon();updateHint();const eb=st.e&&n.blocks.find(b=>b.id===st.e);if(eb)editBlock(st.e,/^\|/.test(eb.text)?null:'end')}
function maybeVersion(n,force){if(!n||isEmpty(n)||lkShut(n))return;const vs=S.versions[n.id]||(S.versions[n.id]=[]);const last=vs.at(-1);if(!force&&last&&Date.now()-last.t<=5*6e4)return;const s=JSON.stringify(n.blocks);if(last&&last.s===s)return;vs.push({t:Date.now(),s});if(vs.length>30)vs.shift()}
function updateHint(){addLabels();const n=S&&S.notes[cur];$('#hint').hidden=!(n&&!n.lk&&mode==='write'&&n.blocks.length===1&&!n.blocks[0].text.trim())}
$('#hint').addEventListener('click',e=>{if(e.target.closest('[data-a=tpl]'))templateDialog();if(e.target.closest('[data-a=add]'))openAdd();if(e.target.closest('[data-a=chart]')){const n=S.notes[cur];if(editing)commitEdit();if(n.blocks.length<2){n.blocks.push({id:uid(),text:'',indent:0});touch();renderNote()}chartAsk(n.blocks[1])}if(e.target.closest('[data-a=img]')){if(editing)commitEdit();imgAfter=null;$('#imgIn').click()}});
