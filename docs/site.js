/* La web de Kerno. Sin librerías, sin cookies y sin medir nada.
   world.js dibuja las notas en 3D; aquí están los textos, el recorrido y la intro. */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],D=document.documentElement;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,at=(p,a,b)=>cl((p-a)/(b-a)),io=t=>t<.5?4*t*t*t:1-((-2*t+2)**3)/2,out=t=>1-(1-t)**3;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- los textos ---------- */
const T={
en:{skip:'Skip to the content',n1:'Sorting',n3:'Devices',n4:'Review',n5:'Privacy',dl:'Download',lang:['ES','Cambiar a español'],
 h1a:'You write.',h1b:'Kerno sorts it out.',sub:'Notes that put every task, date and idea where it belongs. On your computer and your phone, with no account and no internet.',get:'Download Kerno',getO:{win:'Download for Windows',android:'Download for Android',linux:'Download for Linux'},demo:'Try it in the browser',
 tryL:'Write something with a day in it',add:'Add',say:['Dentist on @3 at 17:00','Dinner with Marta tomorrow at 21:00','Pay the rent on @5','Train to Lisbon on @4 at 8:15'],noday:'Add a day, such as “friday” or “tomorrow”, and it lands on its own.',done:(t,d)=>`“${t}” is on ${d}.`,today:'Today',
 sH:'One note. Everything in its place.',noteT:'Trip to Lisbon',
 lines:[['Train to Sintra on ','saturday at 9:40',''],['[] ','Book the hotel',' before the prices go up'],['Tickets for the museum, ','38 €',''],['','Capital of Portugal :: Lisbon',''],['What if we ','rent bikes',' along the river?']],
 tiles:[['Calendar','Saturday, 9:40','Train to Sintra'],['Tasks','Book the hotel','No date yet'],['Expenses','38 €','Museum tickets'],['Review','Capital of Portugal','Tomorrow, one card'],['Ideas','Rent bikes','From Trip to Lisbon']],
 capS:['You write it once, as it comes to you.','A day and a time go to the calendar.','What you have to do, to your tasks.','An amount becomes an expense.','A question and its answer, a card to review.','And a thought is not lost: it waits in Ideas.'],
 aH:'KernoAI works for you, on your own device.',a1:'Speak and it writes',a2:'Ask your notes',a3:'Say it in another language',
 said:'Tomorrow I’ll call Marta to close the budget. The new website, ready before the end of January.',askT:'How much have I spent on materials?',askN:'€1,882.50',askR:[['3 Nov','Tiles','€640.00'],['16 Nov','Paint','€92.50'],['24 Nov','Worktop','€1,150.00']],askF:'Added up from 3 rows of “Kitchen renovation”',
 tr:[['The meeting moves to Friday.','English'],['La reunión pasa al viernes.','Spanish'],['La réunion passe à vendredi.','French'],['A reunião passa para sexta-feira.','Portuguese'],['Das Treffen wird auf Freitag verschoben.','German']],
 offT:'Airplane mode on',offD:'KernoAI keeps working: nothing is sent anywhere.',siz:'You choose whether to install it: dictation from 190 MB, the assistant from 1.1 GB.',
 dH:'The same notes on your phone and your computer. No cloud in between.',dn:'Weekly shop',di:['Bread','Coffee beans','Tomatoes','Something for Marta’s birthday'],qr1:'Settings, Devices, Show my code',qr2:'Point at the code',
 capD:['Your computer shows a code. Your phone reads it. That is all the setup there is.','What you write here is there a moment later.','And the other way round: tick it in the shop, and it is ticked at home.','It travels over your own wifi, encrypted from end to end.'],
 rH:'It asks you just before you forget.',rP:'Write a question and its answer in any note. Kerno works out when to bring it back, with the same algorithm as Anki.',goal:'How much you want to remember',goalT:(n,d)=>`${n} reviews in the first year. After the fourth, the next one is ${d} days away.`,today2:'Today',mon:['3 months','6 months','9 months','1 year'],no:'Without reviewing',yes:'With Kerno',fq:['What do mitochondria produce?','ATP, the energy of the cell'],fs:['Question','Answer'],cvL:'Memory over a year: without reviewing it falls below half, with Kerno it stays above your goal',
 zH:'No accounts, no servers, no trackers, no ads, no cost',zeros:['accounts','servers','trackers','ads','euros'],cry:'Today I finally understood how synapses work. Ask Marta about the exam on Friday. And tell her about Lisbon.',zD:'If you set a password, your notes are locked with AES-256. Without it, this is all anyone would find.',
 mH:'Small on the outside.\nEverything you need inside.',shots:[['home','Your day, already sorted','Today’s tasks, what is late and what is coming, taken from all your notes.',''],['charts','Tables that add up, charts you touch','Drag a column and the number changes. No formulas in sight.',''],['phone','Folders you recognise','With their colour and their icon, on the phone too.','fo'],['templates','32 notes already prepared','Expenses, trips, habits, classes, projects. They calculate, remind and repeat by themselves.',''],['note','A project fits in one note','Text, tasks with owner and status, and the chart next to them.',''],['dark','Day or night','It follows your system, or whatever you tell it.','dk']],
 list:'It also searches inside your photos, saves as PDF, reminds you of each task, undoes anything, keeps every version of a note, understands Markdown, locks with your fingerprint, works from the keyboard and speaks English and Spanish.',
 gH:'Take Kerno home. It’s free.',os:[['win','Windows','Windows 10 and 11. One installer.','Download'],['android','Android','Android 9 or newer. An .apk you open on your phone.','Download'],['linux','Linux','AppImage for any, .deb for Ubuntu and Debian, .rpm for Fedora.','Download'],['web','Browser','Nothing to install. Without KernoAI or sync.','Open']],bring:'Coming from another app? Kerno brings your notes from Notion, Google Keep, Evernote, Obsidian, Joplin and Word, with their photos, dates and folders.',
 eH:'Start writing',fT:'Start writing.\nKerno does the rest.',f1:'Source code',f2:'Versions',f3:'Contribute',f4:'Privacy',f5:'Security',f6:'GPL-3.0 licence',f7:'This page has no cookies and measures nothing.',close:'Close'},
es:{skip:'Saltar al contenido',n1:'Se ordena solo',n3:'Dispositivos',n4:'Repaso',n5:'Privacidad',dl:'Descargar',lang:['EN','Switch to English'],
 h1a:'Tú escribe.',h1b:'Kerno lo ordena.',sub:'Notas que ponen cada tarea, cada fecha y cada idea en su sitio. En tu ordenador y en tu móvil, sin cuenta y sin internet.',get:'Descargar Kerno',getO:{win:'Descargar para Windows',android:'Descargar para Android',linux:'Descargar para Linux'},demo:'Probar en el navegador',
 tryL:'Escribe algo que tenga un día',add:'Añadir',say:['Dentista el @3 a las 17:00','Cena con Marta mañana a las 21:00','Pagar el alquiler el @5','Tren a Lisboa el @4 a las 8:15'],noday:'Ponle un día, como «el viernes» o «mañana», y cae solo en su sitio.',done:(t,d)=>`«${t}» ya está en el ${d}.`,today:'Hoy',
 sH:'Una nota. Cada cosa en su sitio.',noteT:'Viaje a Lisboa',
 lines:[['Tren a Sintra el ','sábado a las 9:40',''],['[] ','Reservar el hotel',' antes de que suba'],['Entradas del museo, ','38 €',''],['','Capital de Portugal :: Lisboa',''],['¿Y si ','alquilamos bicis',' por el río?']],
 tiles:[['Calendario','Sábado, 9:40','Tren a Sintra'],['Tareas','Reservar el hotel','Todavía sin fecha'],['Gastos','38 €','Entradas del museo'],['Repaso','Capital de Portugal','Mañana, una tarjeta'],['Ideas','Alquilar bicis','De Viaje a Lisboa']],
 capS:['Lo escribes una vez, según se te ocurre.','Un día y una hora van al calendario.','Lo que tienes que hacer, a tus tareas.','Una cantidad se convierte en un gasto.','Una pregunta con su respuesta, en una tarjeta.','Y una ocurrencia no se pierde: espera en Ideas.'],
 aH:'KernoAI trabaja para ti, dentro de tu dispositivo.',a1:'Habla y lo escribe',a2:'Pregunta a tus notas',a3:'Dilo en otro idioma',
 said:'Mañana llamo a Marta para cerrar el presupuesto. La web nueva, lista antes de que acabe enero.',askT:'¿Cuánto llevo gastado en materiales?',askN:'1.882,50 €',askR:[['3 nov','Azulejos','640,00 €'],['16 nov','Pintura','92,50 €'],['24 nov','Encimera','1.150,00 €']],askF:'Suma de 3 filas de «Reforma de la cocina»',
 tr:[['La reunión pasa al viernes.','Español'],['The meeting moves to Friday.','Inglés'],['La réunion passe à vendredi.','Francés'],['A reunião passa para sexta-feira.','Portugués'],['Das Treffen wird auf Freitag verschoben.','Alemán']],
 offT:'Modo avión activado',offD:'KernoAI sigue funcionando: no se envía nada a ningún sitio.',siz:'Tú decides si lo instalas: el dictado desde 190 MB, el asistente desde 1,1 GB.',
 dH:'Las mismas notas en el móvil y en el ordenador. Sin nube de por medio.',dn:'Compra de la semana',di:['Pan','Café en grano','Tomates','Algo para el cumpleaños de Marta'],qr1:'Ajustes, Dispositivos, Mostrar mi código',qr2:'Apunta al código',
 capD:['El ordenador enseña un código y el móvil lo lee. No hay que configurar nada más.','Lo que escribes aquí está allí un momento después.','Y al revés: lo tachas en la tienda y en casa ya está tachado.','Viaja por tu propia wifi, cifrado de extremo a extremo.'],
 rH:'Te pregunta justo antes de que lo olvides.',rP:'Escribe una pregunta y su respuesta en cualquier nota. Kerno calcula cuándo volver a preguntártela, con el mismo algoritmo que Anki.',goal:'Cuánto quieres recordar',goalT:(n,d)=>`${n} repasos el primer año. Después del cuarto, el siguiente es dentro de ${d} días.`,today2:'Hoy',mon:['3 meses','6 meses','9 meses','1 año'],no:'Sin repasar',yes:'Con Kerno',fq:['¿Qué producen las mitocondrias?','ATP, la energía de la célula'],fs:['Pregunta','Respuesta'],cvL:'Lo que recuerdas durante un año: sin repasar baja de la mitad, con Kerno se queda por encima de tu objetivo',
 zH:'Sin cuentas, sin servidores, sin rastreadores, sin anuncios y sin coste',zeros:['cuentas','servidores','rastreadores','anuncios','euros'],cry:'Hoy por fin entendí cómo funcionan las sinapsis. Preguntar a Marta por el examen del viernes. Y contarle lo de Lisboa.',zD:'Si pones una contraseña, tus notas se cierran con AES-256. Sin ella, esto es todo lo que encontraría cualquiera.',
 mH:'Por fuera, pequeña.\nPor dentro, no le falta nada.',shots:[['home','Tu día, ya ordenado','Las tareas de hoy, lo atrasado y lo que viene, sacado de todas tus notas.',''],['charts','Tablas que suman, gráficos que se tocan','Arrastra una columna y el número cambia. Sin fórmulas a la vista.',''],['phone','Carpetas que reconoces','Con su color y su icono, también en el móvil.','fo'],['templates','32 notas ya preparadas','Gastos, viajes, hábitos, clases, proyectos. Calculan, avisan y se repiten solas.',''],['note','Un proyecto cabe en una nota','El texto, las tareas con responsable y estado, y el gráfico al lado.',''],['dark','De día o de noche','Sigue a tu sistema, o a lo que tú le digas.','dk']],
 list:'También busca dentro de tus fotos, guarda en PDF, te avisa de cada tarea, deshace cualquier cosa, conserva todas las versiones de una nota, entiende Markdown, se cierra con tu huella, funciona desde el teclado y habla español e inglés.',
 gH:'Llévate Kerno. Es gratis.',os:[['win','Windows','Windows 10 y 11. Un solo instalador.','Descargar'],['android','Android','Android 9 o posterior. Un .apk que abres en el móvil.','Descargar'],['linux','Linux','AppImage para cualquiera, .deb para Ubuntu y Debian, .rpm para Fedora.','Descargar'],['web','Navegador','Sin instalar nada. No incluye KernoAI ni la sincronización.','Abrir']],bring:'¿Vienes de otra app? Kerno trae tus notas de Notion, Google Keep, Evernote, Obsidian, Joplin y Word, con sus fotos, fechas y carpetas.',
 eH:'Empieza a escribir',fT:'Empieza a escribir.\nKerno hace el resto.',f1:'Código fuente',f2:'Versiones',f3:'Contribuir',f4:'Privacidad',f5:'Seguridad',f6:'Licencia GPL-3.0',f7:'Esta página no tiene cookies ni mide nada.',close:'Cerrar'}};
