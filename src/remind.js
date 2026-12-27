/* ---------- avisos de las tareas ----------
   Un día antes, o con el tiempo que diga la línea («=2h=», en lead.js). El programa solo pone el reloj, el aviso de Windows y
   sus botones (src-tauri/src/remind.rs); qué se dice y cuándo se decide aquí. S.settings.rm = { on, a: abrirse con Windows,
   d: antelación de siempre }. S.rmd = { tarea: [desde cuándo se conoce, los avisos ya dados] } */
let rmPhone=null;// en el teléfono, encenderlos pide permiso a Android (android.js)
const RMB={lock:[],wait:[],note:new Map(),k:0},RMDEF='1d',RMS=2*DAY;
const rmDef=()=>leadOne(S?.settings.rm?.d||RMDEF)||leadOne(RMDEF);
EXT.lead=rmDef;
const rmKey=it=>[it.n,it.b,it.tbl?hash(it.text):'',it.t||'',it.al?.map(leadMark).join('')??'',it.d].join('|');
const rmItems=()=>allItems().filter(it=>it.d&&!it.done&&(it.k==='task'||it.k==='event')&&S.notes[it.n]&&!ofGuide(S.notes[it.n],S.notes[it.n].blocks.find(b=>b.id===it.b)));
/* cuándo es, contado desde ahora */
function rmWhen(it,now=Date.now()){const d=Math.round((it.d-+startOf(now))/DAY),h=it.t?L(` a las ${it.t}`,` at ${it.t}`):'',due=dueOf(it),m=Math.round((due-now)/6e4);
 if(it.t&&m>=0&&m<=180)return m<1?L(`Ahora, a las ${it.t}`,`Now, at ${it.t}`):m<60?L(`En ${m} min, a las ${it.t}`,`In ${m} min, at ${it.t}`):L(`En ${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}, a las ${it.t}`,`In ${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}, at ${it.t}`);
 if(it.t&&m<0&&d===0)return L('Era hoy','It was today')+h;
 if(d<0)return (d===-1?L('Era ayer','It was yesterday'):L('Era ','It was ')+dayIn(it.d))+h;
 const day=d===0?L('Hoy','Today'):d===1?L('Mañana','Tomorrow'):dayLabel(it.d).replace(/^./,c=>c.toUpperCase());return day+h}
const rmName=it=>{const n=S.notes[it.n];if(n?.lk)return L('Una tarea de una nota protegida','A task in a protected note');const t=stripInline((it.clean||it.text).replace(/^(todo|pendiente)\s*[:\-]\s*/i,'')).replace(/^\p{Ll}/u,c=>c.toUpperCase()).trim();return t.length>90?t.slice(0,88).replace(/\s+\S*$/,'')+'…':t};
/* Lo que hay que avisar ahora. here: hay alguien usando el ordenador. */
function rmDue(now,here){const M=S.rmd||(S.rmd={}),def=rmDef(),out=[],live=new Set();let ch=false;
 for(const it of rmItems()){const k=rmKey(it);if(it.d<+startOf(now)-RMS)continue;live.add(k);
  if(!M[k]){M[k]=[RMB.first?0:Math.min(now,S.notes[it.n].updated||now)];ch=true}
  const [seen,...did]=M[k],P=leadPlan(it,def,seen).filter(p=>p.at<=now&&!did.includes(p.at));if(!P.length)continue;
  // lo que pasó hace más de un día ya no es un aviso: está en Inicio, como atrasado
  const old=it.t?now-dueOf(it)>DAY:it.d<+startOf(now);
  if(!old&&P.every(p=>p.day)&&!here)continue;
  M[k].push(...P.map(p=>p.at));ch=true;if(!old)out.push(it)}
 for(const k in M)if(!live.has(k)&&+k.slice(k.lastIndexOf('|')+1)<+startOf(now)-RMS){delete M[k];ch=true}
 RMB.first=0;if(ch)save();return out.sort((a,b)=>dueOf(a)-dueOf(b))}
