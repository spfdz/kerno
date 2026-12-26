/* ---------- exportar todo en .zip ---------- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function makeZip(files){const enc=new TextEncoder(),parts=[],central=[];let off=0;const now=new Date();const dt=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xFFFF,dd=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xFFFF;
 for(const f of files){const name=enc.encode(f.name),data=enc.encode(f.data),crc=crc32(data);const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);parts.push(new Uint8Array(h.buffer),name,data);
  const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);central.push(new Uint8Array(c.buffer),name);off+=30+name.length+data.length}
 const cs=central.reduce((a,b)=>a+b.length,0);const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);return new Blob([...parts,...central,new Uint8Array(e.buffer)])}
function exportZip(){S.settings.lastBackup=Date.now();const used=new Set();const all=allNotes(),shut=all.filter(n=>n.lk).length;const files=all.filter(n=>!n.lk).map(n=>{const base=(n.folder?n.folder.split('/').map(safeName).join('/')+'/':'')+safeName(titleOf(n));let nm=base,k=2;while(used.has(nm.toLowerCase()))nm=base+' '+(k++);used.add(nm.toLowerCase());return {name:nm+'.md',data:mdOut(n)}});if(!files.length)return toast('No hay notas que exportar');const d=new Date(),p=x=>String(x).padStart(2,'0');saveFile(`kerno-notas-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.zip`,makeZip(files));if(shut)toast(shut===1?LX('Sin 1 nota protegida','Without 1 protected note'):LX(`Sin ${shut} notas protegidas`,`Without ${shut} protected notes`))}

function wrapKey(e,ta,n,b,i){const v=ta.value,s=ta.selectionStart,en=ta.selectionEnd,mod=e.metaKey||e.ctrlKey;
 const exit=()=>{const nb={id:uid(),text:'',indent:b.indent||0};n.blocks.splice(i+1,0,nb);touch();renderNote();editBlock(nb.id)};
 if(ta._wrap==='code'){
  if(e.key==='Tab'){e.preventDefault();if(e.shiftKey){const ls=v.lastIndexOf('\n',s-1)+1;if(v.slice(ls,ls+2)==='  '){ta.setRangeText('',ls,ls+2,'end')}}else ta.setRangeText('  ',s,en,'end');ta.dispatchEvent(new Event('input'));return true}
  if(e.key==='Enter'&&!e.shiftKey&&!mod){const ls0=v.lastIndexOf('\n',s-1)+1;if(s===v.length&&s===en&&ls0>0&&!v.slice(ls0).trim()){e.preventDefault();ta.value=v.slice(0,ls0-1);ta.dispatchEvent(new Event('input'));exit();return true}const ls=v.lastIndexOf('\n',s-1)+1;const ind=(v.slice(ls).match(/^ */)||[''])[0];if(ind){e.preventDefault();ta.setRangeText('\n'+ind,s,en,'end');ta.dispatchEvent(new Event('input'));return true}return true}
  if(e.key==='Enter'&&mod){e.preventDefault();exit();return true}}
 if(ta._wrap==='math'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();exit();return true}
 if(e.key==='Backspace'&&!v&&s===0){e.preventDefault();b.text='';touch();renderNote();editBlock(b.id,0);return true}
 if(mod&&['b','i','e'].includes(e.key.toLowerCase())){e.preventDefault();return true}
 if(e.key==='/'&&s!==en)return true;
 if(e.key==='ArrowDown'&&s===v.length&&en===s&&!e.shiftKey){const vis=visible(n);const ni=vis[vis.indexOf(i)+1];e.preventDefault();if(ni!=null)editBlock(n.blocks[ni].id,'start');else exit();return true}
 return false}
function convertBlock(b,to){const n=S.notes[cur];const plain=b.text.startsWith('```')?parseCode(b.text).body:b.text.startsWith('$$')?mathBody(b.text):b.text.replace(PREF,'');b.toggle=to==='toggle'?true:to==='p'?false:b.toggle;
 const P={p:'',h1:'# ',h2:'## ',h3:'### ',ul:'- ',ol:'1. ',task:'- [ ] ',quote:'> ',info:'> [!info] ',tip:'> [!tip] ',warn:'> [!warning] ',toggle:''};
 if(to==='code')b.text='```\n'+plain+'\n```';else if(to==='math')b.text='$$\n'+plain+'\n$$';else b.text=P[to]+plain;touch();renderNote();blockEl(b.id)?.classList.add('flash')}
