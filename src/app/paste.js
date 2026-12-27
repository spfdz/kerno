/* ---------- imágenes (locales, se cifran con el resto) ---------- */
let imgAfter=null;
async function fileToAsset(f){const url=URL.createObjectURL(f);try{const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url});const k=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);const id=uid();S.assets[id]={d:c.toDataURL('image/jpeg',.88),w,h};assetsDirty=true;return id}finally{URL.revokeObjectURL(url)}}
function gcAssets(){const used=new Set();const scan=t=>{for(const m of String(t).matchAll(/(?:img|aud|file):([\w-]+)/g))used.add(m[1])};Object.values(S.notes).forEach(n=>n.blocks.forEach(b=>scan(blkRefs(b))));S.trash.forEach(x=>x.note.blocks.forEach(b=>scan(blkRefs(b))));Object.values(S.versions).forEach(vs=>vs.forEach(v=>{scan(v.s);v.a?.forEach(x=>used.add(x))}));lkAll().forEach(n=>n.lk.a?.forEach(x=>used.add(x)));S.templates.forEach(t=>t.blocks.forEach(b=>scan(b.text)));const g=S.unused||(S.unused={}),now=Date.now();for(const id in g)if(used.has(id)||!S.assets[id])delete g[id];for(const id in S.assets)if(!used.has(id)){if(!g[id])g[id]=now;else if(now-g[id]>15*DAY){delete S.assets[id];delete g[id];assetsDirty=true}}}
$('#imgIn').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)insertImages(fs,imgAfter)});
$('#main').addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('Files')){e.preventDefault();document.body.classList.add('dropping')}});
$('#main').addEventListener('dragleave',e=>{if(!e.relatedTarget||!$('#main').contains(e.relatedTarget))document.body.classList.remove('dropping')});
$('#main').addEventListener('drop',e=>{document.body.classList.remove('dropping');const fs=[...(e.dataTransfer?.files||[])].filter(f=>f.type.startsWith('image/'));if(!fs.length)return;e.preventDefault();const blk=e.target.closest&&e.target.closest('.blk');insertImages(fs,blk?.dataset.id||editing,blk?.querySelector('.img')&&e.target.closest('.img')?blk.dataset.id:null)});