const rmShow=(title,body,buttons,items)=>{const id='k'+(++RMB.k)+'-'+Date.now().toString(36);RMB.note.set(id,items);return inv('notice_show',{id,title,body,buttons})};
function rmSay(L0){if(!L0.length)return;
 if(L0.length>2){const D=[...new Set(L0.map(x=>x.d))],d=D.length===1?Math.round((D[0]-+startOf(Date.now()))/DAY):null,n=L0.length;
  const head=d===0?L(`Hoy tienes ${n} cosas`,`You have ${n} things today`):d===1?L(`Mañana tienes ${n} cosas`,`You have ${n} things tomorrow`):L(`Tienes ${n} cosas cerca`,`You have ${n} things coming up`);
  return rmShow(head,L0.slice(0,3).map(x=>(x.t?x.t+' ':'')+rmName(x)).join('\n')+(n>3?'\n'+L(`y ${n-3} más`,`and ${n-3} more`):''),[],L0.map(rmKey))}
 return L0.map(it=>rmShow(rmName(it),rmWhen(it)+(S.notes[it.n]?.inbox||S.notes[it.n]?.lk?'':' · '+titleOf(S.notes[it.n])),[...(it.k==='task'?[['done',L('Hecha','Done')]]:[]),...(laterCan(it)?[['next',laterTxt(it)]]:[])],[rmKey(it)]))}
/* el programa pregunta cada poco. idle: segundos sin tocar el teclado ni el ratón */
function rmTick(idle=0){const now=Date.now();
 if(!S){const P=RMB.lock.filter(p=>p.at<=now&&(!p.day||idle<120));if(!P.length)return;RMB.lock=RMB.lock.filter(p=>!P.includes(p));// con Kerno bloqueado no se dice qué es
  return rmShow(P.length>1?L(`Tienes ${P.length} avisos`,`You have ${P.length} reminders`):L('Tienes un aviso','You have a reminder'),L('Desbloquea Kerno para verlo','Unlock Kerno to see it'),[],[])}
 if(!S.settings.rm?.on||!FOUND)return;
 while(RMB.wait.length)rmDo(...RMB.wait.shift());
 const D=rmDue(now,idle<120);
 RMB.lock=vaultKey?rmItems().flatMap(it=>{const [seen=now,...did]=S.rmd[rmKey(it)]||[];return leadPlan(it,rmDef(),seen).filter(p=>p.at>now&&!did.includes(p.at))}):[];
 return rmSay(D)}
/* se ha tocado un aviso o uno de sus botones */
function rmDo(keys,act){if(!keys)return;if(!S){RMB.wait.push([keys,act]);return}
 const it=allItems().find(x=>x.d&&rmKey(x)===keys[0]),fresh=()=>{if(VW.open)renderView();else if(it&&it.n===cur&&!editing)renderNote();renderSidebar()};
 if(act==='done'){if(it&&!it.done){it.tbl?toggleRow(it.n,it.b,it.r):toggleItem(it.n,it.b);fresh()}return}
 if(act==='next'){if(it&&laterCan(it)){moveItem(it,laterDay(it));fresh()}return}
 $('#mdl').hidden||closeModal(true);closeSettings();
 if(keys.length>1||!it)return openView('today');openItem({n:it.n,b:it.b,r:it.tbl?String(it.r):undefined})}
on('kerno-tick',p=>rmTick(p?.idle||0));
on('kerno-notice',p=>{const k=RMB.note.get(p.id);RMB.note.delete(p.id);rmDo(k||[],p.act)});
async function rmApply(){const r=S?.settings.rm;try{await inv('remind_set',{on:!!r?.on});try{localStorage.setItem('kerno-rm',r?.on?'1':'0')}catch(e){}await bgApply();return true}catch(e){return String(e)}}
async function rmTurn(yes){if(rmPhone&&!rmPhone.in){rmPhone.in=1;try{return await rmPhone(yes)}finally{rmPhone.in=0}}$('#rmq')?.remove();const was=S.settings.rm;S.settings.rm={...(was||{}),on:yes?1:0,...(yes&&was?.a==null?{a:1}:{})};if(yes&&!was?.on){RMB.first=1;S.rmd={}}
 const ok=await rmApply();if(ok!==true&&yes){S.settings.rm={...S.settings.rm,on:0};toast(L('No se han podido activar los avisos en este ordenador','Reminders could not be turned on on this computer'));save();return false}save();return true}

