/* El mundo de Kerno: cientos de notas en 3D que cambian de formación al bajar por la página.
   WebGL 2 a pelo, sin librerías: una sola losa redondeada dibujada muchas veces, con su cara de nota y su sombra. */
const World=(()=>{
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI,io=t=>t<.5?4*t*t*t:1-((-2*t+2)**3)/2,out=t=>1-(1-t)**3,at=(p,a,b)=>cl((p-a)/(b-a));
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const C={white:hex('#ffffff'),blue:hex('#0071e3'),deep:hex('#0a5ccc'),sky:hex('#55abff'),ice:hex('#cfe4ff'),ink:hex('#1d1d1f'),gray:hex('#c9ccd6'),black:hex('#08080a')};
let gl,cv,N=420,lite=false,ok=false,W=16,H=10,CAM=17,dpr=1,FW=320,FH=400;
const R=[];const rnd=(()=>{let s=20260627;return()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296))})();

/* ---------- las caras: notas de verdad, dibujadas una vez en cada idioma ---------- */
const TXT={
es:{ev:[['21:00','Cena con Marta'],['17:00','Dentista'],['9:40','Tren a Sintra'],['10:00','Reunión'],['7:15','Vuelo'],['18:30','Guitarra'],['12:00','Tutoría'],['9:00','Examen'],['13:30','Comida con papá'],['16:00','Recoger a Leo'],['20:00','Gimnasio'],['11:15','Banco'],['19:30','Cine'],['8:30','Autobús'],['14:00','Entrega'],['22:00','Llamar a Ana']],
 tk:[['Compra',['Pan',1],['Café',1],['Tomates',0]],['Web',['Portada',1],['Textos',0],['Publicar',0]],['Casa',['Alquiler',0],['Enchufe',1]],['Viaje',['Hotel',0],['Maleta',0],['Billetes',1]],['Hoy',['Llamar a Ana',0],['Correo',1]],['Clase',['Tema 3',1],['Resumen',0],['Repasar',0]]],
 id:['Alquilar bicis por el río','Una azotea, dos vecinos','Un regalo para papá','La cocina, en azul','Aprender a hacer pan','Un corto sin diálogos'],
 am:[['38 €','Entradas del museo'],['12,40 €','Comida'],['650 €','Alquiler'],['86 €','Compra'],['640 €','Azulejos'],['92,50 €','Pintura'],['1.150 €','Encimera']],
 qa:['¿Capital de Portugal?','¿Qué producen las mitocondrias?','¿Cuándo cayó Roma?'],tx:['Viaje a Lisboa','Plan de lanzamiento','Lentejas de la abuela','Reforma'],ch:['Ventas','Gastos','Hábitos'],loc:'es-ES',hoy:'Hoy'},
en:{ev:[['21:00','Dinner with Marta'],['17:00','Dentist'],['9:40','Train to Sintra'],['10:00','Meeting'],['7:15','Flight'],['18:30','Guitar'],['12:00','Tutorial'],['9:00','Exam'],['13:30','Lunch with dad'],['16:00','Pick up Leo'],['20:00','Gym'],['11:15','Bank'],['19:30','Cinema'],['8:30','Bus'],['14:00','Hand-in'],['22:00','Call Ana']],
 tk:[['Shopping',['Bread',1],['Coffee',1],['Tomatoes',0]],['Website',['Cover',1],['Texts',0],['Launch',0]],['Home',['Rent',0],['Socket',1]],['Trip',['Hotel',0],['Packing',0],['Tickets',1]],['Today',['Call Ana',0],['Email',1]],['Class',['Unit 3',1],['Summary',0],['Review',0]]],
 id:['Rent bikes along the river','A rooftop, two neighbours','A present for dad','The kitchen, in blue','Learn to bake bread','A short with no dialogue'],
 am:[['€38','Museum tickets'],['€12.40','Lunch'],['€650','Rent'],['€86','Groceries'],['€640','Tiles'],['€92.50','Paint'],['€1,150','Worktop']],
 qa:['Capital of Portugal?','What do mitochondria produce?','When did Rome fall?'],tx:['Trip to Lisbon','Product launch','Grandma’s lentils','Renovation'],ch:['Sales','Expenses','Habits'],loc:'en-GB',hoy:'Today'}};
