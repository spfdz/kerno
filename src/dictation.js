/* ---------- dictation: what you say appears where the cursor is ---------- */
const DIC={on:null,st:null};window.__dic=DIC;
const MIC='<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>';
const VM={voz:()=>L('Preciso','Precise'),'voz-ligera':()=>L('Ligero','Light')};
const VMD={voz:()=>L('El mejor en todos los idiomas. Necesita una tarjeta gráfica o un procesador potente.','The best in every language. It needs a graphics card or a powerful processor.'),'voz-ligera':()=>L('Rápido en cualquier ordenador. Acierta algo menos con nombres y ruido.','Fast on any computer. A little less accurate with names and noise.')};
// the languages the engine writes; the most used ones first
const VL1='es en ca gl eu pt fr de it',VL2='af am ar as az ba be bg bn bo br bs cs cy da el et fa fi fo gu ha haw he hi hr ht hu hy id is ja jw ka kk km kn ko la lb ln lo lt lv mg mi mk ml mn mr ms mt my ne nl nn no oc pa pl ps ro ru sa sd si sk sl sn so sq sr su sv sw ta te tg th tk tl tr tt uk ur uz vi yi yo yue zh';
const vlName=c=>{try{const n=new Intl.DisplayNames([LANG],{type:'language'}).of(c==='jw'?'jv':c);return n&&n!==c?n[0].toUpperCase()+n.slice(1):c}catch(e){return c}};
const vlOptions=sel=>{const o=c=>`<option value="${c}"${c===sel?' selected':''}>${esc(vlName(c))}</option>`;return `<option value="auto"${!sel||sel==='auto'?' selected':''}>${L('Detectar el idioma','Detect the language')}</option><optgroup label="${L('Habituales','Common')}">${VL1.split(' ').map(o).join('')}</optgroup><optgroup label="${L('Todos','All')}">${VL2.split(' ').sort((a,b)=>vlName(a).localeCompare(vlName(b),LANG)).map(o).join('')}</optgroup>`};
async function voiceStatus(){try{DIC.st=await inv('voice_status')}catch(e){DIC.st=null}return DIC.st}

/* --- the words that give an order instead of being written --- */
const SAY={
 line:['punto y aparte','nueva línea','línea nueva','siguiente línea','nuevo párrafo','new line','next line','new paragraph','punt i a part','nova línia','nou paràgraf','nova liña','novo parágrafo','nova linha','ponto parágrafo','à la ligne','nouvelle ligne','nouveau paragraphe','neue zeile','neuer absatz','a capo','nuova riga','nuovo paragrafo'],
 task:['nueva tarea','new task','nova tasca','nova tarefa','nouvelle tâche','neue aufgabe','nuova attività'],
 item:['nuevo punto','new bullet','nou punt','novo ponto','nouveau point','neuer punkt','nuovo punto'],
 back:['borra eso','borra esto','scratch that','delete that','esborra això','borra iso','apaga isso','efface ça','lösch das','cancella questo']};
const SAYK=Object.fromEntries(Object.entries(SAY).flatMap(([k,l])=>l.map(x=>[x,k])));
// an order stands alone between pauses, so «una nueva línea de ropa» is just text
const SAYR=new RegExp(`(^|[.,;:!?…]\\s*)(${Object.keys(SAYK).sort((a,b)=>b.length-a.length).join('|')})(?=\\s*[.,;:!?…]|\\s*$)[.,;:!?…]*\\s*`,'iu');
function orders(text){const out=[{t:'',k:null}];let m;while(m=text.match(SAYR)){const k=SAYK[m[2].toLowerCase()],mark=m[1].trim();out.at(-1).t+=text.slice(0,m.index)+(mark&&mark!==','&&mark!==';'&&mark!==':'?mark:'');text=text.slice(m.index+m[0].length);if(k==='back')out.push({t:'',k:'back'});else out.push({t:'',k})}
 out.at(-1).t+=text;const fin=out.map((x,i)=>{let t=x.t.trim();if(x.k&&x.k!=='back')t=t.replace(/^\p{Ll}/u,c=>c.toUpperCase());if(x.k==='task'||x.k==='item')t=t.replace(/\.$/,'');else if(i<out.length-1&&t&&!/[.!?…:]$/.test(t))t+='.';return {t,k:x.k}});return fin.filter((x,i)=>x.t||x.k||!i)}

/* --- where the text goes --- */
const OPENS=/[\s([{¿¡«“"'‘/–—-]$/;
function glue(before,text,after){// spaces and capitals so that it reads as if it had been typed
 let t=text;if(!t)return t;if(before&&!OPENS.test(before)&&!/^[,.;:!?)\]}»”…%]/.test(t))t=' '+t;
 if(after&&/^\s*[\p{Ll},;:.)]/u.test(after))t=t.replace(/\.$/,'');if(after&&/^[\p{L}\d]/u.test(after))t+=' ';return t}
