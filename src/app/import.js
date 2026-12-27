/* ---------- importar Markdown (Obsidian, carpetas) ---------- */
/* Otras apps escriben propiedades al principio del archivo, entre dos líneas con ---. Kerno no las enseña,
   pero las guarda en la nota (n.fm) y las devuelve al archivo tal como estaban. */
function splitProps(t){const m=/^---[ \t]*\n(?:([\s\S]*?)\n)?---[ \t]*(?:\n|$)/.exec(t),L=m?(m[1]||'').split('\n'):[];
 // dos separadores con texto en medio no son propiedades
 if(!m||!L.every(l=>!l.trim()||/^(\s+\S|-(\s|$)|#|[^\s:#][^:]*:(\s|$))/.test(l)))return{fm:'',rest:t,id:null};
 return{fm:L.filter(l=>!/^kerno:/.test(l)).join('\n').replace(/^\n+|\n+$/g,''),rest:t.slice(m[0].length),id:(/^kerno:\s*([\w-]+)/m.exec(m[1])||[])[1]||null}}
function propTags(fm){const m=/^tags?:[ \t]*(.*(?:\n[ \t]*-[ \t]+.*)*)/mi.exec(fm);return m?(m[1].match(/[\p{L}\p{N}_/-]*\p{L}[\p{L}\p{N}_/-]*/gu)||[]).map(t=>t.replace(/^-+/,'').toLowerCase()):[]}
const setProps=(n,fm)=>{if(fm)n.fm=fm;else delete n.fm};
const mdOut=n=>(n.fm?`---\n${n.fm}\n---\n\n`:'')+toMd(n);
$('#mdIn').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';closeModal();if(fs.length)importMd(fs)});
$('#mdDir').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';closeModal();if(fs.length)importMd(fs)});