/* ---------- pegar desde otras apps ---------- */
function onPaste(e,ta){const cd=e.clipboardData;if(!cd)return;const imgs=[...(cd.files||[])].filter(f=>f.type.startsWith('image/'));if(imgs.length){e.preventDefault();insertImages(imgs,ta._b.id);return}
 if(ta._wrap)return;
 const html=cd.getData('text/html'),txt=cd.getData('text/plain');
 {const u=(txt||'').trim();if(/^https?:\/\/\S+$/.test(u)&&ta.selectionStart!==ta.selectionEnd){const sel=ta.value.slice(ta.selectionStart,ta.selectionEnd);if(!/\n|\[|\]/.test(sel)&&!/^https?:/.test(sel.trim())){e.preventDefault();ta.setRangeText(`[${sel}](${u})`,ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'));return}}}
 {const kb=kernoClip(html);if(kb){if(kb.length===1&&!kb[0].toggle&&!/^(```|\||\$\$|!\[)/.test(kb[0].text)&&!PREF.test(kb[0].text)){e.preventDefault();ta.setRangeText(kb[0].text,ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'));return}e.preventDefault();insertBlocks(ta,kb);return}}
 if(S.settings.paste===false)return;let arr=null;
 if(html&&/<(p|h[1-6]|li|blockquote|pre|table|div|br|strong|b|em|i)[\s>/]/i.test(html))arr=htmlToBlocks(html);else if(txt&&/\n/.test(txt.trim()))arr=txtToBlocks(txt);
 if(!arr||!arr.length)return;e.preventDefault();
 if(arr.length===1&&!arr[0].indent&&!/\n/.test(arr[0].text)){ta.setRangeText(arr[0].text,ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'));return}
 insertBlocks(ta,arr)}
/* md: el texto es Markdown, y una línea que acaba en dos espacios sigue en la de abajo. st: las sangrías abiertas hasta aquí */
const lvlIn=(st,w)=>{while(st.length&&st.at(-1)>=w)st.pop();st.push(w);return Math.min(6,st.length-1)},widOf=l=>l.match(/^(\s*)/)[1].replace(/\t/g,'    ').length;
const MDNEW=/^\s*(```|\$\$\s*$|\||#{1,6}\s|[-*+]\s|\d+[.)]\s|---\s*$|\[[ xX]\]\s)/;
function txtToBlocks(t,md,st=[]){const L=t.replace(/\r/g,'').split('\n'),out=[];let i=0;
 // la sangría se mide respecto a la línea de encima: valen 2 espacios, 4 o tabuladores
 const wid=widOf,lvl=w=>lvlIn(st,w);
 const cut=(l,w)=>{let k=0;while(k<l.length&&w>0&&/[ \t]/.test(l[k])){w-=l[k]==='\t'?4:1;k++}return l.slice(k)};
 while(i<L.length){const l=L[i],w=wid(l);
  if(/^\s*```/.test(l)){const buf=[l.trim()];i++;while(i<L.length&&!/^\s*```\s*$/.test(L[i]))buf.push(cut(L[i++],w));buf.push('```');i++;out.push({text:buf.join('\n'),indent:lvl(w)});continue}
  if(/^\s*\$\$\s*$/.test(l)){const buf=['$$'];i++;while(i<L.length&&!/^\s*\$\$\s*$/.test(L[i]))buf.push(cut(L[i++],w));buf.push('$$');i++;out.push({text:buf.join('\n'),indent:lvl(w)});continue}
  if(/^\s*\|/.test(l)){const buf=[];while(i<L.length&&/^\s*\|/.test(L[i]))buf.push(L[i++].trim());out.push({text:buf.join('\n'),indent:lvl(w)});continue}
  if(/\S\t/.test(l)&&/\S\t|^\t+\S/.test(L[i+1]||'')){const k=l.split('\t').length,buf=[];let j=i;while(j<L.length&&L[j].split('\t').length===k)buf.push(L[j++]);if(buf.length>1){out.push({text:tableToMd(tsvRows(buf.join('\n'))),indent:0});i=j;continue}}
  if(/^\s*>\s?\[!\w+\]/.test(l)){const buf=[l.trim()];i++;while(i<L.length&&/^\s*>/.test(L[i])&&!/^\s*>\s?\[!/.test(L[i]))buf.push(L[i++].replace(/^\s*>\s?/,''));out.push({text:buf.join('\n').trimEnd(),indent:lvl(w)});continue}
  i++;if(!l.trim())continue;let x=mdLine(l.trim().replace(/^[•·▪◦‣]\s*/,'- '));
  if(md)while(/\S {2,}$/.test(L[i-1])&&i<L.length&&L[i].trim()&&!MDNEW.test(L[i])){const c=L[i].trim(),q=c[0]==='>';if(q!==(x[0]==='>'))break;x+='\n'+(q?c.replace(/^>\s?/,''):c);i++}
  out.push({text:undMarks(x),indent:lvl(w)})}
 return out}
// las otras formas que tiene Markdown de escribir lo mismo
const mdLine=x=>/^([*_-])(\s*\1){2,}$/.test(x)?'---':x.replace(/^[*+]\s+(?=\[[ xX]\]\s)/,'- ').replace(/^\+\s+(?=\S)/,'- ').replace(/^(\d{1,4})\)\s+(?=\S)/,'$1. ').replace(/^#{4,6}\s+(?=\S)/,'### ');
/* Markdown con desplegables (<details>): lo de dentro cuelga del título.
   Las etiquetas solo cuentan al principio de una línea: en medio de una frase son texto. */
function mdToBlocks(t){const out=[],open=[{at:0,st:[0]}];let buf=[],fence=false;const un=s=>{const d=document.createElement('textarea');d.innerHTML=s;return d.value.trim()};
 const flush=()=>{const o=open.at(-1);if(buf.length)for(const b of txtToBlocks(buf.join('\n'),true,o.st))out.push({text:b.text,indent:Math.min(6,o.at+b.indent)});buf=[]};
 for(const l of t.replace(/\r/g,'').split('\n')){if(/^\s*```/.test(l))fence=!fence;if(fence||!/^\s*<\/?(details|summary)\b/i.test(l)){buf.push(fence?l:l.replace(/^(\s*)\\(?=<\/?(details|summary)\b)/i,'$1'));continue}
  const w=widOf(l);let rest='',last=0;const re=/<details[^>]*>|<\/details>|<summary[^>]*>(.*?)<\/summary>/gi;let m;while(m=re.exec(l)){rest+=l.slice(last,m.index);last=re.lastIndex;if(rest.trim())buf.push(rest);rest='';
   if(/^<details/i.test(m[0])){flush();const o=open.at(-1);open.push({at:o.at,st:o.st,ind:Math.min(6,o.at+lvlIn(o.st,w))})}
   else if(/^<\/d/i.test(m[0])){flush();if(open.length>1)open.pop()}
   else{flush();const o=open.at(-1),hd=/^\s*<h([1-6])[^>]*>(.*)<\/h\1>\s*$/i.exec(m[1]),x=(hd?'#'.repeat(Math.min(3,+hd[1]))+' ':'')+un(hd?hd[2]:m[1]);if(o.ind!=null){out.push({text:x,indent:o.ind,toggle:true});open[open.length-1]={at:Math.min(6,o.ind+1),st:[]}}else if(x)out.push({text:x,indent:0})}}
  rest=l.slice(last);if(rest.trim())buf.push(rest)}
 flush();return out.map(clIn)}
function htmlToBlocks(html){const doc=new DOMParser().parseFromString(html,'text/html');const out=[];
 const inl=n=>{let s='';n.childNodes.forEach(c=>{if(c.nodeType===3)s+=c.textContent.replace(/\s+/g,' ');else if(c.nodeType===1){const t=c.tagName,x=inl(c),tx=x.trim();
  if(t==='STRONG'||t==='B')s+=tx?x.replace(tx,`**${tx}**`):x;else if(t==='EM'||t==='I')s+=tx?x.replace(tx,`*${tx}*`):x;else if(t==='CODE')s+='`'+c.textContent+'`';else if(t==='S'||t==='DEL'||t==='STRIKE')s+=tx?`~~${tx}~~`:'';else if(t==='MARK')s+=tx?`==${tx}==`:'';else if(t==='BR')s+='\n';
  else if(t==='A'){const h=c.getAttribute('href')||'';s+=/^https?:/.test(h)&&h!==tx?(tx&&!/[\[\]\n]/.test(tx)?x.replace(tx,`[${tx.replace(/[*`]/g,'')}](${h})`):`${x} ${h}`):x}else if(t==='STYLE'||t==='SCRIPT'||t==='IMG')s+='';else{const st=c.getAttribute('style')||'';s+=tx&&/font-weight:\s*(bold|[6-9]00)/.test(st)?x.replace(tx,`**${tx}**`):x}}});return s};
 const BLK=/^(P|H[1-6]|UL|OL|BLOCKQUOTE|PRE|TABLE|DIV|HR|SECTION|ARTICLE|LI|FIGURE|HEADER|FOOTER|MAIN)$/;
 // el texto suelto entre dos bloques, con sus negritas y enlaces, es un párrafo
 const walk=(n,ind)=>{let run=[];const say=()=>{const x=run.length?inl({childNodes:run}).trim():'';run=[];if(x)out.push({text:x,indent:ind})};
 for(const c of [...(n.childNodes||n.children)]){if(c.nodeType===3){run.push(c);continue}if(c.nodeType!==1)continue;const t=c.tagName;if(/^(STYLE|SCRIPT|META|TITLE|LINK|HEAD)$/.test(t))continue;if(!BLK.test(t)&&![...c.querySelectorAll('*')].some(x=>BLK.test(x.tagName))){run.push(c);continue}say();
  if(/^H[1-6]$/.test(t)){const x=inl(c).trim();if(x)out.push({text:'#'.repeat(Math.min(3,+t[1]))+' '+x.replace(/\*\*/g,''),indent:0})}
  else if(t==='UL'||t==='OL'){let k=+(c.getAttribute('start')||1);for(const li of c.children){if(li.tagName!=='LI')continue;const clone=li.cloneNode(true);clone.querySelectorAll('ul,ol').forEach(x=>x.remove());clone.querySelectorAll('p,div').forEach(x=>x.append(' '));const cb=clone.querySelector('input[type=checkbox]');const x=inl(clone).trim();const pre=cb?(cb.checked?'- [x] ':'- [ ] '):t==='OL'?(k++)+'. ':'- ';if(x||cb)out.push({text:pre+x,indent:ind});[...li.children].filter(y=>y.tagName==='UL'||y.tagName==='OL').forEach(y=>walk({children:[y]},ind+1))}}
  else if(t==='BLOCKQUOTE'){const x=inl(c).trim();if(x)out.push({text:'> '+x.replace(/\n+/g,' '),indent:ind})}
  else if(t==='PRE')out.push({text:'```\n'+c.textContent.replace(/\n$/,'')+'\n```',indent:ind});
  else if(t==='TABLE'){const rows=[...c.querySelectorAll('tr')].map(r=>[...r.children].map(td=>inl(td).trim().replace(/\n/g,' ')));if(rows.length)out.push({text:tableToMd(rows),indent:ind})}
  else if(t==='HR')out.push({text:'---',indent:ind});
  else if([...c.children].some(x=>BLK.test(x.tagName)||x.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,div,table,pre,blockquote')))walk(c,ind);
  else{const x=inl(c).trim();if(x)out.push({text:x,indent:ind})}}say()};
 walk(doc.body,0);
 if(!out.length){const x=inl(doc.body).trim();if(x)out.push({text:x,indent:0})}
 return out.flatMap(b=>/^(```|\|)/.test(b.text)?[b]:b.text.split('\n').map(l=>l.trim()).filter(Boolean).map((l,k)=>({text:l,indent:b.indent})))}
function insertBlocks(ta,arr){const n=S.notes[cur],b=ta._b,i=n.blocks.indexOf(b);const v=ta.value,s=ta.selectionStart,e=ta.selectionEnd;const before=v.slice(0,s),after=v.slice(e);const base=i===0?0:(b.indent||0);
 const nbs=arr.map(x=>({...x,id:uid(),text:x.text,indent:Math.min(6,base+(x.indent||0))}));const first=nbs.shift();
 if(i===0)b.text=before+first.text.replace(/^#+\s*/,'');else if(!before.trim()||before.match(PREF)?.[0]===before&&PREF.test(first.text)){for(const k of [...MKEYS,'toggle'])if(first[k]!=null)b[k]=first[k];b.text=first.text;b.indent=first.indent}else{const f=first.text.replace(PREF,''),A=[...clArr((clFix(b),b.co)?.r,b.text.length).slice(0,s),...clArr(first.co?.r,first.text.length).slice(first.text.length-f.length)];b.text=before+f;clSet(b,A)}
 const last=nbs.length?nbs.at(-1):b;const pos=last.text.length;last.text+=after;n.blocks.splice(i+1,0,...nbs);touch();renderNote();editBlock(last.id,pos);}
