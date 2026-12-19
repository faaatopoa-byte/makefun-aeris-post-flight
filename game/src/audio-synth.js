// All sound is synthesised in the browser: engine putter, wind, ring chime,
// lock warning, flare pop and a soft mail-bell on delivery. No audio files.
export class SkyAudio {
  constructor() { this.ctx = null; this.engine = null; this.wind = null; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = "sawtooth";
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 520;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
    const noise = this.ctx.createBufferSource();
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer; noise.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = "bandpass"; windFilter.frequency.value = 900;
    this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
    noise.connect(windFilter).connect(this.windGain).connect(this.master);
    noise.start();
  }
  update(plane, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 96 + plane.speed * 0.18, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying ? 0.028 + plane.throttle * 0.05 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.09, plane.speed / 2400) : 0, t, 0.15);
  }
  blip(freq, seconds, type = "sine", gain = 0.12) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    env.gain.setValueAtTime(gain, this.ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + seconds);
    osc.connect(env).connect(this.master);
    osc.start(); osc.stop(this.ctx.currentTime + seconds);
  }
  ring() { this.blip(880, 0.22); setTimeout(() => this.blip(1318, 0.3), 90); }
  alarm() { this.blip(1174, 0.14, "square", 0.045); }
  flare() { this.blip(392, 0.3, "triangle", 0.1); }
  thud() { this.blip(74, 0.42, "sine", 0.22); }
  bell() { this.blip(1046, 0.6, "sine", 0.14); setTimeout(() => this.blip(1568, 0.7), 160); }
}
