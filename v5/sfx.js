// Zero-dependency Web Audio API sound effects engine for Islam Elmenshawy v5 3D Portfolio

const PENTATONIC = [330, 370, 415, 494, 554, 659, 740, 831];
const STORAGE_KEY = "islam_sfx";

function readInitialEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

class SoundEngine {
  constructor() {
    this.enabled = readInitialEnabled();
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.lastTick = 0;
    this.lastHover = 0;
    this._scrollNodes = null;
    this._scrollActive = false;
    this._bindUnlock();
  }

  _bindUnlock() {
    if (typeof window === "undefined") return;
    const onGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === "running") {
        window.removeEventListener("pointerdown", onGesture, true);
        window.removeEventListener("keydown", onGesture, true);
        window.removeEventListener("touchstart", onGesture, true);
        window.removeEventListener("wheel", onGesture, true);
      }
    };
    window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    window.addEventListener("keydown", onGesture, { capture: true, passive: true });
    window.addEventListener("touchstart", onGesture, { capture: true, passive: true });
    window.addEventListener("wheel", onGesture, { capture: true, passive: true });
  }

  _ensureCtx() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      this._buildNoise();
    } catch {
      this.ctx = null;
      this.master = null;
    }
    return this.ctx;
  }

  _buildNoise() {
    if (!this.ctx) return;
    try {
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    } catch {
      this.noiseBuf = null;
    }
  }

  unlock() {
    const ctx = this._ensureCtx();
    if (!ctx) return null;
    if (ctx.state === "suspended" && this.enabled && !document.hidden) {
      try {
        ctx.resume().catch(() => {});
      } catch {}
    }
    return ctx;
  }

  _ready() {
    if (!this.enabled || (typeof document !== "undefined" && document.hidden)) return null;
    const ctx = this.unlock();
    if (!ctx || !this.master || ctx.state !== "running") return null;
    return ctx;
  }

  setHidden(hidden) {
    if (!this.ctx) return;
    try {
      if (hidden && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      } else if (!hidden && this.enabled && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    } catch {}
  }

  isEnabled() {
    return this.enabled;
  }

  _ensureScrollNodes(ctx) {
    if (this._scrollNodes) return this._scrollNodes;
    if (!ctx || !this.master) return null;
    try {
      const scrollGain = ctx.createGain();
      scrollGain.gain.value = 0.0001;
      scrollGain.connect(this.master);

      const toneGain = ctx.createGain();
      toneGain.gain.value = 0.42;
      toneGain.connect(scrollGain);

      const oscA = ctx.createOscillator();
      oscA.type = "sine";
      oscA.frequency.value = 260;

      const oscB = ctx.createOscillator();
      oscB.type = "triangle";
      oscB.frequency.value = 390;

      oscA.connect(toneGain);
      oscB.connect(toneGain);

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 16;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 18;
      lfo.connect(lfoGain);
      lfoGain.connect(oscA.frequency);
      lfoGain.connect(oscB.frequency);

      const vortexFilter = ctx.createBiquadFilter();
      vortexFilter.type = "bandpass";
      vortexFilter.frequency.value = 480;
      vortexFilter.Q.value = 4.2;

      const vortexGain = ctx.createGain();
      vortexGain.gain.value = 0.48;
      vortexFilter.connect(vortexGain);
      vortexGain.connect(scrollGain);

      let noiseSrc = null;
      if (this.noiseBuf) {
        noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.noiseBuf;
        noiseSrc.loop = true;
        noiseSrc.connect(vortexFilter);
        noiseSrc.start();
      }

      const subOsc = ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.value = 110;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.22;
      subOsc.connect(subGain);
      subGain.connect(scrollGain);

      oscA.start();
      oscB.start();
      lfo.start();
      subOsc.start();

      this._scrollNodes = {
        scrollGain,
        toneGain,
        oscA,
        oscB,
        lfo,
        lfoGain,
        vortexFilter,
        vortexGain,
        noiseSrc,
        subOsc,
        subGain,
      };
    } catch {
      this._scrollNodes = null;
    }
    return this._scrollNodes;
  }

  _silenceScroll(tc = 0.08) {
    if (!this._scrollNodes || !this.ctx) return;
    try {
      this._scrollNodes.scrollGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, tc);
    } catch {}
    this._scrollActive = false;
  }

  // Continuous Ant-Man Pym-Particle shrink (vel > 0) / grow-back (vel < 0) scroll modulation
  updateScroll(vel, progress = 0) {
    if (!this.enabled || (typeof document !== "undefined" && document.hidden)) {
      if (this._scrollActive) this._silenceScroll(0.04);
      return;
    }
    if (!this.ctx || this.ctx.state !== "running") return;

    const absVel = Math.abs(vel);
    if (absVel < 0.6) {
      if (this._scrollActive) this._silenceScroll(0.08);
      return;
    }

    const nodes = this._ensureScrollNodes(this.ctx);
    if (!nodes) return;

    this._scrollActive = true;
    try {
      const now = this.ctx.currentTime;
      const speed = Math.min(1, absVel / 140);
      const p = Math.max(0, Math.min(1, progress));

      let baseFreq;
      let lfoFreq;
      let lfoDepth;
      let vortexFreq;
      let subFreq;
      let subLevel;

      if (vel > 0) {
        // Scrolling forward/down: Ant-Man shrinking into the Quantum Realm
        baseFreq = Math.max(20, 260 + p * 680 + speed * 520);
        lfoFreq = Math.max(1, 12 + p * 16 + speed * 12);
        lfoDepth = 18 + speed * 65;
        vortexFreq = Math.max(60, 450 + p * 1500 + speed * 1200);
        subFreq = Math.max(20, 110 + p * 75);
        subLevel = Math.max(0.0001, (1 - p * 0.75) * 0.24);
      } else {
        // Scrolling backward/up: growing back to full macro scale
        baseFreq = Math.max(115, 520 - (1 - p) * 240 - speed * 150);
        lfoFreq = Math.max(1, 10 + (1 - speed) * 8);
        lfoDepth = 12 + speed * 38;
        vortexFreq = Math.max(220, 1400 - speed * 900 - (1 - p) * 400);
        subFreq = Math.max(55, 92 - speed * 28);
        subLevel = 0.34 + (1 - p) * 0.24;
      }

      const tc = 0.045;
      nodes.oscA.frequency.setTargetAtTime(baseFreq, now, tc);
      nodes.oscB.frequency.setTargetAtTime(Math.max(20, baseFreq * 1.498), now, tc);
      nodes.lfo.frequency.setTargetAtTime(lfoFreq, now, tc);
      nodes.lfoGain.gain.setTargetAtTime(lfoDepth, now, tc);
      nodes.vortexFilter.frequency.setTargetAtTime(vortexFreq, now, tc);
      nodes.subOsc.frequency.setTargetAtTime(subFreq, now, tc);
      nodes.subGain.gain.setTargetAtTime(subLevel, now, tc);
      nodes.scrollGain.gain.setTargetAtTime(Math.min(0.42, 0.06 + speed * 0.36), now, tc);
    } catch {}
  }

  setEnabled(val, persist = true) {
    this.enabled = Boolean(val);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, this.enabled ? "on" : "off");
      } catch {}
    }
    if (this.enabled) {
      this.unlock();
      this._playConfirm();
    } else {
      this._silenceScroll(0.02);
    }
  }

  toggle() {
    this.setEnabled(!this.enabled, true);
    return this.enabled;
  }

  _playConfirm() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.master) return;
    const run = () => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.3, now);
        osc.frequency.exponentialRampToValueAtTime(784, now + 0.08);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.15);
      } catch {}
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run).catch(() => {});
  }

  // Soft crystalline detent click when entering a tunnel station
  tick(idx = 0) {
    const nowMs = performance.now();
    if (nowMs - this.lastTick < 70) return;
    const ctx = this._ready();
    if (!ctx) return;
    this.lastTick = nowMs;
    try {
      const now = ctx.currentTime;
      const base = PENTATONIC[Math.abs(idx) % PENTATONIC.length];
      const freq = idx >= 8 ? base * 1.18 : base;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();

      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc1.connect(g);
      osc2.connect(g2);
      g2.connect(g);
      g.connect(this.master);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.052);
      osc2.stop(now + 0.052);
    } catch {}
  }

  // Ultra-soft airy high-frequency micro-blip on card/core hover
  hover() {
    const nowMs = performance.now();
    if (nowMs - this.lastHover < 90) return;
    const ctx = this._ready();
    if (!ctx) return;
    this.lastHover = nowMs;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.032);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  // Crisp minimal tactile UI click
  click() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.032);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  // Warm ascending dual-sine chord + soft bandpass noise swell for drawer open
  open() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [392, 587.3].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * 0.94, now + i * 0.03);
        osc.frequency.exponentialRampToValueAtTime(freq, now + i * 0.03 + 0.08);
        g.gain.setValueAtTime(0.0001, now + i * 0.03);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.11, now + i * 0.03 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.03);
        osc.stop(now + 0.2);
      });

      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.exponentialRampToValueAtTime(1400, now + 0.16);
        filter.Q.value = 1.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.09, now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.2);
      }
    } catch {}
  }

  // Gentle descending muted glass tone for drawer close
  close() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.145);
    } catch {}
  }

  // Ant-Man Pym-Particle shrink/grow burst for tunnel launch / return
  launch(reverse = false) {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 3.5;
        if (reverse) {
          filter.frequency.setValueAtTime(1800, now);
          filter.frequency.exponentialRampToValueAtTime(220, now + 0.32);
        } else {
          filter.frequency.setValueAtTime(300, now);
          filter.frequency.exponentialRampToValueAtTime(2400, now + 0.28);
        }
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.2, now + 0.05);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + (reverse ? 0.34 : 0.3));
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.36);
      }

      const chirp = ctx.createOscillator();
      const cg = ctx.createGain();
      chirp.type = "sine";
      if (reverse) {
        chirp.frequency.setValueAtTime(1180, now);
        chirp.frequency.exponentialRampToValueAtTime(115, now + 0.31);
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.16, now + 0.03);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.33);

        const thump = ctx.createOscillator();
        const tg = ctx.createGain();
        thump.type = "sine";
        thump.frequency.setValueAtTime(125, now);
        thump.frequency.exponentialRampToValueAtTime(48, now + 0.28);
        tg.gain.setValueAtTime(0.0001, now);
        tg.gain.linearRampToValueAtTime(0.18, now + 0.02);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        thump.connect(tg);
        tg.connect(this.master);
        thump.start(now);
        thump.stop(now + 0.32);
      } else {
        chirp.frequency.setValueAtTime(190, now);
        chirp.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
        chirp.frequency.exponentialRampToValueAtTime(720, now + 0.28);

        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        mod.type = "sine";
        mod.frequency.value = 26;
        modGain.gain.value = 90;
        mod.connect(modGain);
        modGain.connect(chirp.frequency);
        mod.start(now);
        mod.stop(now + 0.31);

        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.16, now + 0.035);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      }
      chirp.connect(cg);
      cg.connect(this.master);
      chirp.start(now);
      chirp.stop(now + 0.35);
    } catch {}
  }

  // Resonant sci-fi harmonic shimmer for clicking the 3D AI Core
  core() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const freqs = [196, 392, 587.3, 784];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.015, now + 0.4);
        const peak = i === 0 ? 0.16 : 0.075 / (i * 0.7 + 0.5);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.03 + i * 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.44);
      });
    } catch {}
  }

  // Pleasant two-note ascending chime for copy link / form submit
  success() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [
        { f: 587.3, t: 0, d: 0.12 },
        { f: 880, t: 0.075, d: 0.16 },
      ].forEach((n) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(0.0001, now + n.t);
        g.gain.linearRampToValueAtTime(0.16, now + n.t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);
      });
    } catch {}
  }
}

export const sfx = new SoundEngine();