const KIND=[],TM=[];   // de qué va cada cara, y su color de papel
let F={},ctx,layers=0;
function face(k,kind,paper,draw){
  const x=ctx;x.setTransform(FW/320,0,0,FW/320,0,0);x.fillStyle=paper;x.fillRect(0,0,320,400);x.textBaseline='alphabetic';x.textAlign='left';draw(x);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,k,FW,FH,1,gl.RGBA,gl.UNSIGNED_BYTE,x.canvas);
  KIND[k]={kind,c:hex(paper)};
}
const font=(x,w,s)=>{x.font=`${w} ${s}px Inter,system-ui,sans-serif`;if('letterSpacing' in x)x.letterSpacing=-s*.045+'px'};
function wrap(x,s,w,y,lh){let l='';const L=[];for(const p of s.split(' ')){const q=l?l+' '+p:p;if(x.measureText(q).width>w&&l){L.push(l);l=p}else l=q}L.push(l);L.forEach((t,i)=>x.fillText(t,28,y+i*lh));return y+L.length*lh}
const bar=(x,X,Y,w,h,c,r=h/2)=>{x.fillStyle=c;x.beginPath();x.roundRect(X,Y,w,h,r);x.fill()};
const lines=(x,y,ws,c)=>ws.forEach((w,i)=>bar(x,28,y+i*30,w,12,c));
const tick=(x,X,Y,on)=>{if(on){bar(x,X,Y,34,34,'#0071e3',9);x.strokeStyle='#fff';x.lineWidth=5;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(X+9,Y+18);x.lineTo(X+15,Y+24);x.lineTo(X+26,Y+11);x.stroke()}else{x.strokeStyle='#b4b7c2';x.lineWidth=4;x.beginPath();x.roundRect(X+2,Y+2,30,30,8);x.stroke()}};
function evFace(k,[h,s],blue){face(k,'ev',blue?'#0071e3':'#ffffff',x=>{x.fillStyle=blue?'#fff':'#0071e3';font(x,680,88);x.fillText(h,24,112);x.fillStyle=blue?'#fff':'#1d1d1f';font(x,600,46);wrap(x,s,270,190,52);lines(x,330,[150,96],blue?'rgba(255,255,255,.38)':'#e4e7ee')})}
function faces(lang){
  const t=TXT[lang];let k=0;const now=new Date();F.at={};
  const c=document.createElement('canvas');c.width=FW;c.height=FH;ctx=c.getContext('2d');
  const mark=n=>F.at[n]=k;
  mark('ev');TM.length=0;t.ev.forEach((e,i)=>{const [h,m]=e[0].split(':');TM[k]=+h*60+ +m;evFace(k++,e,i%3===1)});
  mark('tk');t.tk.forEach(([h,...r])=>face(k++,'tk','#ffffff',x=>{x.fillStyle='#1d1d1f';font(x,680,54);x.fillText(h,28,82);r.forEach(([s,on],i)=>{const y=134+i*66;tick(x,28,y,on);font(x,520,38);x.fillStyle=on?'#a3a6b0':'#1d1d1f';x.fillText(s,78,y+30);if(on){x.fillRect(78,y+16,x.measureText(s).width,3.5)}})}));
  mark('id');t.id.forEach((s,i)=>{const p=['#ffffff','#dcecff','#1d1d1f','#ffffff','#0071e3','#dcecff'][i],l=p==='#1d1d1f'||p==='#0071e3';face(k++,'id',p,x=>{x.fillStyle=l?'#fff':p==='#dcecff'?'#0a5ccc':'#1d1d1f';font(x,640,58);wrap(x,s,276,86,64)})});
  mark('am');t.am.forEach(([a,s],i)=>face(k++,i>3?'mat':'am','#ffffff',x=>{x.fillStyle='#1d1d1f';font(x,680,a.length>6?70:80);x.fillText(a,26,112);x.fillStyle='#5c5c61';font(x,520,38);wrap(x,s,270,170,44);[70,110,54,150,96,128].forEach((h,j)=>bar(x,28+j*46,360-h*.72,32,h*.72,j===3?'#0071e3':'#dfe6f2',7))}));
  mark('qa');t.qa.forEach((s,i)=>face(k++,'qa',i===1?'#ffffff':'#0071e3',x=>{const w=i===1;x.fillStyle=w?'#0071e3':'rgba(255,255,255,.75)';font(x,680,60);x.fillText('?',28,80);x.fillStyle=w?'#1d1d1f':'#fff';font(x,640,47);wrap(x,s,274,168,53)}));
  mark('ch');t.ch.forEach((s,i)=>face(k++,'ch','#ffffff',x=>{x.fillStyle='#1d1d1f';font(x,680,50);x.fillText(s,28,80);
    if(i===0)[60,96,82,132,170,212].forEach((h,j)=>bar(x,28+j*45,362-h,33,h,j===5?'#0071e3':'#a9cffb',8));
    if(i===1){let a=-PI/2;[[.46,'#0071e3'],[.26,'#55abff'],[.18,'#cfe4ff'],[.1,'#1d1d1f']].forEach(([v,c])=>{x.strokeStyle=c;x.lineWidth=46;x.beginPath();x.arc(160,238,86,a+.03,a+v*2*PI-.03);x.stroke();a+=v*2*PI})}
    if(i===2)for(let r=0;r<5;r++)for(let q=0;q<6;q++)bar(x,28+q*45,122+r*48,36,36,(r*7+q*5)%4?'#0071e3':'#e3e8f2',10)}));
  mark('tx');t.tx.forEach((s,i)=>face(k++,'tx','#ffffff',x=>{x.fillStyle='#1d1d1f';font(x,680,52);const y=wrap(x,s,270,78,56);lines(x,y-6,[262,240,252,176],'#dfe3ec');if(i%2)bar(x,28,y+128,120,40,'#dcecff',12)}));
  mark('cy');for(let q=0;q<4;q++)face(k++,'cy',q%2?'#0a5ccc':'#0b66d8',x=>{const S='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz0123456789+/=';font(x,560,40);if('letterSpacing' in x)x.letterSpacing='0px';for(let r=0;r<7;r++)for(let j=0;j<8;j++){x.fillStyle=`rgba(255,255,255,${.35+.6*((r*13+j*7+q*5)%5)/4})`;x.fillText(S[(r*29+j*17+q*41)%S.length],26+j*35,66+r*52)}});
  mark('dy');for(let d=0;d<7;d++){const z=new Date(now.getFullYear(),now.getMonth(),now.getDate()+d);face(k++,'dy',d?'#ffffff':'#0071e3',x=>{x.textAlign='center';x.fillStyle=d?'#1d1d1f':'#fff';font(x,680,170);x.fillText(z.getDate(),160,232);font(x,560,54);x.fillStyle=d?'#5c5c61':'#fff';x.fillText(d?z.toLocaleDateString(t.loc,{weekday:'short'}).replace('.',''):t.hoy,160,318)})}
  mark('us');for(let u=0;u<6;u++)evFace(k++,['',''],true);
  layers=k;gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
}
const MAXF=66;

