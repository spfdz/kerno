/* =====================================================================
   Kerno ordena solo: detecta tareas, fechas, importes, ideas y definiciones
   en el texto normal, sin IA ni conexión, y genera las vistas Hoy,
   Calendario, Tareas e Ideas.
   ===================================================================== */
Object.assign(I18N,{
 'Hoy':'Today','Calendario':'Calendar','Tareas':'Tasks','Ideas':'Ideas','Organizado':'Organized',
 'Atrasadas':'Overdue','Más adelante':'Later','Elegir un día':'Choose a day','Abre un calendario y escribe la fecha que elijas':'Opens a calendar and writes the date you choose','Escribe arriba lo que tengas que hacer, o pon una fecha en cualquier nota: aparecerá aquí el día que toca.':'Write above what you have to do, or put a date in any note: it will show up here on its day.','Escribe la primera arriba, o pon dos corchetes al empezar una línea en cualquier nota.':'Write the first one above, or start a line with two brackets in any note.','Apunta la primera arriba, o empieza una línea con «Idea:» en cualquier nota.':'Write the first one above, or start a line with “Idea:” in any note.','Próximos días':'Next days','Sin fecha':'No date','Por hacer':'To do','Hecho':'Done','Hechas':'Done',
 'Nada para hoy':'Nothing for today','Escribe «Llamar a Marta el viernes» en cualquier nota y aparecerá aquí.':'Write “Call Marta on Friday” in any note and it will show up here.',
 'Aún no hay ideas':'No ideas yet','Empieza una línea con «Idea:» y Kerno la guardará aquí.':'Start a line with “Idea:” and Kerno will keep it here.',
 'Sin tareas pendientes':'No pending tasks','Ninguna tarea hecha todavía':'No finished tasks yet',
 'Repaso':'Review','Repasar':'Review','Preparado para el examen':'Ready for the exam','Tarjetas listas para repasar':'Cards ready to review','Lo que recuerdas de lo estudiado':'How much you remember','tarjeta pendiente':'card due','tarjetas pendientes':'cards due','pendientes':'due','Preparado':'Ready','para el examen':'for the exam','de lo que has estudiado lo recuerdas ahora':'of what you studied is fresh right now',
 'Importes':'Amounts','Mes anterior':'Previous month','Mes siguiente':'Next month','Ir a hoy':'Go to today','Cerrar vista':'Close view','Nada este día':'Nothing on this day',
 '+ tarea':'+ task','+ tarjeta':'+ card','tarjeta':'card','Convertir en tarea':'Turn into a task','Crear tarjeta de repaso':'Create a review card','Quitar tarjeta':'Remove card','Tarjeta creada':'Card created','Tarjeta quitada':'Card removed','Ver en el calendario':'See in calendar',
 'Tarea completada':'Task completed','Tarea pendiente':'Task reopened','idea':'idea',
 'Compartir…':'Share…','Compartir nota':'Share note','Compartir':'Share','Copiar enlace':'Copy link','Descargar archivo':'Download file','Enlace copiado':'Link copied',
 'Quien abra el enlace o escanee el código podrá añadir esta nota a su Kerno. No pasa por ningún servidor: la nota viaja dentro del propio enlace.':'Anyone who opens the link or scans the code can add this note to their Kerno. No server involved: the note travels inside the link itself.',
 'Esta nota es demasiado larga para un código QR. Comparte el enlace o el archivo.':'This note is too long for a QR code. Share the link or the file instead.',
 'Las imágenes, audios y archivos solo viajan en el archivo .kerno.':'Images, audio and files only travel in the .kerno file.',
 'Te han compartido una nota':'Someone shared a note with you','Añadir a mis notas':'Add to my notes','Nota añadida a Compartidas':'Note added to Shared','Compartidas':'Shared','No se pudo abrir la nota compartida':'Could not open the shared note','bloques':'blocks','tarjetas':'cards',
 'Importar nota compartida…':'Import shared note…','Abre un archivo .kerno que te hayan enviado':'Open a .kerno file someone sent you','Crea un enlace, un QR o un archivo':'Create a link, a QR code or a file',
 'Nota de voz':'Voice note','Grabar audio':'Record audio','Graba una nota de voz':'Record a voice note','Grabando…':'Recording…','Listo para grabar':'Ready to record','Empezar a grabar':'Start recording','Detener':'Stop','Guardar':'Save','Cancelar':'Cancel',
 'No se pudo acceder al micrófono':'Could not access the microphone','Este navegador no puede grabar audio':'This browser cannot record audio','Nota de voz añadida':'Voice note added',
 'Reproducir':'Play','Pausar':'Pause','Archivo':'File','Adjuntar archivo':'Attach file','PDF, documentos, lo que quieras':'PDF, documents, anything','Abrir':'Open','Descargar':'Download','Archivo añadido':'File added','El archivo es demasiado grande (máx. 20 MB)':'The file is too large (max 20 MB)','Archivo no disponible':'File not available','Audio no disponible':'Audio not available',
 'Abrir Hoy':'Open Today','Tareas, fechas e ideas de todas tus notas':'Tasks, dates and ideas from all your notes',
 'KernoAI':'KernoAI','Próximamente en la app de escritorio':'Coming to the desktop app',
 'Una IA que funciona dentro de tu ordenador, sin internet y gratis. Ninguna nota sale de tu dispositivo.':'An AI that runs inside your computer, offline and free. No note ever leaves your device.',
 'Crear tarjetas de repaso a partir de tus apuntes':'Create review cards from your notes','Resumir una nota larga':'Summarize a long note','Preguntar sobre tus notas':'Ask questions about your notes','Ordenar mejor lo que escribes: tareas, fechas, ideas':'Sort what you write even better: tasks, dates, ideas','Transcribir notas de voz':'Transcribe voice notes',
 'Funciona con 4 GB de RAM; con 8 GB o más usa un modelo mejor.':'Works with 4 GB of RAM; with 8 GB or more it uses a better model.',
 'Ya en esta demo, Kerno ordena tus notas al momento con reglas, sin IA.':'In this demo, Kerno already organizes your notes instantly with rules, no AI needed.',
 'Organización automática':'Automatic organization','Detecta tareas, fechas, ideas y definiciones mientras escribes.':'Detects tasks, dates, ideas and definitions as you write.',
 'Sugerencias en las notas':'Suggestions in notes','Muestra pequeñas etiquetas junto a lo que Kerno detecta.':'Shows small labels next to what Kerno detects.',
 'Esta semana':'This week','ayer':'yesterday','mañana':'tomorrow','hoy':'today'
});