/* La primera vez que se apunta algo con día, se pregunta una vez. Una tarjeta abajo a la derecha, que no tapa ni corta lo que se escribe. */
let rmAsked=0,rmCan=null; // si el sistema deja poner avisos
const rmLook=async()=>{try{rmCan=await inv('notice_ok')}catch(e){rmCan=false}return rmCan};
async function rmAsk(){if(rmAsked||!S||S.settings.rm||onPhone()&&!DROID||editing||!FOUND||$('#rmq')||!$('#mdl').hidden||$('#onb')&&!$('#onb').hidden)return;
 const t0=+startOf(Date.now()),it=rmItems().find(x=>x.d>t0&&S.notes[x.n].updated>RMB.born);if(!it)return;rmAsked=1;if(!DROID&&await rmLook()!==true||!S||S.settings.rm)return;
 const d=document.createElement('section');d.id='rmq';d.setAttribute('role','dialog');d.setAttribute('aria-label',L('Avisos','Reminders'));
 d.innerHTML=`<i>${sv(LEADI,20)}</i><div><b>${L('¿Te aviso antes?','Shall I remind you?')}</b><p>${L(DROID?'Un día antes de cada tarea, con una notificación, aunque Kerno esté cerrado.':'Un día antes de cada tarea, con un aviso del sistema. Kerno se queda junto al reloj cuando lo cierras y se abre con el ordenador, sin ventana.',DROID?'A day before each task, with a notification, even with Kerno closed.':'A day before each task, with a system notification. Kerno stays next to the clock when you close it and starts with the computer, without a window.')}</p><footer><button class="btn" data-rmq="0">${L('Ahora no','Not now')}</button><button class="btn pri" data-rmq="1">${L('Avisarme','Remind me')}</button></footer></div>`;
 document.body.append(d);
 d.addEventListener('click',async e=>{const b=e.target.closest('[data-rmq]');if(!b)return;d.remove();if(b.dataset.rmq==='1'){if(await rmTurn(1))toast(L('Avisos activados','Reminders are on'),{label:L('Ajustes','Settings'),fn:()=>settingsDialog('avisos')})}else{S.settings.rm={on:0};save()}});
 d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.querySelector('[data-rmq="0"]').click()}})}
RMB.born=Date.now();
let rmOn=false;
rmLook();
setInterval(()=>{if(!S)return;if(!rmOn){rmOn=true;if(S.settings.rm?.on)rmApply()}rmAsk()},1500);

/* ---------- en Ajustes ---------- */
SET_GROUPS[1][1].push(['avisos','Avisos']);SET_DESC.avisos='Kerno te avisa antes de lo que tienes que hacer.';SET_ICON.avisos=LEADI;
Object.assign(I18N,{'Avisos':'Reminders','Kerno te avisa antes de lo que tienes que hacer.':'Kerno reminds you before what you have to do.','Avisarme antes':'Remind me before','Con cuánto tiempo te avisa de esta tarea':'How long before it reminds you of this task'});
const RMO=()=>[['0',L('El mismo día','On the day')],['2h',L('2 horas antes','2 hours before')],['1d',L('1 día antes','1 day before')],['2d',L('2 días antes','2 days before')],['1w',L('1 semana antes','1 week before')]];
const rmTry=()=>{const t=addDays(Date.now(),1),x=L('Llamar al dentista','Call the dentist'),nx=new Date(addDays(t,1)).toLocaleDateString(LOC(),{weekday:'long'});return inv('notice_show',{id:'try',title:x,body:L('Mañana a las 17:00 · Así avisa Kerno','Tomorrow at 17:00 · This is how Kerno reminds you'),buttons:[['done',L('Hecha','Done')],['next',L('Pasar al ','Move to ')+nx]]})};
EXT.tab.avisos=({row})=>{const r=S.settings.rm,sw=(k,l,d,on)=>`<label class="sw"><span><b>${l}</b><small>${d}</small></span><input type="checkbox" data-rm="${k}"${on?' checked':''}><i></i></label>`;
 return `${sw('on',L('Avisarme de las tareas','Remind me of my tasks'),L('Con un aviso del sistema, aunque la ventana de Kerno esté cerrada: se queda junto al reloj.','With a system notification, even with Kerno’s window closed: it stays next to the clock.'),!!r?.on)}${r?.on?`${row(L('Cuándo','When'),`<select class="inp sm" data-rm="d" aria-label="${L('Cuándo','When')}">${RMO().map(([k,l])=>`<option value="${k}"${k===(r.d||RMDEF)?' selected':''}>${l}</option>`).join('')}</select>`,L('Si no tiene hora, al ponerte con el ordenador.','If it has no time, when you start using the computer.'))}${sw('a',L('Listo al encender el ordenador','Ready when the computer starts'),L('Kerno se abre sin ventana, para que no se pierda ningún aviso.','Kerno starts without a window, so that no reminder is missed.'),!!r.a)}`:''}${r?.on&&rmCan===false?`<p class="rmw">${sv('<path d="M12 4 3.500 19h17z"/><path d="M12 10v4M12 16.700v.1"/>',16)}<span>${DROID?L('Android tiene apagadas las notificaciones de Kerno. Actívalas en los ajustes del teléfono.','Android has Kerno’s notifications turned off. Turn them on in the settings of the phone.'):L('Windows tiene apagados los avisos de Kerno. Enciéndelos en Configuración › Sistema › Notificaciones.','Windows has Kerno’s notifications turned off. Turn them on in Settings › System › Notifications.')}</span></p>`:''}${row(L('Cómo es','What it looks like'),`<button class="btn sm" data-act="rmtry">${L('Probar un aviso','Try one')}</button>`,r?.on?L('¿No sale? Mira si está puesto «No molestar».','Nothing? Check whether “Do not disturb” is on.'):'')}
 <h3 style="margin-top:22px">${L('Para una tarea concreta','For one task')}</h3><p class="rmp">${L('Escribe el tiempo entre signos de igual, al lado de la tarea. También se elige en el menú de la tarea.','Write the time between equals signs, next to the task. You can also choose it in the menu of the task.')}</p>
 <div class="rmx">${[[L('Dentista el viernes a las 17:00 =2h=','Dentist on Friday at 17:00 =2h='),L('2 horas antes','2 hours before')],[L('Entregar el trabajo el lunes =2d=','Hand in the essay on Monday =2d='),L('2 días antes','2 days before')],[L('Vuelo el domingo a las 9:30 =1d= =3h=','Flight on Sunday at 9:30 =1d= =3h='),L('1 día y 3 horas antes','1 day and 3 hours before')],[L('Regar las plantas mañana =no=','Water the plants tomorrow =no='),L('sin aviso','no reminder')]].map(([a,b])=>`<div><code>${esc(a).replace(/(=[^=\s]+=)/g,'<b>$1</b>')}</code><span>${b}</span></div>`).join('')}</div>`};
