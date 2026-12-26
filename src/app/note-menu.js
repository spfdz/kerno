/* ---------- menú contextual y arrastrar a la papelera ---------- */
/* una lista que se usa muchas veces (la compra, la maleta, una receta) vuelve a empezar sin marcas */
const TICKED=/^(\s*(?:[-*] )?)\[[xX]\]/;
const hasTicks=n=>n.blocks.some(b=>isTbl(b)?tblData(b).ct.some((t,c)=>t==='check'&&tblData(b).rows.slice(1).some(r=>checkOn(r[c]))):TICKED.test(b.text)||(CHRE.test(b.text)&&/^- \[[xX]\]/m.test(b.text)));
function untickAll(id){const n=S.notes[id];if(!n)return;if(id===cur&&editing)commitEdit();if(!hasTicks(n))return toast(tr('No hay nada marcado'));const old=copyB(n.blocks);
 n.blocks.forEach(b=>{if(isTbl(b)){const {rows,ct}=tblData(b);if(ct.includes('check')){if(!Array.isArray(b.ct)||!b.ct.length)b.ct=ct.slice();b.text=tableToMd(rows.map((r,i)=>i?r.map((x,c)=>ct[c]==='check'?'':x):r))}}else if(CHRE.test(b.text))b.text=b.text.replace(/^- \[[xX]\]/gm,'- [ ]');else b.text=b.text.replace(TICKED,'$1[ ]')});
 const put=()=>{syncCalcs(n);syncLinks(n);DET?.delete?.(n.id);if(id===cur){touch();renderNote()}else{stamp(n);save()}renderSidebar();refreshView()};put();toast(tr('Todo sin marcar'),{label:tr('Deshacer'),fn:()=>{n.blocks=old;put()}})}
function noteMenu(at,id){const n=S.notes[id];if(!n||SEL.on)return;if(lkShut(n)){popMenu(at,lkMenu(id));if(onPhone())phPeek(id);return}const L=[
 {label:'Abrir',fn:()=>openNote(id)},
 {label:n.pinned?'Desfijar':'Fijar',fn:()=>{flagNote(n,'pinned',!n.pinned);save();renderList();renderSidebar();refreshView();toast(n.pinned?'Nota fijada':'Nota desfijada')}},
 {label:'Compartir…',fn:()=>shareDialog(id)},
 {label:n.icon?tr('Cambiar icono…'):tr('Añadir icono…'),fn:()=>{if(cur!==id)openNote(id);setTimeout(()=>iconMenu($('#ncov [data-icn]')||$('#blocks')),60)}},
 {label:n.folder?LX('Mover a otra carpeta…','Move to another folder…'):LX('Meter en una carpeta…','Put in a folder…'),fn:()=>moveDialog(id)},
 ...(n.folder?[{label:LX('Sacar de la carpeta','Take out of the folder'),fn:()=>bkPut([n],'')}]:[]),
 {label:'Duplicar',fn:()=>{dupNote(n);save();renderList();refreshView();toast('Nota duplicada')}},
 {label:n.per?LX('Dejar de repetir','Stop repeating'):LX('Repetir cada semana o mes…','Repeat every week or month…'),fn:()=>repeatDialog(id)},
 ...(hasTicks(n)?[{label:tr('Desmarcar todo'),fn:()=>untickAll(id)}]:[]),
 ...(document.body.classList.contains('lp-open')||selPage()?[{label:LX('Seleccionar notas','Select notes'),fn:()=>selStart(id)}]:[]),
 {label:'Copiar enlace',fn:()=>{navigator.clipboard?.writeText('[['+titleOf(n)+']]').then(()=>toast('Enlace copiado'),()=>toast('No se pudo copiar'))}},
 {label:'Exportar a Markdown',fn:()=>{const md=mdOut(n);saveFile(safeName(titleOf(n))+'.md',md,md)}},
 {label:'Exportar a PDF',fn:async()=>saveFile(safeName(titleOf(n))+'.pdf',await pdfBlob(n))},
 ...lkItems(n),
 {label:n.arch?tr('Sacar del archivo'):tr('Archivar'),fn:()=>archNote(id,!n.arch)},
 {label:'Mover a la papelera',danger:1,fn:()=>trashNote(id)}];popMenu(at,onPhone()?phNoteItems(id,L):L);if(onPhone())phPeek(id)}
$('#lp').addEventListener('contextmenu',e=>{const li=e.target.closest('.li[data-id]');if(li){e.preventDefault();noteMenu({x:e.clientX,y:e.clientY},li.dataset.id);return}const tr=e.target.closest('.li.tr');if(tr){e.preventDefault();const id=tr.querySelector('[data-res]').dataset.res;popMenu({x:e.clientX,y:e.clientY},[{label:'Restaurar',fn:()=>animRestore(id,tr)},{label:'Eliminar para siempre',danger:1,fn:()=>tr.querySelector('[data-kill]').click()}])}});
$('#sb').addEventListener('contextmenu',e=>{const f=e.target.closest('[data-folder]');if(f){e.preventDefault();folderMenu({dataset:{fmenu:f.dataset.folder},x:e.clientX,y:e.clientY});return}const pn=e.target.closest('[data-pn]');if(pn){e.preventDefault();noteMenu({x:e.clientX,y:e.clientY},pn.dataset.pn)}});
$('#lp').addEventListener('dragstart',e=>{if(e.target.closest?.('.li[data-id]'))document.body.classList.add('dragnote')});
addEventListener('dragend',()=>{document.body.classList.remove('dragnote');document.querySelectorAll('.drop').forEach(x=>x.classList.remove('drop'))});
$('#sb').addEventListener('dragover',e=>{const t=e.target.closest?.('#trashB');if(!t||!document.body.classList.contains('dragnote'))return;e.preventDefault();e.dataTransfer.dropEffect='move';t.classList.add('drop')});
$('#sb').addEventListener('dragleave',e=>{const t=e.target.closest?.('#trashB');if(t&&!t.contains(e.relatedTarget))t.classList.remove('drop')});
$('#sb').addEventListener('drop',e=>{const t=e.target.closest('#trashB');if(!t)return;e.preventDefault();e.stopPropagation();const id=e.dataTransfer.getData('text/kerno-note');document.body.classList.remove('dragnote');t.classList.remove('drop');if(S.notes[id])trashNote(id)},true);
