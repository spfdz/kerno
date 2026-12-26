/* ---------- exportar ---------- */
/* Lo que sale en Markdown vuelve igual: mdToBlocks() lee lo que se escribe aquí.
   open: los desplegables abiertos, cada uno con su nivel y la sangría de su etiqueta. */
function toMd(n){const out=[],open=[];let was=false;const close=()=>out.push('',open.pop().pad+'</details>','');
 n.blocks.forEach((b,i)=>{const ind=b.indent||0;while(open.length&&open.at(-1).ind>=ind)close();
  if(i===0){out.push('# '+titleOf(n),'');return}
  const up=open.at(-1),pad=(up?up.pad:'')+'  '.repeat(up?ind-up.ind-1:ind);
  // un párrafo justo debajo de una lista sería parte de su último punto
  const list=!b.toggle&&['task','bullet','num'].includes(blockInfo(b.text).type);if(was&&!list&&!b.toggle)out.push('');was=list;
  if(b.toggle){const hd=/^(#{1,3}) /.exec(b.text),st=esc(clOut(b).replace(PREF,'')).replace(/&lt;span style=&quot;([^&]*)&quot;&gt;(.*?)&lt;\/span&gt;/g,'<span style="$1">$2</span>');out.push(pad+'<details>',`${pad}<summary>${hd?`<h${hd[1].length}>${st}</h${hd[1].length}>`:st}</summary>`,'');open.push({ind,pad});return}
  if(/^(```|\$\$|\|)/.test(b.text)){out.push('',...(CHRE.test(b.text)?linkOut(n,b.text):b.text).split('\n').map(l=>pad+l),'');return}
  if(/^!\[/.test(b.text)&&IMLINE.test(b.text)){out.push(pad+imParse(b.text).map(x=>`![${x.alt}](${S.assets[x.id]?.d||''})`).join(' '),'');return}
  const af=b.text.match(/^!\[(.*?)\]\((aud|file):([\w-]+)\)/);if(af){out.push(pad+(af[2]==='aud'?'🎙 ':'📎 ')+af[1],'');return}
  // un salto dentro del mismo párrafo se escribe con dos espacios al final de la línea, y una etiqueta escrita como texto, con \
  const t=clOut(b).replace(/^\[( |x|X)\]\s/,'- [$1] ').replace(MDTAG,'$1\\$2');const ty=blockInfo(b.text).type;
  out.push(pad+(ty==='callout'||ty==='quote'?t.replace(/\n/g,(ty==='quote'?'  ':'')+'\n'+pad+'> '):t.replace(/ *\n/g,'  \n'+pad+(list?'  ':''))));if(!list)out.push('')});
 while(open.length)close();
 // las líneas en blanco de más sobran, salvo dentro de un bloque de código
 let code=false,blank=false;
 return out.join('\n').split('\n').filter(l=>{if(/^\s*```/.test(l))code=!code;const was=blank;blank=!l&&!code;return !(was&&blank)}).join('\n').trim()+'\n'}
const MDTAG=/^([ \t]*)(<\/?(?:details|summary)\b)/gim;
function exportMd(){if(editing)commitEdit();const n=S.notes[cur];if(isEmpty(n))return toast('La nota está vacía');const md=mdOut(n);saveFile(safeName(titleOf(n))+'.md',md,md)}
async function exportPdf(){if(editing)commitEdit();const n=S.notes[cur];if(isEmpty(n))return toast('La nota está vacía');saveFile(safeName(titleOf(n))+'.pdf',await pdfBlob(n))}
/* PDF propio: tipografía editorial (Times) sin librerías ni red */
const WMAP={'€':128,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'™':153,'›':155,'\u00a0':160,'\u202f':160,'\u2009':32,'\t':32,'\u2212':45,'\u2010':45,'\u2011':45,'‚':130,'ƒ':131,'„':132,'†':134,'‡':135,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'š':154,'œ':156,'ž':158,'Ÿ':159};
const EXW={R:{130:333,131:500,132:444,134:500,135:500,137:1000,138:556,139:333,140:889,142:611,154:389,156:722,158:444,159:722,128:500,133:1000,145:333,146:333,147:444,148:444,149:350,150:500,151:1000,153:980,155:333},B:{130:333,131:500,132:500,134:500,135:500,137:1000,138:556,139:333,140:1000,142:667,154:389,156:722,158:444,159:722,128:500,133:1000,145:333,146:333,147:500,148:500,149:350,150:500,151:1000,153:1000,155:333},I:{130:333,131:500,132:556,134:500,135:500,137:1000,138:500,139:333,140:944,142:556,154:389,156:667,158:389,159:556,128:500,133:889,145:333,146:333,147:556,148:556,149:350,150:500,151:889,153:980,155:333}};
const wa=ch=>{const k=ch.charCodeAt(0);if((k>=32&&k<127)||(k>=160&&k<=255))return k;return WMAP[ch]||63};
const cw=(f,k)=>f==='C'?600:f==='H'?556:(k>=32&&k<127)||k>=160?AFM[f][k-32]:EXW[f][k]||500;
// the fonts every PDF reader has only know the western alphabet: the rest of the
// languages, arrows and emoji are drawn with the fonts of this computer
const pnorm=s=>s.normalize('NFC').replace(/[\u200b\ufeff\u200e\u200f\ufe0e]/g,'');
const winOk=s=>{for(const ch of s)if(wa(ch)===63&&ch!=='?')return false;return true};
const PCX=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
const pfont=(f,sz)=>`${f==='B'?'700 ':f==='I'?'italic ':''}${sz}px ${f==='C'?'"Courier New",monospace':f==='H'?'Helvetica,Arial,sans-serif':'"Times New Roman",Times,serif'}`;
const RTL=/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/,isRtl=s=>{const m=s.match(/\p{L}/u);return !!m&&RTL.test(m[0])};
const PTW=new Map(),PCJK=/[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef\u{20000}-\u{2ffff}]/u;
function textPic(s,f,sz){const K=4.5,g=PCX;g.font=pfont(f,sz*K);const m=g.measureText(s),pd=4,up=Math.ceil(m.actualBoundingBoxAscent)+pd,dn=Math.max(0,Math.ceil(m.actualBoundingBoxDescent))+pd,W=Math.max(1,Math.ceil(m.width)+pd*2),H=Math.max(1,up+dn);
 g.canvas.width=W;g.canvas.height=H;g.font=pfont(f,sz*K);g.direction=isRtl(s)?'rtl':'ltr';g.textAlign='left';g.fillStyle='#000';g.fillText(s,pd,up);const d=g.getImageData(0,0,W,H).data,a=new Uint8Array(W*H),em=/\p{Extended_Pictographic}/u.test(s);let c=null;for(let i=0;i<a.length;i++)a[i]=d[i*4+3];
 if(em){c=new Uint8Array(W*H*3);for(let i=0;i<a.length;i++){c[i*3]=d[i*4];c[i*3+1]=d[i*4+1];c[i*3+2]=d[i*4+2]}}return {W,H,a,c,x:pd/K,y:dn/K,w:W/K,h:H/K}}
const zflate=async u=>window.CompressionStream?new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()):null;
const binStr=u=>{let o='';for(let i=0;i<u.length;i+=8192)o+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return o};
// what can go together in a line: Chinese and Japanese break anywhere except before closing marks
function pieces(p,w,f,sz){let U=[p];if(PCJK.test(p))U=p.match(/[「『（【〈《“‘]*(?:[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef\u{20000}-\u{2ffff}]|[^\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef\u{20000}-\u{2ffff}]+)[、。，．！？）」』】〉》：；”’ー]*/gu)||[p];
 else if(/[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/.test(p)&&window.Intl?.Segmenter)U=[...new Intl.Segmenter(undefined,{granularity:'word'}).segment(p)].map(x=>x.segment);
 return U.flatMap(u=>{if(twid(u,f,sz)<=w)return [u];const o=[];let k='';for(const ch of u){if(k&&twid(k+ch,f,sz)>w){o.push(k);k=ch}else k+=ch}if(k)o.push(k);return o})}
const pdfStr=s=>winOk(s)?`(${pe(s)})`:'<FEFF'+[...Array(s.length)].map((_,i)=>s.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
const twid=(s,f,sz)=>{if(!winOk(s)){const k=f+s;let v=PTW.get(k);if(v==null){PCX.font=pfont(f,100);v=PCX.measureText(pnorm(s)).width/100;if(PTW.size>5000)PTW.clear();PTW.set(k,v)}return v*sz}let w=0;for(const ch of s)w+=cw(f,wa(ch));return w*sz/1000};
const pe=s=>{let o='';for(const ch of s){const k=wa(ch);const c=String.fromCharCode(k);o+=c==='\\'||c==='('||c===')'?'\\'+c:c}return o};
function runs(text,base){text=noLead(text).replace(/\[([^\[\]]+)\]\((https?:[^)\s]+)\)/g,'$1');const out=[];const re=/\$([^$\n]+?)\$|\*\*(.+?)\*\*|`([^`]+)`|\{\{(.+?)\}\}|\[\[(.+?)\]\]|(?<=^|\s)\*(\S.*?)\*|~~(.+?)~~|==(.+?)==/g;let last=0,m;while(m=re.exec(text)){if(m.index>last)out.push({t:text.slice(last,m.index),f:base});if(m[1])out.push({t:m[1],f:'C'});else if(m[2])out.push({t:m[2],f:'B'});else if(m[3])out.push({t:m[3],f:'C'});else if(m[4])out.push({t:m[4],f:base,u:1});else if(m[5])out.push({t:m[5],f:base});else if(m[6])out.push({t:m[6],f:base==='B'?'B':'I'});else out.push({t:m[7]||m[8],f:base});last=re.lastIndex}if(last<text.length)out.push({t:text.slice(last),f:base});return out}
async function makePdf(n){
 const PW=595.28,PH=841.89,ML=68,MT=78,MB=74,CW=PW-ML*2,FN={R:'F1',B:'F2',I:'F3',C:'F4',H:'F5'};
 const pages=[],imgs=[];let ops=[],y=PH-MT;
 const fit=(s,f,sz,wd)=>{if(twid(s,f,sz)<=wd)return s;while(s.length>1&&twid(s+'…',f,sz)>wd)s=s.slice(0,-1);return s+'…'};
 const need=h=>{if(y-h<MB){pages.push(ops);ops=[];y=PH-MT}};
 const P={get ops(){return ops},get y(){return y},set y(v){y=v},need,fit,txt:(...a)=>txt(...a),rule:(...a)=>rule(...a)};
 const pics=new Map(),put=(to,s,f,sz,x,yy,g)=>{s=pnorm(s);if(winOk(s)){to.push(`${typeof g==='string'?g:g+' g'} BT /${FN[f]} ${sz.toFixed(2)} Tf ${x.toFixed(2)} ${yy.toFixed(2)} Td (${pe(s)}) Tj ET`);return}if(!s.trim())return;const k=[f,sz.toFixed(2),g,s].join('|');let q=pics.get(k);if(!q){q={nm:'T'+pics.size,g,...textPic(s,f,sz)};pics.set(k,q)}to.push(`q ${q.w.toFixed(2)} 0 0 ${q.h.toFixed(2)} ${(x-q.x).toFixed(2)} ${(yy-q.y).toFixed(2)} cm /${q.nm} Do Q`)};
 const txt=(s,f,sz,x,yy,g)=>put(ops,s,f,sz,x,yy,g);
 // the words of a line, together when they are drawn, so that each language joins its letters its own way
 const together=ln=>{const o=[];for(let i=0;i<ln.length;i++){const t={...ln[i]};if(!winOk(t.t))while(i+1<ln.length){const a=ln[i+1],b=ln[i+2],same=q=>q&&q.f===t.f&&q.sz===t.sz&&!q.u===!t.u&&q.c===t.c&&q.k===t.k;if(same(a)&&!winOk(a.t)){t.t+=a.t;t.w+=a.w;i++}else if(same(a)&&a.t===' '&&same(b)&&!winOk(b.t)){t.t+=' '+b.t;t.w+=a.w+b.w;i+=2}else break}o.push(t)}return o};
 const rule=(x1,y1,x2,y2,g=.78,w=.7)=>ops.push(`${g} G ${w} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
 function wrap(rs,w,sz){const toks=[];for(const r of rs)for(const p of r.t.split(/(\s+)/)){if(!p)continue;const s=r.f==='C'?sz*.88:sz;for(const u of /^\s/.test(p)?[' ']:pieces(p,w,r.f,s))toks.push({...r,t:u,w:twid(u,r.f,s),sz:s})}
  const lines=[];let line=[],lw=0;for(const t of toks){const sp=t.t===' ';if(sp&&!line.length)continue;if(lw+t.w>w&&line.length&&!sp){while(line.length&&line.at(-1).t===' '){lw-=line.pop().w}lines.push(line);line=[];lw=0}if(sp&&!line.length)continue;line.push(t);lw+=t.w}if(line.length)lines.push(line);return lines.length?lines:[[]]}
 function para(text,o={}){const {f='R',sz=11.5,lead=16.5,x=ML,w=CW,g=.1,before=0,after=5,marker,quote,b}=o;const lines=wrap(b?clPdf(runs(text,f),b):runs(text,f),w,sz),rtl=isRtl(stripMd(text));y-=before;
  lines.forEach((ln,i)=>{need(lead);y-=lead;if(i===0&&marker)marker(y);if(quote)rule(quote,y-4,quote,y+lead-5,.7,1.2);let xx=x;if(rtl){const s=ln.map(t=>t.t).join('');txt(s,f,sz,x+w-twid(s,f,sz),y,g);return}for(const t of together(ln)){if(t.k)ops.push(`${t.k} ${xx.toFixed(2)} ${(y-sz*.28).toFixed(2)} ${t.w.toFixed(2)} ${(sz*1.24).toFixed(2)} re f`);txt(t.t,t.f,t.sz,xx,y,t.c||g);if(t.u)rule(xx,y-2.2,xx+t.w,y-2.2,.55,.6);xx+=t.w}});y-=after}
 const cardify=c=>{if(c.includes('`'))return c;let m=c.match(CARD3)||c.match(CARD);if(m)return `**${m[1].trim()}** — ${m[2].trim()}`;m=c.match(CARDM);return m?`**${m[1].trim()}**`:c};
 para(titleOf(n),{f:'B',sz:25,lead:30,after:4});
 para(fmtDate(n.updated)+(n.folder?'  ·  '+n.folder.replaceAll('/',' › '):''),{f:'I',sz:10,lead:14,g:.45,after:20});
 let FL=null; // una imagen con el texto al lado, en su columna
 const LY=layout(n);n.blocks.forEach((b,i)=>{if(i===0)return;let x=ML+(b.indent||0)*16,w=CW-(b.indent||0)*16;const t=b.text;
  if(FL){const same=FL.pg===pages.length;if(!LY[i].sd){if(same)y=Math.min(y,FL.bot-8);FL=null}else{w-=FL.w+14;if(FL.p==='l')x+=FL.w+14}}
  if(!t.trim()){y-=7;return}
  if(CHRE.test(t)){pdfChart(n,i,x,w,P);return}
  if(t.startsWith('```')){const body=parseCode(t).body;const max=Math.floor((w-18)/(9*.6));const ls=[];body.split('\n').forEach(l=>{if(!l)ls.push('');for(let k=0;k<l.length;k+=max)ls.push(l.slice(k,k+max))});y-=6;need(8);ops.push(`.955 g ${x} ${(y-10.2).toFixed(2)} ${w} 10.2 re f`);y-=6;ls.forEach(l=>{need(13);y-=13;ops.push(`.955 g ${x} ${(y-4).toFixed(2)} ${w} 13 re f`);txt(l,'C',9,x+9,y,.15)});ops.push(`.955 g ${x} ${(y-10).toFixed(2)} ${w} 6 re f`);y-=16;return}
  if(t.startsWith('$$')){const mi=MIMG&&MIMG.get(mathBody(t));if(mi){let dw=mi.cw*.62,dh=mi.ch*.62;if(dw>w-24){dh*=(w-24)/dw;dw=w-24}need(dh+14);y-=dh+6;const nm='Im'+imgs.length;imgs.push({nm,bin:mi.bin,w:mi.w,h:mi.h});ops.push(`q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${(x+(w-dw)/2).toFixed(2)} ${y.toFixed(2)} cm /${nm} Do Q`);y-=8;return}para('`'+mathBody(t).replace(/\n/g,' ')+'`',{x:x+24,w:w-24,before:4,after:8});return}
  const inf=blockInfo(t);
  if(inf.type==='img'){pdfImages(t,x,w,{...P,float:o=>{FL={...o,pg:pages.length}},get ops(){return ops},get y(){return y},set y(v){y=v},para,max:PH-MT-MB-30,img:a=>{const nm='Im'+imgs.length;imgs.push({nm,bin:atob(a.d.split(',')[1]),w:a.pw||a.w,h:a.ph||a.h});return nm}});return}
  if(inf.type==='table'){pdfTable(b,x,w,P,wrap);return}
  if(b.ph&&!(inf.content??t).trim())return; // una línea guía sin rellenar no se imprime
  const c=cardify(inf.content??t);
  if(b.toggle){need(60);para('› '+c.replace(PREF,''),{f:'B',x,w,before:4,b});return}
  switch(inf.type){
   case 'h1':need(80);para(c,{f:'B',sz:17,lead:22,before:14,after:6,x,w,b});break;
   case 'h2':need(70);para(c,{f:'B',sz:14.5,lead:19,before:10,after:5,x,w,b});break;
   case 'h3':need(60);para(c,{f:'B',sz:12.5,lead:17,before:8,after:4,x,w,b});break;
   case 'task':para(c,{b:inf.checked?null:b,x:x+16,w:w-16,g:inf.checked?.45:.1,marker:yy=>{ops.push(`.35 G .8 w ${x+1} ${(yy-1).toFixed(2)} 8 8 re S`);if(inf.checked)ops.push(`.2 G 1.1 w ${x+2.6} ${(yy+3).toFixed(2)} m ${x+4.6} ${(yy+.8).toFixed(2)} l ${x+7.6} ${(yy+5.8).toFixed(2)} l S`)}});break;
   case 'bullet':para(c,{b,x:x+16,w:w-16,marker:yy=>txt('•','R',11.5,x+3,yy,.35)});break;
   case 'num':para(c,{b,x:x+18,w:w-18,marker:yy=>txt(inf.n+'.','R',11.5,x,yy,.35)});break;
   case 'quote':para(c,{b,f:'I',x:x+16,w:w-16,quote:x+3,g:.3});break;
   case 'hr':need(18);y-=9;rule(x,y,x+w,y);y-=9;break;
   default:para(c,{x,w,b})}});
 pages.push(ops);
 const total=pages.length,title=titleOf(n);
 pages.forEach((p,i)=>{put(p,'Kerno  ·  '+title.slice(0,80),'H',8,ML,40,.55);const pn=`${i+1} / ${total}`;p.push(`.55 g BT /F5 8 Tf ${(PW-ML-[...pn].reduce((a,c)=>a+(/\d/.test(c)?4.45:2.22),0)).toFixed(2)} 40 Td (${pe(pn)}) Tj ET`)});
 const objs=['<< /Type /Catalog /Pages 2 0 R >>',''];
 ['Times-Roman','Times-Bold','Times-Italic','Courier','Helvetica'].forEach(f=>objs.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
 const imgObj=imgs.map(im=>{objs.push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bin.length} >>\nstream\n${im.bin}\nendstream`);return objs.length});
 for(const q of pics.values()){const a=await zflate(q.a),c=q.c&&await zflate(q.c),st=(z,u)=>{const v=binStr(z||u);return `${z?' /Filter /FlateDecode':''} /Length ${v.length} >>\nstream\n${v}\nendstream`};objs.push(`<< /Type /XObject /Subtype /Image /Width ${q.W} /Height ${q.H} /ColorSpace /DeviceGray /BitsPerComponent 8`+st(a,q.a));const m=objs.length;
  objs.push(q.c?`<< /Type /XObject /Subtype /Image /Width ${q.W} /Height ${q.H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${m} 0 R`+st(c,q.c):`<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /${typeof q.g==='string'?'DeviceRGB':'DeviceGray'} /BitsPerComponent 8 /SMask ${m} 0 R /Length ${typeof q.g==='string'?3:1} >>\nstream\n${typeof q.g==='string'?q.g.split(' ').slice(0,3).map(x=>String.fromCharCode(Math.round(x*255))).join(''):String.fromCharCode(Math.round(q.g*255))}\nendstream`);q.o=objs.length}
 const xo=imgs.length||pics.size?` /XObject << ${[...imgs.map((im,k)=>`/${im.nm} ${imgObj[k]} 0 R`),...[...pics.values()].map(q=>`/${q.nm} ${q.o} 0 R`)].join(' ')} >>`:'';
 const kids=[];pages.forEach(p=>{const c=p.join('\n');const pn=objs.length+1;kids.push(pn+' 0 R');objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R /F5 7 0 R >>${xo} >> /Contents ${pn+1} 0 R >>`);objs.push(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`)});
 objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
 objs.push(`<< /Title ${pdfStr(title)} /Producer (Kerno) /Creator (Kerno) >>`);const info=objs.length;
 let s='%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';const off=[];objs.forEach((o,i)=>{off.push(s.length);s+=`${i+1} 0 obj\n${o}\nendobj\n`});
 const xr=s.length;s+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
 const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u}
