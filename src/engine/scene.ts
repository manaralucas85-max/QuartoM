import { DYN, META, STAGES, THEMES } from './catalog';
import { DRAW } from './drawers';
import {
  al,
  box,
  circ,
  clamp,
  cloud,
  DEG,
  ell,
  eoBack,
  eoBounce,
  eoCubic,
  fmtT,
  h32,
  lerp,
  ln,
  lum,
  mFlower,
  mix,
  mPlanet,
  pat,
  poly,
  rng,
  rr,
  sh,
  shadowE,
  sm,
  star,
  TAU,
  txt,
  vg,
} from './math';
import type { ComputedStage, RoomItem, RoomProject } from './types';

export const LW = [
  [60, 30],
  [210, 90],
  [210, 760],
  [60, 880],
];
export const FLOOR = [
  [60, 880],
  [210, 760],
  [1010, 760],
  [1060, 880],
];
export const CEIL = [
  [60, 30],
  [210, 90],
  [1010, 90],
  [1060, 30],
];

// Window positioned cleanly on the right-center of the back wall so the left/center wall stays open for furniture & art
export const WIN = { x: 675, y: 168, w: 225, h: 245 };

export class AnimationTimeline {
  p: RoomProject;
  stages: ComputedStage[] = [];
  sched: Map<number, { enter: number; dur: number; settle: number }> = new Map();

  constructor(p: RoomProject) {
    this.p = p;
    this.compute();
  }

  compute(): void {
    const p = this.p;
    const total = p.duration;
    const ws = STAGES.map((s) => p.weights[s.key] ?? s.w);
    const sum = ws.reduce((a, b) => a + b, 0);
    let acc = 0;
    this.stages = STAGES.map((s, i) => {
      const d = (total * ws[i]) / sum;
      const st: ComputedStage = { ...s, start: acc, end: acc + d, dur: d, idx: i };
      acc += d;
      return st;
    });

    const by: Record<string, RoomItem[]> = {};
    p.items.forEach((it) => {
      (by[it.stage] = by[it.stage] || []).push(it);
    });

    this.sched = new Map();
    for (const st of this.stages) {
      const list = by[st.key] || [];
      const n = list.length;
      list.forEach((it, i) => {
        const dur = Math.min(it.durOv || p.anim.enterDur, Math.max(0.35, st.dur / (n + 0.4)));
        let enter: number;
        if (it.at != null) {
          enter = st.start + it.at * Math.max(0, st.dur - dur);
        } else {
          enter =
            n <= 1
              ? st.start + st.dur * 0.12
              : st.start + st.dur * 0.06 + (st.dur - dur) * 0.88 * (i / (n - 1));
        }
        enter = Math.min(enter, st.end - dur * 0.6);
        this.sched.set(it.id, { enter, dur, settle: enter + dur });
      });
    }

    // Ensure items resting on a surface (surfaceId) never appear before their host furniture settles
    for (const it of p.items) {
      if (!it.surfaceId) continue;
      const host = this.sched.get(it.surfaceId);
      const child = this.sched.get(it.id);
      if (host && child && child.enter < host.settle - 0.1) {
        const shift = host.settle - 0.05;
        child.enter = Math.min(shift, total - 0.35);
        child.settle = child.enter + child.dur;
      }
    }
  }

  stage(k: string): ComputedStage {
    return this.stages.find((s) => s.key === k) || this.stages[0];
  }

  stageAt(t: number): ComputedStage {
    for (const s of this.stages) if (t < s.end) return s;
    return this.stages[this.stages.length - 1];
  }
}

class WallSystem {
  render(c: CanvasRenderingContext2D, p: RoomProject, pr: { a: number; b: number; paper: number }): void {
    poly(c, LW, mix('#efe9f7', p.wallB.color, pr.b));
    c.save();
    poly(c, LW);
    c.clip();
    c.fillStyle = vg(c, 60, 0, 880, al('#ffffff', 0.14), al('#241b4d', 0.14));
    c.fillRect(40, 20, 190, 880);
    if (pr.b > 0 && pr.b < 1) {
      c.fillStyle = al('#ffffff', 0.5);
      c.fillRect(40, 30 + 850 * pr.b - 6, 190, 10);
    }
    c.restore();

    c.fillStyle = '#f3eef9';
    c.fillRect(210, 90, 800, 670);
    if (pr.a > 0) {
      c.fillStyle = p.wallA.color;
      c.fillRect(210, 90, 800, 670 * Math.min(pr.a, 1));
    }
    if (pr.a > 0 && pr.a < 1) {
      c.fillStyle = al('#ffffff', 0.65);
      c.fillRect(210, 90 + 670 * pr.a - 5, 800, 8);
      box(c, 540, 90 + 670 * pr.a - 14, 130, 26, 12, '#ffc93c', sh('#ffc93c', -0.35), 3);
      ln(c, 605, 90 + 670 * pr.a + 12, 605, 90 + 670 * pr.a + 42, sh('#ffc93c', -0.35), 6);
    }
    c.fillStyle = vg(c, 210, 90, 240, al('#ffffff', 0.16), al('#ffffff', 0));
    c.fillRect(210, 90, 800, 240);
    if (pr.paper > 0 && p.wallA.pattern !== 'nenhum') {
      c.save();
      c.beginPath();
      c.rect(210, 90, 800 * pr.paper, 670);
      c.clip();
      const dark = lum(p.wallA.color) > 0.62;
      pat(c, p.wallA.pattern, 210, 90, 800, 670, dark ? sh(p.wallA.color, -0.22) : '#ffffff', p.seed, dark ? 0.5 : 0.4);
      c.restore();
      if (pr.paper < 1) {
        c.fillStyle = al('#ffffff', 0.7);
        c.fillRect(210 + 800 * pr.paper - 4, 90, 7, 670);
      }
    }
    if (p.ceiling) {
      poly(c, CEIL, mix('#efe9f7', sh(p.wallA.color, 0.3), pr.a));
      poly(c, CEIL, null, al('#241b4d', 0.12), 3);
    }
    poly(c, LW, null, al('#241b4d', 0.16), 3);
    c.strokeStyle = al('#241b4d', 0.16);
    c.lineWidth = 3;
    c.strokeRect(210, 90, 800, 670);
    box(c, 1010, 90, 14, 670, 3, sh(p.wallA.color, -0.3));
  }