// a line of a note: it keeps writing there even if you go on working somewhere else
class NoteSpot{
 constructor(nid,bid,at,end){this.nid=nid;this.bid=bid;this.at=at;this.len=(end??at)-at;this.last=null;this.ids=new Set([bid]);this.words=0}
 get note(){return S?.notes[this.nid]}get block(){return this.note?.blocks.find(b=>b.id===this.bid)}
 ta(){const t=cur===this.nid&&document.querySelector('#blocks textarea.ed');return t&&t._b?.id===this.bid&&t.isConnected?t:null}
 before(){const b=this.block;if(!b)return '';const own=b.text.slice(0,this.at).replace(HANG,'');if(own.trim())return own;const n=this.note,i=n.blocks.indexOf(b);const p=n.blocks[i-1];return p&&!SOLID(p.text)?stripMd(p.text):''}
 // between two sentences, it follows the cursor
  follow(){const t=document.activeElement;if(cur===this.nid&&t?.matches?.('#blocks textarea.ed')&&t._b&&!t._wrap&&t._i>0&&(t._b.id!==this.bid||t.selectionStart!==this.at)){this.bid=t._b.id;this.at=t.selectionStart;this.len=t.selectionEnd-t.selectionStart}this.last=null;this.ids.add(this.bid)}
 write(raw,fresh){const b=this.block;if(!b){return false}const h=histOf(this.nid);if(fresh)h.k=null;else h.t=Date.now();
  if(this.last!=null&&b.text.slice(this.at,this.at+this.len)!==this.last){const k=this.last?b.text.indexOf(this.last):-1;if(k<0){this.at=b.text.length;this.len=0}else this.at=k}
  const pre=b.text.slice(0,this.at),post=b.text.slice(this.at+this.len),txt=glue(pre.replace(HANG,''),raw,post),t=this.ta(),end=this.at+this.len;
  if(t){let s=t.selectionStart,e=t.selectionEnd;const mv=x=>x>end?x+txt.length-this.len:x>=this.at?this.at+txt.length:x;s=mv(s);e=mv(e);t.value=pre+txt+post;t.setSelectionRange(s,e);b.text=t.value;autosize(t);setTypeClass(t)}else b.text=pre+txt+post;
  this.len=txt.length;this.last=txt;this.paint(b,t);return true}
 paint(b,t){if(cur===this.nid){touch('type');if(!t){const el=blockEl(b.id);if(!editing)renderNote();else{const c=el?.querySelector('.c');if(c)c.textContent=stripMd(b.text)}}const el=blockEl(b.id);if(el){const r=el.getBoundingClientRect();if(r.bottom>innerHeight-110||r.top<60)$('#main').scrollBy({top:r.bottom-innerHeight*.6,behavior:'smooth'})}}else{const n=this.note;if(n){stamp(n);save()}}}
 done(){this.at+=this.len;this.len=0;this.last=null}
 // the sentence was not over: its full stop goes away
 join(){const b=this.block;if(!b||!/[.…]\s*$/.test(b.text.slice(0,this.at)))return;const pre=b.text.slice(0,this.at).replace(/[.…]+\s*$/,''),cut=this.at-pre.length,t=this.ta();if(t){const p=t.selectionStart;t.value=pre+b.text.slice(this.at);t.setSelectionRange(p>=this.at?p-cut:p,p>=this.at?p-cut:p)}b.text=pre+b.text.slice(this.at);this.at-=cut;if(this.last!=null)this.last=null}
 line(kind){const n=this.note,b=this.block;if(!n||!b)return;const i=n.blocks.indexOf(b);const m=i>0?b.text.match(/^(- \[[ xX]\] |[-*] |\d{1,4}\. |> (?!\[!))/):null;const pre=kind==='task'?'- [ ] ':kind==='item'?'- ':!m?'':/^- \[/.test(m[1])?'- [ ] ':/^\d/.test(m[1])?(parseInt(m[1])+1)+'. ':m[1];
  const own=i>0&&!b.text.replace(HANG,'').trim();if(own&&(kind||!m)){b.text=pre;this.at=pre.length;const t=this.ta();if(t){t.value=pre;t.setSelectionRange(pre.length,pre.length);autosize(t);setTypeClass(t)}}
  else if(b.text.slice(this.at).trim()&&!kind)return;// in the middle of a line: it goes on there
  else{const rest=b.text.slice(this.at);const live=!!this.ta();const nb={id:uid(),text:pre,indent:i>0?b.indent||0:0};if(rest.trim()){const k={id:uid(),text:rest.trim(),indent:nb.indent};n.blocks.splice(i+1,0,k)}b.text=b.text.slice(0,this.at).trimEnd();n.blocks.splice(i+1,0,nb);this.bid=nb.id;this.at=pre.length;histOf(this.nid).k=null;if(cur===this.nid){touch();if(live){editing=null;renderNote();editBlock(nb.id,'end')}else if(!editing)renderNote()}}
  this.len=0;this.last=null;this.ids.add(this.bid)}
 // forgets the last sentence
 back(){const b=this.block;if(!b)return;const t0=b.text.slice(0,this.at),pre=(t0.match(HANG)||[''])[0],body=t0.slice(pre.length).trimEnd();const cut=body.replace(/[^.!?…]*[.!?…]*$/,'').trimEnd();const v=pre+cut,t=this.ta();b.text=v+b.text.slice(this.at);this.at=v.length;this.len=0;this.last=null;if(t){t.value=b.text;t.setSelectionRange(v.length,v.length);autosize(t)}this.paint(b,t)}
 keep(){this.note&&(this.old=snapB(this.note.blocks).slice().map(copyB))}
 drop(){const n=this.note;if(!n||!this.old)return;const now=snapB(n.blocks).slice().map(copyB),old=this.old,put=v=>{editing=null;n.blocks=v.map(copyB);stamp(n);if(cur===n.id){touch();renderNote()}else save();renderSidebar()};put(old);toast(L('Dictado descartado','Dictation discarded'),{label:L('Recuperar','Restore'),fn:()=>put(now)})}
}
// a box: search, the AI, a table cell…
class BoxSpot{
 constructor(el){this.el=el;this.id=el.id;this.at=el.selectionStart??el.value.length;this.len=(el.selectionEnd??this.at)-this.at;this.words=0;this.ids=new Set();this.old=el.value}
 get box(){if(!this.el.isConnected&&this.id)this.el=document.getElementById(this.id)||this.el;return this.el}
 before(){return this.box.value.slice(0,this.at)}follow(){}keep(){}
 write(raw){const e=this.box;if(!e.isConnected)return false;if(e.type==='search'||/^(pq|fq|setq)$/.test(e.id))raw=raw.replace(/[.…]+$/,'');const v=e.value,pre=v.slice(0,this.at),post=v.slice(this.at+this.len),t=glue(pre,raw,post);e.value=pre+t+post;this.len=t.length;try{e.setSelectionRange(this.at+t.length,this.at+t.length)}catch(x){}e.dispatchEvent(new Event('input',{bubbles:true}));if(!post)e.scrollLeft=e.scrollWidth;return true}
 done(){this.at+=this.len;this.len=0}join(){const e=this.box,pre=e.value.slice(0,this.at).replace(/[.…]+\s*$/,'');e.value=pre+e.value.slice(this.at);this.at=pre.length}
 line(){}back(){const e=this.box;e.value=e.value.slice(this.at);this.at=0;this.len=0;e.dispatchEvent(new Event('input',{bubbles:true}))}
 drop(){const e=this.box;if(e.isConnected){e.value=this.old;e.dispatchEvent(new Event('input',{bubbles:true}))}}
}
// Home: each thing that is said becomes a task, an appointment or an idea of its own, on its day
class HomeSpot extends BoxSpot{
 constructor(f){super(f);this.got=[]}
 get box(){return this.el=document.getElementById('qaf')||this.el}
 add(){const e=this.box,raw=e.value.trim();if(!raw||!e.isConnected||!e.form)return;const r=addNow(e.form,raw,1);if(r)this.got.push(r);this.at=0;this.len=0;micBtns()}
 // a pause, or «new task»: what was said so far is kept and the next thing starts
 line(){this.add()}
 back(){const e=this.box;if(e.value.trim()){e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))}else this.undo();this.at=0;this.len=0}
 undo(){const r=this.got.pop();if(!r)return;r.undo();if(VW.open)renderView();document.getElementById('qaf')?.focus({preventScroll:true});micBtns()}
 drop(){while(this.got.length)this.undo();const e=this.box;e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))}
}
function pickSpot(){const a=document.activeElement;
 if(VW.open&&$('#mdl').hidden&&$('#pal').hidden){const f=document.getElementById('qaf');if(f&&(a===f||!a?.matches?.('#vw input'))){f.focus({preventScroll:true});return new HomeSpot(f)}}
 if(a&&a.matches('input:not([type]),input[type=text],input[type=search],textarea')&&!a.matches('#blocks textarea.ed')&&!a.readOnly&&a.offsetParent)return new BoxSpot(a);
 if(!$('#mdl').hidden||!$('#pal').hidden){closeModal?.()}
 if(VW.open||!S.notes[cur]||lkShut(S.notes[cur])){if(VW.open)closeView(true);openNote(mkNote(['','']).id)}
 if(mode!=='write')setMode('write');const n=S.notes[cur];const bodyOf=()=>{let b=n.blocks.at(-1);if(n.blocks.length<2||b.text.trim()){b={id:uid(),text:'',indent:0};n.blocks.push(b);if(!editing)renderNote()}return b};
 const t=a?.matches?.('#blocks textarea.ed')&&a._b?a:null;
 if(t&&!t._wrap&&(t._i>0||(!t.value.trim()&&n.blocks.slice(1).some(b=>b.text.trim()))))return new NoteSpot(n.id,t._b.id,t.selectionStart,t.selectionEnd);
 let i=-1,at=null;if(t)i=t._i;else if(BS){const ids=bselIds();i=Math.max(...ids.map(x=>n.blocks.findIndex(b=>b.id===x)))}else if(LASTED?.note===cur){i=n.blocks.findIndex(b=>b.id===LASTED.id);at=LASTED.pos}
 const b=n.blocks[i];
 if(b&&i>0&&at!=null&&!SOLID(b.text)){editBlock(b.id,Math.min(at,b.text.length));return new NoteSpot(n.id,b.id,Math.min(at,b.text.length))}
 let nb;if(b&&(i>0||n.blocks.length>1)&&!(i===0&&at!=null)){const nx=n.blocks[i+1];if(nx&&!nx.text.trim())nb=nx;else{nb={id:uid(),text:'',indent:i>0?b.indent||0:0};n.blocks.splice(i+1,0,nb)}}else nb=bodyOf();
 if(editing)commitEdit();renderNote();editBlock(nb.id,'end');return new NoteSpot(n.id,nb.id,nb.text.length)}