/* ---------- el motor ---------- */
const VS=`#version 300 es
precision highp float;layout(location=0)in vec4 aV;layout(location=1)in vec4 aW;
layout(location=2)in vec3 iP;layout(location=3)in vec4 iQ;layout(location=4)in vec4 iS;layout(location=5)in vec4 iC;layout(location=6)in vec4 iF;
uniform mat4 uVP,uL;out vec3 vN,vP;out vec2 vU;out vec4 vS;flat out vec4 vC;flat out vec4 vF;out float vZ;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 h=iS.xyz*.5;float r=min(iS.w,min(h.x,h.y)),b=min(min(.028,h.z*.8),r);vec2 p=aW.x>.5?vec2(0):aV.xy*(h.xy-r)+aV.zw*(r-aW.y*b);
float s=sign(aW.z),fl=step(.5,abs(aW.z)*.5);float z=s*(fl>.5?h.z:h.z-b);
vec3 n=abs(aW.w)>.5?vec3(0,0,s):vec3(aV.zw,0);vZ=aW.w;vN=rot(iQ,n);vP=rot(iQ,vec3(p,z))+iP;vU=p/max(iS.xy,1e-4)+.5;if(aW.w<0.)vU.x=1.-vU.x;vC=iC;vF=iF;vS=uL*vec4(vP+vN*.03,1.);gl_Position=uVP*vec4(vP,1.);if(iS.x<.002||iS.y<.002)gl_Position=vec4(2.,2.,2.,1.);}`;
const SH=`uniform highp sampler2DShadow uS;float sh(vec3 q,float r){if(q.z>1.)return 1.;float a=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)a+=texture(uS,vec3(q.xy+vec2(x,y)*r,q.z));return a/9.;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec3 vN,vP;in vec2 vU;in vec4 vS;flat in vec4 vC;flat in vec4 vF;in float vZ;uniform sampler2DArray uA;uniform sampler2D uI;uniform sampler2D uV;uniform vec2 uG;uniform float uM,uT,uAl;uniform vec3 uE,uSun,uFog;uniform vec2 uFd;out vec4 o;${SH}
void main(){vec3 n=normalize(vN),v=normalize(uE-vP);vec3 al=vC.rgb;float f=smoothstep(.92,.99,abs(vZ));vec2 u=vec2(vU.x,1.-vU.y);bool fm=vF.w>1.5&&vZ>0.;if(fm)u=(vec2(mod(vF.x,uG.x),floor(vF.x/uG.x))+u)/uG;else if(vF.w>.5&&vZ>0.)u.y=.1+u.y*.8;
if(f>0.){vec3 t=fm?texture(uV,u).rgb:uM>.5?(vZ>0.?texture(uI,u).rgb:vec3(.05)):texture(uA,vec3(u*.992+.004,vZ>0.?vF.x:vF.y),-.55).rgb;al=mix(al,t,f*(1.-vC.a));}
vec3 lin=pow(al,vec3(2.2));vec3 q=vS.xyz*.5+.5;q.z-=.0016;float s=sh(q,uT);float d=max(dot(n,uSun),0.);
vec3 amb=mix(vec3(.46,.51,.6),vec3(.6,.61,.64),n.y*.5+.5);vec3 c=lin*(amb+d*s*.6);
float fr=pow(1.-max(dot(n,v),0.),4.);vec3 hv=normalize(uSun+v);c+=(pow(max(dot(n,hv),0.),70.)*.16*s+fr*.1)*(.4+.6*vF.z);
c*=vF.z;if(uM>.5)c=mix(c,lin*vF.z,.72);if(fm&&f>.5)c=mix(c,lin,.8);c=pow(clamp(c,0.,1.),vec3(1./2.2));float dz=length(uE-vP);c=mix(c,uFog,smoothstep(uFd.x,uFd.y,dz)*.86);o=vec4(c,1.)*uAl;}`;
const VW=`#version 300 es
precision highp float;uniform mat4 uVP,uL;uniform float uWz;out vec4 vS;void main(){vec3 p=vec3(vec2(gl_VertexID&1,gl_VertexID>>1)*80.-40.,uWz);vS=uL*vec4(p,1.);gl_Position=uVP*vec4(p,1.);}`;
const FW_=`#version 300 es
precision highp float;in vec4 vS;uniform float uK,uT;out vec4 o;uniform highp sampler2DShadow uS;void main(){vec3 q=vS.xyz*.5+.5;q.z-=.002;float a=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++)a+=texture(uS,vec3(q.xy+vec2(x,y)*uT*2.6,q.z));vec2 e=smoothstep(vec2(0.),vec2(.06),q.xy)*smoothstep(vec2(0.),vec2(.06),1.-q.xy);a=(1.-a/25.)*uK*e.x*e.y;o=vec4(vec3(.02,.07,.2)*a,a);}`;
const FD=`#version 300 es
precision highp float;void main(){}`;
let P,PW,PD,vao,ib,data,nidx,sm,smf,SMS=2048;const imgs={};
const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
const STR=19;
function init(canvas,o={}){
  cv=canvas;lite=!!o.lite;N=o.n||(lite?230:420);GR=lite?[20,11]:[26,15];if(o.sms)SMS=o.sms;if(o.fw){FW=o.fw;FH=FW*1.25}if(lite){FW=224;FH=280;SMS=1024}
  gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:!!o.keep});if(!gl)return false;
  P=prog(VS,FS);PW=prog(VW,FW_);PD=prog(VS,FD);
  /* la losa: seis anillos, del centro de la cara al centro del dorso */
  const V=[],X=[],SEG=lite?4:6,ring=[[1,0,2,1],[0,1,2,1],[0,0,1,0],[0,0,-1,0],[0,1,-2,-1],[1,0,-2,-1]],n=4*(SEG+1);
  for(const w of ring)for(let q=0;q<4;q++)for(let j=0;j<=SEG;j++){const a=(q+j/SEG)*PI/2,sx=q===0||q===3?1:-1,sy=q<2?1:-1;V.push(sx,sy,Math.cos(a),Math.sin(a),...w)}
  for(let r=0;r<5;r++)for(let j=0;j<n;j++){const a=r*n+j,b=r*n+(j+1)%n;X.push(a,a+n,b,b,a+n,b+n)}
  vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);
  const eb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(X),gl.STATIC_DRAW);nidx=X.length;
  ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);data=new Float32Array((N+8)*STR);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  F.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(FH))+1,gl.RGBA8,FW,FH,MAXF);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  F.an=gl.getExtension('EXT_texture_filter_anisotropic');if(F.an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,F.an.TEXTURE_MAX_ANISOTROPY_EXT,8);
  sm=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,sm);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SMS,SMS);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  smf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,smf);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sm,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  for(let i=0;i<N;i++)R.push([rnd(),rnd(),rnd(),rnd(),rnd(),rnd(),rnd(),rnd()]);
  return ok=true;
}
function picture(name,src){return new Promise(r=>{const m=new Image();m.onload=()=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(F.an)gl.texParameterf(gl.TEXTURE_2D,F.an.TEXTURE_MAX_ANISOTROPY_EXT,8);if(imgs[name])gl.deleteTexture(imgs[name]);imgs[name]=x;r()};m.onerror=r;m.src=src})}

/* ---------- reparto: qué cara lleva cada nota y en qué orden se coloca en cada formación ---------- */
let who=[],back=[],ord={},fc=[];
const NU=6;
function deal(){
  who=[];fc=[];const pool=[];for(let k=0;k<F.at.cy;k++){const n={ev:2,tk:3,id:2,am:2,mat:1,qa:2,ch:3,tx:3}[KIND[k].kind];for(let j=0;j<n;j++)pool.push(k)}
  for(let i=0;i<N;i++){who[i]=pool[(i*37+(i/pool.length|0)*11)%pool.length];back[i]=F.at.cy+i%4}
  for(let j=0;j<NU;j++)who[N-1-j]=F.at.us+j;
  const oc={},on=who.map(w=>oc[w]=(oc[w]??-1)+1),mz=(i,j)=>on[i]-on[j]||(who[i]*7+on[i]*3)%11-(who[j]*7+on[j]*3)%11;
  const by=(first)=>{const a=[...Array(N).keys()],f=a.filter(i=>first(i)).sort(mz),g=a.filter(i=>!first(i)),s=[];[...f,...g].forEach((i,j)=>s[i]=j);return s};
  const kd=i=>KIND[who[i]].kind,us=i=>i>=N-NU;let ne=0;
  ord.cal=by(i=>!us(i)&&kd(i)==='ev'&&ne++<999);ord.tk=by(i=>kd(i)==='tk');ord.id=by(i=>kd(i)==='id');
  arrange();
  ord.mat=[0,1,2].map(j=>who.indexOf(F.at.am+4+j));
}

/* en el calendario, cada día va por horas */
let col=[];
function arrange(){
  if(!ord.cal)return;const n=28,top=[];ord.cal.forEach((j,i)=>{if(j>=7&&j<7+n)top[j]=i});
  /* las siete primeras llevan el día: se saltan */
  col=[];const m=top.slice(7);for(let c=0;c<7;c++){const L=m.filter((_,q)=>q%7===c).sort((a,b)=>TM[who[a]]-TM[who[b]]);L.forEach((i,k)=>ord.cal[i]=7+k*7+c);col[c]=L.map(i=>TM[who[i]])}
}