  fixtures(c: CanvasRenderingContext2D, p: RoomProject): void {
    // Architectural 2.5D Door on the Left Perspective Wall (frees the entire back wall!)
    // Left floor line goes from (60, 880) to (210, 760): y(x) = 880 - 0.8 * (x - 60)
    const floorY = (x: number) => 880 - 0.8 * (x - 60);
    const dx0 = 84;
    const dx1 = 164;
    const fy0 = floorY(dx0);
    const fy1 = floorY(dx1);
    const dh0 = 408;
    const dh1 = 382;
    // Outer frame
    poly(
      c,
      [
        [dx0 - 6, fy0 + 2],
        [dx0 - 6, fy0 - dh0 - 12],
        [dx1 + 6, fy1 - dh1 - 10],
        [dx1 + 6, fy1 + 2],
      ],
      sh(p.wallB.color, -0.18),
      '#d8c9b2',
      3
    );
    // Door leaf
    poly(
      c,
      [
        [dx0, fy0],
        [dx0, fy0 - dh0],
        [dx1, fy1 - dh1],
        [dx1, fy1],
      ],
      vg(c, dx0, fy0 - dh0, dh0, '#fdf6ec', '#efe3d0'),
      '#cbbba2',
      3.5
    );
    // Upper recessed panel
    poly(
      c,
      [
        [dx0 + 12, fy0 - dh0 + 24],
        [dx1 - 12, fy1 - dh1 + 22],
        [dx1 - 12, fy1 - dh1 + 165],
        [dx0 + 12, fy0 - dh0 + 175],
      ],
      al('#ffffff', 0.5),
      '#d8c9b2',
      2.5
    );
    // Lower recessed panel
    poly(
      c,
      [
        [dx0 + 12, fy0 - dh0 + 196],
        [dx1 - 12, fy1 - dh1 + 184],
        [dx1 - 12, fy1 - 24],
        [dx0 + 12, fy0 - 26],
      ],
      al('#ffffff', 0.5),
      '#d8c9b2',
      2.5
    );
    // Door handle
    circ(c, dx1 - 14, (fy0 + fy1) / 2 - 190, 6.5, p.accent, sh(p.accent, -0.35), 2.5);

    // Back-right Window Frame & Sill (glass view rendered dynamically per lighting phase)
    const w = WIN;
    box(c, w.x - 16, w.y - 16, w.w + 32, w.h + 32, 26, '#ffffff', '#d8d2e8', 4);
    box(c, w.x - 26, w.y + w.h + 14, w.w + 52, 16, 8, '#ffffff', '#d8d2e8', 3);
  }

  windowView(c: CanvasRenderingContext2D, p: RoomProject, t: number, night: number): void {
    const w = WIN;
    const n = clamp(night, 0, 1);

    // Smooth day -> dusk -> deep night sky gradient
    const skyTop =
      n < 0.45
        ? mix('#7ec8ff', '#3a2d7a', n / 0.45)
        : mix('#3a2d7a', '#070a26', (n - 0.45) / 0.55);
    const skyBot =
      n < 0.45
        ? mix('#dff3ff', '#e58478', n / 0.45)
        : mix('#e58478', '#151c52', (n - 0.45) / 0.55);

    const sky = vg(c, w.x, w.y, w.h, skyTop, skyBot);
    box(c, w.x, w.y, w.w, w.h, 16, sky);

    c.save();
    rr(c, w.x, w.y, w.w, w.h, 16);
    c.clip();

    // Daytime sun sets & fades completely away before full night
    const sunAlpha = clamp(1 - n / 0.52, 0, 1);
    if (sunAlpha > 0.01) {
      const sy = w.y + 52 + n * 140;
      const sunCol = mix('#ffc93c', '#ff7b54', clamp(n / 0.52, 0, 1));
      circ(c, w.x + 52, sy, 34, al(sunCol, 0.28 * sunAlpha));
      circ(c, w.x + 52, sy, 26, al(sunCol, sunAlpha));
    }

    // Twinkling stars inside the window glass once night settles in
    if (n > 0.24) {
      const starFade = sm(0.24, 0.8, n);
      const R = rng(p.seed + 3);
      for (let i = 0; i < 14; i++) {
        const sx = w.x + 16 + R() * (w.w - 32);
        const sy = w.y + 14 + R() * (w.h - 62);
        const sz = 2.2 + R() * 2.8;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.3 + i * 1.7);
        star(c, sx, sy, sz, al('#fff9c4', starFade * tw));
      }
    }

    // Crescent moon rising cleanly in the upper-right pane
    if (n > 0.3) {
      const mAlpha = sm(0.3, 0.78, n);
      const mx = w.x + w.w - 48;
      const my = lerp(w.y + 84, w.y + 46, mAlpha);
      circ(c, mx, my, 27, al('#fff59d', 0.22 * mAlpha));
      c.save();
      c.globalAlpha *= mAlpha;
      c.beginPath();
      c.arc(mx, my, 18, Math.PI * 0.32, Math.PI * 1.68);
      c.arc(mx + 9, my, 13.8, Math.PI * 1.55, Math.PI * 0.45, true);
      c.closePath();
      c.fillStyle = '#fff9c4';
      c.fill();
      c.restore();
    }

    // Clouds darken softly from daytime white to quiet night indigo
    const cloudCol =
      n < 0.45
        ? mix('#ffffff', '#d7a8d6', n / 0.45)
        : mix('#d7a8d6', '#252d6b', (n - 0.45) / 0.55);
    const cloudAlpha = lerp(0.9, 0.52, n);
    cloud(c, w.x + 140, w.y + 70, 26, al(cloudCol, cloudAlpha));
    cloud(c, w.x + 70, w.y + 150, 20, al(cloudCol, cloudAlpha * 0.92));
    cloud(c, w.x + 185, w.y + 180, 24, al(cloudCol, cloudAlpha * 0.95));