Object.assign(T.en,{adv:'Watch the film',advX:'Close',advS:['Turn the sound on','Turn the sound off'],advP:['Play','Pause'],advT:'Move through the film',advA:'Watch it again',fine:'Free and open source. Windows, Android and Linux.',fineS:'Free and open source, for Windows. Android and Linux are coming soon.',soon:'Coming soon',aH:'KernoAI works for you, on your own device.',sH:'One note. Everything in its place.',tryL:'Try it: write something with a day in it',
 sortS:['A day and a time go to the calendar.','What you have to do, to your tasks.','And a passing thought waits for you in Ideas.'],devS:['Your computer shows a code, your phone reads it, and they are linked.','What you write on one is on the other a moment later.','It travels over your own wifi, encrypted from end to end.'],
 dH:'Your notes, on your phone and your computer.\nNo cloud in between.',zS:'Your notes live on your device. Nobody else has them, not even us.',again:'Watch the intro again',mH:'Small on the outside.\nEverything you need inside.'});
Object.assign(T.es,{adv:'Ver el anuncio',advX:'Cerrar',advS:['Activar el sonido','Quitar el sonido'],advP:['Reproducir','Pausar'],advT:'Avanzar por el anuncio',advA:'Verlo otra vez',fine:'Gratis y de código abierto. Windows, Android y Linux.',fineS:'Gratis y de código abierto, para Windows. Android y Linux, muy pronto.',soon:'Muy pronto',aH:'KernoAI trabaja para ti, dentro de tu dispositivo.',tryL:'Pruébalo: escribe algo que tenga un día',
 sortS:['Un día y una hora van al calendario.','Lo que tienes que hacer, a tus tareas.','Y una ocurrencia te espera en Ideas.'],devS:['El ordenador enseña un código, el móvil lo lee y quedan unidos.','Lo que escribes en uno está en el otro un momento después.','Viaja por tu propia wifi, cifrado de extremo a extremo.'],
 dH:'Tus notas, en el móvil y en el ordenador.\nSin nube de por medio.',zS:'Tus notas viven en tu dispositivo. No las tiene nadie más, ni siquiera nosotros.',again:'Ver la intro otra vez'});
