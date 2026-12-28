/* ---------- foco dentro de las ventanas ---------- */
let prevFocus=null;
$('#mdl').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...$('#mdl').querySelectorAll('button,input:not([type=hidden]):not([hidden]),textarea,select,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}});

/* ---------- bienvenida ---------- */
let OBS=1;function onboarding(){if(!S)return;OBS=1;const o=$('#onb');o.hidden=false;o.classList.remove('out');document.body.classList.add('onb-open');drawOb();EXT.first?.load().then(obNext,()=>{})}
// el último paso, solo en la app: si faltan KernoAI o el dictado, se pregunta
const obAsk=()=>!!EXT.first?.left(),obNext=()=>{const b=OBS===2&&$('#onb [data-ob=next]');if(b)b.textContent=obAsk()?LX('Seguir','Continue'):LX('Entrar en Kerno','Enter Kerno')};
function drawOb(){const L=S.settings.lang,sg=(k,o)=>`<div class="sg" data-ob="${k}">${o.map(([v,l,on])=>`<button data-v="${v}" aria-pressed="${on}">${l}</button>`).join('')}</div>`;
 if(OBS===3){$('#onb').innerHTML=EXT.first.html();EXT.first.paint();$('#onb').scrollTop=0;return setTimeout(()=>$('#onb .obx input')?.focus({focusVisible:false,preventScroll:true}),30)}
 if(OBS===2){$('#onb').innerHTML=`<div class="obc ob2" role="dialog" aria-modal="true" aria-label="${LX('Tu Kerno','Your Kerno')}"><div class="obs"><h2>${LX('¿Cómo lo quieres?','How would you like it?')}</h2><p>${LX('Es solo por dónde empezar. En Ajustes eliges pieza a pieza lo que quieres ver.','It is only where to start. In Settings you choose, piece by piece, what you want to see.')}</p>${modeCards(modeOf())}</div>
 <div class="obf"><button class="btn pri" data-ob="next">${obAsk()?LX('Seguir','Continue'):LX('Entrar en Kerno','Enter Kerno')}</button><button class="oblnk" data-ob="back">${tr('Volver')}</button></div></div>`;return setTimeout(()=>$('#onb .md.on')?.focus({focusVisible:false,preventScroll:true}),30)}
 $('#onb').innerHTML=`<div class="obc" role="dialog" aria-modal="true" aria-label="Bienvenido a Kerno"><div class="obs"><svg class="oblogo" width="64" height="64"><use href="#logoc"/></svg><h2>Bienvenido a Kerno</h2><p>Tus notas, rápidas y solo tuyas: se quedan en este dispositivo, sin cuentas ni internet.</p>
 <div class="obopt"><div><span>Idioma</span>${sg('lang',[['es','Español',L==='es'],['en','English',L==='en']])}</div><div><span>Tema</span>${sg('theme',[['system','Sistema'],['light','Claro'],['dark','Oscuro']].map(([v,l])=>[v,l,S.settings.theme===v]))}</div></div></div>
 <div class="obf"><button class="btn pri" data-ob="next">Empezar</button><button class="oblnk" data-ob="skip">Ir a una nota vacía</button></div></div>`;
 setTimeout(()=>$('#onb [data-ob=next]')?.focus({focusVisible:false}),30)}
function endOb(skipped){S.settings.onboarded=true;document.body.classList.remove('onb-open');if(!simOn()&&!S.settings.steps&&!Object.values(S.notes).some(n=>!isEmpty(n)))makeGuide(); /* en Simple se empieza con la hoja, sin nada más */save();renderSidebar();const o=$('#onb'),st=S.settings.steps;o.classList.add('out');setTimeout(()=>{o.hidden=true;o.innerHTML=''},320);
 // se puede escribir ya, mientras la bienvenida se va: la primera letra no se pierde
 syncInert();if(!skipped&&simOn()){newNoteOpen('');PH.root='sheet';PH.stack=[]}else if(!skipped&&sbOn())openView();else if(!skipped&&st&&S.notes[st.id]&&!st.seen){st.seen=1;openNote(st.id)}else{const n=S.notes[cur];if(VW.open)closeView(true);if(n&&mode==='write')editBlock(n.blocks[0].id,'end')}}
$('#onb').addEventListener('click',e=>{ const m=e.target.closest('[data-mode]');if(m){modeSet(m.dataset.mode);$('#onb').querySelectorAll('[data-mode]').forEach(x=>{const on=x===m;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)});obNext();return}
 if(OBS===3){const r=EXT.first.click(e);if(r!=null){if(r)endOb(false);return}}
 const b=e.target.closest('[data-ob],.sg button');if(!b)return;const g=b.closest('.sg');
 if(g){const v=b.dataset.v;if(g.dataset.ob==='lang'){setSetting('lang',v);drawOb()}else{g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));themeTo(v,b)}return}
 const a=b.dataset.ob;if(a==='skip')endOb(true);else if(a==='back'){OBS--;drawOb()}else if(a==='next'){if(OBS===1){OBS=2;drawOb()}else if(OBS===2){const go=()=>{if(OBS!==2)return;if(obAsk()){OBS=3;drawOb()}else endOb(false)};
  // se vuelve a mirar: ahora ya se sabe si hay tarjeta gráfica
  if(EXT.first)Promise.race([EXT.first.load(),new Promise(r=>setTimeout(r,1200))]).then(go,go);else go()}}});
