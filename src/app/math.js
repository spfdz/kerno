/* ---------- fórmulas: TeX a MathML nativo, sin librerías ---------- */
const GREEK='alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi varpi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega'.split(' ');
const GCH=[...'αβγδϵεζηθϑικλμνξπϖρστυϕφχψωΓΔΘΛΞΠΣΥΦΨΩ'];
const TSYM={cdot:'⋅',times:'×',div:'÷',pm:'±',mp:'∓',leq:'≤',le:'≤',geq:'≥',ge:'≥',neq:'≠',ne:'≠',approx:'≈',equiv:'≡',sim:'∼',propto:'∝',infty:'∞',to:'→',rightarrow:'→',leftarrow:'←',Rightarrow:'⇒',Leftarrow:'⇐',leftrightarrow:'↔',Leftrightarrow:'⇔',mapsto:'↦',partial:'∂',nabla:'∇',forall:'∀',exists:'∃',in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',supset:'⊃',cup:'∪',cap:'∩',emptyset:'∅',circ:'∘',ldots:'…',cdots:'⋯',dots:'…',angle:'∠',perp:'⊥',parallel:'∥',neg:'¬',land:'∧',lor:'∨',hbar:'ℏ',ell:'ℓ',deg:'°',degree:'°',prime:'′',ast:'∗',star:'⋆',uparrow:'↑',downarrow:'↓',langle:'⟨',rangle:'⟩'};
const TBIG={sum:'∑',prod:'∏',int:'∫',iint:'∬',oint:'∮',bigcup:'⋃',bigcap:'⋂'};
const TFN='sin cos tan cot sec csc log ln exp max min det arcsin arccos arctan sinh cosh tanh gcd lim'.split(' ');
function tex2mml(src,display){return tex2mml0(src,display).replace(/<mo>-<\/mo>/g,'<mo>\u2212</mo>')}
function tex2mml0(src,display){let i=0;const W=x=>`<mrow>${x}</mrow>`;
 const ws=()=>{while(src[i]===' '||src[i]==='\n')i++};
 const group=()=>{ws();if(src[i]==='{'){i++;const r=expr('}');i++;return W(r)}return atom()};
 const raw=()=>{ws();let t='';if(src[i]==='{'){i++;let d=1;while(i<src.length){if(src[i]==='{')d++;else if(src[i]==='}'&&--d===0)break;t+=src[i++]}i++}else t=src[i++]||'';return t};
 function atom(){ws();const c=src[i];if(c==null)return '';
  if(c==='\\'){i++;let nm='';if(/[a-zA-Z]/.test(src[i]||''))while(/[a-zA-Z]/.test(src[i]||''))nm+=src[i++];else nm=src[i++]||'';
   if(nm==='frac'||nm==='dfrac'||nm==='tfrac'){const a=group(),b=group();return `<mfrac>${a}${b}</mfrac>`}
   if(nm==='sqrt'){ws();if(src[i]==='['){i++;const k=expr(']');i++;return `<mroot>${group()}${W(k)}</mroot>`}return `<msqrt>${group()}</msqrt>`}
   if(/^(text|mathrm|textrm|operatorname|textit)$/.test(nm))return `<mtext>${esc(raw())}</mtext>`;
   if(/^(mathbf|textbf|boldsymbol)$/.test(nm))return `<mrow style="font-weight:700">${group()}</mrow>`;
   if(/^(left|right|big|Big|bigg|Bigg)$/.test(nm)){ws();let d=src[i++]||'';if(d==='\\'){let k='';while(/[a-zA-Z|]/.test(src[i]||''))k+=src[i++];d={langle:'⟨',rangle:'⟩',lbrace:'{',rbrace:'}',vert:'|','|':'‖',lfloor:'⌊',rfloor:'⌋',lceil:'⌈',rceil:'⌉','{':'{','}':'}'}[k]||''}return d==='.'?'':`<mo stretchy="true">${esc(d)}</mo>`}
   if(nm==='quad')return '<mspace width="1em"/>';if(nm==='qquad')return '<mspace width="2em"/>';
   if(nm===','||nm===';'||nm===':'||nm===' ')return '<mspace width="0.25em"/>';if(nm==='!')return '';
   if('{}%$&#_'.includes(nm))return `<mo>${esc(nm)}</mo>`;
   if(nm==='\\')return '<mspace width="100%"/>';
   const g=GREEK.indexOf(nm);if(g>=0)return `<mi${g>=GCH.length-11?' mathvariant="normal"':''}>${GCH[g]}</mi>`;
   if(TSYM[nm])return `<mo>${TSYM[nm]}</mo>`;
   if(TBIG[nm])return `<mo largeop="true" movablelimits="true" data-big="1">${TBIG[nm]}</mo>`;
   if(TFN.includes(nm))return nm==='lim'?'<mo movablelimits="true" data-big="1">lim</mo>':`<mi>${nm}</mi>`;
   if(/^(vec|hat|bar|overline|dot|ddot|tilde|widehat)$/.test(nm)){const a=group();return `<mover accent="true">${a}<mo>${{vec:'→',hat:'^',widehat:'^',bar:'¯',overline:'¯',dot:'˙',ddot:'¨',tilde:'~'}[nm]}</mo></mover>`}
   return `<mi>${esc(nm)}</mi>`}
  if(c==='{'){i++;const r=expr('}');i++;return W(r)}
  if(/[0-9.]/.test(c)){let n='';while(/[0-9.]/.test(src[i]||'')||(src[i]===','&&/[0-9]/.test(src[i+1]||'')))n+=src[i++];return `<mn>${n}</mn>`}
  if(/[a-zA-Z]/.test(c)){i++;return `<mi>${c}</mi>`}
  i++;if(c==='^'||c==='_'||c==='}')return '';return `<mo>${esc(c)}</mo>`}
 function expr(end){let out='';while(i<src.length&&src[i]!==end){ws();if(i>=src.length||src[i]===end)break;let base=atom(),sub=null,sup=null;
  for(;;){ws();if(src[i]==='_'){i++;sub=group()}else if(src[i]==='^'){i++;sup=group()}else if(src[i]==="'"){i++;sup=(sup||'')+'<mo>′</mo>'}else break}
  if(sub!=null||sup!=null){const T=display&&/data-big/.test(base)?['munder','mover','munderover']:['msub','msup','msubsup'];base=sub!=null&&sup!=null?`<${T[2]}>${W(base)}${sub}${sup}</${T[2]}>`:sub!=null?`<${T[0]}>${W(base)}${sub}</${T[0]}>`:`<${T[1]}>${W(base)}${sup}</${T[1]}>`}
  out+=base}return out}
 try{return `<math${display?' display="block"':''}>${expr(undefined)}</math>`}catch(e){return `<code>${esc(src)}</code>`}}
const mathBody=t=>{const m=t.match(/^\$\$\n?([\s\S]*?)\n?(?:\$\$)?$/);return m?m[1]:''};