let L=D.lang,t=T[L];
const REL='https://github.com/spfdz/kerno/releases/latest',APP='https://spfdz.github.io/kerno/app/';
const UA=navigator.userAgent,OS=/Android/.test(UA)?'android':/Windows/.test(UA)?'win':/Linux|X11/.test(UA)&&!/CrOS/.test(UA)?'linux':'';
const FILM=!!window.__film,X=World.X,lite=/Mobile|Android/.test(UA)||Math.min(screen.width,screen.height)<600;
/* qué se puede descargar ya: lo dice la última versión publicada en GitHub, para no prometer lo que aún no está */
let HAVE={win:1,web:1};try{HAVE=JSON.parse(sessionStorage.getItem('kerno-have'))||HAVE}catch(e){}
fetch('https://api.github.com/repos/spfdz/kerno/releases/latest').then(r=>r.ok?r.json():0).then(r=>{if(!r)return;const n=(r.assets||[]).map(a=>a.name).join(' ');HAVE={win:1,web:1,android:/\.apk\b/.test(n)?1:0,linux:/\.(AppImage|deb|rpm)\b/.test(n)?1:0};try{sessionStorage.setItem('kerno-have',JSON.stringify(HAVE))}catch(e){}if(window.__ready)have()}).catch(()=>{});
function have(){
  say('#getk span',HAVE[OS]&&t.getO[OS]||t.get);say('.hin .fine',HAVE.android&&HAVE.linux?t.fine:t.fineS);
  $('#os').innerHTML=[...t.os].sort((a,b)=>(HAVE[b[0]]?1:0)-(HAVE[a[0]]?1:0)||(b[0]===OS)-(a[0]===OS)).map(([k,a,b,c])=>HAVE[k]?`<li class="${k===OS?'me':''}"><a href="${k==='web'?APP:REL}"><b>${a}</b><span>${esc(b)}</span><em>${c}</em></a></li>`:`<li class="no"><div><b>${a}</b><span>${esc(b)}</span><em>${t.soon}</em></div></li>`).join('');
}
const GL=(()=>{try{return World.init($('#gl'),{lite,keep:FILM})}catch(e){console.warn(e);return false}})();if(!GL)D.classList.add('nogl');