    // Rolling hill outside shifts from sunny meadow to moonlit night green
    const hillCol = mix('#a5d6a7', '#1e3a38', n);
    ell(c, w.x + w.w / 2, w.y + w.h + 16, 150, 42, hillCol);

    // Subtle glass sheen
    c.fillStyle = al('#ffffff', lerp(0.14, 0.05, n));
    c.beginPath();
    c.moveTo(w.x + 18, w.y);
    c.lineTo(w.x + 74, w.y);
    c.lineTo(w.x + 16, w.y + w.h);
    c.lineTo(w.x, w.y + w.h);
    c.closePath();
    c.fill();

    c.restore();

    // Window cross muntins cleanly above glass & behind curtains
    const frameCol = mix('#ffffff', '#cfd8f6', n * 0.4);
    ln(c, w.x + w.w / 2, w.y, w.x + w.w / 2, w.y + w.h, frameCol, 10);
    ln(c, w.x, w.y + w.h / 2, w.x + w.w, w.y + w.h / 2, frameCol, 10);
  }
}

class FloorSystem {
  render(c: CanvasRenderingContext2D, p: RoomProject, pr: number): void {
    c.save();
    poly(c, FLOOR);
    c.clip();
    c.fillStyle = '#e7dfd2';
    c.fillRect(40, 755, 1040, 135);
    if (pr > 0) {
      c.save();
      c.beginPath();
      c.rect(40, 755, 1040 * Math.min(pr, 1), 135);
      c.clip();
      const fc = p.floor.color,
        t = p.floor.type;
      const lx = (y: number) => 60 + ((210 - 60) * (880 - y)) / 120;
      const rx = (y: number) => 1060 + ((1010 - 1060) * (880 - y)) / 120;
      if (t === 'madeira') {
        for (let r = 0; r < 5; r++) {
          const y0 = 760 + r * 24,
            y1 = y0 + 24;
          poly(c, [[lx(y1), y1], [lx(y0), y0], [rx(y0), y0], [rx(y1), y1]], sh(fc, r % 2 ? 0.06 : -0.05));
          ln(c, lx(y0), y0, rx(y0), y0, al('#241b4d', 0.14), 2);
          const R = rng(p.seed + r * 13);
          for (let k = 0; k < 5; k++) {
            const f = 0.12 + k * 0.19 + R() * 0.05;
            ln(c, lerp(lx(y0), rx(y0), f), y0, lerp(lx(y1), rx(y1), f), y1, al('#241b4d', 0.16), 2);
          }
        }
        c.fillStyle = vg(c, 0, 760, 120, al('#ffffff', 0.2), al('#ffffff', 0));
        c.fillRect(40, 755, 1040, 135);
      } else if (t === 'carpete') {
        c.fillStyle = fc;
        c.fillRect(40, 755, 1040, 135);
        const R = rng(p.seed);
        for (let i = 0; i < 220; i++) {
          circ(c, 50 + R() * 1010, 760 + R() * 120, 1.6, al(R() > 0.5 ? '#ffffff' : '#241b4d', 0.08));
        }
      } else if (t === 'colorido') {
        for (let r = 0; r < 4; r++) {
          const y0 = 760 + r * 30,
            y1 = y0 + 30;
          for (let k = 0; k < 9; k++) {
            const f0 = k / 9,
              f1 = (k + 1) / 9;
            poly(
              c,
              [
                [lerp(lx(y1), rx(y1), f0), y1],
                [lerp(lx(y0), rx(y0), f0), y0],
                [lerp(lx(y0), rx(y0), f1), y0],
                [lerp(lx(y1), rx(y1), f1), y1],
              ],
              (r + k) % 2 ? sh(fc, 0.22) : fc,
              al('#241b4d', 0.08),
              1.5
            );
          }
        }
      } else {
        c.fillStyle = fc;
        c.fillRect(40, 755, 1040, 135);
        poly(c, [[lx(870), 870], [lx(770), 770], [rx(770), 770], [rx(870), 870]], null, al('#ffffff', 0.5), 4);
      }
      c.restore();
      if (pr < 1) {
        c.fillStyle = al('#ffffff', 0.6);
        c.fillRect(40 + 1040 * pr - 4, 755, 7, 135);
      }
    }
    c.restore();
    poly(c, FLOOR, null, al('#241b4d', 0.18), 3);
    poly(c, [[60, 880], [1060, 880], [1060, 893], [60, 893]], sh(p.floor.color, -0.32));
    if (pr > 0.85) {
      const ba = (pr - 0.85) / 0.15;
      c.save();
      c.globalAlpha = ba;
      box(c, 210, 738, 800, 24, 4, '#fdf8ee', '#d8d2e8', 2.5);
      poly(c, [[60, 852], [210, 738], [210, 762], [60, 880]], '#f1ead9', '#d8d2e8', 2.5);
      c.restore();
    }
  }
}

class LightingSystem {
  phase(tl: AnimationTimeline, t: number, p: RoomProject): { dim: number; glow: number; night: number } {
    const has = p.items.some((i) => META[i.type]?.cat === 'iluminacao');
    const ls = tl.stage('lightson'),
      fin = tl.stage('finale');
    if (t < ls.start) return { dim: 0, glow: 0, night: 0 };
    const q = (t - ls.start) / ls.dur;
    let dim = sm(0, 0.35, q) * (has ? 0.46 : 0.12),
      glow = sm(0.18, 0.78, q),
      night = has ? sm(0.05, 0.65, q) : 0;
    if (t >= fin.start) {
      dim = lerp(dim, has ? 0.32 : 0.06, sm(fin.start, fin.start + fin.dur * 0.6, t));
      glow = 1;
      night = has ? 1 : 0;
    }
    return { dim, glow, night };
  }