/* --- the microphone --- */
const micError=e=>e.name==='NotFoundError'||e.name==='OverconstrainedError'?LX('No encuentro ningún micrófono. Conecta uno y vuelve a intentarlo.','I can’t find a microphone. Connect one and try again.'):e.name==='NotReadableError'?LX('Otra app está usando el micrófono. Ciérrala y vuelve a intentarlo.','Another app is using the microphone. Close it and try again.'):LX('Kerno no tiene permiso para usar el micrófono. Actívalo en la configuración de privacidad de tu sistema.','Kerno is not allowed to use the microphone. Turn it on in your system’s privacy settings.');
DIC.mic=async give=>{const id=S.settings.dicMic,want={channelCount:1,noiseSuppression:true,autoGainControl:true,echoCancellation:false};let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:id?{...want,deviceId:{exact:id}}:want})}catch(e){if(!id||e.name!=='OverconstrainedError'&&e.name!=='NotFoundError')throw e;stream=await navigator.mediaDevices.getUserMedia({audio:want})}
 // the audio is also kept in memory: if the engine fails, nothing said is lost
 let rec=null,parts=[];try{const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm',''].find(m=>!m||MediaRecorder.isTypeSupported(m));rec=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:40000}:{});rec.ondataavailable=e=>e.data.size&&parts.push(e.data);rec.start(1000)}catch(e){}
 const ac=new AudioContext({sampleRate:16000});await ac.resume().catch(()=>{});const src=ac.createMediaStreamSource(stream);
 try{await ac.audioWorklet.addModule('mic.js');const w=new AudioWorkletNode(ac,'mic',{numberOfOutputs:0});w.port.onmessage=e=>give(e.data.pcm,e.data.level);src.connect(w)}
 catch(e){const p=ac.createScriptProcessor(2048,1,1);p.onaudioprocess=ev=>{const x=ev.inputBuffer.getChannelData(0),o=new Int16Array(x.length);let s=0;for(let i=0;i<x.length;i++){o[i]=Math.max(-1,Math.min(1,x[i]))*32767;s+=x[i]*x[i]}give(o.buffer,Math.sqrt(s/x.length))};src.connect(p);p.connect(ac.destination)}
 stream.getAudioTracks()[0]?.addEventListener('ended',()=>DIC.on&&stopDictation());
 return {stop:async()=>{const blob=rec?await new Promise(r=>{if(rec.state==='inactive')return r(null);rec.onstop=()=>r(new Blob(parts,{type:rec.mimeType||'audio/webm'}));rec.stop()}):null;stream.getTracks().forEach(t=>t.stop());ac.close().catch(()=>{});return blob}}};