/* ---------- lo que se escribe: el día y la hora ---------- */
const DAYS={es:['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],en:['sunday','monday','tuesday','wednesday','thursday','friday','saturday']};
const now=new Date(),day=k=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+k),flat=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function read(s){
  const f=flat(s);let k=-1,cut=[],m;
  const hit=(re,v)=>{if(k<0&&(m=re.exec(f))){k=v(m);cut.push([m.index,m[0].length])}};
  hit(/\b(pasado manana|day after tomorrow)\b/,()=>2);
  hit(/(?<!de la |por la )\b(manana|tomorrow)\b/,()=>1);
  hit(/\b(hoy|today)\b/,()=>0);
  for(const l of ['es','en'])DAYS[l].forEach((d,i)=>hit(new RegExp(`(?:\\b(?:el|on|next|este) )?\\b${flat(d)}\\b`),()=>(i-now.getDay()+7)%7||7));
  if(k>6)k=0;
  let h='';if(m=/(?:\ba las?|\bat) (\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|h)?\b/.exec(f)){let n=+m[1];if(m[3]==='pm'&&n<12||!m[2]&&!m[3]&&n<8)n+=12;if(n<24&&(m[2]||0)<60){h=`${n}:${m[2]||'00'}`;cut.push([m.index,m[0].length])}}
  let x=s;for(const [i,n] of cut.sort((a,b)=>b[0]-a[0]))x=x.slice(0,i)+x.slice(i+n);
  x=x.replace(/\s+/g,' ').replace(/[\s,.;]+$/,'').trim();
  return{k,h,x:x?x[0].toUpperCase()+x.slice(1):s};
}

const name=(k,o)=>day(k).toLocaleDateString(L==='es'?'es-ES':'en-GB',o),phrase=s=>s.replace(/@(\d)/,(_,k)=>DAYS[L][day(+k).getDay()].replace(/^./,c=>L==='en'?c.toUpperCase():c));
let typing=0,mine=false;
function land(r){if(GL)World.add(r.k,r.h,r.x)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let di=0;
async function demo(){   // la página escribe sola hasta que alguien toca el campo
  if(mine||RM||FILM)return;const me=++typing,i=$('#sayi');await wait(500);
  while(me===typing&&!mine){const s=phrase(t.say[di++%t.say.length]);for(let n=1;n<=s.length;n++){if(me!==typing||mine)return;i.value=s.slice(0,n);await wait(38)}await wait(420);if(me!==typing||mine)return;land(read(s));i.value='';await wait(1700)}
}
const stopDemo=()=>{typing++;if(!mine)$('#sayi').value=''},take=()=>{if(!mine){mine=true;typing++;$('#sayi').value=''}};
$('#sayi').addEventListener('focus',take);$('#sayi').addEventListener('input',()=>say('#sayh',''));
$('#say').addEventListener('submit',e=>{e.preventDefault();take();const i=$('#sayi'),s=i.value.trim();if(!s)return i.focus();const r=read(s);if(r.k<0)return say('#sayh',t.noday);land(r);say('#sayh',t.done(r.x,name(r.k,{weekday:'long',day:'numeric'})));i.value='';wake()});
const say=(s,x)=>{const e=$(s);if(e.textContent!==x)e.textContent=x},step=(q,n)=>$$(q+'>*').forEach((e,i)=>e.classList.toggle('on',i===n));

/* ---------- el repaso: FSRS de verdad, respondiendo «Bien» cada vez ---------- */
const FW=[.40255,1.18385,3.173,15.69105,7.1949,.5345,1.4604,.0046,1.54575,.1192,1.01925],rec=(d,s)=>(1+19/81*d/s)**-.5;
function plan(r){let s=FW[2],D0=FW[4]-Math.exp(FW[5]*2)+1,x=0,O=[{x:0,s}];while(x<366&&O.length<60){const g=Math.max(1,Math.round(s*81/19*(r**-2-1)));x+=g;const k=rec(g,s);s*=1+Math.exp(FW[8])*(11-D0)*s**-FW[9]*(Math.exp(FW[10]*(1-k))-1);O.push({x,s,g})}return O}
function curve(){
  const r=+$('#goal').value/100,F=plan(r),nb=X.nb=lite?60:122,B=X.bars={yes:[],no:[],hit:[]};
  for(let q=0;q<nb;q++){const a=q/nb*365,b=(q+1)/nb*365,m=(a+b)/2;let i=0;while(F[i+1]&&F[i+1].x<=m)i++;B.yes[q]=rec(m-F[i].x,F[i].s);B.no[q]=rec(m,FW[2]);B.hit[q]=F.some((f,j)=>j&&f.x>=a&&f.x<b)}
  say('#goalO',Math.round(r*100)+' %');$('#goal').style.setProperty('--v',(r*100-80)/17*100+'%');say('#goalT',t.goalT(F.filter((a,i)=>i&&a.x<=365).length,F[5]?.g??F.at(-1).g));
}
$('#goal').addEventListener('input',()=>{curve();wake()});

/* ---------- escenas: funciones de cuánto se ha bajado (0 a 1) ---------- */
const SET='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz0123456789+/=';
const count=(s,k)=>{if(k>=1)return s;const n=188250*k|0,es=L==='es',v=(n/100).toLocaleString(es?'de-DE':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2});return es?v+' €':'€'+v};
const scram=(a,b,k)=>{const n=Math.round(mix(a.length,b.length,k)),MX=(a+b).replace(/[\s.]/g,'');let o='';for(let i=0;i<n;i++){const c=k*1.35-(i/n)*.35;o+=c>=1?b[i]??'':c<=0?a[i]??'':(a[i]??b[i])===' '?' ':MX[(i*7+(k*24|0)*5)%MX.length]}return o};
let live=false;const tall=()=>vh>=vw; // de pie, el texto espera a que las notas estén en su sitio
const SC={
 sort(p){X.sort=p;const n=p<.36?0:p<.7?1:2;step('#sortS',n);$('#say').classList.toggle('off',n>0);$$('#sortR li').forEach((e,i)=>e.style.setProperty('--p',at(p,[0,.36,.7][i],[.36,.7,1][i])));const on=n===0&&p>.02;if(on!==live){live=on;on?demo():stopDemo()}},
 ai(p){X.ai=p;const n=p<.345?0:p<.69?1:2,gap=tall()&&(p>.318&&p<.374||p>.664&&p<.73);$$('.ph').forEach((e,i)=>e.classList.toggle('on',i===n&&!gap));
  const s=at(p,.03,.27),w=$$('#said i');w.forEach((e,i)=>e.classList.toggle('on',i<s*w.length+.001&&s>0));X.amp=at(p,0,.04)*(1-at(p,.27,.33))+.02;
  const q=at(p,.36,.46);say('#askT',t.askT.slice(0,Math.round(q*t.askT.length)));$('#askN').style.opacity=at(p,.5,.52);say('#askN',count(t.askN,out(at(p,.5,.6))));$('#askF').style.opacity=at(p,.6,.63);
  const g=at(p,.71,.97)*(t.tr.length-.6),j=Math.min(t.tr.length-1,Math.floor(g)),k=at(g-j,.62,1);say('#trT',j<t.tr.length-1?scram(t.tr[j][0],t.tr[j+1][0],k):t.tr[j][0]);step('#trL',k>.5?j+1:j)},
 dev(p){step('#devS',p<.33?0:p<.68?1:2)},
 recall(p){X.rec=at(p,-.02,.62)},
 zero(p){const N=t.zeros.length,g=at(p,.05,.5)*(N-1),j=Math.floor(g),k=io(at(g-j,.35,.85));$('#zeros div').style.transform=`translateY(${-(j+k)*100/N}%)`;$$('.zc').forEach((e,i)=>e.classList.toggle('off',tall()?(i?p<.725:p>.565):(p>.6)!==(i===1)));
  X.cry=at(p,.62,.9);const c=at(p,tall()?.75:.68,.93),x=t.cry;say('#cry',[...x].map((a,i)=>a===' '?' ':(i*37%100)/100<c?SET[(i*31+(c<1?c*90|0:7))%SET.length]:a).join(''))},
 end(p){flood($('#ec'),io(at(p,.08,.4)));X.end=p;$('.end footer').classList.toggle('on',p>.62);$('.end .last').style.opacity=1-at(p,.17,.26)},
};
/* el cursor que crece hasta llenar la pantalla (o al revés) */
function flood(e,k){const f=$('#flood');if(k<=0){f.style.visibility='hidden';return}const c=e.getBoundingClientRect(),w=innerWidth,h=innerHeight;f.style.visibility='visible';f.style.clipPath=k>=1?'none':`inset(${mix(c.top,0,k)}px ${mix(w-c.right,0,k)}px ${mix(h-c.bottom,0,k)}px ${mix(c.left,0,k)}px round ${(1-k)*6}px)`}

/* ---------- qué formación toca en cada punto de la página ---------- */
const COL=['#eef3fb','#eef3fb','#eef3fb','#eef3fb','#000000','#000000','#000000','#dcecff','#ffffff','#0071e3','#0071e3','#ffffff','#ffffff'].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));
const HOLD=[['sort',.015,.3],['sort',.4,.64],['sort',.74,1],['ai',0,.31],['ai',.38,.66],['ai',.74,1],['devices',.06,1],['recall',.06,1],['privacy',.06,.56],['privacy',.68,1]];
let K=[],SEC={},vh=0,vw=0;
function measure(){
  vw=innerWidth;vh=innerHeight;for(const s of ['sort','ai','devices','recall','privacy','end']){const e=$('#'+s);SEC[s]={a:e.offsetTop,l:e.offsetHeight-vh}}
  const ro={},off=(e,st)=>{let x=0,y=0,n=e;while(n&&n!==st){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return[x/vw,y/vh,(x+e.offsetWidth)/vw,(y+e.offsetHeight)/vh]};
  for(const e of $$('.room'))for(const k of e.dataset.s.split(' '))ro[k]=off(e,e.closest('.st'));
  if(GL)World.rooms(ro,['h1','.sub','.hin .cta','.fine'].map(q=>off($(q),$('.hin'))).concat([[...off($('#adv'),$('.hin')),1]]).concat([vh>=vw?[0,0,.97,.17]:[0,0,.2,62/vh]]));
  K=[[0,vh*.18],...HOLD.map(([s,a,b])=>[SEC[s].a+SEC[s].l*a,SEC[s].a+SEC[s].l*b])];const m=$('#features').offsetTop;K.push([m-vh*.12,SEC.end.a+SEC.end.l*.2],[SEC.end.a+SEC.end.l*.62,1e9]);
}
function stateAt(y){let i=0;while(i<K.length-1&&y>=K[i+1][0])i++;if(y<=K[i][1]||i===K.length-1)return i;return i+at(y,K[i][1],K[i+1][0])}

/* ---------- el bucle ---------- */
let pg='',sy=scrollY,last=0,ly=scrollY,ink='',run=true,raf=0,ms=[],intro=null,cur=-1,ptx=0,pty=0,dpr=1,top=1,bad=0,good=0,ups=0;
const PH={},ST_={},op=(e,o)=>{o=Math.round(o*50)/50;if(e._o===o)return;e._o=o;e.style.setProperty('--o',o);e.classList.toggle('hid',o<.5)};
function frame(now){
  raf=0;const dt=Math.min(.05,(now-last)/1000||0);last=now;const y=scrollY,d=y-sy;sy=RM||FILM||Math.abs(d)>vh*3?y:Math.abs(d)<.3?y:sy+d*(1-Math.pow(.0009,dt||.016));
  if(!RM)X.t+=dt;X.mx+=(ptx-X.mx)*Math.min(1,dt*5);X.my+=(pty-X.my)*Math.min(1,dt*5);
  for(const s in SEC){const k={devices:'dev',privacy:'zero'}[s]||s,q=SEC[s],p=cl((sy-q.a)/q.l),nr=sy>q.a-vh*1.1&&sy<q.a+q.l+vh*1.1;if(PH[s]!==p||s==='end'&&nr){PH[s]=p;if(nr||PH[s+'_']!==nr)SC[k](p)}PH[s+'_']=nr}
  if(intro)intro(now);if(cine)cine.tick(dt);
  if(!RM&&tall()&&!FILM){const h=at(sy,vh*.4,vh*.66);op($('.hin'),1-h);for(const s in SEC){if(s==='end')continue;const q=SEC[s],e=ST_[s]||(ST_[s]=$('#'+s+'>.st'));op(e,(1-at(q.a-sy,vh*.03,vh*.15))*(1-at(sy-q.a-q.l,0,vh*(s==='recall'?.05:.15))))}}
  let S=stateAt(sy);if(RM)S=Math.round(S);const i=Math.floor(S),u=io(S-i),a=COL[i],b=COL[Math.min(i+1,COL.length-1)],bg=a.map((v,j)=>mix(mix(v,b[j],u),cine?cine.bg[j]:0,cine?cine.k:0));
  const iE=SEC.end&&sy>SEC.end.a-vh;X.lf={k:World.narrow()?Math.min(.84,World.W*.172):1.08,x:0,y:0};
  if(!intro){{const c=`rgb(${bg.map(v=>v*255|0)})`;if(c!==pg){pg=c;$('#bg').style.background=c;$('#nav').style.setProperty('--pg',c)}}const lum=bg[0]*.3+bg[1]*.6+bg[2]*.1,fl=iE&&PH.end>.3;const z=fl?'blue':lum>.62?'light':bg[2]>.35?'blue':'dark';if(z!==ink){ink=z;D.dataset.tone=z}}
  if(GL&&!document.hidden){const off=i===World.IX.away&&S-i<=0;$('#gl').style.visibility=off?'hidden':'visible';if(!off)World.draw(S,intro?[0,.443,.89].map((v,j)=>mix(v,bg[j],X.ink||0)):iE&&PH.end>.3?[0,.443,.89]:bg)}
  words2();
  /* si el equipo no llega, menos resolución; nunca menos fluidez */
  if(!FILM&&!RM&&dt&&document.hasFocus()){ms.push(dt);if(ms.length>60){ms.sort((a,b)=>a-b);const m=ms[30];ms=[];if(m>.0235){good=0;if(++bad>1&&dpr>.75){bad=0;dpr=Math.max(.75,dpr*.82);World.size(vw,vh,dpr)}}else{bad=0;if(m<.0178&&++good>5&&dpr<top&&ups<2){good=0;ups++;dpr=Math.min(top,dpr/.82);World.size(vw,vh,dpr)}}}}
  if(!FILM&&!raf&&!document.hidden&&(!RM||sy!==scrollY))raf=requestAnimationFrame(frame);
}
const wake=()=>{if(!raf&&!FILM){last=performance.now();raf=requestAnimationFrame(frame)}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){ptx=e.clientX/vw*2-1;pty=1-e.clientY/vh*2}},{passive:true});
addEventListener('scroll',()=>{const y=scrollY,n=$('#nav');n.classList.toggle('on',y>12);if(Math.abs(y-ly)>8){n.classList.toggle('up',y>ly&&y>(vw<1000?20:vh*.5));ly=y}let c='';for(const s of ['sort','ai','devices','recall','privacy'])if(SEC[s]&&y>SEC[s].a-vh*.4&&y<SEC[s].a+SEC[s].l+vh*.5)c=s;if(c!==cur){cur=c;$$('#nav nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+c))}wake()},{passive:true});
$('#nav').addEventListener('focusin',()=>$('#nav').classList.remove('up'));
function size(){const w=innerWidth;if(GL)World.setW(w,innerHeight);curve();measure();dpr=FILM?window.__dpr||1:Math.min(devicePixelRatio||1,lite?1.75:1.6);top=dpr;if(GL)World.size(w,innerHeight,dpr);for(const k in PH)delete PH[k];wake()}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==vw||Math.abs(innerHeight-vh)>120)size()},140)});
/* por dentro: los paneles se apilan, y la frase se enciende al leerla */
function words2(){
  const r=$('#list').getBoundingClientRect();if(r.top<vh&&r.bottom>0){const w=$$('#list i'),k=at(vh*.86-r.top,0,r.height+vh*.12);w.forEach((e,i)=>e.classList.toggle('on',RM||i<k*w.length))}
  const P=$$('.pan');if(!P[0]||RM)return;const q=P.map(e=>e.getBoundingClientRect().top);P.forEach((e,i)=>{const n=P[i+1];if(!n)return;const k=at(q[i+1],vh*.92,q[i]+20);e.style.transform=k>0?`scale(${1-k*.055})`:'';const c=e.firstElementChild,h=c.offsetHeight,o=Math.round((1-at(q[i+1]-q[i],h+34,h*.62))*50)/50;if(c._t!==o){c._t=o;c.style.setProperty('--t',o)}});
}