/* ---------- las formas que se dibujan con notas ---------- */
let KP=[],ZP=[];
function sample(n,paint,sz,asp){   // celdas de una cuadrícula que caen dentro de un dibujo
  const c=document.createElement('canvas'),S=208;c.width=c.height=S*2;const x=c.getContext('2d',{willReadFrequently:true});let lo=2,hi=40,best=[];
  x.scale(2,2);paint(x);const D=x.getImageData(0,0,S*2,S*2).data;
  for(let it=0;it<16;it++){const s=(lo+hi)/2,w=s*asp,L=[];for(let y=s/2;y<S;y+=s)for(let q=w/2;q<S;q+=w){let c=0,k=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const p=(((y+v*s*.33)*2|0)*S*2+((q+u*w*.33)*2|0))*4;if(D[p+3]>127){c++;k+=D[p]}}if(c>4)L.push([q-S/2,S/2-y,k/c,w,s])}if(L.length>n)lo=s;else{hi=s;best=L}}
  return best.map(([a,b,k,w,h])=>[a/S*sz,b/S*sz,k,w/S*sz,h/S*sz]);
}
const BAR='M-96.99 -49.65A11 11 0 0 1 -91.49 -59.18L-66.5 -73.61A11 11 0 0 1 -50 -64.08L-50 64.08A11 11 0 0 1 -66.5 73.61L-91.49 59.18A11 11 0 0 1 -96.99 49.65Z',LEAF='M-35.88 2.61A6.6 6.6 0 0 1 -35.88 -2.61L4.11 -95.45A11 11 0 0 1 19.71 -100.62L85.03 -62.91A8.8 8.8 0 0 1 85.68 -48.08L21.68 -3.28A4 4 0 0 0 21.68 3.28L85.68 48.08A8.8 8.8 0 0 1 85.03 62.91L19.71 100.62A11 11 0 0 1 4.11 95.45Z';
let ST=[];
const narrow=()=>W<=10;
function layout(){
  const n=N;KP=sample(n,x=>{x.translate(104,104);x.fillStyle='#fff';x.fill(new Path2D(BAR));x.save();x.beginPath();x.rect(-130,-130,260,130);x.clip();x.fill(new Path2D(LEAF));x.restore();x.beginPath();x.rect(-130,0,260,130);x.clip();x.fillStyle='#808080';x.fill(new Path2D(LEAF))},1,.8);
  ZP=sample(n,x=>{x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';x.font='640 278px Inter,sans-serif';x.fillText('0',104,204)},1,.8);
  /* la tormenta: sitio al azar, pero nunca delante ni detrás del titular */
  ST=[];for(let i=0;i<N;i++){const r=R[i];let x,y,z,s,k=0,a=r[0],b=r[1],c=r[2];const nx=()=>{a=(a*7.13+.317)%1;b=(b*5.77+.191)%1;c=(c*3.91+.533)%1};
    do{const far=i%9<7;z=far?mix(-19,-4,c):mix(-4,4.6,c);const f=(CAM-z)/CAM;s=far?mix(.8,1.2,r[3]):mix(.9,1.35,r[3]);x=mix(-.6,.6,a)*W*f;y=mix(-.62,.62,b)*H*f;const px=x/f/W,py=y/f/H,m=s/f;
      const e=m*.74,T_=X.keep,inT=T_&&T_.some(q=>px*W>q[0]-e&&px*W<q[2]+e&&py*H>q[1]-e&&py*H<q[3]+e);if(!inT||k>40){if(k>40)s*=.0;break}nx()}while(++k<42);
    ST.push([x,y,z,s])}
  /* que ninguna atraviese a otra */
  for(let it=0;it<30;it++)for(let i=0;i<N;i++){const a=ST[i];if(i%5===4)continue;for(let j=i+1;j<N;j++){const b=ST[j];if(j%5===4)continue;const dz=a[2]-b[2];if(dz>1||dz<-1)continue;const dx=a[0]-b[0],dy=a[1]-b[1],m=(a[3]+b[3])*.56,d=Math.hypot(dx,dy);if(d<m){const s=dz>=0?1:-1,k=(1-Math.abs(dz))*.25;a[2]+=s*k;b[2]-=s*k}}}
  arrange();
}

/* ---------- formaciones: dónde va cada nota (i) en cada momento ---------- */
let GR=[26,15];
const ctxW={t:0,ai:0,sort:0,dev:0,rec:0,cry:0,end:0,push:0,beat:0,win:[0,0,1,1],intro:1,bars:null,mx:0,my:0,amp:1,wv:[-2.9,1,0,16],fl:-4.9};
const X=ctxW,users=[];
const deck=(o,j,n,cells)=>{const c=j%cells,l=j/cells|0;o.z=-l*.062;o.x+=Math.sin(j*12.9)*.018*Math.min(l,3);o.y+=Math.cos(j*7.7)*.018*Math.min(l,3);return c};
const FM={
 storm(i,o){const s=ST[i],r=R[i],t=X.t;o.x=s[0]+Math.sin(t*.23+r[4]*9)*.22;o.y=s[1]+Math.sin(t*.31+r[5]*9)*.26;o.z=s[2]+Math.sin(t*.19+r[6]*9)*.3;o.h=i%5===4?.001:s[3];o.w=o.h*.8;o.rx=(r[4]-.5)*.8+Math.sin(t*.27+r[0]*9)*.16;o.ry=(r[5]-.5)*1.05+Math.sin(t*.21+r[1]*9)*.22;o.rz=(r[6]-.5)*.9+Math.sin(t*.17+r[2]*9)*.1;
   if(X.push>0){const f=(CAM-o.z)/CAM,[cx,cy,hw,hh]=X.win,ux=o.x/f-cx,uy=o.y/f-cy,q=Math.max(Math.abs(ux)/hw,Math.abs(uy)/hh)+.001,n=mix(q,q<2.4?1.07+q*X.win[4]:q,X.push)*(1+X.beat*.035*X.push)/q;o.x=(cx+ux*n)*f;o.y=(cy+uy*n)*f;o.z+=X.beat*.35*X.push;o.rz+=X.push*(r[2]-.5)*.5;o.h=Math.max(o.h,0)}
   const f=(CAM-o.z)/CAM,dx=o.x/f-X.mx*W/2,dy=o.y/f-X.my*H/2,d=Math.hypot(dx,dy)+.01,k=Math.max(0,1-d/2.6);if(k>0){o.x+=dx/d*k*k*1.5;o.y+=dy/d*k*k*1.5;o.z+=k*1.1;o.rx+=dy*k*.35;o.ry-=dx*k*.35}},
 cal(i,o){const j=ord.cal[i],cols=7,rows=4,cw=1.25,ch=cw*1.25,x0=0,y0=0;o.w=cw*.86;o.h=o.w*1.25;
   if(i>=N-NU){const u=users[N-1-i];if(!u){o.w=o.h=0;o.x=x0;o.y=y0-3;return}const k=out(cl((X.t-u.t)/1.15)),q=Math.sin(cl((X.t-u.t)/1.15)*PI);o.x=mix(-7,x0+(u.day-3)*cw,k);o.y=mix(-2.6,y0+((rows+.8)/2-1.3-u.row)*ch,k)+q*.9;o.z=mix(1.4,.34,k)+q*2.6;const s=mix(1.7,1.04,k);o.w*=s;o.h*=s;o.ry=q*-.7;o.rx=q*.5;return}
   if(j<7){const i=j;o.face=F.at.dy+i;o.c=j?C.white:C.blue;o.x=x0+(i-3)*cw;o.y=y0+(rows+.8)/2*ch-.38*ch;o.h=o.w;o.crop=1;o.z=.05;return}
   const n=cols*rows,j2=j-7,c=j2%n,l=j2/n|0;o.x=x0+(c%cols-3)*cw;o.y=y0+((rows+.8)/2-1.3-(c/cols|0))*ch;o.z=-l*.066;const g=Math.min(l,3)*.016;o.x+=(l?Math.sin(j*12.9)*g:0);o.y+=l?Math.cos(j*7.7)*g:0},
 tasks(i,o){const nw=0,j=ord.tk[i],cw=2.35,ch=cw*1.25,x0=0,y0=0;const CL=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[2,2]],n=8,c=j%n,l=j/n|0,[a,b]=CL[c];o.w=cw*.86;o.h=o.w*1.25;const pop=Math.sin(X.t*.9+c*1.7)*.05;o.x=x0+(a-1)*cw;o.y=y0+ch-b*ch-(a===1&&!nw?ch*.28:0);o.z=-l*.07+(l?0:pop+.05);const g=Math.min(l,3)*.02;o.x+=Math.sin(j*12.9)*g;o.y+=Math.cos(j*7.7)*g;
   if(l===0){const m=at(X.sort,.47,.62),k=c===3?io(cl(m)):0;if(c===3&&!nw){o.x+=k*cw;o.y+=0;o.z+=Math.sin(k*PI)*1.6+.0;o.y=mix(o.y,y0+ch-2*ch,k);o.rz=Math.sin(k*PI)*-.18}}},
 wheel(i,o){const j=ord.id[i],per=22,q=j%per,l=j/per|0,a=q/per*2*PI+l*.21+X.t*.14+X.sort*5,s=1.24,rows=4,row=l%rows,lay=l/rows|0,rr=3.6-lay*.55;o.w=s*.8;o.h=s;o.x=Math.sin(a)*rr;o.z=Math.cos(a)*rr;o.y=((rows-1)/2-row)*s*1.13;o.ry=a;if(lay>0){o.w*=.7;o.h*=.7}},
 wave(i,o){const per=lite?64:128,q=i%per,l=i/per|0,u=q/(per-1)-.5,x=X.wv[2]+u*X.wv[3]*(1.06+l*.16),e=Math.exp(-u*u*7),t=X.t,v=Math.abs(Math.sin(q*.41+t*5.2)*Math.sin(q*.173-t*3.1)+.45*Math.sin(q*.83+t*8.3)*Math.sin(t*2.1+q*.05)),a=.07+X.amp*(.25+2.4*e)*v*(1-l*.24);o.flat=1;o.c=l?C.deep:C.sky;o.x=x;o.y=0;o.z=-l*2.1;o.w=X.wv[3]/per*.5;o.h=a*X.wv[1];o.y=X.wv[0]+l*.1;o.d=.14;o.r=.5;o.dim=l?.62-.18*l:1.15;if(l>3)o.h=o.w=0},
 field(i,o){const m=ord.mat.indexOf(i),p=X.ai;if(m>=0){const k=io(at(p,.5+m*.02,.58+m*.02)),s=2.75;o.pick=1;o.w=s*.8*k||.001;o.h=s*k;o.x=(m-1)*2.42;o.y=(m===1?.12:0);o.z=.4+Math.sin(X.t*.7+m)*.07;o.ry=-.14+Math.sin(X.t*.5+m)*.05;o.rz=(m-1)*-.045;o.rx=(1-k)*1.4;o.dim=1.03;return}
   const per=Math.min(30,Math.ceil(W*1.65)),q=i%per,l=i/per|0;o.w=.8;o.h=1;o.x=(q-(per-1)/2+(l%2)*.5)*1.12;o.z=3-l*1.42;o.y=X.fl+l*.27;o.rx=-1.12;const s=at(p,.36,.52)*34-6,d=Math.abs(l*1.6-s+q*.12);o.dim=.17+.75*Math.exp(-d*d*.32)*(p<.56?1:0);o.y+=.55*Math.exp(-d*d*.32)},
 globe(i,o){const k=(i+.5)/N,ph=Math.acos(1-2*k),th=PI*(1+5**.5)*i+X.t*.16+X.ai*3,rad=3.7,x=Math.sin(ph)*Math.cos(th),y=Math.cos(ph),z=Math.sin(ph)*Math.sin(th);o.w=rad*2.2/Math.sqrt(N);o.h=o.w*1.25;o.x=x*rad;o.y=y*rad;o.z=z*rad;o.ry=Math.atan2(x,z);o.rx=-Math.asin(y);o.dim=mix(.22,1.05,z*.5+.5)},
 stream(i,o){const nw=X.tall,g=X.g,r=R[i],M=nw?30:lite?44:64;if(i>=M||!g){o.w=o.h=0;if(g){o.x=g.a[0];o.y=g.a[1]}return}const go=i%2===0,n=M/2,u=(((i>>1)+(go?0:.5))/n+X.t*(go?.075:-.06)%1+1)%1,a=g.a,b=g.b,q=Math.sin(u*PI),e=cl(q*3.2);o.x=mix(a[0],b[0],u)+(r[1]-.5)*.25*q;o.y=mix(a[1],b[1],u)+q*(nw?1.2:2.5)*(go?1:-.92)+(r[2]-.5)*.35*q;o.z=mix(a[2],b[2],u)+q*1.5+(r[3]-.5)*.5*q;const s=(nw?.62:.86)*e*X.stream;o.h=s||.001;o.w=o.h*.8;o.ry=(go?1:-1)*(u-.5)*1.5+(r[4]-.5)*.7;o.rx=(r[5]-.5)*.7+Math.sin(X.t+i)*.15;o.rz=(go?-1:1)*(u-.5)*1.1},
 bars(i,o){const nb=X.nb,B=X.bars,q=i%nb,l=i/nb|0,wd=14,x=((q+.5)/nb-.5)*wd,top=4.5,y0=-2.25;o.flat=1;o.x=x;o.r=.045;o.d=.4;if(l>1||!B){o.w=o.h=0;o.y=y0;return}
   const k=out(at(X.rec*1.25-q/nb,0,.16)),v=l?B.no[q]:B.yes[q],h=Math.max(.05,v*top*k);o.w=wd/nb*.7;o.h=h;o.y=y0+h/2;o.z=l?.62:0;o.c=l?C.gray:B.hit[q]?C.blue:C.sky;o.dim=l?.98:1},
 zero(i,o){const q=ZP[i%ZP.length],s=7.7;o.flat=1;o.c=C.white;o.x=q[0]*s;o.y=q[1]*s;o.w=q[3]*s*.93;o.h=q[4]*s*.93;o.z=Math.sin(X.t*.8+q[0]*5+q[1]*4)*.14;o.d=.1;o.r=.03;if(i>=ZP.length)o.w=o.h=0},
 cube(i,o){const nx=lite?5:6,ny=nx,c=i%(nx*ny),l=i/(nx*ny)|0,s=.88,a=-.5+Math.sin(X.t*.35)*.16-(1-X.cry)*1.3;let x=(c%nx-(nx-1)/2)*s*.84,y=((ny-1)/2-(c/nx|0))*s*1.04,z=(l-(N/(nx*ny)-1)/2)*(lite?.4:.27);const e=1+(1-X.cry)*(narrow()?.1:.5);x*=e;y*=e;z*=e;const co=Math.cos(a),si=Math.sin(a);o.x=x*co+z*si;o.z=-x*si+z*co;o.y=y;o.w=s*.8;o.h=s;o.d=.2;o.ry=a+PI},
 away(i,o){const r=R[i];o.x=(r[0]-.5)*W*1.1;o.y=-9-r[1]*6;o.z=(r[2]-.5)*6;o.rx=r[3]*5;o.ry=r[4]*5;o.h=1;o.w=.8},
 logo(i,o){const q=KP[i%KP.length],s=6;o.x=q[0]*s;o.y=q[1]*s;o.w=q[3]*s*.93;o.h=q[4]*s*.93;o.z=Math.sin(X.t*1.1+q[0]*6)*.05;o.d=.13;o.r=.03;o.flat=1;o.c=q[2]>200?C.white:C.ice;if(i>=KP.length)o.w=o.h=0},
};
/* cada estado: formación, giro de la escena y sombra en la pared */
const STATES=[
 {f:'storm',rx:0,ry:0,wall:.0},{f:'cal',rx:.1,ry:-.3,wall:.3},{f:'tasks',rx:.06,ry:-.24,wall:.3},{f:'wheel',rx:.14,ry:0,wall:.12},
 {f:'wave',rx:.12,ry:0,wall:0},{f:'field',rx:0,ry:0,wall:0},{f:'globe',rx:.12,ry:0,wall:0},
 {f:'stream',rx:0,ry:0,wall:.22},{f:'bars',rx:.22,ry:0,wall:.12},{f:'zero',rx:.04,ry:.2,wall:.3},{f:'cube',rx:.3,ry:0,wall:.3},{f:'away',rx:0,ry:0,wall:0},{f:'logo',rx:0,ry:0,wall:.3}];
const IX={};STATES.forEach((q,i)=>IX[q.f]=i);
const mk=()=>({x:0,y:0,z:0,rx:0,ry:0,rz:0,w:.8,h:1,d:.06,r:.07,flat:0,c:null,dim:1,face:-1,crop:0,pick:0}),A=mk(),B=mk(),DEF=mk();
const reset=o=>Object.assign(o,DEF);
const q1=[0,0,0,1],q2=[0,0,0,1];
const eul=(o,q)=>{const a=Math.cos(o.rx/2),b=Math.sin(o.rx/2),c=Math.cos(o.ry/2),d=Math.sin(o.ry/2),e=Math.cos(o.rz/2),f=Math.sin(o.rz/2);/* Y·X·Z */q[0]=c*b*e+d*a*f;q[1]=d*a*e-c*b*f;q[2]=c*a*f-d*b*e;q[3]=c*a*e+d*b*f};
function pose(s,s2,u){
  const fa=FM[STATES[s].f],fb=u>.0005&&s2!==s?FM[STATES[s2].f]:null;
  for(let i=0;i<N;i++){
    reset(A);fa(i,A);put(A,X.pair&&X.lf&&s===IX.logo?X.lf:FITS[s]);const p=who[i],k0=KIND[p];let ca=A.c||k0.c,fl=A.flat,x=A.x,y=A.y,z=A.z,w=A.w,h=A.h,d=A.d,r=A.r,dim=A.dim,fc=A.face<0?p:A.face,cr=A.crop;eul(A,q1);let cc=ca;
    if(fb){reset(B);fb(i,B);put(B,FITS[s2]);eul(B,q2);const g=R[i][7],k=io(cl(u*1.75-g*.75));
      if(k>0){let dt=q1[0]*q2[0]+q1[1]*q2[1]+q1[2]*q2[2]+q1[3]*q2[3],sg=dt<0?-1:1;const m=Math.sin(k*PI);
        /* a mitad de camino, la nota se levanta y gira: se ve que vuela */
        const sp=m*(g-.5)*2.4,a=Math.sin(sp/2),b=Math.cos(sp/2);for(let j=0;j<4;j++)q1[j]=mix(q1[j],q2[j]*sg,k);const [X1,Y1,Z1,W1]=q1;q1[0]=X1*b-Z1*a*0+Y1*a;q1[1]=Y1*b-X1*a;q1[2]=Z1*b+W1*a;q1[3]=W1*b-Z1*a;
        const L=Math.hypot(...q1)||1;for(let j=0;j<4;j++)q1[j]/=L;
        x=mix(x,B.x,k)+m*(R[i][5]-.5)*2.2;y=mix(y,B.y,k)+m*(R[i][6]-.35)*2;z=mix(z,B.z,k)+m*(1.2+g*2.2);w=mix(w,B.w,k);h=mix(h,B.h,k);d=mix(d,B.d,k);r=mix(r,B.r,k);fl=mix(fl,B.flat,k);dim=mix(dim,B.dim,k);const cb=B.c||k0.c;cc=[mix(ca[0],cb[0],k),mix(ca[1],cb[1],k),mix(ca[2],cb[2],k)];if(k>.5){fc=B.face<0?p:B.face;cr=B.crop}}}
    if(X.intro<1&&X.fly){const g=X.fly(i);x=mix(g[0],x,g[3]);y=mix(g[1],y,g[3]);z=mix(g[2],z,g[3]);const sp=(1-g[3])*4*(R[i][2]-.5);const a=Math.sin(sp/2),b=Math.cos(sp/2),[X1,Y1,Z1,W1]=q1;q1[0]=X1*b+W1*a;q1[1]=Y1*b+Z1*a;q1[2]=Z1*b-Y1*a;q1[3]=W1*b-X1*a;if(g[3]<=0)w=h=0}
    const j=i*STR;data[j]=x;data[j+1]=y;data[j+2]=z;data[j+3]=q1[0];data[j+4]=q1[1];data[j+5]=q1[2];data[j+6]=q1[3];data[j+7]=w;data[j+8]=h;data[j+9]=d;data[j+10]=r;data[j+11]=cc[0];data[j+12]=cc[1];data[j+13]=cc[2];data[j+14]=fl;data[j+15]=fc;data[j+16]=back[i];data[j+17]=dim;data[j+18]=cr;
  }
  if(X.mod)X.mod(data,STR,N);
}

/* ---------- matrices y dibujo ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const look=(e,c)=>{let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],l=Math.hypot(...z);z=z.map(v=>v/l);let x=[z[2],0,-z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],d=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1])};
const SUN=(()=>{const v=[-.42,.72,.95],l=Math.hypot(...v);return v.map(a=>a/l)})();
function attribs(off){const S=STR*4;gl.bindBuffer(gl.ARRAY_BUFFER,ib);[[2,3,0],[3,4,3],[4,4,7],[5,4,11],[6,4,15]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,S,off*S+o*4);gl.vertexAttribDivisor(l,1)})}
let objs=[];   // el monitor y el móvil
function device(j,x,y,z,ry,rx,w,h,d,r,col,img){const o={x,y,z,rx,ry,rz:0,w,h,d,r};eul(o,q1);const k=(N+j)*STR;data.set([x,y,z,...q1,w,h,d,r,...col,img?0:1,0,0,1,0],k);objs.push([j,img])}
function devices(s,s2,u){
  objs=[];const dv=IX.stream,v=cl(1-(1-((s===dv?1-(s2===dv?0:u):0)+(s2===dv&&s!==dv?u:0)))*1.25),S=s2===dv&&s!==dv?0:9;X.g=null;if(!FITS[dv])return;const nw=X.tall,e=io(v),dy=(1-e)*(S<7?-9:9)*(X.rise??1);
  const mw=nw?5.6:7.6,mh=mw*.625,ph=nw?5.2:5.9,pw=ph*.48,mx=nw?-.55:-3.75,my=nw?1.75:-.1,px=nw?1.95:4.35,py=nw?-1.55:0,t=X.t,b1=Math.sin(t*.6)*.05,b2=Math.sin(t*.7+1)*.07;
  X.g={a:[mx+mw*.36,my,.6],b:[px-pw*.15,py+.2,1]};X.stream=at(e,.5,1);if(v<=0)return;
  const ry1=nw?.1:.27,ry2=nw?-.2:-.34,ex=(ry,k)=>[Math.sin(ry)*k,Math.cos(ry)*k],T=FITS[dv],D=(j,x,y,z,ry,rx,w,h,d,r,c,im)=>device(j,x*T.k+T.x,y*T.k+T.y+dy,z*T.k,ry,rx,w*T.k,h*T.k,d*T.k,r*T.k,c,im);
  let q=ex(ry1,.11);D(0,mx,my+b1,0,ry1,-.03,mw+.24,mh+.24,.18,.2,C.ink,null);D(1,mx+q[0],my+b1,q[1],ry1,-.03,mw,mh,.06,.12,C.white,'home');
  q=ex(ry2,.12);D(2,px,py+b2,1.2,ry2,-.03,pw+.2,ph+.2,.2,.4,C.black,null);D(3,px+q[0],py+b2,1.2+q[1],ry2,-.03,pw,ph,.06,.32,C.white,'phone');
}
/* ---------- el hueco: cada formación se ajusta al espacio que el texto le deja, en cualquier pantalla ---------- */
let FITS=[],rooms={};
const FITTED={cal:0,tasks:0,wheel:0,field:0,globe:0,stream:0,bars:0,zero:0,cube:0,logo:0};for(const k in FITTED)FITTED[k]=IX[k];
function put(o,f){if(!f||f.pick&&!o.pick)return;const kx=f.kx||f.k,ky=f.ky||f.k;o.x=o.x*kx+f.x;o.y=o.y*ky+f.y;o.z*=f.k;o.w*=kx;o.h*=ky;o.d*=f.k;o.r*=f.k}
function fit(){
  const sv={...X};Object.assign(X,{t:2,mx:0,my:0,sort:.5,rec:1,cry:1,pair:null,fly:null,intro:1,cry2:0,crx:0,zoom:1});X.tall=rooms.stream&&(rooms.stream[2]-rooms.stream[0])/(rooms.stream[3]-rooms.stream[1])*W/H<1.25;
  for(const n in FITTED){const s=FITTED[n],m=rooms[n];if(!m||m[2]-m[0]<.02||m[3]-m[1]<.02){FITS[s]=n==='field'?{k:.6,x:0,y:0,pick:1}:{k:1,x:0,y:0};continue}
    const rw=(m[2]-m[0])*W,rh=(m[3]-m[1])*H,cx=((m[0]+m[2])/2-.5)*W,cy=(.5-(m[1]+m[3])/2)*H,f=FITS[s]={k:1,x:0,y:0,pick:n==='field'};X.ai=n==='field'?.64:.85;if(n==='bars')f.kx=f.ky=1;
    for(let it=0;it<(n==='bars'?16:5);it++){const b=bounds(s,f.pick);if(!b)break;const bw=(b[2]-b[0])*W,bh=(b[3]-b[1])*H,ex=((b[0]+b[2])/2-.5)*W,ey=(.5-(b[1]+b[3])/2)*H;
      if(n==='bars'){f.kx*=rw/bw;f.ky*=rh/bh;f.k=Math.min(1,f.kx,f.ky)}else{const k=Math.min(rw/bw,rh/bh);f.k*=it?1+(k-1)*.9:k}
      const c=bounds(s,f.pick);if(!c)break;f.x+=cx-((c[0]+c[2])/2-.5)*W;f.y+=cy-(.5-(c[1]+c[3])/2)*H}}
  const w=rooms.wave;if(w){const h=(w[3]-w[1])*H;X.wv=[(.5-(w[1]+w[3])/2)*H-.1,Math.max(.16,h/(narrow()?4.1:3.7)),((w[0]+w[2])/2-.5)*W,(w[2]-w[0])*W]}
  const g=rooms.field;X.fl=-4.9;if(g){/* el horizonte del suelo, por debajo del texto */const top=(.5-g[1])*H-.2,l=Math.ceil(N/Math.min(30,Math.ceil(W*1.65)))-1,z=3-l*1.42,f=(CAM-z)/CAM;X.fl=Math.min(-3.9,top*f-l*.27)}
  Object.assign(X,sv,{wv:X.wv,fl:X.fl,tall:X.tall});
}
function bounds(s,pick){matrices(s,s,0);devices(s,s,0);pose(s,s,0);const B=boxes(pick);if(!B.length)return null;const o=[9,9,-9,-9];for(const b of B){o[0]=Math.min(o[0],b[0]);o[1]=Math.min(o[1],b[1]);o[2]=Math.max(o[2],b[2]);o[3]=Math.max(o[3],b[3])}return o}
function size(w,h,d){dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d);W=H*w/h;layout();fit()}
function matrices(s,s2,u){const a=STATES[s],b=STATES[s2],g=k=>mix(a[k],b[k],u);
  const rx=g('rx')+X.my*.05+(X.crx||0),ry=g('ry')*(narrow()?.6:1)+X.mx*-.07+(X.cry2||0),E=[Math.sin(-ry)*Math.cos(rx)*CAM,Math.sin(rx)*CAM,Math.cos(ry)*Math.cos(rx)*CAM];if(X.zoom&&X.zoom!==1){for(let i=0;i<3;i++)E[i]*=X.zoom}
  if(X.cam){for(let i=0;i<3;i++)E[i]=X.cam[i]}
  const V=look(E,X.cam?X.cam.slice(3,6):[0,0,0]),n=1,f=60,fv=CAM/(H/2)*(X.lens||1),as=W/H,Pm=new Float32Array([fv/as,0,0,0,0,fv,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]),VP=mul(Pm,V);
  const ls=Math.max(W*.72,8.5),LV=look(SUN.map(v=>v*30),[0,0,0]),LP=new Float32Array([1/ls,0,0,0,0,1/8.8,0,0,0,0,-1/24,0,0,0,-30/24,1]),LM=mul(LP,LV);
  X.VP=VP;return{VP,LM,E}
}
const fogOf=[1,1,1];
function draw(S,bg,al=1){
  if(!ok)return;const pr=X.pair,s=pr?pr[0]:cl(Math.floor(S),0,STATES.length-1),s2=pr?pr[1]:Math.min(s+1,STATES.length-1),u0=pr?pr[2]:S-s,u=io(cl(u0)),a=STATES[s],b=STATES[s2],g=k=>mix(a[k],b[k],u);
  devices(s,s2,u0);pose(s,s2,u0);
  gl.bindVertexArray(vao);attribs(0);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
  const {VP,LM,E}=matrices(s,s2,u);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,smf);gl.viewport(0,0,SMS,SMS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PD.p);gl.uniformMatrix4fv(PD.u.uVP,false,LM);if(PD.u.uL)gl.uniformMatrix4fv(PD.u.uL,false,LM);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);
  gl.drawElementsInstanced(gl.TRIANGLES,nidx,gl.UNSIGNED_SHORT,0,N);if(objs.length){attribs(N);gl.drawElementsInstanced(gl.TRIANGLES,nidx,gl.UNSIGNED_SHORT,0,4);attribs(0)}
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sm);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);
  const wl=g('wall')*al;if(wl>.01){gl.useProgram(PW.p);gl.uniformMatrix4fv(PW.u.uVP,false,VP);gl.uniformMatrix4fv(PW.u.uL,false,LM);gl.uniform1f(PW.u.uWz,(X.wz??-1.5)-(s>=IX.zero?.2:0));gl.uniform1f(PW.u.uK,wl);gl.uniform1f(PW.u.uT,1/SMS);gl.uniform1i(PW.u.uS,1);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE)}
  gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,VP);gl.uniformMatrix4fv(P.u.uL,false,LM);gl.uniform1i(P.u.uA,0);gl.uniform1i(P.u.uS,1);gl.uniform1i(P.u.uI,2);gl.uniform1i(P.u.uV,3);gl.uniform2f(P.u.uG,...GR);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,imgs.film||blank());gl.activeTexture(gl.TEXTURE0);gl.uniform1f(P.u.uT,1.3/SMS);gl.uniform3fv(P.u.uE,E);gl.uniform3fv(P.u.uSun,SUN);gl.uniform3fv(P.u.uFog,bg);gl.uniform1f(P.u.uAl,al);
  gl.uniform2f(P.u.uFd,X.fog?X.fog[0]:CAM+3,X.fog?X.fog[1]:CAM+(s===0||s2===0?16:26));gl.uniform1f(P.u.uM,0);gl.drawElementsInstanced(gl.TRIANGLES,nidx,gl.UNSIGNED_SHORT,0,N);
  for(const [j,im] of objs){attribs(N+j);if(im&&imgs[im]){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,imgs[im]);gl.activeTexture(gl.TEXTURE0)}gl.uniform1f(P.u.uM,im&&imgs[im]?1:0);gl.drawElementsInstanced(gl.TRIANGLES,nidx,gl.UNSIGNED_SHORT,0,1)}
}
function boxes(pick){const o=[],V=X.VP,q=(v,a,b)=>{const t=[a[1]*v[2]-a[2]*v[1],a[2]*v[0]-a[0]*v[2],a[0]*v[1]-a[1]*v[0]].map(k=>k*2);return[v[0]+b*t[0]+a[1]*t[2]-a[2]*t[1],v[1]+b*t[1]+a[2]*t[0]-a[0]*t[2],v[2]+b*t[2]+a[0]*t[1]-a[1]*t[0]]};for(let i=0;i<N+(objs.length?4:0);i++){const j=i*STR,w=data[j+7]/2,h=data[j+8]/2;if(w<.002||h<.002)continue;if(pick&&!ord.mat.includes(i))continue;let x0=9,x1=-9,y0=9,y1=-9;const e=data[j+9]/2;for(const [a,b,c] of [[-w,-h,e],[w,-h,e],[w,h,e],[-w,h,e],[-w,-h,-e],[w,-h,-e],[w,h,-e],[-w,h,-e]]){const p=q([a,b,c],data.slice(j+3,j+6),data[j+6]),X_=p[0]+data[j],Y=p[1]+data[j+1],Z=p[2]+data[j+2],W_=V[3]*X_+V[7]*Y+V[11]*Z+V[15],x=(V[0]*X_+V[4]*Y+V[8]*Z+V[12])/W_,y=(V[1]*X_+V[5]*Y+V[9]*Z+V[13])/W_;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}o.push([(x0+1)/2,(1-y1)/2,(x1+1)/2,(1-y0)/2])}return o}
let bl=null;function blank(){if(!bl){bl=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,bl);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,113,227,255]))}return bl}
/* una nota escrita por quien visita la página */
let nu=0;
function add(day,h,text){const T=h?+h.split(':')[0]*60+ +h.split(':')[1]:0,cl_=col[day]||[];let row=0;cl_.forEach((t,q)=>{if(Math.abs(t-T)<Math.abs(cl_[row]-T))row=q});cl_[row]=T;const k=nu++%NU;ctx.canvas.width=FW;evFace(F.at.us+k,[h||'',text],true);gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);users[k]={day,row,t:X.t}}
return{init,IX,boxes,data:()=>[data,STR],reface:(k,h,t,b)=>{evFace(k,[h,t],b);gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)},paint:(k,p,f)=>{face(k,'us',p,f);gl.bindTexture(gl.TEXTURE_2D_ARRAY,F.tex);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)},at_:()=>F.at,who:()=>who,ord:()=>ord,FITS:()=>FITS,rooms:(o,k)=>{rooms=o;X.keep=k&&k.map(q=>[q[4]?(q[0]-.5)*W:-W,(.5-q[3])*H,(q[2]-.5)*W,(.5-q[1])*H])},setW:(w,h)=>{W=H*w/h},size,draw,faces:l=>{faces(l);deal()},picture,add,clear:()=>{users.length=0;nu=0},X,KIND,STATES,get N(){return N},get W(){return W},get KP(){return KP},R,narrow,mix,cl,io,out,at,setN:n=>N=Math.min(n,N)};
})();
