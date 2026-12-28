/* ---------- modelo ---------- */
const blank=()=>({notes:{},folders:[],srs:{},recent:[],trash:[],versions:{},templates:[],log:[],assets:{},settings:{theme:'system',tagsOpen:false,open:{},fs:'m',width:'m',sort:'updated',newPerDay:20,autoLock:0,spell:true,paste:true,buzz:true,focus:false}});
function mkNote(blocks,o={}){const t=Date.now();const n={id:uid(),blocks:blocks.map(b=>typeof b==='string'?{id:uid(),text:b,indent:0}:{id:uid(),indent:0,...b}),folder:o.folder||'',pinned:!!o.pinned,created:o.t||t,updated:o.t||t};S.notes[n.id]=n;return n}
/* La fecha de un cambio va siempre por delante de la anterior: con dos ordenadores, vale lo último que se hizo
   aunque uno de los dos tenga el reloj mal puesto. */
const later=(...t)=>Math.max(Date.now(),...t.map(x=>(x||0)+1));
/* lo que se saca de leer una nota entera se guarda mientras no cambie; la que está abierta se lee siempre */
const memoN=f=>{const M=new WeakMap();return n=>{if(n.id===cur)return f(n);const c=M.get(n);if(c&&c.u===n.updated&&c.b===n.blocks&&c.k===n.blocks.length)return c.v;const v=f(n);M.set(n,{u:n.updated,b:n.blocks,k:n.blocks.length,v});return v}};
const stamp=n=>{n.updated=later(n.updated);delete n.ed};
/* Fijar o archivar no es escribir: los demás dispositivos se enteran (updated), pero la nota sigue con su fecha y en su sitio (ed). */
const edOf=n=>n.ed||n.updated;
function flagNote(n,k,v){const e=edOf(n);if(v)n[k]=v;else if(k==='pinned')n.pinned=false;else if(k==='folder')n.folder='';else delete n[k];stamp(n);n.ed=e}
/* borrada para siempre */
const bury=x=>{(S.gone||(S.gone={}))[x.note.id]=later(x.t);EXT.onGone?.(x)};
/* una copia tiene sus propios bloques: el repaso y los gráficos de una nota no tocan los de la otra */
function dupNote(n){if(n.lk)return lkDup(n);const map=new Map(n.blocks.map(b=>[b.id,uid()]));const c=mkNote(n.blocks.map((b,i)=>{const x=freshB(b);x.id=map.get(b.id);if(i===0)x.text=titleOf(n)+(LANG==='en'?' (copy)':' (copia)');else if(CHRE.test(x.text))x.text=mapRefs(x.text,t=>map.get(t)||t).replace(/^((?:enlace|link): *)([\w-]+)( *)$/m,(m,a,k,z)=>a+(map.get(k)||k)+z);x.cx?.forEach(y=>{if(y?.cf?.t)y.cf.t=[].concat(y.cf.t).map(t=>map.get(t)||t)});return x}),{folder:n.folder});if(n.per)c.per={k:n.per.k,s:n.per.s,t:n.per.t};if(n.icon)c.icon=n.icon;return c}
const titleOf=n=>(n.blocks[0]?.text||'').replace(/^#+\s*/,'').trim()||(LANG==='en'?'Untitled':'Sin título');
const isEmpty=n=>!n.lk&&n.blocks.every(b=>!b.text.trim());
const allNotes=()=>Object.values(S.notes).filter(n=>!isEmpty(n)).map(lkPub),notesList=()=>allNotes().filter(n=>!n.arch); // lo archivado se guarda y se encuentra, pero no sale en listas, Inicio ni Repaso
const noteById=id=>S.notes[id];
function normalize(){const d=blank();for(const k in d)if(S[k]==null)S[k]=d[k];for(const k in d.settings)if(S.settings[k]==null)S.settings[k]=d.settings[k]}
/* Una nota vacía no se guarda. Si antes decía algo, lo que decía se queda en la papelera (y entonces devuelve true). */
function dropNote(id){const n=S.notes[id];delete S.notes[id];const v=(S.versions?.[id]||[]).at(-1);if(!v)return false;
 const blocks=JSON.parse(v.s);if(blocks.reduce((k,b)=>k+b.text.trim().length,0)<30&&!n.hx)return false;
 S.trash.unshift({note:{...n,blocks},t:later(n.updated)});return true}
function cleanupEmpty(keep){for(const id in S.notes)if(id!==keep&&isEmpty(S.notes[id]))dropNote(id)}

/* ---------- análisis de bloques ---------- */
const PREF=/^(#{1,3}\s|[-*]\s\[[ xX]\]\s|\[[ xX]\]\s|>\s?\[!\w+\]\s?|>\s?|[-*]\s|\d+[.)]\s)/;
function blockInfo(t){let m;
 if(t.startsWith('```'))return {type:'code'};
 if(t.startsWith('$$'))return {type:'math'};
 if(t.startsWith('![')&&IMLINE.test(t)){const L=imParse(t);return {type:'img',alt:L[0].alt,id:L[0].id,L,content:L.map(x=>x.alt).filter(Boolean).join(' · ')}}
 if(m=t.match(/^!\[(.*?)\]\(aud:([\w-]+)\)\s*$/))return {type:'aud',alt:m[1],id:m[2],content:m[1]};
 if(m=t.match(/^!\[(.*?)\]\(file:([\w-]+)\)\s*$/))return {type:'file',alt:m[1],id:m[2],content:m[1]};
 if(t.startsWith('|'))return {type:'table'};
 if(m=t.match(/^(#{1,3})\s([\s\S]*)$/))return {type:'h'+m[1].length,content:m[2]};
 if(m=t.match(/^(?:[-*]\s)?\[( |x|X)\]\s([\s\S]*)$/))return {type:'task',checked:m[1]!==' ',content:m[2]};
 if(m=t.match(/^>\s?\[!(\w+)\]\s?([\s\S]*)$/))return {type:'callout',kind:m[1].toLowerCase(),content:m[2]};
 if(m=t.match(/^>\s?([\s\S]*)$/))return {type:'quote',content:m[1]};
 if(m=t.match(/^[-*]\s([\s\S]*)$/))return {type:'bullet',content:m[1]};
 if(m=t.match(/^(\d+)[.)]\s([\s\S]*)$/))return {type:'num',n:m[1],content:m[2]};
 if(/^(-{3,}|\*{3,})$/.test(t.trim()))return {type:'hr',content:''};
 return {type:'p',content:t}}
const infoOf=(b,i)=>i===0?{type:'title',content:b.text.replace(/^#+\s*/,'')}:blockInfo(b.text);
const CARD=/^(.+?)\s*::\s*(.+)$/s,CARD3=/^(.+?)\s*:::\s*(.+)$/s,CARDM=/^(.+?)\s*::\s*$/s;
const MATHRE=/(^|[^\\$\w])\$(?=[^\s$])([^$\n]*?[^\s\\$])\$(?![\w$])/g;
const TAGRE=/(^|\s)#([\p{L}\p{N}_\-\/]+)/gu;
function shortUrl(u){let s=u.replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/[?#].*$/,'').replace(/\/$/,'');try{s=decodeURIComponent(s)}catch(e){}if(s.length<=38)return s;const parts=s.split('/');const host=parts[0];let last=parts.length>1?parts[parts.length-1]:'';if(last.length>22)last=last.slice(0,20)+'…';return parts.length>2?host+'/…/'+last:host+'/'+last}
/* Markdown también se escribe con guion bajo (_cursiva_, __negrita__): se guarda con asteriscos, que es lo que usa Kerno.
   No toca el código, las fórmulas, las direcciones ni los nombres_con_guion */
const UNDRE=/(^|[\s(>¿¡"“«*~=|])(__?)(?=[^\s_])([^\n_]*(?:_(?!_)[^\s_][^\n_]*)*?[^\s_])\2(?=$|[\s).,;:!?»”"*~=|])/g;
function undMarks(t){if(!t.includes('_')||/^(```|\$\$|!\[)/.test(t))return t;const keep=[];return t.replace(/`[^`\n]*`|\$[^$\n]+\$|https?:\/\/\S+|\[\[.+?\]\]/g,m=>{keep.push(m);return `\u0000${keep.length-1}\u0000`}).replace(UNDRE,(m,p,u,x)=>p+(u==='_'?'*':'**')+x+(u==='_'?'*':'**')).replace(/\u0000(\d+)\u0000/g,(_,i)=>keep[i])}
function inline(s){const keep=[],K=x=>{keep.push(x);return `\u0000${keep.length-1}\u0000`};
 s=s.replace(/`([^`]+)`/g,(_,c)=>K(`<code>${esc(c)}</code>`));
 s=s.replace(MATHRE,(m,p,c)=>p+K(`<span class="mth">${tex2mml(c,false)}</span>`));
 if(s.includes('='))s=s.replace(LEADRE,(m,x)=>{const c=leadChip(x);return c?K(c):m});
 let h=esc(s);
 h=h.replace(/\{\{(.+?)\}\}/g,'<span class="cz" title="'+tr('Dato oculto: clic para ver')+'">$1</span>');
 h=h.replace(/\[\[(.+?)\]\]/g,(m,x)=>`<a class="wl" data-link="${x}">${x.replace('#',' › ')}</a>`);
 h=h.replace(/\*\*\*(?!\s)([^*]+?)\*\*\*/g,'<strong><em>$1</em></strong>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
 h=h.replace(/(^|[\s(>])\*(?!\s)(.+?)\*/g,'$1<em>$2</em>');
 h=h.replace(/~~(.+?)~~/g,'<s>$1</s>');
 h=h.replace(/==(.+?)==/g,'<mark>$1</mark>');
 h=h.replace(/\[([^\[\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,t,u)=>K(`<a class="url" href="${u}" title="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`));
 h=h.replace(/(^|\s)(https?:\/\/[^\s<]+)/g,(m,p,u)=>p+K(`<a class="url short" href="${u}" title="${u}" target="_blank" rel="noopener noreferrer">${esc(shortUrl(u.replace(/&amp;/g,'&')))}</a>`));
 h=h.replace(TAGRE,'$1<a class="tag" data-tag="$2">#$2</a>');
 return h.replace(/\u0000(\d+)\u0000/g,(_,i)=>keep[i])}
function rc(c){if(!c.includes('`')){let m=c.match(CARD3);if(m)return `<span class="q">${inline(m[1].trim())}</span> <span class="sep" title="${tr('Tarjeta en los dos sentidos')}">⇄</span> <span class="a">${inline(m[2].trim())}</span>`;m=c.match(CARD);if(m)return `<span class="q">${inline(m[1].trim())}</span> <span class="sep" title="${tr('Tarjeta de repaso')}">::</span> <span class="a">${inline(m[2].trim())}</span>`;m=c.match(CARDM);if(m)return `<span class="q">${inline(m[1].trim())}</span> <span class="sep" title="${tr('Tarjeta: la respuesta son las líneas de debajo')}">::</span>`}return inline(c)}
function hlCode(src){const re=/(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(const|let|var|function|return|if|else|for|while|import|from|export|class|new|def|async|await|true|false|null|None|True|False|print|in|of)\b|\b(\d+(?:\.\d+)?)\b/g;let out='',last=0,m;while(m=re.exec(src)){out+=esc(src.slice(last,m.index));out+=`<span class="${m[1]?'cm':m[2]?'st':m[3]?'kw':'nu'}">${esc(m[0])}</span>`;last=re.lastIndex}return out+esc(src.slice(last))}
const parseCode=t=>{const m=t.match(/^```([\w+#.-]*)\n?([\s\S]*?)\n?(?:```)?$/);return m?{lang:m[1],body:m[2]}:{lang:'',body:t}};
function stripMd(t){if(t.startsWith('```'))return parseCode(t).body;if(t.startsWith('$$'))return mathBody(t);let m;if(/^!\[/.test(t)&&IMLINE.test(t)){const L=imParse(t);return L.map(x=>x.alt).filter(Boolean).join(' · ')||(L.length>1?LX(`${L.length} imágenes`,`${L.length} images`):tr('Imagen'))}m=t.match(/^!\[(.*?)\]\((aud|file):[\w-]+\)/);if(m)return m[1]||(m[2]==='aud'?'Audio':'Archivo');if(t.startsWith('|'))return parseTable(t).map(r=>r.join('  ')).join('  ');return noLead(t.replace(PREF,'')).replace(/\[([^\[\]]+)\]\((https?:[^)\s]+)\)/g,'$1').replace(/\{\{(.+?)\}\}/g,'\u0001$1\u0002').replace(/\[\[(.+?)\]\]/g,'$1').replace(/\*\*|~~|==|`/g,'').replace(/(^|\s)\*(\S.*?)\*/g,'$1$2')}
function tagsIn(t){if(/^(```|\$\$|!\[|\|)/.test(t))return [];const r=[];for(const m of t.replace(/`[^`]*`/g,'').matchAll(TAGRE))r.push(m[2]);return r}
/* las etiquetas de una nota: las del texto y las que traía su archivo en las propiedades */
function tagsOf(n){const s=new Set(n.fm?propTags(n.fm):[]);n.blocks.forEach(b=>tagsIn(b.text).forEach(t=>s.add(t.toLowerCase())));return [...s]}
function allTags(){const m=new Map();for(const n of notesList())tagsOf(n).forEach(t=>m.set(t,(m.get(t)||0)+1));return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
