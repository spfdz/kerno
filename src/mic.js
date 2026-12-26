// Runs in the audio thread: hands over the microphone in pieces of 0.1 s,
// as 16-bit samples, with how loud they are.
class Mic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.b = new Int16Array(Math.round(sampleRate / 10));
    this.n = 0;
    this.e = 0;
  }
  process([input]) {
    const x = input[0];
    if (!x) return true;
    for (const v of x) {
      const s = Math.max(-1, Math.min(1, v));
      this.b[this.n++] = s < 0 ? s * 32768 : s * 32767;
      this.e += s * s;
      if (this.n === this.b.length) {
        const out = this.b.slice();
        this.port.postMessage({ pcm: out.buffer, level: Math.sqrt(this.e / this.n) }, [out.buffer]);
        this.n = this.e = 0;
      }
    }
    return true;
  }
}
registerProcessor('mic', Mic);
