export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const sm = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const eoCubic = (x: number): number => 1 - Math.pow(1 - x, 3);
export const eoBack = (x: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export const eoBounce = (x: number): number => {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function h32(n: number): number {
  n = Math.imul(n ^ 61 ^ (n >>> 16), 0x27d4eb2d);
  n ^= n >>> 15;
  n = Math.imul(n, 0x2545f491);
  n ^= n >>> 13;
  return (n >>> 0) / 4294967295;
}

export function hx(h: string): [number, number, number] {
  let clean = h.replace('#', '');
  if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

export function toHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mix(h1: string, h2: string, t: number): string {
  const a = hx(h1);
  const b = hx(h2);
  return toHex(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
}

export function sh(h: string, f: number): string {
  return f >= 0 ? mix(h, '#ffffff', f) : mix(h, '#241b4d', -f);
}

export function al(h: string, a: number): string {
  const c = hx(h);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

export function lum(h: string): number {
  const c = hx(h);
  return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
}

export const fmtT = (s: number): string => {
  const sec = Math.max(0, Math.round(s));
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
};

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/* ---------- Canvas Primitives ---------- */
export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

export function box(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  f?: string | CanvasGradient | null,
  st?: string | null,
  lw?: number
): void {
  rr(c, x, y, w, h, r);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (st) {
    c.strokeStyle = st;
    c.lineWidth = lw || 3;
    c.stroke();
  }
}

export function vg(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  c1: string,
  c2: string
): CanvasGradient {
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  return g;
}

export function ell(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  f?: string | CanvasGradient | null,
  st?: string | null,
  lw?: number
): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (st) {
    c.strokeStyle = st;
    c.lineWidth = lw || 3;
    c.stroke();
  }
}

export function circ(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  f?: string | CanvasGradient | null,
  st?: string | null,
  lw?: number
): void {
  ell(c, x, y, r, r, f, st, lw);
}

export function poly(
  c: CanvasRenderingContext2D,
  p: number[][],
  f?: string | CanvasGradient | null,
  st?: string | null,
  lw?: number
): void {
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
  c.closePath();
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (st) {
    c.strokeStyle = st;
    c.lineWidth = lw || 3;
    c.stroke();
  }
}

export function ln(
  c: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  col: string,
  lw: number
): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.stroke();
}

export function starP(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot?: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (rot || 0) - Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    if (i) c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    else c.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath();
}

export function star(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  f?: string | null,
  st?: string | null,
  lw?: number,
  rot?: number
): void {
  starP(c, x, y, r, rot);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (st) {
    c.strokeStyle = st;
    c.lineWidth = lw || 2;
    c.stroke();
  }
}

export function heart(c: CanvasRenderingContext2D, x: number, y: number, s: number, f: string): void {
  c.beginPath();
  c.moveTo(x, y + s * 0.85);
  c.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.3, y - s * 0.1, x, y + s * 0.85);
  c.closePath();
  c.fillStyle = f;
  c.fill();
}

export function cloudP(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  c.beginPath();
  c.arc(x - s * 0.7, y, s * 0.5, Math.PI * 0.4, Math.PI * 1.5);
  c.arc(x - s * 0.15, y - s * 0.42, s * 0.55, Math.PI * 0.95, Math.PI * 1.95);
  c.arc(x + s * 0.55, y - s * 0.15, s * 0.5, Math.PI * 1.3, Math.PI * 0.55);
  c.closePath();
}

export function cloud(c: CanvasRenderingContext2D, x: number, y: number, s: number, f: string): void {
  cloudP(c, x, y, s);
  c.fillStyle = f;
  c.fill();
}

export function txt(
  c: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  col: string,
  align?: CanvasTextAlign,
  weight?: number
): void {
  c.font = `${weight || 800} ${size}px "Baloo 2", Nunito, sans-serif`;
  c.textAlign = align || 'center';
  c.textBaseline = 'middle';
  c.fillStyle = col;
  c.fillText(s, x, y);
}

export function shadowE(c: CanvasRenderingContext2D, x: number, y: number, w: number, a?: number): void {
  ell(c, x, y, w * 0.5, w * 0.13, `rgba(30,18,66,${a || 0.16})`);
}

/* ---------- Motifs & Patterns ---------- */
export function mDino(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 15, s / 15);
  ell(c, 0, 2, 10, 7, col);
  circ(c, 8, -6, 5.5, col);
  poly(c, [[-9, 0], [-16, -4], [-8, 5]], col);
  box(c, -6, 6, 4, 5, 2, col);
  box(c, 2, 6, 4, 5, 2, col);
  poly(c, [[-4, -5], [-1, -9], [2, -5]], col);
  circ(c, 9.5, -7, 1.2, '#241b4d');
  c.restore();
}

export function mCar(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 15, s / 15);
  box(c, -11, -3, 22, 7, 3, col);
  box(c, -6, -8, 11, 6, 2, sh(col, 0.25));
  circ(c, -6, 5, 3.4, '#241b4d');
  circ(c, 6, 5, 3.4, '#241b4d');
  c.restore();
}