/* --- the small panel at the bottom --- */
const dp=document.createElement('div');dp.id='dic';dp.hidden=true;dp.setAttribute('role','group');document.body.append(dp);
dp.addEventListener('mousedown',e=>{if(!e.target.closest('select'))e.preventDefault()});
function drawDic(d){dp.setAttribute('aria-label',L('Dictado','Dictation'));dp.innerHTML=`<canvas width="176" height="48" aria-hidden="true"></canvas><span class="dc-t" role="status"></span><time>0:00</time><label class="dc-l" title="${L('Idioma en el que hablas','Language you speak')}"><span></span><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg><select aria-label="${L('Idioma en el que hablas','Language you speak')}">${vlOptions(S.settings.dicLang)}</select></label><button class="dc-x" title="${L('Descartar lo dictado','Discard what you dictated')}" aria-label="${L('Descartar lo dictado','Discard what you dictated')}">${sv('<path d="M7 7l10 10M17 7 7 17"/>',16)}</button><button class="btn pri sm dc-ok">${L('Listo','Done')}</button>`;
 dp.hidden=false;document.body.classList.add('dic-on');dp.classList.remove('end');
 dp.querySelector('.dc-ok').onclick=()=>stopDictation();dp.querySelector('.dc-x').onclick=()=>cancelDictation();
 dp.querySelector('select').onchange=e=>{S.settings.dicLang=e.target.value;save();dicLang(d);restartDictation()};dicLang(d)}
const dicLang=d=>{const s=dp.querySelector('.dc-l span');if(!s)return;const f=S.settings.dicLang;s.textContent=f&&f!=='auto'?vlName(f):d.lang?vlName(d.lang):L('Idioma','Language')};
const dicSay=t=>{const s=dp.querySelector('.dc-t');if(s&&s.textContent!==t)s.textContent=t};
function dicWave(d){const cv=dp.querySelector('canvas');if(!cv||DIC.on!==d||d.ending)return;const cx=cv.getContext('2d'),W=cv.width,H=cv.height,st=getComputedStyle(dp),n=22,g=W/n;cx.clearRect(0,0,W,H);
 for(let i=0;i<n;i++){const v=d.lv[d.lv.length-n+i]||0,h=Math.max(4,Math.min(1,v)*H);cx.fillStyle=v>.12?st.getPropertyValue('--dc'):st.getPropertyValue('--dc0');cx.beginPath();cx.roundRect(i*g+g*.24,(H-h)/2,g*.52,h,g*.26);cx.fill()}requestAnimationFrame(()=>dicWave(d))}
const micBtns=()=>document.querySelectorAll('#micBtn,.kai-mic,.qa-m').forEach(b=>{b.classList.toggle('rec',!!DIC.on);b.setAttribute('aria-pressed',!!DIC.on)});

/* --- starting and ending --- */
async function startDictation(){if(DIC.busy)return;if(DIC.on)return stopDictation();if(!S||document.querySelector('#lock:not([hidden]),#onb:not([hidden]):not(.out)'))return;
 DIC.busy=true;try{const st=await voiceStatus();if(!st||!st.engine)return toast(L('Falta el motor de voz en esta instalación. Vuelve a instalar Kerno.','The voice engine is missing from this installation. Reinstall Kerno.'));
  if(!st.model)return voiceOffer();inv('voice_warm');
  const spot=pickSpot();spot.keep();const d={id:uid(),spot,lv:[],n:-1,t0:Date.now(),queue:[],sending:null,text:[],live:'',lang:null,heard:Date.now(),loud:0};
  try{d.mic=await DIC.mic((pcm,lv)=>feed(d,pcm,lv))}catch(e){return toast(micError(e))}
  DIC.on=d;const b=spot.before().slice(-400);
  try{await inv('dictate_start',{id:d.id,lang:S.settings.dicLang||'auto',usual:S.settings.dicLast||LANG,before:b,beforeLang:(b.trim().length>12&&detLang(b))||''})}catch(e){d.mic.stop();DIC.on=null;return toast(kerr(e))}
  d.open=true;drawDic(d);micBtns();dicSay(L('Te escucho','Listening'));dicWave(d);send(d);
  d.tick=setInterval(()=>{const s=(Date.now()-d.t0)/1000;const t=dp.querySelector('time');if(t)t.textContent=fmtDur(s);
   // a microphone that gives nothing, or somebody who left it on
   if(s>4&&!d.loud)dicSay(L('No oigo nada. Revisa el micrófono','I can’t hear anything. Check the microphone'));
   // in Home, what has been said goes to its day as soon as there is silence, without waiting for the next thing
   if(d.spot.add&&!d.ending&&Date.now()-d.heard>3000&&/[.!?]\s*$/.test(d.text[d.n]||'')&&d.spot.box.value.trim())d.spot.add();
   if(Date.now()-d.heard>90e3)stopDictation(true)},250);
  addEventListener('keydown',dicKeys,true)}finally{DIC.busy=false}}