EXT.act.rmtry=()=>rmTry();
{const was=EXT.after;EXT.after=(t,el,redraw)=>{was?.(t,el,redraw);if(t!=='avisos')return;const c0=rmCan;rmLook().then(c=>{if(c!==c0&&el.isConnected)redraw()});el.querySelectorAll('[data-rm]').forEach(i=>i.addEventListener('change',async e=>{e.stopPropagation();const k=i.dataset.rm;
 if(k==='on')await rmTurn(i.checked);else{S.settings.rm[k]=k==='a'?(i.checked?1:0):i.value;save();if(k==='a')await rmApply()}redraw()}))}}
{const i=CMDS.findIndex(c=>c.id==='repeat');CMDS.splice(i+1,0,{id:'remind',g:'Insertar',label:'Avisarme antes',d:'Con cuánto tiempo te avisa de esta tarea',kw:'aviso avisar recordar recordatorio notificacion alarma remind reminder notification alert before',gl:'◷',run:c=>{done(c.b,c.s);setTimeout(()=>{if(editing)commitEdit();const n=S.notes[cur],b=n?.blocks.find(x=>x.id===c.b.id),it=b&&itemFor(n,b,n.blocks.indexOf(b));if(it&&leadCan(it))leadAsk(it,blockEl(b.id));else toast(L('Ponle antes un día: «el viernes a las 5»','Give it a day first: “on Friday at 5”'))},30)}})}
css.textContent+=`
#rmq{position:fixed;right:20px;bottom:20px;z-index:var(--z-float);display:flex;gap:14px;width:min(384px,calc(100vw - 40px));box-sizing:border-box;padding:18px;border-radius:var(--r4);background:var(--bg3);box-shadow:var(--shadow),0 0 0 1px var(--line);color:var(--ink)}#rmq>i{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:var(--r3);background:var(--bg2);color:var(--ink-h)}#rmq b{display:block;font:600 14px/1.4 var(--sans);color:var(--ink-h)}#rmq p{margin:4px 0 14px;font:13px/1.5 var(--sans);color:var(--ink2)}#rmq footer{display:flex;gap:8px;justify-content:flex-end}
.rmw{display:flex;gap:10px;align-items:flex-start;margin:10px 0!important;padding:11px 14px;border-radius:var(--r3);background:var(--bg2);color:var(--ink)!important}.rmw svg{flex:none;margin-top:2px;color:var(--ink-h)}
.rmp{font-size:14px!important;line-height:1.5}#setp select[data-rm]{max-width:none;min-width:max-content}
.rmx{display:grid;border:1px solid var(--line2);border-radius:var(--r3);margin:10px 0 0}.rmx div{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 14px;padding:11px 14px}.rmx div+div{border-top:1px solid var(--line2)}.rmx code{flex:1 1 240px;background:none;padding:0;font:14px/1.45 var(--sans);color:var(--ink)}.rmx code b{font-weight:600;color:var(--acc-t);white-space:nowrap}.rmx span{font-size:13px;color:var(--ink2)}`;
