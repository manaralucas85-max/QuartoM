import { META } from './catalog';
import { rng } from './math';
import type { AnimationTimeline } from './scene';
import type { RoomProject } from './types';

export class AudioManager {
  on = true;
  ctx: BaseAudioContext | null = null;
  master: GainNode | null = null;
  timer: ReturnType<typeof setInterval> | null = null;
  nextStep = 0;
  anchorCtx = 0;
  anchorT = 0;
  noise: AudioBuffer | null = null;

  ensure(): boolean {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return false;
      const ac = new AC();
      this.ctx = ac;
      this.master = ac.createGain();
      this.master.gain.value = this.on ? 0.8 : 0;
      this.master.connect(ac.destination);
      const len = ac.sampleRate * 0.5;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    }
    if ('state' in this.ctx && (this.ctx as AudioContext).state === 'suspended') {
      (this.ctx as AudioContext).resume();
    }
    return true;
  }

  setOn(v: boolean): void {
    this.on = v;
    if (this.master && this.ctx) {
      this.master.gain.linearRampToValueAtTime(v ? 0.8 : 0, this.ctx.currentTime + 0.12);
    }
  }

  fx(kind: string, when?: number, dest?: AudioNode | null, vol?: number): void {
    const ctx = this.ctx || dest?.context;
    if (!ctx) return;
    const t = when ?? ctx.currentTime;
    const out = dest || this.master;
    if (!out) return;
    const v = vol ?? 1;
    const g = ctx.createGain();
    g.connect(out);

    const osc = (type: OscillatorType, f0: number, f1: number, dur: number, vv: number, delay = 0) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t + delay);
      if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + delay + dur);
      og.gain.setValueAtTime(0.0001, t + delay);
      og.gain.exponentialRampToValueAtTime(vv * v, t + delay + 0.012);
      og.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
      o.connect(og);
      og.connect(g);
      o.start(t + delay);
      o.stop(t + delay + dur + 0.05);
    };

    const noise = (dur: number, f: number, q: number, vv: number, type: BiquadFilterType = 'bandpass', delay = 0) => {
      if (!this.noise) return;
      const s = ctx.createBufferSource();
      s.buffer = this.noise;
      const fl = ctx.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      fl.Q.value = q;
      const ng = ctx.createGain();
      const d0 = t + delay;
      ng.gain.setValueAtTime(vv * v, d0);
      ng.gain.exponentialRampToValueAtTime(0.0001, d0 + dur);
      s.connect(fl);
      fl.connect(ng);
      ng.connect(g);
      s.start(d0);
      s.stop(d0 + dur + 0.05);
    };

    g.gain.value = 1;
    switch (kind) {
      case 'pop':
        osc('sine', 540, 190, 0.13, 0.4);
        break;
      case 'wood':
        noise(0.09, 320, 2.5, 0.5);
        osc('triangle', 95, 60, 0.12, 0.35);
        break;
      case 'drawer':
        noise(0.24, 700, 1.2, 0.22, 'lowpass');
        osc('triangle', 140, 90, 0.16, 0.14, 0.14);
        break;
      case 'fabric':
        noise(0.2, 1600, 0.8, 0.13, 'highpass');
        break;
      case 'magic':
        osc('sine', 880, 880, 0.4, 0.16);
        osc('sine', 1174, 1174, 0.4, 0.14, 0.07);
        osc('sine', 1568, 1568, 0.5, 0.12, 0.14);
        noise(0.35, 4200, 1, 0.05, 'highpass');
        break;
      case 'chime':
        osc('sine', 1318, 1318, 0.7, 0.16);
        osc('sine', 1976, 1976, 0.55, 0.08, 0.02);
        break;
      case 'squeak':
        osc('sine', 880, 1350, 0.09, 0.16);
        osc('sine', 1350, 720, 0.11, 0.14, 0.09);
        break;
    }
  }

  note(ctx: BaseAudioContext, when: number, dest: AudioNode, freq: number, dur: number, vol: number, type: OscillatorType = 'triangle'): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g);
    g.connect(dest);
    o.start(when);
    o.stop(when + dur + 0.05);
  }

  musicStep(ctx: BaseAudioContext, when: number, dest: AudioNode, step: number, seed: number): void {
    const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
    const R = rng(seed + (step % 16) * 77);
    const patVal = rng(seed)();
    if (step % 2 === 0 || R() > 0.55) {
      const n = scale[Math.floor(rng(seed + step * 13)() * scale.length)];
      this.note(ctx, when, dest, n, 0.5, 0.085, 'triangle');
      if (step % 8 === 4) this.note(ctx, when + 0.02, dest, n * 2, 0.4, 0.03, 'sine');
    }
    if (step % 4 === 0) {
      const bass = [130.81, 98, 110, 146.83][((step / 4) | 0) % 4];
      this.note(ctx, when, dest, bass, 0.9, 0.07, 'sine');
    }
    if (step % 16 === 14 && patVal > 0.4) this.note(ctx, when, dest, 1046.5, 0.8, 0.04, 'sine');
  }

  startMusic(t: number, seed: number): void {
    if (!this.ensure() || !this.ctx || !this.master) return;
    this.stopMusic();
    this.anchorCtx = this.ctx.currentTime + 0.06;
    this.anchorT = t;
    this.nextStep = Math.floor(t / 0.42);
    this.timer = setInterval(() => {
      if (!this.ctx || !this.master) return;
      const projT = this.anchorT + (this.ctx.currentTime - this.anchorCtx);
      while (this.nextStep * 0.42 < projT + 0.6) {
        const st = this.nextStep * 0.42;
        const when = this.anchorCtx + (st - this.anchorT);
        if (when > this.ctx.currentTime - 0.02) {
          this.musicStep(this.ctx, when, this.master, this.nextStep, seed);
        }
        this.nextStep++;
      }
    }, 180);
  }

  stopMusic(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async renderOffline(p: RoomProject, tl: AnimationTimeline): Promise<AudioBuffer | null> {
    const OAC =
      window.OfflineAudioContext ||
      (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    if (!OAC) return null;
    const sr = 44100;
    const dur = p.duration;
    const oc = new OAC(2, Math.ceil(sr * dur), sr);
    const master = oc.createGain();
    master.gain.value = 0.9;
    master.connect(oc.destination);

    const saveCtx = this.ctx;
    const saveNoise = this.noise;
    this.ctx = oc;
    const len = sr * 0.5;
    const buf = oc.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const R = rng(p.seed);
    for (let i = 0; i < len; i++) d[i] = R() * 2 - 1;
    this.noise = buf;

    const steps = Math.floor(dur / 0.42);
    for (let s = 0; s < steps; s++) this.musicStep(oc, s * 0.42 + 0.05, master, s, p.seed);
    let count = 0;
    for (const it of p.items) {
      const sch = tl.sched.get(it.id);
      if (!sch) continue;
      if (count++ < 400) this.fx(META[it.type].snd, Math.min(sch.settle, dur - 0.3), master, 0.8);
    }
    const ls = tl.stage('lightson');
    if (ls.start < dur - 0.6) this.fx('magic', ls.start + ls.dur * 0.3, master, 1);
    const fin = tl.stage('finale');
    if (fin.start < dur - 0.8) this.fx('chime', fin.start + 0.2, master, 1);

    const rendered = await oc.startRendering();
    this.ctx = saveCtx;
    this.noise = saveNoise;
    return rendered;
  }
}
