// Small WebAudio synthesiser: no audio files needed. All sounds are generated in the browser.
export class AudioFx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.sizzleGain = null;
    this.noiseBuf = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      this.noiseBuf = this._noiseBuffer(2);
      this._startAmbient();
      this._startSizzle();
    } catch (e) {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
  }

  _noiseBuffer(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }

  _startAmbient() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 240;
    const g = ctx.createGain();
    g.gain.value = 0.16;
    src.connect(lp).connect(g).connect(this.master);
    src.start();
    // soft distant traffic shimmer
    const src2 = ctx.createBufferSource();
    src2.buffer = this.noiseBuf;
    src2.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.5;
    const g2 = ctx.createGain();
    g2.gain.value = 0.025;
    src2.connect(bp).connect(g2).connect(this.master);
    src2.start();
  }

  _startSizzle() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(hp).connect(g).connect(this.master);
    src.start();
    this.sizzleGain = g;
  }

  sizzle(active) {
    if (!this.ctx || !this.sizzleGain) return;
    const t = this.ctx.currentTime;
    this.sizzleGain.gain.cancelScheduledValues(t);
    this.sizzleGain.gain.setTargetAtTime(active ? 0.19 : 0, t, 0.06);
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  burst(dur = 0.08, freq = 1200, vol = 0.12, type = 'bandpass') {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
  }

  click() { this.tone(620, 0.06, 'triangle', 0.08); }
  tick() { this.tone(880, 0.05, 'triangle', 0.06); }
  place() { this.tone(180, 0.1, 'sine', 0.16, 0, 90); this.burst(0.05, 500, 0.05, 'lowpass'); }
  chop() { this.burst(0.06, 2200, 0.14); this.tone(240, 0.05, 'square', 0.04); }
  squeeze() { this.tone(320, 0.14, 'sawtooth', 0.035, 0, 520); }
  paper() { this.burst(0.16, 3200, 0.1, 'highpass'); }
  burn() { this.burst(0.45, 4200, 0.18, 'highpass'); this.tone(140, 0.3, 'sawtooth', 0.06, 0, 60); }
  step() { this.burst(0.035, 220, 0.035, 'lowpass'); }
  orderBell() {
    this.tone(1046, 0.22, 'sine', 0.11, 0);
    this.tone(1318, 0.3, 'sine', 0.09, 0.11);
    this.tone(1568, 0.36, 'sine', 0.07, 0.22);
  }
  ding() {
    this.tone(988, 0.14, 'sine', 0.11, 0);
    this.tone(1318, 0.22, 'sine', 0.1, 0.09);
  }
  cash() {
    this.tone(1318, 0.12, 'square', 0.06, 0);
    this.tone(1760, 0.16, 'square', 0.06, 0.08);
    this.tone(2093, 0.4, 'sine', 0.12, 0.17);
    this.burst(0.12, 5200, 0.06, 'highpass');
  }
  happy() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.08, 0.1 + i * 0.07));
  }
  fail() {
    this.tone(300, 0.24, 'sawtooth', 0.07, 0, 190);
    this.tone(190, 0.34, 'sawtooth', 0.07, 0.18, 110);
  }
  day() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.1, i * 0.1));
    this.tone(1568, 0.6, 'sine', 0.08, 0.5);
  }
}