  glowPos(o: RoomItem): { x: number; y: number; r: number } | null {
    const s = o.scale;
    const dyMap: Record<string, number> = {
      chandelier: 80,
      ceilinglamp: 92,
      lamp: -160,
      tablelamp: -70,
      nightlight: -42,
      moonlamp: -62,
      unicornlamp: -60,
      galaxy: -50,
    };
    const dy = dyMap[o.type];
    if (dy === undefined) return null;
    return { x: o.x, y: o.y + dy * s, r: (o.type === 'chandelier' ? 190 : o.type === 'lamp' ? 160 : 130) * s };
  }

  renderGlows(
    c: CanvasRenderingContext2D,
    p: RoomProject,
    t: number,
    ph: { dim: number; glow: number },
    anim: RoomProject['anim']
  ): void {
    if (ph.glow <= 0) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const inten = ph.glow * anim.glow;
    for (const o of p.items) {
      const cat = META[o.type]?.cat;
      if (cat !== 'iluminacao') continue;
      if (o.type === 'ledstrip') {
        c.save();
        c.globalAlpha = 0.5 * inten;
        const g = c.createLinearGradient(220, 0, 1000, 0);
        for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, `hsl(${(t * 24 + i * 70) % 360} 90% 60%)`);
        c.strokeStyle = g;
        c.lineWidth = 14;
        c.shadowColor = '#8b5cf6';
        c.shadowBlur = 30;
        c.beginPath();
        c.moveTo(220, 102);
        c.lineTo(1000, 102);
        c.stroke();
        c.beginPath();
        c.moveTo(66, 40);
        c.lineTo(208, 96);
        c.stroke();
        c.restore();
        continue;
      }
      if (o.type === 'glowstars' || o.type === 'ceilingstars') continue;
      const gp = this.glowPos(o);
      if (!gp) continue;
      let col = '#ffd54f';
      if (o.type === 'galaxy') col = '#38b6ff';
      if (o.type === 'unicornlamp') col = '#ff8fab';
      if (o.type === 'moonlamp') col = '#fff59d';
      const g = c.createRadialGradient(gp.x, gp.y, 4, gp.x, gp.y, gp.r);
      g.addColorStop(0, al(col, 0.5 * inten));
      g.addColorStop(1, al(col, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(gp.x, gp.y, gp.r, 0, TAU);
      c.fill();
      if (o.type === 'galaxy') {
        for (let i = 0; i < 3; i++) {
          c.save();
          c.translate(gp.x, gp.y);
          c.rotate(-0.5 + i * 0.5 + Math.sin(t * 0.35 + i) * 0.22);
          const bg = c.createLinearGradient(0, 0, 0, -300);
          bg.addColorStop(0, al(['#38b6ff', '#8b5cf6', '#ff4fa3'][i], 0.3 * inten));
          bg.addColorStop(1, al('#38b6ff', 0));
          poly(c, [[0, 0], [-80, -300], [80, -300]], bg);
          c.restore();
        }
        const R = rng(p.seed + 5);
        for (let i = 0; i < 16; i++) {
          const sx = 240 + R() * 740,
            sy = 110 + R() * 420;
          star(c, sx, sy, 3 + R() * 3, al('#bfe6ff', 0.6 * inten * (0.5 + 0.5 * Math.sin(t * 2 + i))));
        }
      }
      if (o.type === 'ceilinglamp') {
        const bg = c.createLinearGradient(0, gp.y, 0, 860);
        bg.addColorStop(0, al('#ffd54f', 0.16 * inten));
        bg.addColorStop(1, al('#ffd54f', 0));
        poly(c, [[gp.x - 30, gp.y], [gp.x + 30, gp.y], [gp.x + 190, 860], [gp.x - 190, 860]], bg);
      }
    }
    c.restore();
  }
}

export class RoomScene {
  sprites = new Map<string, { cv: HTMLCanvasElement; w: number; h: number; pad: number }>();
  base: HTMLCanvasElement | null = null;
  baseKey = '';
  bgC: HTMLCanvasElement | null = null;
  bgKey = '';
  walls = new WallSystem();
  floors = new FloorSystem();
  lights = new LightingSystem();

  sprite(o: RoomItem, p: RoomProject) {
    const key = [o.type, o.variant, o.color, o.color2, o.pattern || '', p.name].join('|');
    let s = this.sprites.get(key);
    if (s) return s;
    const m = META[o.type],
      pad = 34,
      S = 2;
    const cv = document.createElement('canvas');
    cv.width = (m.w + pad * 2) * S;
    cv.height = (m.h + pad * 2) * S;
    const c = cv.getContext('2d')!;
    c.scale(S, S);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.translate(m.w / 2 + pad, m.anchor === 'top' ? pad : m.h + pad);
    DRAW[o.type](c, o, {
      t: 0.8,
      glow: 0,
      build: { frame: 1, mattress: 1, pillow: 1, sheet: 1, blanket: 1, cushions: 1 },
      proj: p,
      thumb: true,
    });
    s = { cv, w: m.w + pad * 2, h: m.h + pad * 2, pad };
    this.sprites.set(key, s);
    if (this.sprites.size > 170) this.sprites.delete(this.sprites.keys().next().value!);
    return s;
  }

  drawSprite(
    c: CanvasRenderingContext2D,
    o: RoomItem,
    p: RoomProject,
    x: number,
    y: number,
    sc: number,
    rot: number,
    alpha: number,
    squash?: number
  ): void {
    const s = this.sprite(o, p),
      m = META[o.type];
    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    c.rotate(rot);
    c.scale(sc, sc * (squash || 1));
    if (m.anchor === 'top') c.drawImage(s.cv, -(m.w / 2 + s.pad), -s.pad, s.w, s.h);
    else c.drawImage(s.cv, -(m.w / 2 + s.pad), -(m.h + s.pad), s.w, s.h);
    c.restore();
  }