export function mUni(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 15, s / 15);
  circ(c, 0, 2, 8, col);
  poly(c, [[2, -5], [6, -15], [7, -4]], '#ffc93c');
  poly(c, [[-6, -4], [-8, -10], [-2, -6]], col);
  circ(c, -2, 1, 1.3, '#241b4d');
  c.beginPath();
  c.arc(3, 4, 6, Math.PI * 1.1, Math.PI * 1.9);
  c.strokeStyle = '#ff4fa3';
  c.lineWidth = 2.5;
  c.stroke();
  c.restore();
}

export function mPaw(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 15, s / 15);
  ell(c, 0, 3, 6, 5, col);
  circ(c, -6, -4, 2.6, col);
  circ(c, -2, -7, 2.6, col);
  circ(c, 2, -7, 2.6, col);
  circ(c, 6, -4, 2.6, col);
  c.restore();
}

export function mBut(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  col: string,
  col2?: string
): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 15, s / 15);
  ell(c, -6, -3, 6, 8, col);
  ell(c, 6, -3, 6, 8, col2 || col);
  ell(c, -5, 6, 4, 5, sh(col, 0.2));
  ell(c, 5, 6, 4, 5, sh(col2 || col, 0.2));
  ln(c, 0, -9, 0, 9, '#241b4d', 2.4);
  c.restore();
}

export function mFlower(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string): void {
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    circ(c, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42, col);
  }
  circ(c, x, y, s * 0.36, '#ffc93c');
}

export function mPlanet(c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string): void {
  circ(c, x, y, s * 0.6, col);
  c.beginPath();
  c.ellipse(x, y, s, s * 0.32, -0.35, 0, TAU);
  c.strokeStyle = sh(col, -0.25);
  c.lineWidth = 2.4;
  c.stroke();
  circ(c, x - s * 0.2, y - s * 0.15, s * 0.14, sh(col, 0.3));
}

export function mRainbow(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const cols = ['#ff6b6b', '#ffc93c', '#3ddc97', '#38b6ff', '#8b5cf6'];
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.arc(x, y + s * 0.4, s * (1 - i * 0.17), Math.PI, TAU);
    c.strokeStyle = cols[i];
    c.lineWidth = s * 0.16;
    c.stroke();
  }
}

export function motif(
  c: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  s: number,
  col: string,
  R?: () => number
): void {
  switch (kind) {
    case 'estrelas':
      star(c, x, y, s, col);
      break;
    case 'nuvens':
      cloud(c, x, y, s * 0.9, col);
      break;
    case 'planetas':
      mPlanet(c, x, y, s, col);
      break;
    case 'dinossauros':
      mDino(c, x, y, s, col);
      break;
    case 'flores':
      mFlower(c, x, y, s, col);
      break;
    case 'coracoes':
      heart(c, x, y, s * 0.8, col);
      break;
    case 'borboletas':
      mBut(c, x, y, s, col, sh(col, 0.25));
      break;
    case 'arcoiris':
      mRainbow(c, x, y, s);
      break;
    case 'carrinhos':
      mCar(c, x, y, s, col);
      break;
    case 'unicornios':
      mUni(c, x, y, s, col);
      break;
    case 'animais':
      mPaw(c, x, y, s, col);
      break;
    case 'geometrico': {
      const k = Math.floor((R ? R() : 0.5) * 3);
      if (k === 0) poly(c, [[x, y - s], [x + s, y + s * 0.8], [x - s, y + s * 0.8]], col);
      else if (k === 1) box(c, x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6, s * 0.25, col);
      else circ(c, x, y, s * 0.85, col);
      break;
    }
    default:
      circ(c, x, y, s * 0.55, col);
  }
}

export function pat(
  c: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  seed: number,
  alpha: number
): void {
  if (!kind || kind === 'nenhum') return;
  c.save();
  c.globalAlpha *= alpha;
  const R = rng(seed);
  if (kind === 'listras') {
    c.strokeStyle = col;
    c.lineWidth = 15;
    for (let i = -h; i < w + h; i += 52) {
      c.beginPath();
      c.moveTo(x + i, y + h);
      c.lineTo(x + i + h, y);
      c.stroke();
    }
    c.restore();
    return;
  }
  if (kind === 'bolinhas') {
    for (let gy = y + 26; gy < y + h; gy += 64) {
      for (let gx = x + 26 + (((gy / 64) | 0) % 2) * 32; gx < x + w; gx += 64) {
        circ(c, gx + (R() - 0.5) * 10, gy + (R() - 0.5) * 10, 9 + R() * 4, col);
      }
    }
    c.restore();
    return;
  }
  const step = 94;
  for (let gy = y + 34, row = 0; gy < y + h - 14; gy += step, row++) {
    for (let gx = x + 34 + (row % 2) * 47; gx < x + w - 14; gx += step) {
      motif(c, kind, gx + (R() - 0.5) * 24, gy + (R() - 0.5) * 24, 14 + R() * 7, col, R);
    }
  }
  c.restore();
}