function dicKeys(e){if(e.key==='Escape'&&DIC.on&&$('#menu').hidden&&$('#mdl').hidden){e.preventDefault();e.stopImmediatePropagation();stopDictation()}}
function feed(d,pcm,level){if(d.ending)return;d.lv.push(Math.pow(Math.min(1,level*7),.6));if(d.lv.length>60)d.lv.shift();if(level>.0006)d.loud=1;d.queue.push(pcm);send(d)}
// one at a time and in order; what piles up travels together
async function send(d){if(!d.open||d.sending||!d.queue.length)return d.sending;return d.sending=(async()=>{while(d.queue.length){const q=d.queue.splice(0),n=q.reduce((a,b)=>a+b.byteLength,0),all=new Uint8Array(n);let o=0;for(const b of q){all.set(new Uint8Array(b),o);o+=b.byteLength}
  try{const sp=await inv('dictate_push',all,{headers:{'x-id':d.id}});if(sp){d.heard=Date.now();if(DIC.on===d&&!d.ending)dicSay(L('Te escucho','Listening'))}}catch(e){break}}d.sending=null})()}
on('dictation',p=>{const d=DIC.on||DIC.last;if(!d||p.id!==d.id||d.gone)return;if(p.ready)return;if(p.error){d.error=p.error;if(!d.ending)failDictation(d,p.error);return}
 const T=d.spot,fresh=p.n!==d.n;if(p.lang&&p.lang!==d.lang){d.lang=p.lang;dicLang(d)}d.heard=Date.now();
 if(fresh){d.n=p.n;d.text[p.n]=null;d.lined=false;T.follow()}
 if(!p.text){if(p.final){if(T.len)T.write('');T.done()}return}
 if(p.line&&!d.lined&&(T.add||!(T instanceof BoxSpot))){T.line();d.lined=true}
 if(!p.final){T.write(p.text,fresh);return}
 // only the final text knows whether the sentence before was over
 if(p.join)T.join();
 const parts=orders(p.text);parts.forEach((x,i)=>{if(x.k==='back'){T.len&&T.write('');T.back()}else if(x.k)T.line(x.k==='line'?null:x.k);if(x.t||!i)T.write(x.t,fresh&&!i);T.done()});
 d.text[p.n]=p.text;T.words+=p.text.split(/\s+/).length});
async function stopDictation(idle){const d=DIC.on;if(!d||d.ending)return;d.ending=true;clearInterval(d.tick);removeEventListener('keydown',dicKeys,true);dp.classList.add('end');dicSay(L('Terminando…','Finishing…'));DIC.last=d;
 let blob=null,err=null;try{blob=await d.mic.stop()}catch(e){}
 try{await send(d);await d.sending;const all=await inv('dictate_stop',{id:d.id});await new Promise(r=>setTimeout(r,30));d.all=all}catch(e){err=d.error||String(e)}
 endDictation(d);if(err)return keepAudio(d,blob,err);d.spot.add?.();
 if(d.lang&&d.text.join('').length>30){S.settings.dicLast=d.lang}save();
 if(d.spot instanceof NoteSpot){renderSidebar();if(S.settings.dicAudio&&blob&&d.spot.words)await addAudio(d,blob);
  if(!d.spot.words){if(Date.now()-d.t0>3000)toast(d.loud?L('No he entendido nada. Habla un poco más cerca del micrófono.','I couldn’t make anything out. Speak a little closer to the microphone.'):L('El micrófono no recogía sonido. Elige otro en Ajustes › Dictado.','The microphone picked up no sound. Choose another one in Settings › Dictation.'))}
  else{await aiStatus();if(d.spot.words>=25&&aiModel())toast(L('Dictado listo','Dictation done'),{label:L('Pasar a limpio','Tidy up'),fn:()=>tidyDictation(d)});else if(idle)toast(L('Dictado terminado: no te oía desde hace un rato','Dictation ended: I hadn’t heard you for a while'))}}
 return d.all}
function endDictation(d){if(DIC.on===d)DIC.on=null;clearInterval(d.tick);dp.hidden=true;document.body.classList.remove('dic-on');micBtns()}
async function cancelDictation(){const d=DIC.on;if(!d)return;d.gone=true;d.ending=true;removeEventListener('keydown',dicKeys,true);inv('dictate_cancel',{id:d.id});endDictation(d);try{await d.mic.stop()}catch(e){}if(d.spot.words||d.spot.len)d.spot.drop()}
// another language: the engine starts again and the text stays
async function restartDictation(){const d=DIC.on;if(!d||d.ending)return;await inv('dictate_stop',{id:d.id}).catch(()=>{});d.spot.done();const id=uid();d.open=false;d.n=-1;d.text=[];d.id=id;const b=d.spot.before().slice(-400);await inv('dictate_start',{id,lang:S.settings.dicLang||'auto',usual:S.settings.dicLast||LANG,before:b,beforeLang:(b.trim().length>12&&detLang(b))||''}).catch(()=>{});d.open=true;send(d)}
async function failDictation(d,err){d.ending=true;let blob=null;try{blob=await d.mic.stop()}catch(e){}endDictation(d);removeEventListener('keydown',dicKeys,true);keepAudio(d,blob,err)}
async function addAudio(d,blob){const T=d.spot,n=T.note;if(!n||!blob||!blob.size)return null;const dur=(Date.now()-d.t0)/1000,id=uid();S.assets[id]={t:'aud',d:await readURL(blob),mime:blob.type,dur,size:blob.size};assetsDirty=true;
 const i=Math.max(0,n.blocks.findIndex(b=>b.id===T.bid));n.blocks.splice(i+1,0,{id:uid(),text:`![${L('Dictado','Dictation')} · ${fmtDur(dur)}](aud:${id})`,indent:0});stamp(n);if(cur===n.id){if(editing)commitEdit();touch();renderNote()}else save();return id}