$('#onb').addEventListener('keydown',e=>{if(!$('#mdl').hidden)return;if(e.key==='Tab'){const f=[...$('#onb').querySelectorAll('button,input,textarea,[tabindex="0"]')].filter(x=>x.offsetParent&&!x.disabled);if(f.length){const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}else if(i<0){e.preventDefault();f[0].focus()}}return}if(e.key==='Escape'){e.preventDefault();endOb(true)}else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'&&OBS<3){e.preventDefault();$('#onb [data-ob=next]')?.click()}});

/* ---------- la guía: una nota corta en la que se prueba todo; sus pasos se marcan solos ---------- */
// lo que trae la guía no son tareas ni fechas de la persona; lo que ella escriba dentro, sí
// lo que trae la guía no es una tarea ni una cita, esté en el idioma que esté
let GTX=null;const ofGuide=(n,b)=>n.id===S.settings.steps?.id&&(!!b.step||(GTX||=new Set(['es','en'].flatMap(l=>{const now=LANG;LANG=l;try{return guideBlocks().map(x=>x.text||x)}finally{LANG=now}}))).has(b.text));
function guideBlocks(){const L=(es,en)=>LANG==='en'?en:es,K=x=>'`'+x+'`',st=(k,es,en)=>({text:'- [ ] '+L(es,en),step:k}),T=(es,en)=>({text:L(es,en),toggle:true,collapsed:true}),q=(es,en)=>({text:L(es,en),indent:1}),touch=matchMedia('(pointer:coarse)').matches;
 return [L('Guía rápida','Quick guide'),
  L('Cinco cosas para sentirte en casa. Hazlas aquí mismo: se marcan solas.','Five things to feel at home. Do them right here: they tick themselves.'),
  touch?st('slash','Toca la línea vacía de abajo, pulsa + sobre el teclado y elige lo que quieras','Tap the empty line below, press + above the keyboard and pick anything'):st('slash',`Escribe ${K('/')} en la línea vacía de abajo y elige lo que quieras`,`Type ${K('/')} on the empty line below and pick anything`),
  {text:'',ph:touch?L('Toca aquí','Tap here'):L('Escribe / aquí','Type / here')},
  touch?st('fmt','Toca esta frase, pulsa Aa y pon una palabra en negrita','Tap this sentence, press Aa and make a word bold'):st('fmt','Selecciona esta frase con el ratón y ponla en negrita','Select this sentence with the mouse and make it bold'),
  touch?st('search',EXT.chat?'Busca en todas tus notas con la lupa de Inicio':'Busca en todas tus notas con la lupa de abajo',EXT.chat?'Search all your notes with the magnifier on Home':'Search all your notes with the magnifier at the bottom'):st('search',`Busca en todas tus notas con ${K(MOD+'K')}`,`Search all your notes with ${K(MOD+'K')}`),
  touch?st('sidebar','Vuelve atrás y entra en Notas: ahí están tus carpetas','Go back and open Notes: your folders are there'):st('sidebar',`Abre la barra lateral con el botón de arriba a la izquierda o con ${K(MOD+'.')}`,`Open the sidebar with the button at the top left or with ${K(MOD+'.')}`),
  touch?st('home','Mira Inicio: ahí sale todo lo que tenga fecha','Look at Home: everything with a date shows up there'):st('home','Abre Inicio en la barra lateral: ahí sale todo lo que tenga fecha','Open Home in the sidebar: everything with a date shows up there'),
  L('## Cuando quieras más','## When you want more'),
  T('Estudiar','Studying'),
  q(`Escribe ${K('pregunta :: respuesta')} en cualquier nota y tendrás una tarjeta. Kerno te la enseña en Repaso justo antes de que la olvides.`,`Type ${K('question :: answer')} in any note and you have a card. Kerno shows it to you in Review just before you would forget it.`),
  T('Organizarte','Getting organised'),
  q(`Escribe una fecha en una línea, como ${K('Llamar a Ana mañana')}, y saldrá en Inicio ese día. Con ${K('[[')} enlazas otra nota y con ${K('#')} pones una etiqueta.`,`Write a date in a line, like ${K('Call Ana tomorrow')}, and it shows up in Home that day. ${K('[[')} links another note and ${K('#')} adds a tag.`),
  T('No empezar de cero','Not starting from scratch'),
  q('En Plantillas tienes 32 notas que calculan y avisan solas: finanzas, proyectos, cursos, viajes…','Templates has 32 notes that calculate and remind on their own: finances, projects, courses, trips…'),
  T('Tus datos','Your data'),
  q('Todo se queda en este dispositivo. En Ajustes puedes poner una contraseña, hacer copias o exportarlo todo.','Everything stays on this device. In Settings you can add a password, make backups or export it all.')]}
function makeGuide(){const n=mkNote(guideBlocks(),{pinned:true});n.seed=1;n.updated=n.created;S.settings.steps={id:n.id,done:{}};return n.id}
function markStep(k){const st=S&&S.settings.steps;if(!st||st.done[k]||st.fin)return;const n=S.notes[st.id];if(!n){S.settings.steps=null;return}const b=n.blocks.find(x=>x.step===k);if(!b)return;st.done[k]=1;if(editing===b.id)return setTimeout(()=>{delete st.done[k];markStep(k)},900);b.text=b.text.replace(/^(- )?\[ \]\s?/,'- [x] ');stamp(n);save();if(cur===st.id&&!editing&&!TS)renderNote();
 if(!n.blocks.some(x=>x.step&&!/^(- )?\[[xX]\]/.test(x.text)))finishSteps()}
function finishSteps(){const st=S.settings.steps;if(!st||st.fin)return;st.fin=1;save();const id=st.id;setTimeout(()=>{if(S?.notes[id])toast('Ya conoces lo básico de Kerno',{label:'Mover la guía a la papelera',fn:()=>trashNote(id)})},600)}
function checkSteps(text){if(S.settings.steps&&/\*\*[^*]+\*\*/.test(text||''))markStep('fmt')}

/* ---------- consejos que aparecen una sola vez ---------- */
function tipOnce(key,el,text,side='top'){if(!el||!S.settings.onboarded||document.body.classList.contains('onb-open'))return;S.settings.tips=S.settings.tips||{};if(S.settings.tips[key])return;S.settings.tips[key]=1;save();
 $('#tipB')?.remove();const t=document.createElement('div');t.id='tipB';t.dataset.k=key;t.className='tipb '+side;t.addEventListener('mousedown',e=>e.preventDefault());t.setAttribute('role','status');t.innerHTML=`<span>${esc(tr(text))}</span><button aria-label="${tr('Entendido')}">${tr('Entendido')}</button>`;document.body.append(t);
 const r=el.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;let x,y;
 if(side==='right'){x=r.right+12;y=r.top+r.height/2-h/2}else if(side==='bottom'){x=r.left+r.width/2-w/2;y=r.bottom+12}else{x=r.left+r.width/2-w/2;y=r.top-h-12}
 x=Math.max(10,Math.min(innerWidth-w-10,x));y=Math.max(10,Math.min(innerHeight-h-10,y));t.style.left=x+'px';t.style.top=y+'px';
 if(side!=='right')t.style.setProperty('--ax',Math.max(14,Math.min(w-14,r.left+r.width/2-x))+'px');else t.style.setProperty('--ay',Math.max(12,Math.min(h-12,r.top+r.height/2-y))+'px');
 const close=()=>{t.classList.add('out');setTimeout(()=>t.remove(),200);removeEventListener('keydown',kd,true)};const kd=e=>{if(!t.isConnected){removeEventListener('keydown',kd,true);return}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};
 t.querySelector('button').addEventListener('click',close);addEventListener('keydown',kd,true);setTimeout(()=>t.isConnected&&close(),9000)}

/* ---------- almacenamiento persistente y recordatorio de copia ---------- */
async function checkPersist(){try{if(!navigator.storage?.persist)return;let p=await navigator.storage.persisted();if(!p)p=await navigator.storage.persist();PERSIST=!!p}catch(e){}}
let PERSIST=null;
function backupNag(){const now=Date.now(),D=864e5;if(!S.settings.onboarded)return;const real=Object.values(S.notes).filter(n=>!isEmpty(n)).length;if(real<4)return;
 if(DESK)return;const lim=(PERSIST?21:10)*D;const since=S.settings.lastBackup||S.settings.since||now;if(now-since<lim||now-(S.settings.bkNag||0)<4*D)return;S.settings.bkNag=now;save();
 toast(S.settings.lastBackup?'Hace tiempo que no haces una copia de seguridad':'Aún no has hecho ninguna copia de seguridad',{label:'Hacer copia',fn:backupDialog})}
