/* ---------- grabar lo que oye el micrófono ----------
   El grabador del navegador; en Linux, WebKitGTK tiene uno que entrega archivos vacíos, y ahí se guarda en WAV con el mismo
   hilo de audio del dictado (mic.js). Se usan igual: ondataavailable, onstop, start, stop, state y mimeType. */
class WavRecorder{
 constructor(stream){this.stream=stream;this.state='inactive';this.mimeType='audio/wav';this.P=[]}
 async start(){this.state='recording';const c=this.ctx=new AudioContext({sampleRate:16000});await c.resume().catch(()=>{});await c.audioWorklet.addModule('mic.js');if(this.state!=='recording')return;const w=new AudioWorkletNode(c,'mic',{numberOfOutputs:0});w.port.onmessage=e=>this.state==='recording'&&this.P.push(new Uint8Array(e.data.pcm));c.createMediaStreamSource(this.stream).connect(w)}
 stop(){if(this.state==='inactive')return;this.state='inactive';const n=this.P.reduce((a,x)=>a+x.length,0),r=this.ctx?.sampleRate||16000,h=new DataView(new ArrayBuffer(44)),s=(o,t)=>{for(let i=0;i<t.length;i++)h.setUint8(o+i,t.charCodeAt(i))};
  s(0,'RIFF');h.setUint32(4,36+n,true);s(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,r,true);h.setUint32(28,r*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);s(36,'data');h.setUint32(40,n,true);
  const data=new Blob([h.buffer,...this.P],{type:'audio/wav'});this.ctx?.close().catch(()=>{});setTimeout(()=>{if(n)this.ondataavailable?.({data});this.onstop?.()})}
}
const canRecord=()=>!!navigator.mediaDevices?.getUserMedia&&(LNX||!!window.MediaRecorder);
function recorder(stream,bits){if(LNX)return new WavRecorder(stream);const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm',''].find(m=>!m||MediaRecorder.isTypeSupported(m));return new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:bits}:{})}