/* ---------- textos ---------- */
function words(){
  t=T[L];D.lang=L;for(const e of $$('[data-t]'))e.textContent=t[e.dataset.t];
  const b=$('#lang');b.textContent=t.lang[0];b.setAttribute('aria-label',t.lang[1]);document.title=L==='es'?'Kerno, notas que se ordenan solas':'Kerno, notes that sort themselves';
  $('#sortS').innerHTML=t.sortS.map(s=>`<p>${esc(s)}</p>`).join('');$('#sortR').innerHTML='<li></li>'.repeat(3);$('#devS').innerHTML=t.devS.map(s=>`<p>${esc(s)}</p>`).join('');
  cineWords();
  $('#said').innerHTML=t.said.split(' ').map(w=>`<i>${esc(w)}</i>`).join(' ');say('#askF',t.askF);$('#trL').innerHTML=t.tr.map(x=>`<li>${esc(x[1])}</li>`).join('');
  $('#mon').innerHTML=[t.today2,...t.mon].map(m=>`<li>${esc(m)}</li>`).join('');$('#zeros').innerHTML=`<div>${t.zeros.map(z=>`<span>${esc(z)}</span>`).join('')}</div>`;
  const sh=t.shots;$('#shots').innerHTML=[sh[0],sh[2],sh[1],sh[3],sh[5]].map(([f,a,b],i)=>`<article class="pan c${[0,2,1,3,4][i]} ${f==='phone'?'fo':''}" style="--i:${i}"><div><h3>${esc(a)}</h3><p>${esc(b)}</p></div><button type="button" data-f="${f}" aria-label="${esc(a)}"><picture>${f==='phone'?'':`<source media="(max-aspect-ratio:1/1)" srcset="img/m-${f}-${L}.webp">`}<img src="img/${f}-${L}.webp" alt="" loading="lazy" decoding="async"></picture></button></article>`).join('');
  $('#list').innerHTML=t.list.split(' ').map(w=>`<i>${esc(w)}</i>`).join(' ');
  have();
  if(GL){World.clear();World.faces(L);World.picture('home',`img/home-${L}.webp`).then(wake);World.picture('phone',`img/phone-${L}.webp`).then(wake)}
}
$('#lang').addEventListener('click',()=>{L=L==='es'?'en':'es';try{localStorage.setItem('kerno-web-lang',L)}catch(e){}stopDemo();live=false;say('#sayh','');words();size()});
const Z=$('#zoom');$('#shots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=t.shots.find(x=>x[0]===b.dataset.f);$('img',Z).src=`img/${s[0]}-${L}.webp`;$('img',Z).alt=s[1];$('p',Z).textContent=s[2];Z.showModal()});
Z.addEventListener('click',e=>{if(e.target===Z||e.target.closest('.x'))Z.close()});

/* ---------- la intro ----------
   Una hoja en blanco y un cursor. Escribe «Kerno», crece hasta llenar la pantalla de azul, y cientos de notas llegan y
   construyen el logo. Entonces estalla: las notas se quedan flotando en la portada y el azul se recoge hasta ser,
   otra vez, el cursor del titular. */
const I={type:520,grow:1250,fly:1500,hold:2950,burst:3350,open:4080,end:4900};
function playIntro(done){
  let t0=0,jumped=false;D.classList.add('intro');D.classList.remove('in');const w=$('#wt'),c=$('#wc');D.dataset.tone=ink='blue';w.textContent='';
  const R=World.R,NN=World.N,nw=World.narrow();X.intro=0;
  const step=now=>{
    if(!t0)t0=now;let m=now-t0;if(jumped===1&&m<I.burst){t0=now-I.burst;m=I.burst;jumped=2}
    const n=Math.floor(at(m,I.type,I.type+520)*5+.001);if(w.textContent.length!==n)w.textContent='Kerno'.slice(0,n);c.style.opacity=m<I.type&&m%500>270?0:1;
    if(m<I.burst)flood(c,(k=>k<.5?8*k**4:1-((-2*k+2)**4)/2)(at(m,I.grow,I.grow+520)));else flood($('#hc'),1-io(at(m,I.burst+80,I.end-250)));
    if(m>=I.grow+520&&$('#word').style.visibility!=='hidden')$('#word').style.visibility='hidden';
    /* las notas entran en espiral desde fuera, primero el palo de la K y después las hojas */
    X.fly=i=>{const q=World.KP[i%World.KP.length]||[0,0],dl=(q[0]+.5)*.42+R[i][0]*.24,k=at(m,I.fly+dl*900,I.fly+dl*900+900),e=1-Math.pow(1-k,4),a=R[i][1]*6.28+(1-e)*2.2,rr=(10+R[i][2]*7)*(1-e*.0);return[Math.cos(a)*rr*1.25,Math.sin(a)*rr,6-R[i][3]*16,e]};
    const u=at(m,I.burst,I.end);X.intro=m<I.burst?0:1;X.pair=[World.IX.logo,0,u];X.cry2=mix(-.62,.1,out(at(m,I.fly,I.burst)))*(1-io(at(u,0,.6)));X.crx=mix(.3,0,out(at(m,I.fly,I.burst)))*(1-u);X.zoom=1-.16*io(at(m,I.hold-300,I.burst))*(1-out(at(u,0,.5)));
    X.ink=io(at(m,I.burst+80,I.end-500));if(m>I.burst&&ink!=='light')D.dataset.tone=ink='light';
    if(m>I.open&&!D.classList.contains('in'))D.classList.add('in');
    if(m>=I.end)over();
  };
  const over=()=>{if(intro!==step)return;intro=null;X.pair=null;X.fly=null;X.intro=1;X.cry2=X.crx=0;X.zoom=1;$('#word').style.visibility='';flood($('#hc'),0);D.classList.remove('intro');D.classList.add('in');ink='';for(const e of EV)removeEventListener(e,jump);done&&done()};
  const EV=['wheel','touchstart','keydown','pointerdown'],jump=()=>{if(!jumped&&t0)jumped=1};for(const e of EV)addEventListener(e,jump,{passive:true});
  intro=step;window.__introOver=over;wake();
}
/* ---------- el anuncio ----------
   Entre las notas de la portada flota una pantalla pequeña que enseña el principio de la película. Al tocarla, esa misma
   pantalla crece hasta ser la ventana: las notas se apartan, laten con la canción y la página toma el color de la escena.
   Si se sigue bajando, la ventana se queda en una esquina. */
let cine=null;const A=$('#adv'),C=$('#cine'),V=$('#cv'),BEAT=60/135,mmss=s=>`${(s=Math.floor(s))/60|0}:${String(s%60|0).padStart(2,0)}`;
function cineWords(){A.setAttribute('aria-label',t.adv);const p=$('#advv');if(p.dataset.l!==L){p.dataset.l=L;p.poster=`film/start-${L}.webp`;p.src=`film/loop-${L}.mp4`}if(!RM&&p.dataset.on)p.play().catch(()=>{});V.poster=`film/start-${L}.webp`;if(V.dataset.l!==L){if(cine)cine.close(1);V.dataset.l=L;V.removeAttribute('src');V.load()}
  $('#cx').setAttribute('aria-label',t.advX);$('#cs').setAttribute('aria-label',t.advS[V.muted?0:1]);$('#cp').setAttribute('aria-label',t.advP[V.paused?0:1]);$('#cr').setAttribute('aria-label',t.advT)}
{const p=$('#advv');new IntersectionObserver(e=>{const on=e[0].isIntersecting&&!RM&&!cine&&!FILM;if(on){p.dataset.on=1;p.play().catch(()=>{})}else p.pause()}).observe(A)}
function openCine(){
  if(cine)return;if(intro&&window.__introOver)window.__introOver();const r0=A.getBoundingClientRect(),smp=document.createElement('canvas').getContext('2d',{willReadFrequently:true});smp.canvas.width=8;smp.canvas.height=5;
  let k=0,want=1,dock=0,dk=0,gone=false,n=0,tgt=[1,1,1],shut=0;const me=cine={k:0,bg:[...tgt]};A.style.visibility='hidden';$('#advv').pause();
  if(!V.getAttribute('src'))V.src=`film/${L}${Math.min(screen.width,screen.height)<600?'-m':''}.mp4`;V.currentTime=0;V.muted=false;C.hidden=false;C.classList.remove('fin');V.play().catch(()=>{V.muted=true;V.play().catch(()=>{});cineWords()});
  const big=()=>{const bar=54,w=Math.min(vw<700?vw-24:vw*.72,(vh-(vh<520?36:vw<700?170:190)-bar)*16/9,1400);return{x:(vw-w)/2,y:Math.max(16,(vh-w*9/16-bar)/2),w}},small=()=>{const w=vw<700?Math.min(200,vw*.5):Math.min(310,vw*.24);return{x:vw-w-(vw<700?12:24),y:vh-w*9/16-(vw<700?16:24),w}};
  const lp=(a,b,u)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),w:mix(a.w,b.w,u)}),eo=u=>1-Math.pow(1-u,4),place=()=>{const e=want?eo(k):io(k),h=A.getBoundingClientRect(),home={x:h.left,y:h.top,w:h.width},b=lp(big(),small(),io(dk)),q=lp(home,b,e),arc=Math.sin(e*Math.PI)*(1-dk);
    C.style.width=big().w+'px';C.style.transform=`translate(${q.x}px,${q.y-arc*26}px) scale(${q.w/big().w})`;C.style.setProperty('--s',q.w/big().w);$('.cw',C).style.transform=e<1&&dk<1?`perspective(1400px) rotateY(${mix(-14,0,e)*(1-dk)+arc*-7}deg) rotateX(${mix(5,0,e)*(1-dk)}deg)`:'none';C.style.setProperty('--r',14*big().w/q.w*mix(1,1.5,e)*(1-dk*.2)+'px');
    const W_=World.W||16,H_=W_*vh/vw,g=big(),hw=g.w/2/vw*W_,hh=(g.w*9/32+34)/vh*H_;X.win=[0,(.5-(g.y+g.w*9/32+20)/vh)*H_,hw,hh,Math.min(.55,Math.max(.08,(Math.max(vw/g.w,vh/(g.w*9/16+68))-1.07)*.62))]};
  me.tick=dt=>{
    dock=scrollY>vh*.42?1:0;k=RM?want:cl(k+(want?dt/.85:-dt/.5));dk=RM?dock:cl(dk+(dock?dt:-dt)/.5);C.classList.toggle('dock',dk>.5);C.classList.toggle('open',k>.9&&want);D.classList.toggle('cine',!!want&&!dock);
    const e=(want?eo(k):io(k))*(1-io(dk));me.k=e;X.push=e;const T_=V.currentTime,on=!V.paused&&T_>BEAT*16&&T_<33?1:0;X.beat=on&&!RM?Math.exp(-(T_/BEAT%1)*5):X.beat*.9;
    if(n++%5===0&&V.readyState>1){try{smp.drawImage(V,0,0,8,5);const d=smp.getImageData(0,0,8,5).data;let s=[0,0,0],m=0;for(let y=0;y<5;y++)for(let x=0;x<8;x++)if(x<1||x>6||y<1||y>3){for(let j=0;j<3;j++)s[j]+=d[(y*8+x)*4+j]/255;m++}tgt=s.map(v=>v/m)}catch(e){}}
    for(let j=0;j<3;j++)me.bg[j]+=(tgt[j]-me.bg[j])*Math.min(1,dt*9);
    place();if(!shut){const d=V.duration||35.5;$('#cr').value=T_/d*1000;$('#cr').style.setProperty('--v',T_/d*100+'%');say('#ct',mmss(T_))}
    if(!want&&k<=0&&!gone){gone=true;me.end()}wake()};
  me.end=()=>{V.pause();C.hidden=true;C.classList.remove('open','dock');D.classList.remove('cine');A.style.visibility='';cine=null;X.push=X.beat=0;ink='';if(!RM)$('#advv').play().catch(()=>{});wake()};
  me.close=now=>{if(!want)return;want=0;shut=1;C.classList.remove('open','fin');const v0=V.volume,f=()=>{V.volume=Math.max(0,V.volume-.09);if(V.volume>0&&cine===me)requestAnimationFrame(f);else{V.pause();V.volume=v0}};f();if(now||RM)me.end();else if(!dock)A.focus({preventScroll:true});wake()};
  me.docked=()=>dk>.5;place();wake();setTimeout(()=>cine===me&&$('#cp').focus({preventScroll:true}),RM?0:700);
}
A.addEventListener('click',openCine);
const toggle=()=>{if(V.ended||V.paused){C.classList.remove('fin');V.play()}else V.pause()};
V.addEventListener('click',()=>{if(cine?.docked())scrollTo({top:0,behavior:RM?'instant':'smooth'});else toggle()});$('#cp').addEventListener('click',toggle);$('#cx').addEventListener('click',()=>cine?.close());$('#cs').addEventListener('click',()=>{V.muted=!V.muted;cineWords()});
for(const e of ['play','pause','volumechange','ended'])V.addEventListener(e,()=>{C.classList.toggle('paused',V.paused);C.classList.toggle('muted',V.muted);if(e==='ended'&&cine)C.classList.add('fin');$('#cs').setAttribute('aria-label',t.advS[V.muted?0:1]);$('#cp').setAttribute('aria-label',t.advP[V.paused?0:1])});
$('#cr').addEventListener('input',e=>{C.classList.remove('fin');V.currentTime=e.target.value/1000*(V.duration||35.5)});$('#cag').addEventListener('click',()=>{V.currentTime=0;toggle()});
addEventListener('keydown',e=>{if(!cine)return;if(e.key==='Escape')cine.close();else if(e.key===' '&&!/BUTTON|INPUT|A/.test(document.activeElement.tagName)){e.preventDefault();toggle()}});
D.addEventListener('pointerdown',e=>{if(cine&&!cine.docked()&&!C.contains(e.target)&&e.button===0)cine.close()});
$('#again').addEventListener('click',()=>{scrollTo({top:0,behavior:'instant'});sy=0;if(GL&&!RM)playIntro()});

/* ---------- arranque ---------- */
const FONT=Promise.all([400,520,570,640,680].map(w=>document.fonts.load(`${w} 40px Inter`)));
Promise.race([FONT,wait(2500)]).then(()=>{
  words();size();const want=D.classList.contains('intro');
  if(want&&GL){if(FILM)playIntro();else if(document.hidden)document.addEventListener('visibilitychange',()=>playIntro(),{once:true});else playIntro()}
  else{D.classList.remove('intro');D.classList.add('in');wake()}
  window.__ready=true;
});
addEventListener('load',()=>setTimeout(()=>{const v=vh;measure();vh=v},60));
if(FILM)window.__frame=(ms,y)=>{const q=window.__lt||ms;window.__lt=ms;for(const a of document.getAnimations()){a.pause();const e=a.effect.getComputedTiming();a.__t=(a.__t||0)+ms-q;a.__t>=e.endTime&&isFinite(e.endTime)?a.finish():a.currentTime=a.__t}if(y!=null)scrollTo({top:y,behavior:'instant'});frame(ms)};
if(FILM)window.__add=land,window.__read=read;
}
