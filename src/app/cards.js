/* ---------- tarjetas y repetición espaciada ---------- */
function cardsOf(n){const out=[];if(n.lk)return out;n.blocks.forEach((b,i)=>{if(i===0)return;const inf=infoOf(b,i);if(['code','math','img','table','hr','aud','file'].includes(inf.type))return;const c=inf.content??b.text;
 if(b.ac&&!c.includes('::')&&typeof defOf==='function'){const df=defOf(c);if(df)out.push({id:'a'+hash(n.id+'|'+df.q),kind:'qa',note:n.id,block:b.id,q:df.q,a:df.a})}
 if(!c.includes('`')){let m;
  if(m=c.match(CARD3)){const q=m[1].trim(),a=m[2].trim();out.push({id:'q'+hash(n.id+'|'+q),kind:'qa',note:n.id,block:b.id,q,a});out.push({id:'r'+hash(n.id+'|'+a),kind:'qa',rev:1,note:n.id,block:b.id,q:a,a:q})}
  else if(m=c.match(CARD))out.push({id:'q'+hash(n.id+'|'+m[1].trim()),kind:'qa',note:n.id,block:b.id,q:m[1].trim(),a:m[2].trim()});
  else if((m=c.match(CARDM))&&(n.blocks[i+1]?.indent||0)>(b.indent||0))out.push({id:'q'+hash(n.id+'|'+m[1].trim()),kind:'qa',multi:1,note:n.id,block:b.id,q:m[1].trim(),a:''})}
 let k=0;for(const mm of c.matchAll(/\{\{(.+?)\}\}/g)){out.push({id:'c'+hash(n.id+'|'+c.replace(/\{\{|\}\}/g,'')+'|'+k),kind:'cloze',note:n.id,block:b.id,text:c,idx:k,ans:mm[1]});k++}});return out}
const cardsIn=memoN(cardsOf),allCards=()=>notesList().flatMap(n=>n.lk?[]:cardsIn(n));
const isDue=c=>{const s=S.srs[c.id];return !s||s.due<=Date.now()};
const dayStart=()=>{const d=new Date();d.setHours(0,0,0,0);return +d};
function dueCards(){const all=allCards(),now=Date.now();const seen=all.filter(c=>S.srs[c.id]&&S.srs[c.id].due<=now);const fresh=all.filter(c=>!S.srs[c.id]);const lim=S.settings.newPerDay;const t0=dayStart();const newToday=new Set(S.log.filter(l=>l.t>=t0&&l.n).map(l=>l.id)).size;return [...seen,...(lim>0?fresh.slice(0,Math.max(0,lim-newToday)):fresh)]}
/* FSRS-5: el mismo algoritmo moderno que usa Anki. Calcula para cada tarjeta su estabilidad (cuántos días la recuerdas) y su dificultad. */
const FW=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621];
const F_DEC=-0.5,F_FAC=19/81,clampD=d=>Math.min(10,Math.max(1,d));
const fR=(t,st)=>Math.pow(1+F_FAC*t/st,F_DEC);
const fD0=G=>clampD(FW[4]-Math.exp(FW[5]*(G-1))+1);
const targetR=()=>Math.min(.97,Math.max(.7,(S.settings.retention||90)/100));
const fIvl=st=>Math.min(36500,Math.max(1,Math.round(st/F_FAC*(Math.pow(targetR(),1/F_DEC)-1))));
function srsState(p){if(!p)return null;if(p.st!=null)return p;const ivl=Math.max(.5,p.ivl||0);const e=p.ease||2.5;return {st:ivl,df:clampD(10-(e-1.3)/1.2*5),last:(p.due||Date.now())-ivl*DAY,reps:p.reps||0,lapses:0,due:p.due}}
function recallNow(p){const s=srsState(p);if(!s||!s.last)return null;return fR(Math.max(0,(Date.now()-s.last)/DAY),s.st)}
let EXC=null; // el examen de la tarjeta que se está repasando
function examCap(due){const ex=EXC||S.settings.exam;if(!ex)return due;const t=new Date(ex+'T09:00').getTime();if(!(t>Date.now()+DAY))return due;const lim=t-DAY*.5;return due>lim?Math.max(Date.now()+DAY*.5,Math.min(due,lim)):due}
function schedule(prev,g){const G=g+1,now=Date.now();const p=srsState(prev);let st,df,lapses=p?p.lapses||0:0;
 if(!p){st=FW[G-1];df=fD0(G)}
 else{const t=Math.max(0,(now-p.last)/DAY),R=fR(t,p.st);
  df=clampD(FW[7]*fD0(4)+(1-FW[7])*(p.df+(-FW[6]*(G-3))*(10-p.df)/9));
  if(t<1)st=p.st*Math.exp(FW[17]*(G-3+FW[18]));
  else if(G===1){lapses++;st=Math.min(p.st,FW[11]*Math.pow(df,-FW[12])*(Math.pow(p.st+1,FW[13])-1)*Math.exp(FW[14]*(1-R)))}
  else st=p.st*(1+Math.exp(FW[8])*(11-df)*Math.pow(p.st,-FW[9])*(Math.exp(FW[10]*(1-R))-1)*(G===2?FW[15]:1)*(G===4?FW[16]:1))}
 st=Math.max(.1,st);
 let due;if(G===1)due=now+10*6e4;else due=examCap(now+fIvl(st)*DAY);
 return {st,df,last:now,reps:(p?p.reps:0)+1,lapses,due,...(G===1?{f:1}:{})}} // f: se falló y aún no se ha vuelto a acertar
function examBadge(){const ex=(mode==='review'&&!RV.home&&EXC)||S.settings.exam;if(!ex)return '';const d=Math.ceil((new Date(ex+'T09:00').getTime()-Date.now())/DAY);if(d<0)return '';return `<span class="exb">${d===0?tr('Examen hoy'):d===1?tr('Examen mañana'):tr('Examen en')+' '+d+' '+tr('días')}</span>`}
function schedPreview(prev){const r=[0,1,2,3].map(g=>schedule(prev,g).due-Date.now());for(let g=2;g<4;g++)if(r[g]<=r[g-1])r[g]=r[g-1]+DAY;return r}
const fmtIvl=ms=>{const m=ms/6e4;if(m<60)return Math.round(m)+' min';const d=ms/DAY;if(d<30)return Math.round(d)+' d';if(d<365)return Math.round(d/30)+' m';return (d/365).toFixed(1)+' a'};
