/* ---------- tema ---------- */
const effDark=()=>S?.settings.theme==='dark'||(S?.settings.theme!=='light'&&(document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches)));
function applyTheme(){const t=S.settings.theme,r=document.documentElement;r.classList.toggle('k-light',t==='light');r.classList.toggle('k-dark',t==='dark');if(r.dataset.theme&&(t==='light'||t==='dark'))r.dataset.theme=t;syncKD();moveInd()}
new MutationObserver(()=>{if(S&&(S.settings.theme==='light'||S.settings.theme==='dark')&&document.documentElement.dataset.theme&&document.documentElement.dataset.theme!==S.settings.theme)document.documentElement.dataset.theme=S.settings.theme}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function syncKD(){document.documentElement.classList.toggle('kd',!!effDark())}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>syncKD());new MutationObserver(()=>syncKD()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
function toggleTheme(origin){themeTo(effDark()?'light':'dark',origin||(onPhone()?[...document.querySelectorAll('[data-phm],#pt [data-pt=more]')].find(b=>b.getBoundingClientRect().width&&b.offsetParent):$('#themeB')))}
let THT=null; // el cambio que se está viendo
function themeTo(next,origin){if(next===S.settings.theme&&next!=='system'){applyTheme();return}
 const apply=()=>{S.settings.theme=next;applyTheme();renderSidebar();const ic=$('#themeB svg');if(ic)ic.classList.add('swap');document.querySelectorAll('.sg[data-key=theme] button,.sg[data-ob=theme] button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===next)))};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // otro cambio mientras se ve el primero: Chromium se puede cerrar si se encadenan, así que este va sin animación
 if(THT){apply();save();return}
 if(!document.startViewTransition||reduce){const r=document.documentElement;r.classList.add('theming');apply();setTimeout(()=>r.classList.remove('theming'),450)}
 else circleTo(apply,origin);
 save()}

/* El círculo que se abre desde el botón. Son dos fotos de la pantalla, la de antes y la de ahora: la nueva va dentro de un
   redondel que crece, y dentro de él encoge lo mismo para no moverse. Solo hay transformaciones, así que lo hace la tarjeta
   gráfica sin volver a dibujar nada, también en un móvil modesto. */
function circleTo(apply,origin){const r=document.documentElement,b=origin?.isConnected&&origin.getBoundingClientRect?.(),x=b?.width?b.left+b.width/2:innerWidth/2,y=b?.width?b.top+b.height/2:innerHeight/2,R=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+2;
 for(const [k,v] of [['--vx',x],['--vy',y],['--vr',R]])r.style.setProperty(k,v+'px');
 const end=()=>{THT=null;r.classList.remove('vt','vn');for(const k of ['--vx','--vy','--vr'])r.style.removeProperty(k)};
 r.classList.add('vt');
 try{const t=THT=document.startViewTransition(()=>{r.classList.add('vn');apply()});t.finished.then(end,end);
  t.ready.then(()=>{const N=48,S1=[...Array(N+1)].map((_,i)=>{const k=i/N;return .015+.985*(k*k*(3-2*k)*.6+(1-(1-k)**2)*.4)}),o={duration:onPhone()?440:520,easing:'linear',fill:'both'};
   r.animate(S1.map(s=>({transform:`scale(${s})`})),{...o,pseudoElement:'::view-transition-group(knew)'});r.animate(S1.map(s=>({transform:`scale(${1/s})`})),{...o,pseudoElement:'::view-transition-new(knew)'})}).catch(()=>{})}
 catch(e){end();apply()}}