  drawDynamic(
    c: CanvasRenderingContext2D,
    o: RoomItem,
    p: RoomProject,
    x: number,
    y: number,
    sc: number,
    rot: number,
    alpha: number,
    t: number,
    glow: number
  ): void {
    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    c.rotate(rot);
    c.scale(sc, sc);
    DRAW[o.type](c, o, { t, glow, proj: p });
    c.restore();
  }

  bedBuild(o: RoomItem, t: number, tl: AnimationTimeline) {
    const s = tl.sched.get(o.id);
    if (!s) return null;
    const q = clamp((t - s.enter) / s.dur, 0, 1);
    let bp: number;
    if (o.stage === 'bed') {
      const bd = tl.stage('bedding');
      bp = clamp((t - bd.start) / (bd.dur * 0.92), 0, 1);
    } else {
      bp = clamp((t - s.settle) / 1.4, 0, 1);
    }
    return {
      frame: clamp(q / 0.55, 0, 1),
      mattress: clamp((q - 0.45) / 0.55, 0, 1),
      pillow: clamp(bp / 0.18, 0, 1),
      sheet: clamp((bp - 0.16) / 0.24, 0, 1),
      blanket: clamp((bp - 0.4) / 0.3, 0, 1),
      cushions: clamp((bp - 0.72) / 0.28, 0, 1),
    };
  }

  trFor(o: RoomItem, t: number, tl: AnimationTimeline, p: RoomProject) {
    const s = tl.sched.get(o.id);
    if (!s || t < s.enter) return null;
    const q = clamp((t - s.enter) / s.dur, 0, 1);
    const ez = p.anim.ease === 'elastica' ? eoBack : eoCubic;
    const e = ez(q);
    const dir = o.x < 540 ? -1 : 1;
    const m = META[o.type];
    const st = p.anim.style;
    let x = o.x,
      y = o.y,
      sc = o.scale * (0.65 + 0.35 * Math.min(e, 1.1)),
      rot = (o.rot || 0) * DEG + (1 - e) * 0.08 * dir,
      alpha = Math.min(1, q * 3.5),
      squash = 1;

    // Choreographed movement: surface props & ceiling items drop cleanly into place; wall items glide down slightly; floor items glide cleanly without crossing the entire room!
    if (o.surfaceId || m.group === 'ceil') {
      y = o.y - (1 - eoBounce(q)) * 70;
      sc = o.scale * (0.75 + 0.25 * Math.min(e, 1.08));
      rot = (o.rot || 0) * DEG;
    } else if (m.group === 'wall') {
      y = o.y - (1 - e) * 48;
      sc = o.scale * (0.8 + 0.2 * Math.min(e, 1.06));
    } else if (st === 'deslizar') {
      x = o.x + (1 - e) * 165 * dir;
    } else if (st === 'saltar') {
      y = o.y - (1 - eoBounce(q)) * 130;
      sc = o.scale;
    } else if (st === 'pop') {
      sc = o.scale * Math.max(0.02, e);
      alpha = Math.min(1, q * 4);
    } else if (st === 'girar') {
      rot += (1 - e) * Math.PI * 0.8 * dir;
    }

    if (q > 0.8 && q < 1) squash = 1 - 0.05 * Math.sin(((q - 0.8) / 0.2) * Math.PI);
    return { x, y, sc, rot, alpha, squash, q, settle: s.settle };
  }

  order(p: RoomProject): RoomItem[] {
    const g: Record<string, number> = { wall: 0, ceil: 1, rug: 2, floor: 3 };
    const map = new Map<number, RoomItem>();
    p.items.forEach((it) => map.set(it.id, it));

    // Effective sort depth: surface-attached items inherit parent's floor y + positive offset so they NEVER clip behind their host furniture!
    const effDepth = (it: RoomItem): number => {
      if (it.surfaceId) {
        const host = map.get(it.surfaceId);
        if (host) return host.y + 120 + (it.z || 0) * 15;
      }
      return it.y + (it.z || 0) * 45;
    };

    return p.items.slice().sort((a, b) => {
      const ga = a.surfaceId ? 3 : g[META[a.type].group];
      const gb = b.surfaceId ? 3 : g[META[b.type].group];
      if (ga !== gb) return ga - gb;
      return effDepth(a) - effDepth(b);
    });
  }

