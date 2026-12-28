/* ---------- la vibración ----------
   Pocas y siempre con un motivo: el dedo nota lo que el ojo aún no ha visto. Cada una tiene un sentido, igual en toda la app:
   tap   se ha pulsado algo que cambia de sitio (el botón +)
   hold  ya puedes soltar: se ha abierto un menú o se ha cogido algo
   tick  un paso: el dedo pasa por encima de algo que cuenta
   ok    hecho: una tarea marcada, el dictado que empieza a escuchar
   no    eso no era: una contraseña que no es
   En la app la da el motor del teléfono con sus propios golpes (KernoPlugin.kt), aunque en Android esté quitada la vibración
   al tocar: quien no la quiera la quita aquí, en Ajustes › General. */
const BUZZ = { tap: 14, hold: 30, tick: 10, ok: [12, 50, 22], no: [20, 60, 20, 60, 20] };
let bzT = 0;
function buzz(k) {
  if (!S ? k !== 'no' : S.settings.buzz === false) return;
  if (!matchMedia('(pointer:coarse)').matches) return;
  const t = performance.now();
  if (t - bzT < (k === 'tick' ? 45 : 25)) return; // dos seguidas se notan como un zumbido
  bzT = t;
  if (EXT.buzz) EXT.buzz(k); else try { navigator.vibrate?.(BUZZ[k]); } catch (e) { /* dentro de otra página no siempre se puede */ }
}
/* marcar y desmarcar una tarea, esté donde esté */
document.addEventListener('click', e => {
  const c = e.target.closest?.('[role=checkbox]');
  if (c && !c.closest('.cx-r,[data-sel]')) buzz(c.getAttribute('aria-checked') === 'true' ? 'tick' : 'ok');
}, true);
// al encenderla, se prueba
document.addEventListener('change', e => { if (e.target.dataset?.key === 'buzz' && e.target.checked) setTimeout(() => buzz('hold')); });