async function keepAudio(d,blob,err){const id=d.spot instanceof NoteSpot&&await addAudio(d,blob);if(!id)return toast(kerr(err));toast(L('No he podido escribirlo. El audio está guardado en la nota.','I couldn’t write it down. The audio is saved in the note.'),{label:L('Reintentar','Try again'),fn:()=>{const b=document.querySelector(`.atr[data-tr="${id}"]`);if(b)transcribeAudio(id,b)}})}
// the AI removes the hesitations and gives it order
async function tidyDictation(d){const n=d.spot.note;if(!n)return;if(cur!==n.id)openNote(n.id);if(editing)commitEdit();return tidyBlocks([...d.spot.ids].filter(id=>n.blocks.findIndex(b=>b.id===id)>0))}
async function tidyBlocks(ids){const n=S.notes[cur],bs=n.blocks.filter(b=>ids.includes(b.id)&&b.text.trim());if(!bs.length)return;const raw=bs.map(b=>b.text).join('\n');
 dp.innerHTML=`<span class="kai-think sm" data-k="voice" aria-hidden="true">${FACE.svg(24)}</span><span class="dc-t" role="status">${L('Pasando a limpio…','Tidying up…')}</span><button class="btn sm">${L('Cancelar','Cancel')}</button>`;dp.hidden=false;dp.classList.add('end');FACE.wait(dp.querySelector('.kai-think'),1);document.body.classList.add('dic-on');let stop=false;const ctl={stop:false};dp.querySelector('button').onclick=()=>{stop=true;ctl.stop=true;if(DK.curReq)inv('ai_stop',{req:DK.curReq});dp.hidden=true;document.body.classList.remove('dic-on')};bs.forEach(b=>blockEl(b.id)?.classList.add('kai-on'));
 try{const r=await runAction(VOICE_ACT,{},raw,null,ctl);if(!stop&&r&&r.trim()&&cur===n.id)applyResult({type:'blocks',ids:bs.map(b=>b.id)},r,'replace')}catch(e){if(!stop)toast(kerr(e))}finally{dp.hidden=true;document.body.classList.remove('dic-on');document.querySelectorAll('.kai-on').forEach(x=>x.classList.remove('kai-on'))}}

/* --- a recording that is already in the note --- */
async function transcribeAudio(aid,btn){const a=S.assets[aid];if(!a||!a.d)return;const bid=btn.closest('.blk')?.dataset.id;if(!bid)return;const st=await voiceStatus();if(!st||!st.engine)return toast(L('Falta el motor de voz en esta instalación. Vuelve a instalar Kerno.','The voice engine is missing from this installation. Reinstall Kerno.'));if(!st.model)return voiceOffer(()=>{const b=document.querySelector(`.atr[data-tr="${aid}"]`);if(b)transcribeAudio(aid,b)});
 const set=t=>{const s=document.querySelector(`.atr[data-tr="${aid}"] span`);if(s)s.textContent=t};btn.disabled=true;btn.classList.add('busy');const nid=cur;DIC.files=DIC.files||{};DIC.files[aid]=p=>set(Math.min(99,Math.round(p.done/p.total*100))+' %');
 try{set(L('Escuchando…','Listening…'));const pcm=await toPCM(a.d);const f=S.settings.dicLang;const r=await inv('voice_file',new Uint8Array(pcm.buffer),{headers:{'x-id':aid,'x-lang':f||'auto','x-usual':S.settings.dicLast||LANG}});
  const lines=String(r.text||'').split('\n').flatMap(l=>orders(l)).filter(x=>x.t).map(x=>(x.k==='task'?'- [ ] ':x.k==='item'?'- ':'')+x.t);if(!lines.length)return toast(L('No he entendido nada en la grabación.','I could not make out anything in the recording.'));
  const n=S.notes[nid];if(!n)return;const i=n.blocks.findIndex(b=>b.id===bid);if(i<0)return;const nb=lines.map(text=>({id:uid(),text,indent:0}));if(cur===nid&&editing)commitEdit();n.blocks.splice(i+1,0,...nb);stamp(n);if(cur===nid){touch();renderNote();nb.forEach(b=>blockEl(b.id)?.classList.add('flash'))}else save();
  await aiStatus();if(aiModel()&&lines.join(' ').split(/\s+/).length>=25)toast(L('Audio transcrito','Audio transcribed'),{label:L('Pasar a limpio','Tidy up'),fn:()=>{if(cur!==nid)openNote(nid);tidyBlocks(nb.map(b=>b.id))}})}
 catch(e){toast(kerr(e))}finally{delete DIC.files[aid];const b=document.querySelector(`.atr[data-tr="${aid}"]`);if(b){b.disabled=false;b.classList.remove('busy')}set(L('Transcribir','Transcribe'))}}
on('voice-progress',p=>DIC.files?.[p.id]?.(p));
async function toPCM(url){const buf=await (await fetch(url)).arrayBuffer();const ac=new AudioContext();let au;try{au=await ac.decodeAudioData(buf)}finally{ac.close()}
 const oc=new OfflineAudioContext(1,Math.max(1,Math.ceil(au.duration*16000)),16000),src=oc.createBufferSource();src.buffer=au;src.connect(oc.destination);src.start();const f=(await oc.startRendering()).getChannelData(0),o=new Int16Array(f.length);for(let i=0;i<f.length;i++)o[i]=Math.max(-1,Math.min(1,f[i]))*32767;return o}