/* ---------- detector ---------- */
/*@ when.js */
/*@ repeat.js */
/*@ lead.js */
const VERBS=new Set(('llamar comprar enviar mandar pagar escribir revisar hacer preparar terminar acabar reservar pedir buscar recoger estudiar leer entregar contestar responder'+
 ' limpiar arreglar llevar traer devolver renovar apuntar confirmar organizar planificar avisar quedar visitar repasar practicar subir descargar instalar actualizar cancelar'+
 ' recordar acordarse apuntarse inscribirse matricularse imprimir regar sacar tirar remember print register sign water take'+
 ' call buy send pay write review finish book ask pick email read submit prepare fix clean bring return renew confirm organize plan tell meet visit practice upload download install update cancel order schedule check study').split(' '));
const EVW=/\b(reunion|cita|examen|cumpleanos|clase|entrega|vuelo|tren|dentista|medico|cena|comida|fiesta|boda|partido|entrevista|meeting|appointment|exam|birthday|class|deadline|flight|train|dentist|doctor|dinner|lunch|party|wedding|game|interview|call|launch|release|demo|presentation|webinar|workshop|concert|trip|delivery|premiere|lanzamiento|presentacion|concierto|viaje|excursion|taller|estreno|evento|plazo|vence|vacaciones|congreso|conferencia|feria|festival|holidays?|vacation|conference|fair)\b|\b(?:move[sd]?|moving|postponed|rescheduled|delayed|brought forward) (?:it |this )?(?:to|until)\b|\bse (?:mueve|pasa|aplaza|retrasa|adelanta|cambia) (?:al|a la|para el|hasta el)\b/;
const MONEY=/(?:(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s?(€|euros?|eur\b|\$|usd\b|£|dolares|dólares))|(?:([€$£])\s?(\d+(?:[.,]\d{1,2})?))/i;
const DEFRE=/^(.{2,60}?)\s+(es|son|era|significa|se define como|se llama|consiste en|is|are|means|refers to)\s+(.{6,})$/i;
// «el estreno es el viernes»: lo que se dice es cuándo, no qué
function onlyWhen(c){const m=stripInline(c).match(DEFRE);if(!m||/^(hoy|ayer|today|yesterday)$/i.test(m[1].trim()))return false;let x=m[3];parseWhen(x,Date.now()).sp.sort((a,b)=>b[0]-a[0]).forEach(([a,z])=>{x=x.slice(0,a)+x.slice(z)});return !nrm(x).replace(/\b(on|this|next|el|la|las|los|este|esta|proximo|proxima|que viene|at|a|the|by|para|antes|del|de)\b/g,'').replace(/[^\p{L}\d]/gu,'')}
function defOf(c){if(/::|\{\{|\?/.test(c))return null;const s=stripInline(c);const m=s.match(DEFRE);if(!m)return null;const L=m[1].trim(),w=L.split(/\s+/);if(w.length>6||/^(hoy|esto|eso|it|this|that|there|el problema|la idea)$/i.test(L))return null;if(/(^|\s)(mi|mis|tu|tus|nuestr[oa]s?|my|your|our|mejor|peor|mejores|peores|best|worst|favorit[oa]s?|favou?rites?)(\s|$)/i.test(L))return null; // una opinión no es una definición

 const term=L.replace(/^(el|la|los|las|un|una|the|a|an)\s+/i,'');const isEn=/^(is|are|means|refers to)$/i.test(m[2]);
 const qt=isEn?term:L.replace(/^(El|La|Los|Las|Un|Una)\s/,x=>x.toLowerCase());const q=isEn?`What ${/^are$/i.test(m[2])?'are':'is'} ${qt}?`:`¿Qué ${/^son$/i.test(m[2])?'son':'es'} ${qt}?`;return {q,a:m[3].trim().replace(/[.]$/,''),term}}
const stripInline=s=>noLead(s).replace(/\*\*|==|~~|`/g,'').replace(/(^|\s)\*(\S)/g,'$1$2').replace(/\[\[(.+?)\]\]/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
function detectBlock(n,b,i){if(i===0||!S.settings.auto||b.nd===b.text||ofGuide(n,b))return null;const inf=infoOf(b,i);if(['code','math','img','table','hr','aud','file','h1','h2','h3'].includes(inf.type))return null;
 const c0=(inf.content??b.text).trim(),al=leadsOf(c0),c=al?noLead(c0):c0;if(!c||c.length>400)return null;const low=nrm(c);
 // «mañana» y «3 de enero» se cuentan desde el día en que se escribieron, no desde hoy
 const {w,rep}=whenOf(c,b.ref||n.updated||Date.now());if((w.rel||w.ny)&&!b.ref)b.ref=+startOf(n.updated||Date.now());const am=c.match(MONEY);
 const it={n:n.id,b:b.id,text:c,d:w.d?+startOf(w.d):null,t:w.t,amt:am?am[0].trim():null,...(al?{al}:{})};if((w.sp.length||rep)&&!w.whole)it.clean=noWhen(c,rep?[...w.sp,rep.sp]:w.sp);
 const first=nrm((it.clean||c).replace(/^(todo|pendiente)\s*[:\-]\s*/i,'')).match(/^([a-z]+)/);
 if(inf.type==='task'){it.k='task';it.done=inf.checked;it.explicit=1;if(rep&&!it.done){it.rep=rep;it.d=it.nx=repKeep(b,rep,w.d);it.rd=b.rd;it.dh=b.dh;const o=repOn(b);if(o){it.done=true;it.d=o.d}}return it}
 // una clase o una cita de cada semana no se marca: sale en su día, siempre el próximo
 if(rep&&(it.t||EVW.test(low))&&c.length<=140&&!/[?¿]/.test(c)&&!(first&&VERBS.has(first[1]))){let d=repFirst(rep,w.d||b.ref||n.updated||Date.now());const t0=+startOf(Date.now());for(let k=0;k<4000&&d<t0;k++)d=repStep(rep,d);it.k='event';it.rep=rep;it.d=d;return it}
 if(/^(todo|pendiente)\s*[:\-]/i.test(c)||(first&&VERBS.has(first[1])&&c.length<=140&&!/[?¿]/.test(c))){it.k='task';it.done=false;return it}
 if(it.d&&(it.t||w.whole||EVW.test(low)||w.abs)){it.k='event';return it}
 if(/^(idea|💡)\s*[:\-–]/i.test(c)||/(^|\s)#ideas?\b/i.test(c)){it.k='idea';return it}
 if(it.d&&onlyWhen(c)){it.k='event';return it}
 const df=(inf.type==='p'||inf.type==='bullet')&&defOf(c);if(df){it.k='def';it.q=df.q;it.a=df.a;it.on=!!b.ac;return it}
 if(it.amt){it.k='money';return it}
 return null}
const DET=new Map();
// «Lunes 22 de diciembre»: las tareas de debajo son de ese día
const HDAY=/^(lunes|martes|miercoles|jueves|viernes|sabado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b.*\d/;
const HBC=new WeakMap();function headDay(b,t,n){if(!HDAY.test(nrm(t))){HBC.delete(b);return null}const o=HBC.get(b);if(o!=null&&o!==t&&dayWords(o)!==dayWords(t))delete b.ref;HBC.set(b,t);const w=parseWhen(stripInline(t),b.ref||n.updated||Date.now());if((w.rel||w.ny)&&!b.ref)b.ref=+startOf(n.updated||Date.now());return w.d?+startOf(w.d):null}
// cada bloque se analiza una vez y se vuelve a mirar solo si cambia
const DBC=new WeakMap();
function noteItems(n){if(lkShut(n))return [];const c=DET.get(n.id);const day=+startOf(Date.now());const key=n.updated+'|'+n.blocks.length+'|'+LANG+'|'+S.settings.auto;if(c&&c.k===key&&c.day===day)return c.v;const v=[],m=new Map(),g=+startOf(n.updated||Date.now())+'|'+day+'|'+LANG+'|'+S.settings.auto+'|'+n.id;
 let hd=null;n.blocks.forEach((b,i)=>{if(i&&isTbl(b)){if(S.settings.auto)v.push(...tblItems(n,b,i));return}const hm=i&&b.text.match(/^#{1,3} (.+)/);if(hm)hd=headDay(b,hm[1],n);if(b.mv)return;let h=i&&DBC.get(b);if(!h||h.text!==b.text||h.ref!==b.ref||h.ac!==b.ac||h.nx!==b.nx||h.g!==g){// si se cambia «mañana» por «viernes», el día se cuenta desde hoy y no desde que se escribió la primera vez
  if(h&&b.ref&&h.text!==b.text&&dayWords(h.text)!==dayWords(b.text))delete b.ref;const it=detectBlock(n,b,i);h={text:b.text,ref:b.ref,ac:b.ac,nx:b.nx,g,it};if(i)DBC.set(b,h)}if(h.it){const it={...h.it};if(hd&&!it.d&&it.k==='task'&&it.explicit){it.d=hd;it.inh=1}v.push(it);if(!m.has(b.id))m.set(b.id,it)}});DET.set(n.id,{k:key,v,m,day});return v}
// los pasos de la guía no son tareas de nadie
const allItems=()=>notesList().flatMap(noteItems);
/* Con miles de notas, buscar de golpe sus fechas y tareas pararía Kerno un momento al abrirlo: se hace a ratos.
   Hasta que acaba, la barra lateral no dice cuántas cosas hay para hoy. */
let FOUND=false;
function findItems(done){const ids=Object.keys(S.notes);let k=0;FOUND=false;const step=()=>{if(!S)return;const end=performance.now()+10;
 while(k<ids.length&&performance.now()<end){const n=S.notes[ids[k++]];if(n&&!isEmpty(n))noteItems(n)}if(k<ids.length)setTimeout(step);else{FOUND=true;done()}};step()}
function itemFor(n,b,i){noteItems(n);return DET.get(n.id).m.get(b.id)||null}
function dayLabel(d,short){const t=+startOf(Date.now()),k=Math.round((d-t)/DAY);if(k===0)return tr('Hoy');if(k===1)return tr('Mañana');if(k===-1)return tr('Ayer');
 const o=short?{weekday:'short',day:'numeric',month:'short'}:{weekday:'long',day:'numeric',month:'long'};const x=new Date(d);if(x.getFullYear()!==new Date().getFullYear()&&!(short&&Math.abs(k)<180))o.year='numeric';return x.toLocaleDateString(LOC(),o)}
Object.assign(I18N,{'Mañana':'Tomorrow','Ayer':'Yesterday','Ordenar y filtrar':'Sort and filter','Mostrar solo':'Show only','Desde':'From','Hasta':'To','Contiene…':'Contains…','Quitar todos los filtros':'Remove all filters','Quitar filtro':'Remove filter','Cambiar el filtro':'Change the filter','Vacías':'Empty','vacías':'empty','nada':'nothing','Marcadas':'Ticked','Sin marcar':'Not ticked','marcadas':'ticked','sin marcar':'not ticked','fila':'row','filas':'rows',
 'Menor a mayor':'Smallest first','Mayor a menor':'Largest first','Más antigua primero':'Oldest first','Más reciente primero':'Newest first','Sin marcar primero':'Not ticked first','Marcadas primero':'Ticked first','Por orden de avance':'By progress','Al revés':'Reversed','De la A a la Z':'A to Z','De la Z a la A':'Z to A',
 '1 fila oculta por el filtro':'1 row hidden by the filter','filas ocultas por el filtro':'rows hidden by the filter','Mostrar todas':'Show all','Hacer un gráfico':'Make a chart','Añadir un gráfico debajo, enlazado a la tabla':'Add a chart below, linked to the table','Cambiar la tabla por un gráfico':'Turn the table into a chart','Se ha quitado 1 texto para poner casillas':'1 text was removed to add checkboxes','Se han quitado los textos para poner casillas':'Texts were removed to add checkboxes',
 'Guardar o copiar como imagen':'Save or copy as an image','Guardar como imagen':'Save as an image','Copiar imagen':'Copy image','Imagen copiada':'Image copied','No se ha podido crear la imagen del gráfico':'The chart image could not be created','No se ha podido copiar. Prueba a guardarla como imagen.':'Could not copy. Try saving it as an image.','Datos propios':'Its own data','Una tabla de la nota':'A table in the note','Se actualiza solo cuando cambias la tabla':'It updates when you change the table','filas más':'more rows','Se guarda todo lo que hay en esta nota para empezar otras iguales.':'Everything in this note is saved so you can start others like it.','Para qué sirve (opcional)':'What it is for (optional)','Ya tienes una plantilla con ese nombre: se cambiará por esta.':'You already have a template with that name: it will be replaced by this one.','Cambiar plantilla':'Replace template','Guardar plantilla':'Save template','Plantilla cambiada':'Template replaced','(copia)':'(copy)','Cambiar nombre':'Rename','Haz los cambios y guárdala otra vez como plantilla':'Make your changes and save it as a template again','Crear una con la nota abierta':'Create one from the open note','Crear tu primera plantilla':'Create your first template','Crear otra plantilla':'Create another template','Escribe una nota y elige «Guardar como plantilla» en su menú o con /':'Write a note and choose "Save as template" in its menu or with /','Opciones':'Options','Copia guardada en «Mis plantillas»':'Copy saved in "My templates"','Plantilla duplicada':'Template duplicated','Plantilla eliminada':'Template deleted','Ver':'View','se ven':'showing','Otros':'Others','Tabla':'Table','Gráfico':'Chart'});
const ICK={rep:sv(REPI,13),cal:sv('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',13),bulb:sv('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',13),card:sv('<rect x="3" y="6" width="14" height="13" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v11"/>',13),chk:sv('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12.5l2.6 2.6L16 9.5"/>',13),sun:sv('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',16)};
function chipFor(n,b,i){if(!S.settings.auto||S.settings.chips===false||mode!=='write'||n.id!==cur)return '';const it=itemFor(n,b,i);if(!it)return '';
 const over=it.d&&!it.done&&it.d<+startOf(Date.now());
 if(it.inh)return '';if((it.k==='task'||it.k==='event')&&it.d)return `<button class="kc kc-d${over?' late':''}${it.done&&!it.rep?' dn':''}" data-kc="cal" data-d="${it.nx||it.d}" tabindex="-1" title="${it.rep?esc(repText(it.rep).replace(/^./,x=>x.toUpperCase()))+(it.dh?.length?' · '+LX(`hecha ${it.dh.length} ${it.dh.length===1?'vez':'veces'}`,`done ${it.dh.length} ${it.dh.length===1?'time':'times'}`):''):LX('Cambiar el día','Change the day')}">${it.rep?ICK.rep:ICK.cal}<span>${esc(it.nx&&it.done?LX('vuelve ','back ')+repDay(it.nx):dayLabel(it.d,true)+(it.t?' · '+it.t:''))}</span></button>`;
 if(it.k==='task'&&!it.explicit)return `<button class="kc kc-s" data-kc="task" tabindex="-1" title="${tr('Convertir en tarea')}">${tr('+ tarea')}</button>`;
 if(it.k==='def')return n.lk?'':it.on?`<button class="kc kc-on" data-kc="card" tabindex="-1" title="${tr('Quitar tarjeta')}">${ICK.card}<span>${tr('tarjeta')}</span></button>`:`<button class="kc kc-s" data-kc="card" tabindex="-1" title="${tr('Crear tarjeta de repaso')}">${tr('+ tarjeta')}</button>`;
 if(it.k==='idea')return `<span class="kc kc-i">${ICK.bulb}<span>${tr('idea')}</span></span>`;
 return ''}
$('#blocks').addEventListener('click',e=>{const ld=e.target.closest('[data-ld]');if(ld&&EXT.lead&&mode==='write'){const bl=ld.closest('.blk'),n=S.notes[cur],b=n?.blocks.find(x=>x.id===bl?.dataset.id),it=b&&!isTbl(b)&&itemFor(n,b,n.blocks.indexOf(b));if(it&&leadCan(it)){e.preventDefault();e.stopPropagation();return leadAsk(it,ld)}}const k=e.target.closest('.kc[data-kc]');if(!k)return;e.preventDefault();e.stopPropagation();const blk=k.closest('.blk');const n=S.notes[cur];const b=n&&n.blocks.find(x=>x.id===blk.dataset.id);if(!b)return;
 if(k.dataset.kc==='cal'){const it=itemFor(n,b,n.blocks.indexOf(b));dayPick(k,+k.dataset.d,d=>{const undo=moveItem(it,d);if(undo)toast(d?LX(`Pasa a ${dayIn(d)}`.replace(' a el ',' al '),`Moved to ${dayIn(d)}`):LX('Sin fecha','No date'),{label:'Deshacer',fn:undo})},{more:[LX('Ver en el calendario','See it in the calendar'),()=>openView('cal',{day:+k.dataset.d})],rep:it.tbl?null:{now:it.rep,dh:it.dh,set:(r,d)=>repPick(n,b,r,d)},lead:leadCan(it)?leadOpts(it):null});return}
 if(k.dataset.kc==='task'){b.text='- [ ] '+b.text.replace(/^[-*]\s/,'');touch();renderNote();return}
 if(k.dataset.kc==='card'){b.ac=!b.ac;touch();renderNote();renderSidebar();toast(b.ac?'Tarjeta creada':'Tarjeta quitada');return}},true);
Object.assign(I18N,{'Tarea creada':'Task created'});