  bg(c: CanvasRenderingContext2D, p: RoomProject, W: number, H: number, t: number): void {
    const key = p.bg + '|' + W + 'x' + H;
    if (this.bgKey !== key) {
      this.bgKey = key;
      this.bgC = document.createElement('canvas');
      this.bgC.width = W;
      this.bgC.height = H;
      const b = this.bgC.getContext('2d')!;
      const R = rng(p.seed + 99);
      const grad = (c1: string, c2: string) => {
        const g = b.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, c1);
        g.addColorStop(1, c2);
        b.fillStyle = g;
        b.fillRect(0, 0, W, H);
      };
      switch (p.bg) {
        case 'ceu':
          grad('#6ec1ff', '#dff3ff');
          circ(b, W * 0.82, H * 0.1, 70, '#ffc93c');
          circ(b, W * 0.82, H * 0.1, 95, al('#ffc93c', 0.3));
          for (let i = 0; i < 6; i++) cloud(b, R() * W, R() * H * 0.5, 40 + R() * 40, al('#ffffff', 0.85));
          break;
        case 'jardim':
          grad('#aee9ff', '#e8fbe4');
          ell(b, W * 0.3, H + 60, W * 0.7, H * 0.24, '#a5d6a7');
          ell(b, W * 0.85, H + 80, W * 0.7, H * 0.28, '#81c784');
          for (let i = 0; i < 14; i++)
            mFlower(b, R() * W, H * 0.86 + R() * H * 0.12, 10 + R() * 8, ['#ff8fab', '#ffc93c', '#ff4fa3', '#8b5cf6'][i % 4]);
          circ(b, W * 0.15, H * 0.09, 54, '#ffc93c');
          break;
        case 'cidade':
          grad('#8ec9ff', '#ffd9e8');
          for (let i = 0; i < 12; i++) {
            const bw = W / 12,
              bh = H * 0.2 + R() * H * 0.3;
            box(b, i * bw, H - bh, bw - 8, bh, 8, al('#5c6bc0', 0.35 + R() * 0.3));
            for (let wy = 0; wy < 4; wy++)
              for (let wx = 0; wx < 2; wx++) box(b, i * bw + 12 + wx * 26, H - bh + 18 + wy * 40, 16, 20, 3, al('#fff59d', 0.7));
          }
          break;
        case 'castelo':
          grad('#ffd9e8', '#e8d5ff');
          for (let i = 0; i < 5; i++) {
            const tx = W * 0.08 + i * W * 0.21,
              th = H * 0.24 + R() * H * 0.14;
            box(b, tx, H - th, 70, th, 8, al('#b39ddb', 0.5));
            poly(b, [[tx - 10, H - th], [tx + 35, H - th - 60], [tx + 80, H - th]], al('#ff8fab', 0.65));
            ln(b, tx + 35, H - th - 60, tx + 35, H - th - 92, al('#8b5cf6', 0.7), 4);
            poly(b, [[tx + 35, H - th - 92], [tx + 62, H - th - 82], [tx + 35, H - th - 72]], al('#ffc93c', 0.9));
          }
          break;
        case 'espaco':
          grad('#171243', '#3d2a78');
          for (let i = 0; i < 90; i++) circ(b, R() * W, R() * H, 0.8 + R() * 2, al('#ffffff', 0.3 + R() * 0.6));
          mPlanet(b, W * 0.85, H * 0.12, 52, '#ff8fab');
          mPlanet(b, W * 0.12, H * 0.2, 36, '#4dd0e1');
          circ(b, W * 0.2, H * 0.07, 40, '#fff59d');
          circ(b, W * 0.215, H * 0.065, 34, '#171243');
          break;
        case 'floresta':
          grad('#bfe9d0', '#e8fbe4');
          for (let i = 0; i < 8; i++) {
            const tx = R() * W,
              th = H * 0.22 + R() * H * 0.2;
            poly(b, [[tx - 55, H * 0.92], [tx, H * 0.92 - th], [tx + 55, H * 0.92]], al('#66bb6a', 0.4 + R() * 0.3));
            box(b, tx - 9, H * 0.92 - 14, 18, 26, 4, al('#8d6e63', 0.7));
          }
          for (let i = 0; i < 16; i++) circ(b, R() * W, R() * H * 0.8, 3, al('#fff59d', 0.8));
          break;
        case 'nuvens':
          grad('#cfe8ff', '#ffe9f3');
          for (let i = 0; i < 9; i++) cloud(b, R() * W, R() * H, 50 + R() * 55, al('#ffffff', 0.8));
          break;
        default:
          grad('#ffe3ef', '#e3d9ff');
          for (let i = 0; i < 7; i++) circ(b, R() * W, R() * H, 60 + R() * 90, al(['#ff8fab', '#ffc93c', '#8b5cf6', '#4dd0e1'][i % 4], 0.14));
      }
    }
    c.drawImage(this.bgC!, 0, 0);
    if (p.bg === 'ceu' || p.bg === 'nuvens' || p.bg === 'jardim') {
      for (let i = 0; i < 3; i++) {
        const cx = ((h32(i + 40) * W + t * 14 * (0.5 + h32(i))) % (W + 260)) - 130,
          cy = H * (0.06 + h32(i + 7) * 0.2);
        cloud(c, cx, cy, 34 + i * 10, al('#ffffff', 0.65));
      }
    }
    if (p.bg === 'espaco') {
      for (let i = 0; i < 14; i++) {
        const a = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.6 + i * 2.1));
        star(c, h32(i + 80) * W, h32(i + 90) * H * 0.5, 3, al('#ffffff', a));
      }
    }
  }

  baseRoom(p: RoomProject, pr: { a: number; b: number; paper: number; floor: number }): HTMLCanvasElement | null {
    const key = JSON.stringify([p.wallA, p.wallB, p.floor, p.ceiling, p.accent, p.seed]);
    if (pr.a >= 1 && pr.b >= 1 && pr.paper >= 1 && pr.floor >= 1) {
      if (this.baseKey !== key) {
        this.baseKey = key;
        this.base = document.createElement('canvas');
        this.base.width = 1080;
        this.base.height = 1080;
        const b = this.base.getContext('2d')!;
        b.lineJoin = 'round';
        b.lineCap = 'round';
        ell(b, 560, 905, 560, 52, al('#241b4d', 0.22));
        this.walls.render(b, p, pr);
        this.floors.render(b, p, 1);
        this.walls.fixtures(b, p);
      }
      return this.base;
    }
    return null;
  }

  render(
    c: CanvasRenderingContext2D,
    p: RoomProject,
    t: number,
    o: { W: number; H: number; tl: AnimationTimeline; edit: boolean; sel?: number | null; guides?: boolean; vign?: boolean }
  ): void {
    const W = o.W,
      H = o.H,
      tl = o.tl;
    const off = W < H ? { x: 0, y: (H - 1080) / 2 } : { x: (W - 1080) / 2, y: 0 };
    const fin = tl.stage('finale');
    const zoom = o.edit ? 1 : 1 + 0.06 * sm(fin.start, fin.start + fin.dur * 0.8, t);
    this.bg(c, p, W, H, t);
    const paint = tl.stage('paint'),
      paper = tl.stage('wallpaper'),
      fl = tl.stage('floor');
    const pr = {
      a: clamp((t - paint.start) / (paint.dur * 0.48), 0, 1),
      b: clamp((t - paint.start - paint.dur * 0.5) / (paint.dur * 0.48), 0, 1),
      paper: p.wallA.pattern === 'nenhum' ? 1 : clamp((t - paper.start) / (paper.dur * 0.9), 0, 1),
      floor: clamp((t - fl.start) / (fl.dur * 0.88), 0, 1),
    };
    const roomT = () => {
      c.save();
      c.translate(off.x + 540 * zoom, off.y + 540 * zoom);
      c.scale(zoom, zoom);
      c.translate(-540, -540);
    };
    roomT();
    const cached = this.baseRoom(p, pr);
    if (cached) {
      c.drawImage(cached, 0, 0);
    } else {
      c.lineJoin = 'round';
      c.lineCap = 'round';
      ell(c, 560, 905, 560, 52, al('#241b4d', 0.22));
      this.walls.render(c, p, pr);
      this.floors.render(c, p, pr.floor);
      if (pr.floor > 0.9) this.walls.fixtures(c, p);
    }

    const ph = this.lights.phase(tl, t, p);
    if (cached || pr.floor > 0.9) {
      this.walls.windowView(c, p, t, ph.night);
    }

    const ordered = this.order(p);
    for (const it of ordered) {
      const tr = this.trFor(it, t, tl, p);
      if (!tr) continue;
      const m = META[it.type];
      if (m.group === 'floor' && !it.surfaceId && tr.q > 0.05) {
        shadowE(c, tr.x, tr.y + 3, m.w * tr.sc * 0.9, 0.15 * tr.alpha);
      }
      if (it.type === 'bed') {
        const b = this.bedBuild(it, t, tl);
        if (b && (b.frame < 1 || b.cushions < 1)) {
          c.save();
          c.globalAlpha = tr.alpha;
          c.translate(tr.x, tr.y);
          c.rotate(tr.rot);
          c.scale(tr.sc, tr.sc * tr.squash);
          DRAW.bed(c, it, { build: b, t, proj: p });
          c.restore();
          continue;
        }
      }
      if (DYN.has(it.type) || (m.cat === 'iluminacao' && ph.glow > 0)) {
        this.drawDynamic(c, it, p, tr.x, tr.y, tr.sc, tr.rot, tr.alpha, t, ph.glow);
      } else {
        this.drawSprite(c, it, p, tr.x, tr.y, tr.sc, tr.rot, tr.alpha, tr.squash);
      }

      const age = t - tr.settle;
      if (age > 0 && age < 0.7 && p.anim.particles > 0.05) {
        const k = age / 0.7;
        for (let i = 0; i < 7; i++) {
          const a = h32(it.id * 13 + i) * TAU,
            d = (20 + (k * 55 * m.w) / 150);
          const sx = tr.x + Math.cos(a) * d,
            sy = tr.y - m.h * tr.sc * 0.5 + Math.sin(a) * d * 0.6;
          star(c, sx, sy, (1 - k) * 6 + 2, al(i % 2 ? '#ffc93c' : '#ffffff', (1 - k) * 0.9 * p.anim.particles), null, 0, a);
        }
      }
    }

    if (o.edit && o.guides) {
      c.save();
      c.setLineDash([8, 8]);
      // Floor depth lanes
      for (const gy of [788, 822, 864]) ln(c, 190, gy, 1020, gy, al('#38b6ff', 0.4), 2);
      // Zone dividers (Storage | Bed | Study)
      ln(c, 370, 110, 370, 880, al('#ffc93c', 0.35), 2);
      ln(c, 780, 110, 780, 880, al('#ffc93c', 0.35), 2);
      // Door clearance zone
      c.strokeStyle = al('#3ddc97', 0.45);
      c.strokeRect(70, 765, 130, 110);
      c.restore();
    }
    c.restore();

    if (ph.dim > 0) {
      c.fillStyle = `rgba(14,10,52,${ph.dim})`;
      c.fillRect(0, 0, W, H);
    }

    roomT();
    this.lights.renderGlows(c, p, t, ph, p.anim);
    const np = Math.round(26 * p.anim.particles);
    for (let i = 0; i < np; i++) {
      const px = 100 + h32(i) * 880,
        spd = 9 + h32(i + 9) * 14;
      const py = 880 - ((h32(i + 31) * 820 + t * spd) % 820);
      circ(c, px, py, 1.6 + h32(i + 5) * 2, al('#ffffff', 0.1 + 0.08 * Math.sin(t * 1.4 + i)));
    }
    if (t >= fin.start) {
      const fp = sm(fin.start, fin.start + fin.dur * 0.5, t),
        R = rng(p.seed + 7);
      for (let i = 0; i < 34; i++) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.9));
        star(
          c,
          140 + R() * 800,
          120 + R() * 720,
          (2.5 + R() * 4) * (0.7 + 0.3 * Math.sin(t * 3 + i)),
          al(i % 3 ? '#ffc93c' : '#ffffff', a * fp * 0.85),
          null,
          0,
          t * 0.3 + i
        );
      }
    }

    if (o.edit && o.sel) {
      const it = p.items.find((x) => x.id === o.sel);
      if (it) {
        const m = META[it.type],
          w = m.w * it.scale,
          h = m.h * it.scale;
        const top = m.anchor === 'top' ? it.y : it.y - h;
        c.save();
        c.strokeStyle = '#ffc93c';
        c.lineWidth = 3.5;
        c.setLineDash([12, 9]);
        rr(c, it.x - w / 2 - 8, top - 8, w + 16, h + 16, 14);
        c.stroke();
        c.setLineDash([]);
        circ(c, it.x + w / 2 + 8, it.y + (m.anchor === 'top' ? h : 0), 15, '#ffc93c', '#241b4d', 3);
        txt(c, '⤡', it.x + w / 2 + 8, it.y + (m.anchor === 'top' ? h : 0) + 1, 17, '#241b4d');
        circ(c, it.x, top - 30, 15, '#ff4fa3', '#241b4d', 3);
        txt(c, '↻', it.x, top - 29, 16, '#fff');
        c.restore();
      }
    }
    c.restore();

    if (o.vign) {
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(10,6,30,0)');
      g.addColorStop(1, 'rgba(10,6,30,0.34)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }

    this.chrome(c, p, t, tl, W, H);
  }

  chrome(c: CanvasRenderingContext2D, p: RoomProject, t: number, tl: AnimationTimeline, W: number, H: number): void {
    const st = tl.stageAt(t),
      idx = STAGES.indexOf(st),
      th = THEMES.find((x) => x.id === p.theme);
    const label =
      st.key === 'intro'
        ? 'Era uma vez um quarto vazio…'
        : st.key === 'finale'
        ? 'O quarto dos sonhos está pronto! ✨'
        : st.label;
    const prog = clamp(t / p.duration, 0, 1);
    const pill = (x: number, y: number, text: string, bg: string, col: string, fs: number) => {
      c.font = `800 ${fs}px "Baloo 2", Nunito, sans-serif`;
      const w = c.measureText(text).width + fs * 1.6;
      box(c, x - w / 2, y - fs * 0.85, w, fs * 1.7, fs, '#' + bg, col);
      txt(c, text, x, y + 1, fs, col);
      return w;
    };
    c.save();
    c.lineJoin = 'round';
    if (W < H) {
      txt(c, '✨ D R E A M   B E D R O O M ✨', 540, 72, 27, al('#ffffff', 0.85));
      c.font = '800 66px "Baloo 2", Nunito, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 12;
      c.strokeStyle = al('#241b4d', 0.55);
      c.strokeText('O QUARTO DOS SONHOS', 540, 152);
      const tg = c.createLinearGradient(180, 0, 900, 0);
      tg.addColorStop(0, '#ffc93c');
      tg.addColorStop(0.5, '#ff8fab');
      tg.addColorStop(1, '#38b6ff');
      c.fillStyle = tg;
      c.fillText('O QUARTO DOS SONHOS', 540, 152);
      if (th) pill(540, 236, th.emoji + ' ' + th.name, '241b4d', '#ffffff', 30);
      const cy = 1584;
      box(c, 140, cy - 32, 800, 206, 36, 'rgba(24,17,54,0.78)', al('#ffffff', 0.22), 3);
      txt(c, 'ETAPA ' + Math.min(idx + 1, 17) + ' DE 17', 540, cy + 6, 26, '#ffc93c');
      txt(c, st.icon + ' ' + label, 540, cy + 58, 42, '#ffffff');
      box(c, 200, cy + 96, 680, 17, 9, al('#ffffff', 0.16));
      const pg = c.createLinearGradient(200, 0, 880, 0);
      pg.addColorStop(0, '#ff4fa3');
      pg.addColorStop(1, '#ffc93c');
      if (prog > 0.005) box(c, 200, cy + 96, 680 * prog, 17, 9, pg);
      for (let i = 0; i < 17; i++) circ(c, 220 + i * 40, cy + 140, 5.5, i < idx ? '#3ddc97' : i === idx ? '#ffc93c' : al('#ffffff', 0.28));
      txt(c, p.fps + ' FPS · ' + W + '×' + H + ' · pronto para YouTube Kids', 540, 1848, 22, al('#ffffff', 0.55));
    } else {
      txt(c, '✨ DREAM BEDROOM', 212, 96, 26, al('#ffffff', 0.85));
      c.font = '800 56px "Baloo 2", Nunito, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 10;
      c.strokeStyle = al('#241b4d', 0.55);
      c.strokeText('O QUARTO', 212, 168);
      c.strokeText('DOS SONHOS', 212, 228);
      const tg = c.createLinearGradient(40, 0, 380, 0);
      tg.addColorStop(0, '#ffc93c');
      tg.addColorStop(1, '#ff8fab');
      c.fillStyle = tg;
      c.fillText('O QUARTO', 212, 168);
      c.fillText('DOS SONHOS', 212, 228);
      if (th) pill(212, 300, th.emoji + ' ' + th.name, '241b4d', '#ffffff', 22);
      circ(c, 212, 432, 58, 'rgba(24,17,54,0.78)', al('#ffffff', 0.25), 3);
      txt(c, st.icon, 212, 434, 54, '#fff');
      const words = label.split(' ');
      let l1 = '',
        l2 = '';
      for (const w of words) {
        if ((l1 + ' ' + w).length < 18 && !l2) l1 = (l1 + ' ' + w).trim();
        else l2 = (l2 + ' ' + w).trim();
      }
      txt(c, l1, 212, 530, 26, '#ffffff');
      if (l2) txt(c, l2, 212, 562, 26, '#ffffff');
      txt(c, 'ETAPA ' + Math.min(idx + 1, 17) + '/17', 212, 606, 22, '#ffc93c');
      box(c, 72, 640, 280, 14, 7, al('#ffffff', 0.16));
      const pg = c.createLinearGradient(72, 0, 352, 0);
      pg.addColorStop(0, '#ff4fa3');
      pg.addColorStop(1, '#ffc93c');
      if (prog > 0.005) box(c, 72, 640, 280 * prog, 14, 7, pg);
      txt(c, fmtT(t) + ' / ' + fmtT(p.duration), 212, 684, 24, al('#ffffff', 0.8));
      box(c, 1548, 52, 336, 976, 26, 'rgba(24,17,54,0.72)', al('#ffffff', 0.18), 2.5);
      txt(c, '🎬 MONTAGEM', 1716, 92, 26, '#ffc93c');
      for (let i = 0; i < 17; i++) {
        const y = 134 + i * 53,
          done = i < idx,
          cur = i === idx;
        if (cur) box(c, 1562, y - 22, 308, 44, 12, al('#ffc93c', 0.18));
        circ(c, 1584, y, 11, done ? '#3ddc97' : cur ? '#ffc93c' : al('#ffffff', 0.2));
        if (done) txt(c, '✓', 1584, y + 1, 14, '#003822');
        c.font = '800 21px Nunito, sans-serif';
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = done ? al('#ffffff', 0.75) : cur ? '#ffc93c' : al('#ffffff', 0.45);
        c.fillText(STAGES[i].icon + ' ' + STAGES[i].label, 1606, y + 1);
      }
    }
    c.restore();
  }
}
