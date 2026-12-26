/* ---------- preparación para el examen ---------- */
function readiness(){const cs=allCards();if(!cs.length)return null;const ex=S.settings.exam?new Date(S.settings.exam+'T09:00').getTime():null;const at=ex&&ex>Date.now()?ex:Date.now();let sum=0;
 for(const c of cs){const s=srsState(S.srs[c.id]);if(!s||!s.last)continue;sum+=fR(Math.max(0,(at-s.last)/DAY),s.st)}return {pct:Math.round(sum/cs.length*100),exam:ex&&ex>Date.now()?ex:null,due:dueCards().length,total:cs.length}}