/* --- the first time --- */
async function voiceOffer(then){const st=DIC.st||await voiceStatus();if(!st)return;let pick=st.recommended;const mb=id=>fmtMB(st.models.find(m=>m.id===id).bytes);
 const d=modal(`<h2>${L('Habla y Kerno lo escribe','Speak and Kerno writes it')}</h2><p>${L('En 99 idiomas, sin internet y sin que tu voz salga del ordenador. Solo hay que instalarlo una vez.','In 99 languages, offline, and your voice never leaves this computer. You only install it once.')}</p><div class="dc-ch" role="radiogroup" aria-label="${L('Modelo de voz','Voice model')}">${st.models.map(m=>`<button role="radio" data-m="${m.id}" aria-checked="${m.id===pick}"><b>${VM[m.id]()} <small>${fmtMB(m.bytes)}</small>${m.recommended?`<span class="dk-tag">${L('Recomendado para tu ordenador','Recommended for your computer')}</span>`:''}</b><span>${VMD[m.id]()}</span></button>`).join('')}</div><div class="act"><button class="btn" data-close>${L('Ahora no','Not now')}</button><button class="btn pri" data-go autofocus></button></div>`);d.style.width='min(480px,100%)';
 const paint=()=>{d.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===pick));d.querySelector('[data-go]').textContent=L('Instalar','Install')+' · '+mb(pick)};paint();d.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{pick=b.dataset.m;paint()});
 d.querySelector('[data-go]').onclick=async()=>{closeModal();await installVoice(pick,then)}}
const fmtMB=b=>b>=1e9?fmtGB(b):Math.round(b/1e6)+' MB';
async function installVoice(id,then){try{await getModel(id);await voiceStatus();toast(L('Ya puedes dictar','You can dictate now'),{label:then?L('Transcribir','Transcribe'):L('Empezar','Start'),fn:then||(()=>startDictation())});return true}catch(e){if(String(e)!=='cancelled')toast(kerr(e));return false}finally{pill.hidden=true;DIC.redraw?.()}}
// the one chosen in the installer, if its download did not finish
(async()=>{let id;try{id=await inv('voice_pending')}catch(e){return}if(!id)return;await new Promise(r=>{const t=setInterval(()=>{if(S){clearInterval(t);r()}},100)});const st=await voiceStatus();if(!st)return;if(st.models.find(m=>m.id===id)?.installed||await installVoice(id))inv('voice_pending_clear')})();

/* --- buttons, command and settings --- */
Object.assign(I18N,{'Dictar':'Dictate','Habla y Kerno lo escribe':'Speak and Kerno writes it','Dictado':'Dictation','Habla y Kerno lo escribe, sin internet.':'Speak and Kerno writes it, offline.'});
EXT.say={ic:MIC,go:()=>startDictation(),on:()=>!!DIC.on?.spot?.add};
CMDS.push({id:'dictate',g:'IA',ai:'voice',label:'Dictar',d:'Habla y Kerno lo escribe',kw:'ia ai voz hablar dictar dictado microfono transcribir voice dictate speak speech',gl:'✦',hint:MOD+'D',run:c=>{if(c?.b)done(c.b,c.s);setTimeout(()=>startDictation(),30)}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.key==='d'||e.key==='D')){e.preventDefault();if(!e.repeat)startDictation()}},true);
EXT.tab.dictado=({row,tog})=>{const st=DIC.st;if(!st){voiceStatus().then(()=>DIC.redraw?.());return `<p class="small"><span class="dk-spin"></span></p>`}
 const act=st.model,cards=st.models.map(m=>{const dl=DK.dl?.id===m.id||DK.ai?.downloading===m.id,pc=dl&&DK.dl?.total?DK.dl.done/DK.dl.total*100:0;return `<div class="dk-card${m.recommended?' rec':''}"><h4>${VM[m.id]()}${m.recommended?`<span class="dk-tag">${tr('Recomendado para tu ordenador')}</span>`:''}${act===m.id?`<span class="dk-tag" style="color:var(--pos);background:color-mix(in srgb,var(--pos) 12%,transparent)">${tr('En uso')}</span>`:''}</h4><div class="small">${VMD[m.id]()}</div><div class="meta">${fmtMB(m.bytes)} · ${esc(m.name)} · ${L('Licencia MIT','MIT licence')}</div>
  ${dl?`<div class="dk-bar" data-dl="${m.id}"><i style="width:${pc.toFixed(1)}%"></i></div><div class="dk-row"><span class="meta dlt">${DK.dl?.total?dlTxt(DK.dl):tr('Preparando…')}</span><button class="btn sm" data-act="aicancel">${tr('Cancelar')}</button></div>`:m.installed?`<div class="dk-row"><button class="btn sm" data-act="vdel" data-id="${m.id}">${tr('Eliminar')}</button></div>`:`<div class="dk-row"><button class="btn sm${m.recommended&&!act?' pri':''}" data-act="vget" data-id="${m.id}" ${DK.dl?'disabled':''}>${tr('Descargar')} · ${fmtMB(m.bytes)}</button></div>`}</div>`}).join('');
 return `${st.engine?'':`<p class="small" style="color:var(--dng)">${L('Falta el motor de voz en esta instalación. Vuelve a instalar Kerno.','The voice engine is missing from this installation. Reinstall Kerno.')}</p>`}${row(L('Idioma','Language'),`<select class="inp sm" data-dic="lang">${vlOptions(S.settings.dicLang)}</select>`,L('Detecta solo el idioma en el que hablas.','It detects the language you speak by itself.'))}${row(L('Micrófono','Microphone'),`<select class="inp sm" data-dic="mic"><option value="">${L('El del sistema','System default')}</option></select>`)}${tog('dicAudio',L('Guardar también el audio','Keep the audio too'),L('Añade la grabación debajo del texto. Útil en clases y reuniones.','Adds the recording below the text. Useful for classes and meetings.'))}
 <h3>${L('Modelo de voz','Voice model')}</h3><div>${cards}</div><h3>${L('Mientras dictas puedes decir','While dictating you can say')}</h3>${[[L('«Punto y aparte»','“New line”'),L('Empieza otra línea. Una pausa larga también lo hace.','Starts another line. So does a long pause.')],[L('«Nueva tarea»','“New task”'),L('Escribe lo que sigue con su casilla.','Writes what follows with a checkbox.')],[L('«Nuevo punto»','“New bullet”'),L('Escribe lo que sigue como un punto de una lista.','Writes what follows as a list item.')],[L('«Borra eso»','“Scratch that”'),L('Quita la última frase.','Removes the last sentence.')]].map(([a,b])=>row(a,'',b)).join('')}${row(L('En Inicio','In Home'),'',L('Di varias cosas seguidas y cada una va sola a su día.','Say several things in a row and each one goes to its day by itself.'))}${row(L('Empezar y terminar','Start and stop'),`<kbd>${MOD}D</kbd>`)}`};
