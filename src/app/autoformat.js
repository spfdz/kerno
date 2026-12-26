/* ---------- formato automático al escribir ---------- */
let AUTO=null;

const DWORDS={hoy:0,today:0,'mañana':1,manana:1,tomorrow:1,ayer:-1,yesterday:-1,'pasado':2};
const WD={domingo:0,lunes:1,martes:2,'miércoles':3,miercoles:3,jueves:4,viernes:5,'sábado':6,sabado:6,sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
function fmtDay(d){const o={weekday:'long',day:'numeric',month:'long'};if(d.getFullYear()!==new Date().getFullYear())o.year='numeric';return d.toLocaleDateString(LOC(),o)}
function dateAuto(ta,e,b,pos,v){if(!/^[\s,.;:)!?]$/.test(e.data))return false;const before=v.slice(0,pos-1);const m=before.match(/(^|[\s(])@([\p{L}]+)$/u);if(!m)return false;const w=m[2].toLowerCase();let d=new Date();
 if(w in DWORDS)d.setDate(d.getDate()+DWORDS[w]);else if(w in WD){let k=(WD[w]-d.getDay()+7)%7;if(k===0)k=7;d.setDate(d.getDate()+k)}else return false;
 if((before.match(/`/g)||[]).length%2)return false;const orig='@'+m[2]+e.data,rep=fmtDay(d)+e.data;const st=pos-orig.length;ta.setRangeText(rep,st,pos,'end');b.text=ta.value;autosize(ta);touch('type');AUTO={ta,at:st+rep.length,rep,orig};return true}
const ABBR=/(?:^|\s)(?:etc|ej|p|pp|e\.g|i\.e|vs|sr|sra|srta|dr|dra|pág|pag|núm|num|aprox|approx|cf|fig|ud|uds|art|cap|vol|no|mr|mrs|ms|st)\.\s+$/i;
function capAuto(ta,e,b,pos,v){if(S.settings.caps===false||!/^\p{Ll}$/u.test(e.data)||/^(\||!\[)/.test(v))return false;const before=v.slice(0,pos-1);
 const pre=(v.match(PREF)||[''])[0].length;if(before.length<pre)return false;const body=before.slice(pre);
 if((body.match(/`/g)||[]).length%2||(body.match(/\$/g)||[]).length%2||/\{\{[^}]*$|\[\[[^\]]*$/.test(body))return false;
 const start=/^[¡¿«"“(]*$/.test(body)||/[.!?…]\s+[¡¿«"“(]*$/.test(body)||/(^|\s)::\s+$/.test(body);if(!start)return false;
 if(ABBR.test(body)||/\b\p{L}\.\s+$/u.test(body)||/\d\.\s+$/.test(body)||/(https?:\/\/|www\.)\S*\.\s+$/.test(body))return false;
 const up=e.data.toLocaleUpperCase(LOC());if(up===e.data)return false;if(NOCAP&&NOCAP.ta===ta&&NOCAP.at===pos-1){NOCAP=null;return false}ta.setRangeText(up,pos-1,pos,'end');b.text=ta.value;touch('type');AUTO={ta,at:pos,rep:up,orig:e.data,cap:1};return true}
let NOCAP=null;
const WRAPK={'*':['*','*'],'`':['`','`'],'~':['~~','~~'],'=':['==','=='],'(':['(',')'],'[':['[',']'],'"':['"','"'],'{':['{{','}}']};
function wrapSel(e,ta){const W=WRAPK[e.key];if(!W||e.ctrlKey||e.metaKey||e.altKey||ta._wrap)return false;const s0=ta.selectionStart,e0=ta.selectionEnd;if(s0===e0)return false;const v=ta.value,sel=v.slice(s0,e0);if(/\n/.test(sel)&&e.key!=='`')return false;e.preventDefault();const [L,R]=W;ta.setRangeText(L+sel+R,s0,e0);ta.setSelectionRange(s0+L.length,s0+L.length+sel.length);ta.dispatchEvent(new Event('input'));setTimeout(()=>showSelbar(ta),0);return true}
const TYPO=[[/<->$/,'↔'],[/←>$/,'↔'],[/->$/,'→'],[/<-$/,'←'],[/=>$/,'⇒'],[/([^-\s]\s?)--\s$/,'$1— '],[/\.\.\.$/,'…']];
function autoFmt(ta,e,b){if(e.inputType!=='insertText'||!e.data)return false;const pos=ta.selectionStart;if(pos!==ta.selectionEnd)return false;const v=ta.value;
 if(e.data===' '&&pos===3&&v.startsWith('[] ')){const nv='- [ ] '+v.slice(3);ta.value=nv;b.text=nv;ta.setSelectionRange(6,6);setTypeClass(ta);autosize(ta);touch('type');AUTO={ta,at:6,rep:'- [ ] ',orig:'[] '};return true}
 {const r=dateAuto(ta,e,b,pos,v);if(r)return true}
 if(capAuto(ta,e,b,pos,v))return true;
 if(S.settings.typo===false)return false;const before=v.slice(0,pos);if((before.match(/`/g)||[]).length%2||(before.match(/\$/g)||[]).length%2||/^(```|\$\$)/.test(v))return false;
 if(e.data==='_'){const m=before.match(/(?:^|[\s(¿¡"“«*~=])((__?)(?=[^\s_])[^_\n]*[^\s_]\2)$/);if(m&&!/https?:\S*$/.test(before)){const orig=m[1],k=m[2]==='_'?'*':'**',rep=k+orig.slice(m[2].length,-m[2].length)+k,st=pos-orig.length;ta.setRangeText(rep,st,pos,'end');b.text=ta.value;touch('type');AUTO={ta,at:st+rep.length,rep,orig};return true}}
 for(const [re,to] of TYPO){const m=before.match(re);if(!m)continue;const orig=m[0],rep=orig.replace(re,to);const st=pos-orig.length;ta.setRangeText(rep,st,pos,'end');b.text=ta.value;autosize(ta);touch('type');AUTO={ta,at:st+rep.length,rep,orig};return true}
 return false}
function handleMenus(ta,e){
 const pos=ta.selectionStart,v=ta.value;
 if(M.mode==='slash'){const st=M.ctx.start,bt=M.ctx.btn;const q=v.slice(bt?st:st+1,pos);if(pos<st||(!bt&&(pos<=st||v[st]!=='/'))||/\s\s|\n/.test(q)||q.length>28)closeMenu();else{filterSlash(q);if(!M.items.length&&(q.length>3||/\s$/.test(q)))closeMenu()}return}
 if(e.inputType==='insertText'&&e.data==='/'&&(pos===1||/\s/.test(v[pos-2]))&&!v.startsWith('```')){openSlash(ta,pos-1);return}
 const m=v.slice(0,pos).match(/\[\[([^\[\]\n]*)$/);
 if(m&&m[1].includes('#')){const [nt,hq]=[m[1].slice(0,m[1].indexOf('#')),m[1].slice(m[1].indexOf('#')+1)];const tn=allNotes().find(x=>titleOf(x).toLowerCase()===nt.trim().toLowerCase());const items=tn?tn.blocks.filter((b,i)=>i&&/^h[123]$/.test(blockInfo(b.text).type)).map(b=>stripMd(b.text).trim()).filter(h=>nrm(h).includes(nrm(hq))).slice(0,8).map(h=>({title:nt.trim()+'#'+h,label:h,gl:'#'})):[];if(items.length){M.mode='link';M.ctx={ta,start:pos-m[1].length-2};M.items=items;M.idx=0;renderMenu();const p=caretXY(ta,pos);place($('#menu'),p.x-8,p.y,p.h);return}closeMenu();return}
 if(m){const q=m[1];const nq=nrm(q);let items=notesList().filter(n=>n.id!==cur&&nrm(titleOf(n)).includes(nq)).sort((a,b)=>b.updated-a.updated).slice(0,7).map(n=>({title:titleOf(n),label:titleOf(n),gl:'[['}));if(q.trim()&&!items.some(x=>x.title.toLowerCase()===q.trim().toLowerCase()))items.push({title:q.trim(),label:`Nueva nota «${q.trim()}»`,gl:'+'});
  M.mode='link';M.ctx={ta,start:pos-q.length-2};M.items=items;M.idx=0;if(!items.length){closeMenu();return}renderMenu();const p=caretXY(ta,pos);place($('#menu'),p.x-8,p.y,p.h);return}
 const tm=v.slice(0,pos).match(/(^|\s)#([\p{L}\p{N}_\-\/]+)$/u);
 if(tm&&!v.startsWith('```')){const q=tm[2],nq=nrm(q);const items=allTags().map(x=>x[0]).filter(t=>nrm(t).startsWith(nq)&&nrm(t)!==nq).slice(0,6).map(t=>({tag:t,label:'#'+t,gl:'#'}));if(items.length){M.mode='tag';M.ctx={ta,start:pos-q.length};M.items=items;M.idx=0;renderMenu();const p=caretXY(ta,pos);place($('#menu'),p.x-8,p.y,p.h);return}}
 if(M.mode==='link'||M.mode==='tag')closeMenu()}

/* barra de selección */
const SELB=[['bold','Negrita',MOD+'B','<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>'],['it','Cursiva',MOD+'I','<path d="M10.5 5H18M6 19h7.5M14.5 5l-5 14"/>'],['strike','Tachado',MOD+'⇧S','<path d="M5 12h14M16 8c-.4-1.8-1.9-3-4.1-3C9.6 5 8 6.2 8 8c0 1 .5 1.8 1.3 2.4M8 16c.4 1.8 1.9 3 4.1 3 2.3 0 3.9-1.2 3.9-3 0-.6-.1-1.1-.4-1.5"/>'],['icode','Código',MOD+'E','<path d="M8.5 7.5 4 12l4.5 4.5M15.5 7.5 20 12l-4.5 4.5"/>'],['mark','Resaltar',MOD+'⇧H','<path d="m9 13.5 7.2-8.7 3.2 2.7-7.2 8.7-3.9.9zM8.3 17.1 6.5 19.5H4.5M13 20h7"/>'],['color','Color',ALT+'C','<path d="M6.500 15.500 12 3.500l5.500 12M8.500 11.500h7M5 20.500h14"/>'],0,['cloze','Ocultar dato',ALT+'H','<path d="M4 4l16 16M9.9 5.8A9 9 0 0 1 12 5.5c5.5 0 9 6.5 9 6.5a15 15 0 0 1-2.5 3.2M6.3 7.7A15 15 0 0 0 3 12s3.5 6.5 9 6.5a8.7 8.7 0 0 0 4-1M10 10a3 3 0 0 0 4.1 4.2"/>'],['link','Enlace a nota','[[','<path d="M10 13.5a4 4 0 0 0 5.7.3l3-3a4 4 0 0 0-5.7-5.6l-1 1M14 10.5a4 4 0 0 0-5.7-.3l-3 3a4 4 0 0 0 5.7 5.6l1-1"/>'],0,['slash','Más comandos','/','<circle cx="6" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="18" cy="12" r=".9"/>']];
const paintSelb=()=>{const sb=$('#selbar');sb.querySelectorAll('[data-c],.sx.f').forEach(x=>x.remove());sb.insertAdjacentHTML('beforeend',SELB.map(x=>x?`<button data-c="${x[0]}" title="${tr(x[1])} (${x[2]})" aria-label="${tr(x[1])}">${sv(x[3],17)}</button>`:'<span class="sx f"></span>').join(''))};paintSelb();
$('#selbar').addEventListener('mousedown',e=>e.preventDefault());
$('#selbar').addEventListener('click',e=>{const x=e.target.closest('button');if(!x)return;if(TS){const c=CMDS.find(c=>c.id===x.dataset.c);if(c?.wrap)wrapTS(c.wrap);return}const ta=document.querySelector('.ed');if(!ta)return;if(x.dataset.c==='slash'){openSlash(ta,null,{s:ta.selectionStart,e:ta.selectionEnd});$('#selbar').hidden=true;return}const c=CMDS.find(c=>c.id===x.dataset.c);applyWrap(ta,c.wrap)});
function showSelbar(ta){const sb=$('#selbar');if(onPhone()){sb.hidden=true;return}if(!TS)sb.classList.remove('multi');if(document.activeElement!==ta||ta.selectionStart===ta.selectionEnd||M.mode){sb.hidden=true;return}const p=caretXY(ta,ta.selectionStart);sb.hidden=false;clBar();const w=sb.offsetWidth;sb.style.left=Math.min(Math.max(8,p.x-20),innerWidth-w-8)+'px';sb.style.top=Math.max(8,p.y-sb.offsetHeight-8)+'px'}
