/* ---------- tamaño de la nota ---------- */
/* Ctrl y la rueda, Ctrl con + y −, o pellizcar: crece la nota entera (texto, tablas, gráficos e imágenes) y se
   recoloca para no tener que moverse de lado. Las barras y los menús se quedan como están. */
const ZS = [0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5];
const zNow = () => S?.settings?.zoom || 1;
// cuánto está ampliado un elemento: hace falta para pasar de píxeles de pantalla a los de la nota
const zOf = el => (el?.closest?.('#ed') ? zNow() : 1);
const applyZoom = () => document.documentElement.style.setProperty('--z', zNow());
let ZSAVE, ZHIDE;
function setZoom(z, at) {
  z = Math.round(Math.max(ZS[0], Math.min(ZS.at(-1), z)) * 100) / 100;
  if (Math.abs(z - 1) < 0.02) z = 1;
  if (mode === 'write' && z !== zNow()) {
    // lo que hay bajo el ratón (o la línea que se escribe) no se mueve de sitio
    const m = $('#main'), box = m.getBoundingClientRect(), L = [...document.querySelectorAll('#blocks > .blk:not(.hid)')];
    const el = (at && document.elementFromPoint(at.x, at.y)?.closest?.('#blocks > .blk')) || (editing && blockEl(editing)) || L.find(x => x.getBoundingClientRect().bottom > box.top + 70);
    const r0 = m.scrollTop > 4 || at ? el?.getBoundingClientRect() : null, y = r0 && (at ? at.y : Math.max(box.top + 70, r0.top)), f = r0?.height ? (y - r0.top) / r0.height : 0;
    S.settings.zoom = z;
    applyZoom();
    if (r0) { const r = el.getBoundingClientRect(); m.scrollTop += r.top + f * r.height - y; }
    chFitAll($('#blocks'));
    if (CHA?.inp) chPlace();
    closeMenu();
    $('#selbar').hidden = true;
    clearTimeout(ZSAVE);
    ZSAVE = setTimeout(save, 400);
  } else { S.settings.zoom = z; applyZoom(); save(); }
  zoomPill();
}
/* al tamaño siguiente de la lista: 100, 110, 125, 150… */
const zoomStep = (d, at) => { const z = zNow(); setZoom(d > 0 ? ZS.find(x => x > z + 0.005) || ZS.at(-1) : [...ZS].reverse().find(x => x < z - 0.005) || ZS[0], at); };
/* cuánto está ampliada, un momento, con lo justo para seguir o volver a lo normal */
function zoomPill() {
  let p = $('#zoomb');
  if (!p) {
    p = document.createElement('div');
    p.id = 'zoomb';
    p.setAttribute('role', 'status');
    p.innerHTML = `<button data-z="-1">${sv('<path d="M6 12h12"/>', 15)}</button><b></b><button data-z="1">${sv('<path d="M12 6v12M6 12h12"/>', 15)}</button><button data-z="0"></button>`;
    document.body.append(p);
    p.addEventListener('mousedown', e => e.preventDefault());
    p.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) b.dataset.z === '0' ? setZoom(1) : zoomStep(+b.dataset.z); });
  }
  const z = zNow(), B = p.querySelectorAll('button');
  p.querySelector('b').textContent = fmtPct(z * 100);
  B[0].setAttribute('aria-label', LX('Reducir la nota', 'Make the note smaller'));
  B[1].setAttribute('aria-label', LX('Ampliar la nota', 'Make the note bigger'));
  B[0].disabled = z <= ZS[0];
  B[1].disabled = z >= ZS.at(-1);
  B[2].textContent = LX('Restablecer', 'Reset');
  B[2].hidden = z === 1;
  p.classList.add('on');
  clearTimeout(ZHIDE);
  const hide = () => { ZHIDE = setTimeout(() => (p.matches(':hover') ? hide() : p.classList.remove('on')), 1800); };
  hide();
  const s = $('#setp [data-zst] b');
  if (s) s.textContent = fmtPct(z * 100);
}
/* la rueda da pasos; un panel táctil manda muchos movimientos pequeños y crece poco a poco */
{
  let acc = 0, t = 0;
  addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey) || !S || mode !== 'write' || !e.target.closest?.('#main')) return;
    e.preventDefault();
    const at = { x: e.clientX, y: e.clientY }, dy = e.deltaMode ? e.deltaY * 40 : e.deltaY;
    if (Math.abs(dy) >= 40) { if (e.timeStamp - t > 45) { t = e.timeStamp; zoomStep(dy < 0 ? 1 : -1, at); } return; }
    acc += dy;
    if (Math.abs(acc) >= 2) { setZoom(zNow() * Math.exp(-acc * 0.01), at); acc = 0; }
  }, { passive: false });
}
/* con dos dedos en una pantalla táctil */
{
  let P = null;
  const far = T => Math.hypot(T[0].clientX - T[1].clientX, T[0].clientY - T[1].clientY), mid = T => ({ x: (T[0].clientX + T[1].clientX) / 2, y: (T[0].clientY + T[1].clientY) / 2 });
  addEventListener('touchstart', e => { P = e.touches.length === 2 && mode === 'write' && e.target.closest?.('#main') ? { d: far(e.touches), z: zNow() } : null; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!P || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const z = Math.round(P.z * (far(e.touches) / P.d) * 20) / 20;
    if (z !== zNow()) setZoom(z, mid(e.touches));
  }, { passive: false });
  addEventListener('touchend', () => { P = null; }, { passive: true });
}
/* en la app, Ctrl con +, − y 0; en la web esas teclas son del navegador */
if (window.__TAURI__) addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || !S || mode !== 'write' || VW.open) return;
  const d = /^[+=]$/.test(e.key) || e.code === 'NumpadAdd' ? 1 : /^[-_]$/.test(e.key) || e.code === 'NumpadSubtract' ? -1 : e.key === '0' || e.code === 'Numpad0' ? 0 : null;
  if (d == null) return;
  e.preventDefault();
  d ? zoomStep(d) : setZoom(1);
}, true);