SET_GROUPS[1][1].splice(1,0,['dictado','Dictado']);SET_DESC.dictado='Habla y Kerno lo escribe, sin internet.';SET_ICON.dictado=MIC;
EXT.act.vget=async(a,redraw)=>{const id=a.dataset.id;DK.dl={id,done:0,total:0};redraw();await installVoice(id)};
EXT.act.vdel=async a=>{const m=DIC.st.models.find(x=>x.id===a.dataset.id);const ok=await ask(L('Eliminar el modelo ','Delete the model ')+VM[m.id](),L('Libera ','It frees ')+fmtMB(m.bytes)+L('. Puedes volver a descargarlo cuando quieras.','. You can download it again later.'),tr('Eliminar'));if(ok){await inv('ai_delete',{id:m.id}).catch(e=>toast(kerr(e)));await voiceStatus()}setTimeout(()=>settingsDialog('dictado'),180)};
{const was=EXT.after;EXT.after=(t,el,redraw)=>{was?.(t,el,redraw);DIC.redraw=()=>{if(t==='dictado'&&el.isConnected&&el.querySelector('[data-dic],.dk-spin'))redraw()};if(t!=='dictado')return;
 el.querySelectorAll('[data-dic]').forEach(s=>s.addEventListener('change',e=>{e.stopPropagation();S.settings[s.dataset.dic==='mic'?'dicMic':'dicLang']=s.value;save()}));
 const ms=el.querySelector('[data-dic=mic]');if(ms)navigator.mediaDevices?.enumerateDevices?.().then(l=>{for(const x of l)if(x.kind==='audioinput'&&x.deviceId&&x.label&&!/^(default|communications)$/.test(x.deviceId))ms.append(new Option(x.label,x.deviceId,false,x.deviceId===S.settings.dicMic))}).catch(()=>{})}}
EXT.dictate=()=>startDictation();
function addMic(){const a=document.getElementById('aiBtn');if(!a||document.getElementById('micBtn'))return;const b=document.createElement('button');b.id='micBtn';b.className=a.className;b.title=`${L('Dictar','Dictate')} (${MOD}D)`;b.setAttribute('aria-label',L('Dictar','Dictate'));b.innerHTML=sv(MIC,19);b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>startDictation());a.after(b);b.style.cssText=a.style.cssText;DK.kick?.();oSync()}
const micT=setInterval(()=>{if(document.getElementById('aiBtn')){addMic();clearInterval(micT)}},200);

css.textContent+=`
#dic{--dc:var(--acc);--dc0:var(--line2);position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:var(--z-top);display:flex;align-items:center;gap:12px;padding:8px 8px 8px 16px;background:var(--bg3);border-radius:var(--rf);box-shadow:0 0 0 1px var(--line2),var(--shadow);font:500 13px var(--sans);color:var(--ink);white-space:nowrap;max-width:calc(100vw - 24px);animation:dcIn var(--t2) var(--e)}#dic[hidden]{display:none}
@keyframes dcIn{from{opacity:0;transform:translate(-50%,10px)}}
#dic canvas{width:88px;height:24px;flex:none}#dic time{color:var(--ink3);font-variant-numeric:tabular-nums}#dic .dc-t{overflow:hidden;text-overflow:ellipsis}
.dc-l{position:relative;display:flex;align-items:center;gap:4px;color:var(--ink2);padding:6px 8px;border-radius:var(--rf);cursor:pointer}.dc-l:hover{background:var(--hov)}.dc-l select{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;font:13px var(--sans)}.dc-l:focus-within{box-shadow:0 0 0 2px var(--acc)}
.dc-x{display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:50%;background:none;color:var(--ink2);cursor:pointer;margin-left:-6px}.dc-x:hover{background:var(--hov);color:var(--ink)}#dic .btn{border-radius:var(--rf);padding-inline:16px}
#dic.end{padding-left:18px}#dic.end canvas,#dic.end time,#dic.end .dc-l,#dic.end .dc-x,#dic.end .dc-ok{display:none}#dic.end:has(.dc-ok){padding:12px 20px}#dic .kai-think{margin:0 4px 0 6px}#dic .kai-think canvas{display:block;width:60px;height:42px}
body.dic-on #toast{bottom:88px}
@media (min-width:701px){body:is(.o-mic,#_) :is(#srchBtn,#addBtn){translate:-38px 0}}
select.inp.inp{appearance:none;-webkit-appearance:none;padding-right:34px;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:16px;max-width:260px;text-overflow:ellipsis}
#micBtn.rec,.kai-mic.rec{color:var(--acc-t);background:color-mix(in srgb,var(--acc) 14%,transparent)}
.dc-ch{display:grid;gap:8px;margin:14px 0 4px}.dc-ch button{display:grid;gap:4px;text-align:left;padding:12px 14px;border:1px solid var(--line2);border-radius:var(--r2);background:none;color:var(--ink2);font:13px/1.5 var(--sans);cursor:pointer}.dc-ch b{display:flex;align-items:center;gap:8px;color:var(--ink-h);font:600 14px var(--sans)}.dc-ch b small{font:400 13px var(--sans);color:var(--ink3)}.dc-ch .dk-tag{margin-left:auto}.dc-ch [aria-checked=true]{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc);background:color-mix(in srgb,var(--acc) 6%,transparent)}
@media(max-width:560px){#dic canvas{width:60px}#dic .dc-t{display:none}#dic.end .dc-t{display:block}}
@media(prefers-reduced-motion:reduce){#dic{animation:none}}
`;
