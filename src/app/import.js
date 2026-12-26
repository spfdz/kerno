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
async function importMd(files){let k=0;for(const f of files){if(!/\.(md|markdown|txt)$/i.test(f.name))continue;let t=await f.text();t=t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const pr=splitProps(t);t=pr.rest;const L=t.split('\n');let title=f.name.replace(/\.(md|markdown|txt)$/i,'');const hi=L.findIndex(l=>l.trim());if(hi>=0&&/^#\s+/.test(L[hi])){title=L[hi].replace(/^#\s+/,'').trim();L.splice(hi,1)}
 const body=mdToBlocks(L.join('\n'));const parts=(f.webkitRelativePath||'').split('/').slice(1,-1).slice(0,2);let folder='';if(parts.length){folder=parts[0];if(!S.folders.includes(folder))S.folders.push(folder);if(parts[1]){folder+='/'+parts[1];if(!S.folders.includes(folder))S.folders.push(folder)}}
 const n=mkNote([title,...body],{folder,t:f.lastModified||Date.now()});setProps(n,pr.fm);if(!body.length)n.blocks.push({id:uid(),text:'',indent:0});k++}
 save();k>200?findItems(renderSidebar):renderSidebar();if(document.body.classList.contains('lp-open'))renderList();toast(k?(k===1?'1 nota importada':k+' notas importadas'):'No había archivos Markdown')}
$('#mdIn').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';closeModal();if(fs.length)importMd(fs)});
$('#mdDir').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';closeModal();if(fs.length)importMd(fs)});
