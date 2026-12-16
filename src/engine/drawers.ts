import {
  al,
  box,
  circ,
  cloud,
  ell,
  eoBack,
  heart,
  ln,
  lum,
  mDino,
  mFlower,
  mCar,
  mPlanet,
  mRainbow,
  mUni,
  motif,
  pat,
  poly,
  rng,
  rr,
  sh,
  shadowE,
  star,
  starP,
  TAU,
  txt,
  vg,
  clamp,
} from './math';
import type { RoomItem, RoomProject } from './types';

export interface DrawExtra {
  t?: number;
  glow?: number;
  build?: {
    frame: number;
    mattress: number;
    pillow: number;
    sheet: number;
    blanket: number;
    cushions: number;
  };
  proj?: RoomProject;
  thumb?: boolean;
}

type DrawerFn = (c: CanvasRenderingContext2D, o: Partial<RoomItem> & { color: string }, e: DrawExtra) => void;

const accCol = (o: { color2?: string | null }) => o.color2 || '#ffc93c';

const bed: DrawerFn = (c, o, e) => {
  const m = o.color;
  const d = sh(m, -0.28);
  const l = sh(m, 0.28);
  const acc = o.color2 || '#ffc93c';
  const b = e.build || { frame: 1, mattress: 1, pillow: 1, sheet: 1, blanket: 1, cushions: 1 };
  const v = o.variant || 'tradicional';
  const part = (p: number, fn: () => void) => {
    if (p <= 0) return;
    c.save();
    c.globalAlpha *= clamp(p * 1.6, 0, 1);
    const s = 0.7 + 0.3 * eoBack(clamp(p, 0, 1));
    c.translate(0, -60);
    c.scale(s, s);
    c.translate(0, 60);
    fn();
    c.restore();
  };
  const isBunk = v === 'beliche';
  const isRound = v === 'redonda';
  part(b.frame, () => {
    shadowE(c, 0, 2, 350, 0.15);
    if (v === 'nuvem') {
      cloud(c, 0, -42, 86, '#ffffff');
      cloud(c, -90, -30, 52, '#f3f0ff');
      cloud(c, 95, -32, 50, '#f3f0ff');
      ell(c, 0, -24, 168, 26, '#e6e1f7');
    } else if (isRound) {
      ell(c, 0, -46, 172, 48, vg(c, 0, -94, 96, l, d), d, 4);
      ell(c, 0, -58, 160, 38, sh(m, 0.12));
    } else {
      box(c, -172, -96, 344, 72, 20, vg(c, 0, -96, 72, l, d), d, 4);
      box(c, -166, -30, 26, 30, 8, d);
      box(c, 140, -30, 26, 30, 8, d);
      if (!isBunk) {
        box(c, -186, -224, 64, 206, 24, vg(c, 0, -224, 206, sh(m, 0.15), m), d, 4);
        box(c, -176, -212, 44, 60, 16, sh(m, 0.32));
      }
      box(c, 146, -142, 30, 120, 14, vg(c, 0, -142, 120, l, m), d, 4);
    }
    if (v === 'carro') {
      box(c, -172, -118, 344, 52, 24, vg(c, 0, -118, 52, '#ff6b6b', '#c62828'), d, 4);
      circ(c, -108, -22, 27, '#263238', '#111', 4);
      circ(c, -108, -22, 12, '#b0bec5');
      circ(c, 108, -22, 27, '#263238', '#111', 4);
      circ(c, 108, -22, 12, '#b0bec5');
      poly(c, [[-186, -224], [-120, -224], [-136, -160], [-186, -160]], '#90caf9', d, 4);
      box(c, 146, -172, 44, 16, 8, '#c62828', d, 3);
      box(c, 168, -158, 12, 34, 5, d);
      box(c, -60, -112, 150, 14, 7, '#ffffff');
      txt(c, '7', 60, -88, 34, '#fff');
      star(c, -120, -92, 14, '#ffc93c');
    }
    if (v === 'foguete') {
      poly(c, [[-186, -160], [-232, -128], [-186, -96]], '#ff6b6b', d, 4);
      poly(c, [[146, -142], [196, -190], [176, -120]], '#ff6b6b', d, 4);
      poly(c, [[146, -60], [196, -16], [176, -84]], '#ff6b6b', d, 4);
      circ(c, -92, -160, 25, '#90caf9', d, 5);
      circ(c, -92, -160, 16, '#e3f2fd');
      circ(c, 40, -160, 17, '#90caf9', d, 4);
      box(c, -160, -104, 300, 12, 6, '#eceff1');
      for (let i = 0; i < 4; i++) circ(c, -130 + i * 80, -98, 4, d);
    }
    if (v === 'castelo') {
      for (let i = 0; i < 3; i++) box(c, -186 + i * 24, -244, 16, 26, 4, sh(m, 0.1), d, 3);
      box(c, 146, -176, 34, 40, 8, sh(m, 0.1), d, 3);
      box(c, 150, -192, 10, 18, 3, sh(m, 0.1), d, 2);
      box(c, 168, -192, 10, 18, 3, sh(m, 0.1), d, 2);
      ln(c, -154, -244, -154, -282, d, 4);
      poly(c, [[-154, -282], [-116, -272], [-154, -260]], acc, d, 2);
      heart(c, -154, -186, 12, acc);
      star(c, 163, -150, 10, acc);
    }
    if (v === 'casinha') {
      ln(c, -178, -96, -178, -250, d, 9);
      ln(c, 168, -96, 168, -250, d, 9);
      ln(c, -190, -244, -5, -300, d, 9);
      ln(c, -5, -300, 180, -244, d, 9);
      circ(c, -5, -266, 15, acc, d, 3);
      star(c, -5, -266, 8, '#fff');
      box(c, -186, -140, 18, 44, 6, sh(m, 0.2), d, 3);
    }
    if (v === 'dinossauro') {
      ell(c, -196, -236, 34, 26, sh(m, 0.1), d, 4);
      box(c, -206, -224, 42, 110, 20, sh(m, 0.05), d, 4);
      circ(c, -206, -242, 5, '#241b4d');
      circ(c, -204, -244, 1.8, '#fff');
      c.beginPath();
      c.arc(-186, -224, 12, 0.2, Math.PI - 0.4);
      c.strokeStyle = d;
      c.lineWidth = 3;
      c.stroke();
      poly(c, [[176, -120], [224, -160], [196, -92]], sh(m, 0.05), d, 4);
      for (let i = 0; i < 4; i++) poly(c, [[-110 + i * 70, -96], [-92 + i * 70, -124], [-74 + i * 70, -96]], acc, d, 3);
    }
    if (isBunk) {
      box(c, -172, -216, 344, 66, 18, vg(c, 0, -216, 66, l, d), d, 4);
      box(c, -186, -250, 26, 250, 10, d);
      box(c, 160, -250, 26, 250, 10, d);
      box(c, -160, -232, 320, 26, 10, '#fff', d, 3);
      ln(c, 120, -20, 120, -216, d, 7);
      ln(c, 156, -20, 156, -216, d, 7);
      for (let i = 0; i < 5; i++) ln(c, 120, -52 - i * 38, 156, -52 - i * 38, d, 6);
      box(c, -166, -244, 332, 14, 7, sh(m, 0.2), d, 3);
    }
    if (v === 'escorregador') {
      box(c, -172, -150, 344, 60, 18, vg(c, 0, -150, 60, l, d), d, 4);
      box(c, -186, -224, 64, 206, 24, vg(c, 0, -224, 206, sh(m, 0.15), m), d, 4);
      poly(c, [[150, -140], [236, -8], [204, -8], [136, -118]], acc, d, 4);
      ln(c, 150, -140, 236, -8, sh(acc, -0.2), 5);
      box(c, 108, -24, 20, 24, 6, d);
      star(c, -154, -190, 13, acc);
    }
  });
  const my = isBunk ? -152 : v === 'escorregador' ? -186 : isRound ? -92 : -132;
  part(b.mattress, () => {
    if (isRound) ell(c, 0, my + 8, 152, 34, '#ffffff', '#e0daef', 3);
    else box(c, -158, my - 16, 318, 44, 16, '#ffffff', '#e0daef', 3);
  });
  part(b.pillow, () => {
    const py = isRound ? my - 14 : my - 26;
    box(c, -146, py, 88, 34, 15, '#fff8ec', '#eadfcc', 3);
    ln(c, -124, py + 17, -102, py + 17, '#eadfcc', 3);
    if (isBunk) box(c, -146, -238, 80, 26, 12, '#fff8ec', '#eadfcc', 3);
  });
  part(b.sheet, () => {
    if (isRound) ell(c, 18, my + 6, 120, 28, sh(m, 0.42));
    else box(c, -56, my - 12, 216, 40, 14, sh(m, 0.42));
    if (isBunk) box(c, -58, -236, 214, 24, 10, sh(m, 0.42));
  });
  part(b.blanket, () => {
    const bx = -30,
      by = my - 14,
      bw = 190,
      bh = 46;
    c.save();
    rr(c, bx, by, bw, bh, 14);
    c.fillStyle = vg(c, 0, by, bh, sh(m, 0.1), m);
    c.fill();
    c.clip();
    pat(c, o.pattern || 'estrelas', bx, by, bw, bh, lum(m) > 0.6 ? sh(m, -0.3) : '#ffffff', 7, 0.55);
    c.restore();
    rr(c, bx, by, bw, bh, 14);
    c.strokeStyle = d;
    c.lineWidth = 3.5;
    c.stroke();
    box(c, bx - 8, by + 4, 14, bh - 8, 7, sh(m, 0.3));
    if (isBunk) box(c, -30, -238, 186, 26, 10, m, d, 3);
  });
  part(b.cushions, () => {
    const cy = isRound ? my - 20 : my - 30;
    box(c, -96, cy, 46, 38, 13, acc, sh(acc, -0.3), 3);
    star(c, -73, cy + 19, 10, '#fff');
    box(c, -44, cy + 6, 40, 32, 12, sh(m, 0.5), d, 3);
    heart(c, -24, cy + 22, 8, m);
  });
};

const wardrobe: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.25),
    acc = o.color2 || '#ffc93c',
    v = o.variant || 'duas';
  const W = v === 'pequeno' ? 150 : 210,
    H = v === 'pequeno' ? 250 : v === 'grande' ? 310 : 290;
  shadowE(c, 0, 2, W + 20, 0.16);
  if (v === 'casinha') {
    poly(c, [[-W / 2 - 12, -H], [0, -H - 56], [W / 2 + 12, -H]], acc, d, 4);
    circ(c, 0, -H - 16, 12, '#fff', d, 3);
  }
  box(c, -W / 2, -H, W, H - 14, 18, vg(c, 0, -H, H, l, m), d, 4);
  box(c, -W / 2 + 8, -16, 20, 16, 5, d);
  box(c, W / 2 - 28, -16, 20, 16, 5, d);
  const n = v === 'tres' ? 3 : v === 'pequeno' ? 1 : 2;
  const dw = (W - 24) / n;
  const doorCols = v === 'colorido' ? [m, acc, '#3ddc97'] : [sh(m, 0.14), sh(m, 0.2), sh(m, 0.14)];
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + 12 + i * dw;
    if (v === 'espelho' && i === n - 1) {
      box(c, x, -H + 16, dw - 8, H - 52, 10, vg(c, x, -H + 16, H - 52, '#dff3ff', '#9fc9e8'), d, 3);
      ln(c, x + 8, -H + 40, x + dw - 24, -70, '#ffffff', 5);
    } else {
      box(c, x, -H + 16, dw - 8, H - 52, 10, doorCols[i % 3], d, 3);
    }
    circ(c, x + dw - 20, -H / 2, 5.5, acc, d, 2);
  }
  box(c, -W / 2 + 6, -H - 8, W - 12, 14, 7, sh(m, 0.32), d, 3);
  star(c, -W / 4, -H + 44, 10, al('#ffffff', 0.7));
};

const desk: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.3),
    acc = o.color2 || '#38b6ff',
    v = o.variant || 'infantil';
  shadowE(c, 0, 2, 230, 0.15);
  box(c, -104, -128, 14, 128, 6, d);
  box(c, 90, -128, 14, 128, 6, d);
  if (v === 'gavetas' || v === 'estudos' || v === 'infantil') {
    box(c, 26, -122, 76, 104, 10, vg(c, 0, -122, 104, l, m), d, 3);
    for (let i = 0; i < 2; i++) {
      box(c, 34, -112 + i * 46, 60, 36, 8, sh(m, 0.18), d, 2.5);
      circ(c, 64, -94 + i * 46, 4.5, acc, d, 2);
    }
  }
  if (v === 'desenho') {
    c.save();
    c.translate(0, -138);
    c.rotate(-0.09);
    box(c, -112, -14, 224, 20, 9, vg(c, 0, -14, 20, l, m), d, 4);
    box(c, -70, -40, 110, 30, 4, '#fff', '#d8d2e8', 2);
    ln(c, -52, -30, 10, -30, '#b8c4e8', 2.5);
    ln(c, -52, -22, -6, -22, '#b8c4e8', 2.5);
    c.restore();
    box(c, 66, -166, 26, 28, 6, acc, d, 3);
    ln(c, 72, -166, 70, -184, '#ff6b6b', 4);
    ln(c, 82, -166, 86, -186, '#3ddc97', 4);
  } else {
    box(c, -112, -150, 224, 22, 10, vg(c, 0, -150, 22, l, m), d, 4);
  }
  if (v === 'gamer') {
    box(c, -64, -236, 128, 82, 9, '#241b4d', d, 4);
    box(c, -56, -228, 112, 64, 5, vg(c, 0, -228, 64, '#38b6ff', '#8b5cf6'));
    box(c, -10, -154, 20, 10, 3, d);
    box(c, -52, -160, 80, 10, 4, '#3d3180', d, 2);
    ln(c, -104, -128, 104, -128, '#ff4fa3', 5);
    ln(c, -104, -124, 104, -124, al('#38b6ff', 0.8), 3);
    star(c, 40, -206, 10, '#ffc93c');
  }
  if (v === 'astronauta') {
    box(c, -104, -186, 86, 40, 9, '#283593', d, 3);
    for (let i = 0; i < 3; i++) circ(c, -88 + i * 26, -166, 6, ['#ff6b6b', '#ffc93c', '#3ddc97'][i], d, 2);
    star(c, 60, -176, 12, '#ffc93c');
    circ(c, 20, -180, 10, '#90caf9', d, 3);
    box(c, -30, -172, 36, 22, 5, '#eceff1', d, 2.5);
  }
  if (v === 'estudos') {
    box(c, -96, -176, 44, 26, 4, '#ff6b6b', d, 2.5);
    box(c, -88, -192, 44, 18, 4, '#3ddc97', d, 2.5);
    box(c, 52, -196, 12, 46, 5, d);
    ell(c, 58, -200, 20, 12, acc, d, 3);
  }
  if (v === 'infantil') {
    circ(c, -80, -162, 9, acc, d, 2.5);
    circ(c, -56, -162, 9, '#ff8fab', d, 2.5);
  }
};

const chair: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.28),
    acc = o.color2 || '#ffc93c',
    v = o.variant || 'colorida';
  shadowE(c, 0, 2, 100, 0.16);
  if (v === 'giratoria' || v === 'gamer') {
    ln(c, 0, -64, 0, -16, d, 8);
    ln(c, 0, -16, -34, -4, d, 7);
    ln(c, 0, -16, 34, -4, d, 7);
    ln(c, 0, -16, 0, -2, d, 7);
    circ(c, -34, -4, 6, '#241b4d');
    circ(c, 34, -4, 6, '#241b4d');
    circ(c, 0, -2, 6, '#241b4d');
  } else {
    box(c, -36, -64, 10, 64, 4, d);
    box(c, 26, -64, 10, 64, 4, d);
  }
  box(c, -42, -84, 84, 20, 9, vg(c, 0, -84, 20, l, m), d, 3);
  const bh = v === 'gamer' ? 96 : 62;
  box(c, -38, -84 - bh, 76, bh, 17, vg(c, 0, -84 - bh, bh, l, m), d, 3.5);
  if (v === 'gamer') {
    box(c, -30, -84 - bh + 10, 60, 20, 9, d);
    poly(c, [[-38, -84 - bh + 8], [-52, -84 - bh + 26], [-38, -84 - bh + 40]], acc, d, 3);
    poly(c, [[38, -84 - bh + 8], [52, -84 - bh + 26], [38, -84 - bh + 40]], acc, d, 3);
    circ(c, 0, -84 - bh + 42, 7, acc);
  } else if (v === 'animal') {
    circ(c, -26, -84 - bh - 4, 11, m, d, 3);
    circ(c, 26, -84 - bh - 4, 11, m, d, 3);
    circ(c, -12, -84 - bh + 26, 4, '#241b4d');
    circ(c, 12, -84 - bh + 26, 4, '#241b4d');
    ell(c, 0, -84 - bh + 38, 9, 7, '#fff');
    circ(c, 0, -84 - bh + 35, 3.5, '#241b4d');
  } else {
    box(c, -28, -84 - bh + 10, 56, bh - 22, 12, sh(m, 0.3));
    star(c, 0, -84 - bh / 2, 10, acc);
  }
};

const nightstand: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.28),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 2, 100, 0.15);
  box(c, -45, -104, 90, 86, 12, vg(c, 0, -104, 86, l, m), d, 3.5);
  box(c, -40, -16, 12, 16, 4, d);
  box(c, 28, -16, 12, 16, 4, d);
  box(c, -36, -92, 72, 34, 8, sh(m, 0.18), d, 2.5);
  circ(c, 0, -75, 5, acc, d, 2);
  box(c, -36, -52, 72, 30, 8, sh(m, 0.1), d, 2.5);
  circ(c, 0, -37, 4.5, acc, d, 2);
  box(c, -49, -112, 98, 12, 6, sh(m, 0.35), d, 3);
};

const bookshelf: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.22),
    acc = o.color2 || '#ff8fab';
  shadowE(c, 0, 2, 180, 0.16);
  box(c, -85, -258, 170, 250, 14, vg(c, 0, -258, 250, l, m), d, 4);
  const R = rng(9);
  for (let s = 0; s < 3; s++) {
    const sy = -196 + s * 76;
    box(c, -74, sy, 148, 10, 4, d);
    let bx = -70;
    const cols = ['#ff6b6b', '#ffc93c', '#3ddc97', '#38b6ff', '#8b5cf6', '#ff8fab'];
    while (bx < 44) {
      const bw = 12 + R() * 10,
        bh = 42 + R() * 14;
      box(c, bx, sy - bh, bw, bh, 3, cols[(R() * 6) | 0], sh(m, -0.4), 2);
      bx += bw + 3;
    }
    if (s === 1) circ(c, 58, sy - 14, 13, acc, d, 2.5);
    if (s === 2) star(c, 58, sy - 16, 13, '#ffc93c', d, 2);
  }
  box(c, -90, -266, 180, 12, 6, sh(m, 0.3), d, 3);
};

const shelf: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    acc = o.color2 || '#38b6ff';
  poly(c, [[-78, -14], [-64, -14], [-64, 0]], d);
  poly(c, [[64, -14], [78, -14], [64, 0]], d);
  box(c, -100, -30, 200, 17, 8, vg(c, 0, -30, 17, sh(m, 0.25), m), d, 3.5);
  const R = rng(4);
  let bx = -88;
  const cols = ['#ff6b6b', '#ffc93c', '#3ddc97', '#8b5cf6'];
  for (let i = 0; i < 4; i++) {
    const bw = 11 + R() * 7,
      bh = 30 + R() * 10;
    box(c, bx, -30 - bh, bw, bh, 3, cols[i], d, 2);
    bx += bw + 3;
  }
  circ(c, 44, -44, 12, acc, d, 2.5);
  star(c, 44, -44, 6, '#fff');
  box(c, 66, -64, 20, 34, 5, '#3ddc97', d, 2);
  ell(c, 76, -66, 12, 8, '#66bb6a', d, 2);
};

const dresser: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.25),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 2, 170, 0.15);
  box(c, -80, -142, 160, 124, 14, vg(c, 0, -142, 124, l, m), d, 4);
  box(c, -72, -16, 14, 16, 4, d);
  box(c, 58, -16, 14, 16, 4, d);
  for (let i = 0; i < 3; i++) {
    box(c, -68, -132 + i * 38, 136, 30, 8, sh(m, 0.16 - i * 0.05), d, 2.5);
    circ(c, -20, -117 + i * 38, 4.5, acc, d, 2);
    circ(c, 20, -117 + i * 38, 4.5, acc, d, 2);
  }
  box(c, -84, -150, 168, 12, 6, sh(m, 0.35), d, 3);
};

const toybox: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.28),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 2, 160, 0.16);
  circ(c, -34, -96, 16, '#ff6b6b', d, 3);
  box(c, 4, -108, 26, 26, 5, '#38b6ff', d, 3);
  circ(c, 44, -94, 13, '#3ddc97', d, 3);
  c.save();
  c.translate(-72, -92);
  c.rotate(-0.5);
  box(c, 0, -22, 150, 24, 10, vg(c, 0, -22, 24, l, m), d, 3.5);
  c.restore();
  box(c, -75, -92, 150, 80, 14, vg(c, 0, -92, 80, l, m), d, 4);
  box(c, -60, -74, 120, 20, 8, sh(m, 0.2));
  star(c, 0, -38, 16, acc, d, 2.5);
  box(c, -68, -12, 16, 12, 4, d);
  box(c, 52, -12, 16, 12, 4, d);
};

const armchair: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.26),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 2, 160, 0.16);
  box(c, -72, -138, 144, 84, 30, vg(c, 0, -138, 84, l, m), d, 4);
  box(c, -75, -84, 150, 70, 24, vg(c, 0, -84, 70, sh(m, 0.12), m), d, 4);
  ell(c, -64, -64, 20, 34, sh(m, 0.2), d, 3.5);
  ell(c, 64, -64, 20, 34, sh(m, 0.2), d, 3.5);
  box(c, -48, -76, 96, 26, 12, sh(m, 0.34));
  box(c, -58, -14, 14, 14, 4, d);
  box(c, 44, -14, 14, 14, 4, d);
  heart(c, 0, -108, 12, acc);
};

const sofa: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    l = sh(m, 0.26),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 2, 240, 0.16);
  box(c, -112, -128, 224, 74, 26, vg(c, 0, -128, 74, l, m), d, 4);
  box(c, -115, -76, 230, 62, 22, vg(c, 0, -76, 62, sh(m, 0.12), m), d, 4);
  ell(c, -102, -58, 17, 32, sh(m, 0.2), d, 3);
  ell(c, 102, -58, 17, 32, sh(m, 0.2), d, 3);
  box(c, -88, -70, 84, 24, 10, sh(m, 0.34));
  box(c, 4, -70, 84, 24, 10, sh(m, 0.34));
  box(c, -96, -14, 14, 14, 4, d);
  box(c, 82, -14, 14, 14, 4, d);
  box(c, -64, -116, 44, 36, 12, acc, sh(acc, -0.3), 3);
  star(c, -42, -98, 9, '#fff');
  box(c, 26, -114, 40, 32, 11, sh(m, 0.5), d, 3);
  heart(c, 46, -98, 8, m);
};

const niche: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    acc = o.color2 || '#ffc93c';
  poly(c, [[-65, -78], [0, -118], [65, -78]], sh(m, 0.15), d, 4);
  box(c, -65, -80, 130, 80, 10, vg(c, 0, -80, 80, sh(m, 0.22), m), d, 4);
  box(c, -52, -68, 104, 56, 7, sh(m, -0.14));
  box(c, -52, -34, 104, 8, 3, d);
  star(c, -24, -48, 11, acc);
  circ(c, 20, -48, 10, '#ff8fab', d, 2);
  box(c, -14, -24, 28, 14, 4, '#38b6ff', d, 2);
};

const rug: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.22),
    l = sh(m, 0.3),
    v = o.variant || 'redondo';
  const rx = v === 'redondo' ? 115 : 150,
    ry = v === 'redondo' ? 56 : 52;
  ell(c, 0, -ry, rx + 7, ry + 6, al('#241b4d', 0.12));
  ell(c, 0, -ry, rx, ry, vg(c, 0, -ry * 2, ry * 2, l, m), d, 4);
  c.save();
  c.beginPath();
  c.ellipse(0, -ry, rx - 12, ry - 9, 0, 0, TAU);
  c.clip();
  if (v === 'pista') {
    ell(c, 0, -ry, rx - 16, ry - 13, '#78909c');
    c.setLineDash([14, 12]);
    c.beginPath();
    c.ellipse(0, -ry, rx - 38, ry - 26, 0, 0, TAU);
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.stroke();
    c.setLineDash([]);
    mCar(c, 52, -ry - 16, 15, '#ff6b6b');
  } else if (v === 'redondo') {
    ell(c, 0, -ry, rx - 22, ry - 14, sh(m, 0.22));
    ell(c, 0, -ry, rx - 48, ry - 28, sh(m, 0.42));
    star(c, 0, -ry, 16, d);
  } else if (v === 'arcoiris') {
    const cols = ['#ff6b6b', '#ffc93c', '#3ddc97', '#38b6ff', '#8b5cf6'];
    for (let i = 0; i < 5; i++) ell(c, 0, -ry, rx - 12 - i * 22, ry - 9 - i * 9, cols[i]);
    ell(c, 0, -ry, 32, 13, '#fff');
  } else if (v === 'geometrico') {
    for (let i = -3; i <= 3; i++) poly(c, [[i * 42 - 16, -ry + 16], [i * 42 + 16, -ry + 16], [i * 42, -ry - 18]], i % 2 ? l : sh(m, -0.1));
  } else {
    pat(c, v === 'animais' ? 'animais' : v, -rx, -ry * 2, rx * 2, ry * 2, lum(m) > 0.6 ? d : '#ffffff', 11, 0.6);
  }
  c.restore();
  c.beginPath();
  c.ellipse(0, -ry, rx - 6, ry - 5, 0, 0, TAU);
  c.strokeStyle = al('#ffffff', 0.5);
  c.lineWidth = 3;
  c.setLineDash([8, 7]);
  c.stroke();
  c.setLineDash([]);
};

const floorcushion: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.28);
  shadowE(c, 0, 0, 95, 0.14);
  box(c, -45, -42, 90, 38, 17, vg(c, 0, -42, 38, sh(m, 0.3), m), d, 3);
  circ(c, 0, -23, 5, d);
  ln(c, -30, -36, -14, -25, al('#fff', 0.5), 2.5);
  ln(c, 30, -36, 14, -25, al('#fff', 0.5), 2.5);
};

const puff: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.28),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 100, 0.15);
  box(c, -45, -66, 90, 54, 20, vg(c, 0, -66, 54, sh(m, 0.2), m), d, 3.5);
  ell(c, 0, -64, 45, 16, sh(m, 0.34), d, 3.5);
  ell(c, 0, -12, 45, 13, sh(m, -0.08));
  star(c, 0, -64, 10, acc);
  for (let i = 0; i < 4; i++) ln(c, -34 + i * 23, -52, -34 + i * 23, -22, al('#241b4d', 0.14), 2.5);
};

const teddy: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.32),
    l = sh(m, 0.3),
    acc = o.color2 || '#ff4fa3';
  shadowE(c, 0, 0, 85, 0.15);
  ell(c, -26, -14, 13, 11, m, d, 3);
  ell(c, 26, -14, 13, 11, m, d, 3);
  ell(c, 0, -38, 29, 26, vg(c, 0, -64, 52, l, m), d, 3.5);
  ell(c, -30, -44, 10, 15, m, d, 3);
  ell(c, 30, -44, 10, 15, m, d, 3);
  circ(c, -17, -86, 10, m, d, 3);
  circ(c, 17, -86, 10, m, d, 3);
  circ(c, -17, -86, 5, l);
  circ(c, 17, -86, 5, l);
  circ(c, 0, -74, 23, vg(c, 0, -97, 46, l, m), d, 3.5);
  ell(c, 0, -66, 11, 8, '#fff2df', d, 2.5);
  circ(c, 0, -70, 3.5, d);
  circ(c, -9, -79, 3, d);
  circ(c, 9, -79, 3, d);
  c.beginPath();
  c.arc(0, -64, 5, 0.3, Math.PI - 0.3);
  c.strokeStyle = d;
  c.lineWidth = 2;
  c.stroke();
  poly(c, [[-10, -52], [0, -46], [-10, -40]], acc, d, 2);
  poly(c, [[10, -52], [0, -46], [10, -40]], acc, d, 2);
  circ(c, 0, -46, 3.5, acc, d, 2);
};

const doll: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 75, 0.14);
  box(c, -13, -26, 9, 26, 4, '#f7d9c4', d, 2);
  box(c, 4, -26, 9, 26, 4, '#f7d9c4', d, 2);
  ell(c, -9, -2, 8, 4, acc, d, 2);
  ell(c, 9, -2, 8, 4, acc, d, 2);
  poly(c, [[-30, -24], [30, -24], [9, -70], [-9, -70]], vg(c, 0, -70, 46, sh(m, 0.25), m), d, 3);
  box(c, -10, -82, 20, 16, 6, '#f7d9c4', d, 2);
  ln(c, -12, -72, -26, -52, '#f7d9c4', 7);
  ln(c, 12, -72, 26, -52, '#f7d9c4', 7);
  circ(c, 0, -94, 19, '#f7d9c4', d, 3);
  c.beginPath();
  c.arc(0, -97, 19, Math.PI * 0.95, Math.PI * 2.05);
  c.fillStyle = sh(acc, -0.25);
  c.fill();
  circ(c, -19, -102, 7, sh(acc, -0.25), d, 2);
  circ(c, 19, -102, 7, sh(acc, -0.25), d, 2);
  circ(c, -7, -94, 2.6, '#241b4d');
  circ(c, 7, -94, 2.6, '#241b4d');
  c.beginPath();
  c.arc(0, -88, 5, 0.3, Math.PI - 0.3);
  c.strokeStyle = '#c96f5f';
  c.lineWidth = 2;
  c.stroke();
  circ(c, -12, -87, 3, al('#ff8fab', 0.7));
  circ(c, 12, -87, 3, al('#ff8fab', 0.7));
  poly(c, [[-8, -112], [-4, -120], [0, -112], [4, -120], [8, -112]], acc, d, 2);
  heart(c, 0, -48, 7, al('#ffffff', 0.85));
};

const toycar: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.35),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 115, 0.16);
  box(c, -55, -38, 110, 28, 13, vg(c, 0, -38, 28, sh(m, 0.25), m), d, 3.5);
  box(c, -30, -58, 58, 26, 11, sh(m, 0.12), d, 3.5);
  box(c, -24, -53, 20, 16, 5, '#bfe6ff', d, 2);
  box(c, 2, -53, 20, 16, 5, '#bfe6ff', d, 2);
  box(c, -55, -27, 110, 8, 4, acc);
  circ(c, -32, -11, 13, '#263238', '#111', 3);
  circ(c, -32, -11, 5.5, '#cfd8dc');
  circ(c, 32, -11, 13, '#263238', '#111', 3);
  circ(c, 32, -11, 5.5, '#cfd8dc');
  circ(c, 51, -31, 4, '#fff59d', d, 2);
};

const train: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.32),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 155, 0.15);
  box(c, 2, -46, 62, 34, 8, vg(c, 0, -46, 34, sh(acc, 0.2), acc), d, 3);
  box(c, 8, -62, 24, 18, 4, '#ff6b6b', d, 2.5);
  box(c, 38, -62, 20, 18, 4, '#3ddc97', d, 2.5);
  box(c, -75, -52, 64, 40, 9, vg(c, 0, -52, 40, sh(m, 0.25), m), d, 3.5);
  box(c, -72, -80, 42, 32, 8, sh(m, 0.12), d, 3);
  box(c, -66, -74, 22, 16, 4, '#bfe6ff', d, 2);
  box(c, -18, -72, 12, 22, 4, d);
  ell(c, -12, -74, 9, 5, d);
  cloud(c, -8, -92, 9, al('#ffffff', 0.85));
  cloud(c, 4, -100, 7, al('#ffffff', 0.6));
  ln(c, -11, -30, 2, -30, d, 5);
  for (const wx of [-58, -28, 20, 48]) {
    circ(c, wx, -10, 11, '#263238', '#111', 3);
    circ(c, wx, -10, 4.5, acc);
  }
  circ(c, -75, -40, 4, '#fff59d', d, 2);
};

const dino: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.32),
    l = sh(m, 0.28),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 115, 0.15);
  poly(c, [[-40, -30], [-68, -52], [-38, -14]], m, d, 3);
  ell(c, 0, -38, 42, 28, vg(c, 0, -66, 56, l, m), d, 3.5);
  box(c, -26, -16, 14, 16, 6, m, d, 3);
  box(c, 10, -16, 14, 16, 6, m, d, 3);
  c.beginPath();
  c.moveTo(24, -56);
  c.quadraticCurveTo(40, -78, 42, -84);
  c.lineWidth = 17;
  c.strokeStyle = m;
  c.stroke();
  circ(c, 44, -84, 17, vg(c, 30, -100, 32, l, m), d, 3.5);
  ell(c, 50, -78, 9, 6, sh(m, 0.35));
  circ(c, 48, -88, 3.4, '#241b4d');
  circ(c, 49.4, -89.4, 1.3, '#fff');
  c.beginPath();
  c.arc(52, -79, 6, 0.2, Math.PI - 0.5);
  c.strokeStyle = d;
  c.lineWidth = 2;
  c.stroke();
  for (let i = 0; i < 4; i++) poly(c, [[-26 + i * 16, -62], [-19 + i * 16, -78], [-12 + i * 16, -62]], acc, d, 2.5);
  ell(c, -4, -30, 20, 13, sh(m, 0.4));
};

const robot: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.35),
    l = sh(m, 0.25),
    acc = o.color2 || '#00e5ff';
  shadowE(c, 0, 0, 90, 0.16);
  box(c, -32, -24, 64, 22, 10, d);
  for (let i = 0; i < 3; i++) circ(c, -18 + i * 18, -13, 5, '#241b4d', al('#fff', 0.3), 2);
  box(c, -29, -76, 58, 54, 10, vg(c, 0, -76, 54, l, m), d, 3.5);
  box(c, -18, -66, 36, 22, 6, sh(m, -0.15), d, 2.5);
  circ(c, -8, -55, 4, '#ff6b6b');
  circ(c, 2, -55, 4, '#ffc93c');
  circ(c, 12, -55, 4, '#3ddc97');
  box(c, -42, -72, 12, 34, 6, m, d, 3);
  box(c, 30, -72, 12, 34, 6, m, d, 3);
  circ(c, -36, -36, 7, d);
  circ(c, 36, -36, 7, d);
  box(c, -23, -114, 46, 36, 9, vg(c, 0, -114, 36, l, m), d, 3.5);
  circ(c, -10, -97, 6.5, acc, d, 2.5);
  circ(c, 10, -97, 6.5, acc, d, 2.5);
  box(c, -9, -86, 18, 5, 2.5, d);
  ln(c, 0, -114, 0, -124, d, 4);
  circ(c, 0, -127, 5, '#ff6b6b', d, 2);
};

const blocks: DrawerFn = (c, o) => {
  const m = o.color;
  shadowE(c, 0, 0, 95, 0.15);
  const cube = (x: number, y: number, s: number, col: string, L: string) => {
    box(c, x, y, s, s, 6, col, sh(col, -0.4), 3);
    box(c, x + 4, y + 4, s - 8, s - 8, 4, sh(col, 0.18));
    txt(c, L, x + s / 2, y + s / 2 + 1, s * 0.5, '#fff');
  };
  cube(-44, -40, 38, m, 'A');
  cube(4, -40, 38, '#38b6ff', 'B');
  cube(-20, -78, 38, '#ffc93c', 'C');
  star(c, 32, -52, 8, '#ff8fab');
};

const plane: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.32),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 125, 0.14);
  ell(c, 0, -32, 55, 17, vg(c, 0, -49, 34, sh(m, 0.3), m), d, 3.5);
  poly(c, [[-52, -36], [-68, -56], [-44, -40]], acc, d, 3);
  box(c, -12, -58, 44, 14, 7, acc, d, 3);
  box(c, -4, -24, 34, 10, 5, sh(m, -0.12), d, 2.5);
  circ(c, 20, -36, 6, '#bfe6ff', d, 2.5);
  circ(c, 2, -36, 6, '#bfe6ff', d, 2.5);
  circ(c, 54, -32, 7, d);
  ln(c, 54, -46, 54, -18, al('#241b4d', 0.55), 4);
  circ(c, -20, -12, 7, '#263238', '#111', 2.5);
  circ(c, 16, -12, 7, '#263238', '#111', 2.5);
};

const rockettoy: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.32),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 75, 0.15);
  poly(c, [[-22, -38], [-38, -4], [-16, -16]], acc, d, 3);
  poly(c, [[22, -38], [38, -4], [16, -16]], acc, d, 3);
  box(c, -22, -112, 44, 84, 20, vg(c, -22, 0, 44, '#ffffff', sh(m, 0.35)), '#c9c2e0', 3.5);
  c.beginPath();
  c.moveTo(-22, -108);
  c.quadraticCurveTo(0, -146, 22, -108);
  c.closePath();
  c.fillStyle = m;
  c.fill();
  c.strokeStyle = d;
  c.lineWidth = 3.5;
  c.stroke();
  circ(c, 0, -86, 11, '#90caf9', d, 3);
  circ(c, 0, -86, 6.5, '#e3f2fd');
  box(c, -22, -52, 44, 10, 5, m, d, 2.5);
  poly(c, [[-10, -24], [0, -4], [10, -24]], '#ff9f43', '#ff6b6b', 2.5);
  star(c, -30, -118, 7, acc);
  star(c, 32, -100, 5, acc);
};

const ball: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3);
  shadowE(c, 0, 0, 70, 0.16);
  circ(c, 0, -32, 31, vg(c, -20, -63, 62, sh(m, 0.35), m), d, 3.5);
  c.save();
  c.beginPath();
  c.arc(0, -32, 29, 0, TAU);
  c.clip();
  poly(c, [[0, -44], [11, -36], [7, -23], [-7, -23], [-11, -36]], d);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 - Math.PI / 2;
    ln(c, Math.cos(a) * 12, -32 + Math.sin(a) * 12, Math.cos(a) * 30, -32 + Math.sin(a) * 30, d, 3);
  }
  c.restore();
  ell(c, -11, -46, 8, 5, al('#ffffff', 0.55));
};

const horse: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.32),
    acc = o.color2 || '#ff4fa3';
  shadowE(c, 0, 0, 125, 0.14);
  c.beginPath();
  c.arc(0, -52, 62, Math.PI * 0.25, Math.PI * 0.75);
  c.strokeStyle = d;
  c.lineWidth = 8;
  c.stroke();
  box(c, -34, -34, 10, 26, 4, m, d, 2.5);
  box(c, 24, -34, 10, 26, 4, m, d, 2.5);
  box(c, -42, -72, 84, 36, 17, vg(c, 0, -72, 36, sh(m, 0.28), m), d, 3.5);
  box(c, 28, -102, 26, 36, 11, sh(m, 0.12), d, 3.5);
  ell(c, 44, -92, 10, 7, sh(m, 0.3), d, 2.5);
  circ(c, 40, -98, 3, '#241b4d');
  poly(c, [[30, -104], [26, -114], [36, -106]], m, d, 2);
  c.beginPath();
  c.arc(24, -96, 14, Math.PI * 0.7, Math.PI * 1.7);
  c.strokeStyle = acc;
  c.lineWidth = 7;
  c.stroke();
  c.beginPath();
  c.arc(-42, -62, 10, Math.PI * 0.6, Math.PI * 1.6);
  c.strokeStyle = acc;
  c.lineWidth = 6;
  c.stroke();
  ln(c, 14, -72, 14, -84, d, 5);
  circ(c, 14, -86, 5, acc, d, 2);
  box(c, -20, -78, 40, 10, 5, acc, d, 2.5);
};

const unicornplush: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.25),
    acc = o.color2 || '#ffc93c';
  shadowE(c, 0, 0, 110, 0.14);
  const rainbow = ['#ff6b6b', '#ffc93c', '#3ddc97', '#38b6ff', '#8b5cf6'];
  for (let i = 0; i < 4; i++) box(c, -36 + i * 20, -22, 12, 22, 5, sh(m, 0.15), d, 2.5);
  ell(c, -4, -40, 40, 26, vg(c, 0, -66, 52, '#ffffff', sh(m, 0.4)), d, 3.5);
  c.beginPath();
  c.moveTo(-42, -44);
  c.quadraticCurveTo(-58, -52, -54, -30);
  c.lineWidth = 9;
  c.strokeStyle = rainbow[0];
  c.stroke();
  c.beginPath();
  c.moveTo(-42, -40);
  c.quadraticCurveTo(-56, -44, -52, -28);
  c.lineWidth = 5;
  c.strokeStyle = rainbow[3];
  c.stroke();
  circ(c, 30, -72, 21, '#ffffff', d, 3.5);
  poly(c, [[34, -90], [40, -112], [44, -88]], acc, sh(acc, -0.3), 2.5);
  poly(c, [[20, -88], [16, -98], [26, -90]], '#fff', d, 2);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(16 - i * 4, -78 + i * 6, 12 - i * 2, Math.PI * 0.6, Math.PI * 1.5);
    c.strokeStyle = rainbow[i * 2];
    c.lineWidth = 5;
    c.stroke();
  }
  circ(c, 34, -74, 3.2, '#241b4d');
  ln(c, 31, -79, 28, -82, '#241b4d', 2);
  circ(c, 42, -66, 3.5, al('#ff8fab', 0.8));
  ell(c, 46, -70, 7, 5, sh(m, 0.3));
  star(c, -12, -46, 8, al(acc, 0.9));
};

const dollhouse: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    acc = o.color2 || '#ff6b6b';
  shadowE(c, 0, 0, 155, 0.15);
  box(c, -70, -108, 140, 100, 10, vg(c, 0, -108, 100, sh(m, 0.3), m), d, 3.5);
  poly(c, [[-80, -104], [0, -146], [80, -104]], acc, sh(acc, -0.3), 3.5);
  box(c, 36, -140, 14, 26, 4, sh(acc, -0.15), d, 2.5);
  box(c, -16, -52, 32, 44, 9, sh(acc, 0.1), d, 3);
  circ(c, 8, -30, 3, acc);
  box(c, -56, -92, 28, 26, 6, '#bfe6ff', d, 2.5);
  ln(c, -42, -92, -42, -66, d, 2);
  ln(c, -56, -79, -28, -79, d, 2);
  box(c, 28, -92, 28, 26, 6, '#bfe6ff', d, 2.5);
  ln(c, 42, -92, 42, -66, d, 2);
  ln(c, 28, -79, 56, -79, d, 2);
  box(c, -58, -64, 32, 8, 3, '#8d6e63', d, 2);
  mFlower(c, -50, -68, 6, '#ff8fab');
  mFlower(c, -36, -68, 6, '#ffc93c');
  circ(c, 0, -118, 9, '#fff', d, 2.5);
  heart(c, 0, -118, 5, acc);
};

const track: DrawerFn = (c, o) => {
  const d = sh(o.color, -0.3),
    acc = o.color2 || '#ffc93c';
  ell(c, 0, -38, 112, 38, al('#241b4d', 0.1));
  c.beginPath();
  c.ellipse(0, -40, 102, 32, 0, 0, TAU);
  c.strokeStyle = '#546e7a';
  c.lineWidth = 20;
  c.stroke();
  c.setLineDash([12, 10]);
  c.beginPath();
  c.ellipse(0, -40, 102, 32, 0, 0, TAU);
  c.strokeStyle = '#fff';
  c.lineWidth = 3.5;
  c.stroke();
  c.setLineDash([]);
  box(c, -14, -78, 28, 12, 3, '#fff', d, 2);
  for (let i = 0; i < 4; i++) box(c, -14 + i * 7, -78, 3.5, 6, 0, i % 2 ? '#241b4d' : '#fff');
  c.save();
  c.translate(58, -66);
  c.scale(0.62, 0.62);
  toycar(c, { color: '#ff6b6b', color2: acc }, {});
  c.restore();
};

const frame: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    v = o.variant || 'estrela';
  box(c, -55, -130, 110, 130, 10, vg(c, 0, -130, 130, sh(m, 0.2), m), d, 4);
  box(c, -43, -118, 86, 106, 6, '#fdf8ee', '#e8e0d0', 2);
  const cx = 0,
    cy = -65;
  if (v === 'foguete') {
    c.save();
    c.translate(cx, cy + 26);
    c.scale(0.5, 0.5);
    rockettoy(c, { color: '#38b6ff', color2: '#ff6b6b' }, {});
    c.restore();
  } else if (v === 'dinossauro') mDino(c, cx, cy, 26, '#66bb6a');
  else if (v === 'unicornio') mUni(c, cx, cy + 4, 26, '#f48fb1');
  else if (v === 'arcoiris') {
    mRainbow(c, cx, cy + 8, 26);
    cloud(c, cx - 26, cy + 10, 9, '#fff');
    cloud(c, cx + 26, cy + 10, 9, '#fff');
  } else if (v === 'coracao') heart(c, cx, cy, 24, '#ff4fa3');
  else if (v === 'estrela') star(c, cx, cy, 26, '#ffc93c', '#ff9f43', 3);
  else if (v === 'heroi') {
    poly(c, [[cx - 22, cy - 24], [cx + 22, cy - 24], [cx + 22, cy + 4], [cx, cy + 26], [cx - 22, cy + 4]], '#38b6ff', '#283593', 3);
    star(c, cx, cy - 2, 13, '#ffc93c');
  } else if (v === 'sereia') {
    c.beginPath();
    c.arc(cx, cy - 6, 16, 0, TAU);
    c.fillStyle = '#4dd0e1';
    c.fill();
    c.beginPath();
    c.moveTo(cx - 6, cy + 6);
    c.quadraticCurveTo(cx + 22, cy + 14, cx + 10, cy + 30);
    c.quadraticCurveTo(cx + 26, cy + 26, cx + 22, cy + 38);
    c.lineTo(cx - 2, cy + 22);
    c.closePath();
    c.fillStyle = '#26a69a';
    c.fill();
    circ(c, cx - 5, cy - 9, 2.4, '#241b4d');
  } else if (v === 'flor') mFlower(c, cx, cy, 24, '#ff8fab');
  else mPlanet(c, cx, cy, 26, '#8b5cf6');
  ln(c, -38, -124, -16, -124, al('#ffffff', 0.6), 3);
};

const photo: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.25);
  box(c, -45, -100, 90, 100, 8, '#ffffff', d, 3);
  box(c, -36, -92, 72, 64, 4, vg(c, 0, -92, 64, '#90caf9', '#e1f5fe'));
  circ(c, -14, -64, 10, '#f7d9c4', '#d8a98c', 2);
  circ(c, 12, -60, 8, '#f7d9c4', '#d8a98c', 2);
  c.beginPath();
  c.arc(-14, -70, 10, Math.PI, TAU);
  c.fillStyle = '#8d6e63';
  c.fill();
  c.beginPath();
  c.arc(12, -65, 8, Math.PI, TAU);
  c.fillStyle = '#241b4d';
  c.fill();
  circ(c, -17, -63, 1.6, '#241b4d');
  circ(c, -10, -63, 1.6, '#241b4d');
  circ(c, 10, -59, 1.4, '#241b4d');
  circ(c, 15, -59, 1.4, '#241b4d');
  heart(c, 0, -38, 6, m);
  ln(c, -24, -19, 24, -19, '#d8d2e8', 3);
};

const clock: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3);
  circ(c, -20, -88, 10, m, d, 3);
  circ(c, 20, -88, 10, m, d, 3);
  ln(c, -14, -12, -20, -2, d, 5);
  ln(c, 14, -12, 20, -2, d, 5);
  circ(c, 0, -48, 44, vg(c, 0, -92, 88, sh(m, 0.25), m), d, 4);
  circ(c, 0, -48, 34, '#fffdf5', '#e8e0d0', 2);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ln(c, Math.cos(a) * 27, -48 + Math.sin(a) * 27, Math.cos(a) * 31, -48 + Math.sin(a) * 31, d, 3);
  }
  ln(c, 0, -48, -13, -59, d, 4.5);
  ln(c, 0, -48, 10, -70, d, 3.5);
  circ(c, 0, -48, 3.5, '#ff4fa3');
};

const plant: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3),
    v = o.variant || 'folhagem';
  shadowE(c, 0, 0, 85, 0.14);
  if (v === 'cacto') {
    box(c, -11, -96, 22, 64, 11, '#66bb6a', sh('#66bb6a', -0.3), 3);
    box(c, -32, -80, 14, 26, 7, '#66bb6a', sh('#66bb6a', -0.3), 3);
    ln(c, -25, -58, -11, -58, '#66bb6a', 9);
    mFlower(c, 0, -98, 7, '#ff8fab');
  } else {
    ln(c, 0, -38, 0, -84, sh('#66bb6a', -0.2), 5);
    const leaf = (a: number, len: number, col: string) => {
      c.save();
      c.translate(0, -80);
      c.rotate(a);
      ell(c, 0, -len / 2, 11, len / 2, col, sh(col, -0.25), 2.5);
      c.restore();
    };
    leaf(-0.9, 44, '#66bb6a');
    leaf(0.9, 44, '#66bb6a');
    leaf(-0.42, 54, '#81c784');
    leaf(0.42, 54, '#81c784');
    leaf(0, 60, '#4caf50');
    if (v === 'florida') {
      mFlower(c, -18, -104, 9, '#ff8fab');
      mFlower(c, 16, -110, 9, '#ffc93c');
      mFlower(c, 0, -122, 9, '#ff4fa3');
    }
  }
  poly(c, [[-26, -36], [26, -36], [19, 0], [-19, 0]], vg(c, 0, -36, 36, sh(m, 0.2), m), d, 3.5);
  box(c, -29, -42, 58, 10, 5, sh(m, 0.3), d, 3);
};

const books: DrawerFn = (c, o) => {
  const m = o.color;
  shadowE(c, 0, 0, 85, 0.12);
  const bk = (y: number, w: number, col: string, rot?: number) => {
    c.save();
    c.translate(0, y);
    c.rotate(rot || 0);
    box(c, -w / 2, -15, w, 15, 4, col, sh(col, -0.35), 2.5);
    ln(c, -w / 2 + 6, -7, w / 2 - 6, -7, al('#fff', 0.5), 2);
    c.restore();
  };
  bk(-2, 80, m);
  bk(-17, 72, '#38b6ff', 0.03);
  bk(-32, 64, '#ffc93c', -0.04);
  star(c, 0, -40, 7, '#ff8fab');
};

const globe: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3);
  shadowE(c, 0, 0, 80, 0.13);
  ell(c, 0, -4, 26, 7, d);
  box(c, -5, -32, 10, 26, 4, d);
  c.beginPath();
  c.arc(0, -72, 40, Math.PI * 0.15, Math.PI * 0.85, true);
  c.strokeStyle = sh(m, -0.15);
  c.lineWidth = 6;
  c.stroke();
  circ(c, 0, -72, 32, vg(c, -20, -104, 64, sh(m, 0.3), m), d, 3.5);
  c.save();
  c.beginPath();
  c.arc(0, -72, 30, 0, TAU);
  c.clip();
  ell(c, -12, -82, 13, 9, '#3ddc97');
  ell(c, 12, -64, 11, 8, '#3ddc97');
  ell(c, 4, -94, 8, 5, '#3ddc97');
  c.beginPath();
  c.ellipse(0, -72, 14, 30, 0, 0, TAU);
  c.strokeStyle = al('#fff', 0.4);
  c.lineWidth = 2;
  c.stroke();
  ln(c, -30, -72, 30, -72, al('#fff', 0.4), 2);
  c.restore();
  ell(c, -12, -86, 7, 4, al('#ffffff', 0.5));
};

const trophy: DrawerFn = (c) => {
  const m = '#ffc93c',
    d = sh(m, -0.35);
  shadowE(c, 0, 0, 65, 0.13);
  box(c, -22, -14, 44, 14, 4, '#8d6e63', sh('#8d6e63', -0.3), 2.5);
  box(c, -7, -32, 14, 20, 4, m, d, 2.5);
  c.beginPath();
  c.moveTo(-24, -78);
  c.lineTo(24, -78);
  c.quadraticCurveTo(22, -38, 0, -34);
  c.quadraticCurveTo(-22, -38, -24, -78);
  c.closePath();
  c.fillStyle = vg(c, 0, -78, 44, '#ffe082', m);
  c.fill();
  c.strokeStyle = d;
  c.lineWidth = 3;
  c.stroke();
  c.beginPath();
  c.arc(-26, -66, 10, Math.PI * 0.5, Math.PI * 1.5);
  c.strokeStyle = d;
  c.lineWidth = 4;
  c.stroke();
  c.beginPath();
  c.arc(26, -66, 10, Math.PI * 1.5, Math.PI * 0.5);
  c.strokeStyle = d;
  c.lineWidth = 4;
  c.stroke();
  star(c, 0, -60, 10, '#fff');
  star(c, 20, -88, 6, '#ffc93c');
};

const basket: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.3);
  shadowE(c, 0, 0, 95, 0.13);
  circ(c, -20, -62, 13, '#ff6b6b', d, 2.5);
  box(c, 6, -74, 22, 22, 4, '#38b6ff', d, 2.5);
  box(c, -45, -58, 90, 58, 13, vg(c, 0, -58, 58, sh(m, 0.25), m), d, 3.5);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(-43, -44 + i * 15);
    c.quadraticCurveTo(0, -38 + i * 15, 43, -44 + i * 15);
    c.strokeStyle = sh(m, -0.18);
    c.lineWidth = 3;
    c.stroke();
  }
  box(c, -49, -64, 98, 12, 6, sh(m, 0.32), d, 3);
};

const cushion: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.28);
  shadowE(c, 0, 0, 90, 0.12);
  box(c, -42, -58, 84, 56, 20, vg(c, 0, -58, 56, sh(m, 0.3), m), d, 3.5);
  circ(c, 0, -30, 5, d);
  ln(c, -34, -50, -16, -34, al('#fff', 0.45), 2.5);
  ln(c, 34, -50, 16, -34, al('#fff', 0.45), 2.5);
  heart(c, 0, -30, 10, al('#ffffff', 0.6));
};

const letters: DrawerFn = (c, _o, e) => {
  const name = ((e.proj && e.proj.name) || 'SONHOS').toUpperCase();
  const cols = ['#ff4fa3', '#ffc93c', '#38b6ff', '#3ddc97', '#8b5cf6', '#ff6b6b'];
  let fs = 52;
  c.font = `800 ${fs}px "Baloo 2", Nunito, sans-serif`;
  let tw = c.measureText(name).width;
  if (tw > 300) {
    fs = Math.floor((fs * 300) / tw);
    c.font = `800 ${fs}px "Baloo 2", Nunito, sans-serif`;
    tw = c.measureText(name).width;
  }
  let x = -tw / 2;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let i = 0; i < name.length; i++) {
    const ch = name[i],
      w = c.measureText(ch).width,
      y = -40 + Math.sin(i * 0.9) * 6;
    c.lineWidth = 8;
    c.strokeStyle = '#ffffff';
    c.lineJoin = 'round';
    c.strokeText(ch, x + w / 2, y);
    c.fillStyle = cols[i % 6];
    c.fillText(ch, x + w / 2, y);
    x += w;
  }
};

const stickers: DrawerFn = (c, o) => {
  const kind = o.pattern || 'estrelas',
    R = rng(21),
    m = o.color;
  for (let i = 0; i < 6; i++) {
    const x = (R() - 0.5) * 140,
      y = -20 - R() * 95,
      s = 11 + R() * 9;
    c.save();
    c.globalAlpha = 0.95;
    c.lineWidth = 6;
    c.strokeStyle = '#ffffff';
    starP(c, x, y, s + 3, R() * TAU);
    c.fillStyle = '#fff';
    c.fill();
    motif(c, kind, x, y, s, i % 2 ? m : sh(m, 0.3), R);
    c.restore();
  }
};

const butterflies: DrawerFn = (c, o, e) => {
  const t = e.t || 0,
    m = o.color,
    acc = o.color2 || '#ffc93c';
  const pos = [
    [-58, -30],
    [10, -78],
    [62, -24],
    [-16, -16],
  ];
  for (let i = 0; i < 4; i++) {
    const flap = Math.sin(t * 4 + i * 1.7) * 0.45,
      x = pos[i][0],
      y = pos[i][1] + Math.sin(t * 1.2 + i) * 4;
    c.save();
    c.translate(x, y);
    c.save();
    c.scale(1 - Math.abs(flap) * 0.55, 1);
    ell(c, -9, -4, 9, 12, i % 2 ? m : acc);
    ell(c, -7, 8, 6, 8, sh(i % 2 ? m : acc, 0.25));
    ell(c, 9, -4, 9, 12, i % 2 ? acc : m);
    ell(c, 7, 8, 6, 8, sh(i % 2 ? acc : m, 0.25));
    c.restore();
    ln(c, 0, -12, 0, 12, '#241b4d', 3);
    ln(c, 0, -12, -5, -18, '#241b4d', 2);
    ln(c, 0, -12, 5, -18, '#241b4d', 2);
    c.restore();
  }
};

const ceilingstars: DrawerFn = (c, o, e) => {
  const t = e.t || 0,
    gl = e.glow || 0,
    R = rng(31),
    m = o.color;
  for (let i = 0; i < 7; i++) {
    const x = (R() - 0.5) * 250,
      y = 14 + R() * 66,
      s = 8 + R() * 8,
      tw = 0.65 + 0.35 * Math.sin(t * 2 + i * 1.3);
    if (gl > 0) circ(c, x, y, s * 2.4, al('#fff59d', 0.16 * gl * tw));
    star(c, x, y, s, al(m, tw), al('#ffffff', 0.7 * tw), 2, t * 0.15 + i);
  }
};

const curtain: DrawerFn = (c, o) => {
  const m = o.color,
    d = sh(m, -0.25),
    l = sh(m, 0.3),
    v = o.variant || 'colorida';
  box(c, -170, -316, 340, 11, 6, '#e8b64c', sh('#e8b64c', -0.3), 3);
  circ(c, -172, -310, 8, '#ffc93c', sh('#e8b64c', -0.3), 2.5);
  circ(c, 172, -310, 8, '#ffc93c', sh('#e8b64c', -0.3), 2.5);
  if (v === 'persiana') {
    for (let i = 0; i < 9; i++) box(c, -118, -300 + i * 26, 236, 20, 7, i % 2 ? sh(m, 0.15) : m, d, 2.5);
    ln(c, 128, -300, 128, -64, d, 3);
    circ(c, 128, -58, 6, accCol(o), d, 2);
    return;
  }
  const panel = (sx: number) => {
    c.save();
    c.translate(sx, 0);
    c.beginPath();
    c.moveTo(-52, -302);
    c.lineTo(52, -302);
    c.quadraticCurveTo(46, -160, 58, -30);
    c.quadraticCurveTo(34, -6, 18, -26);
    c.quadraticCurveTo(2, -2, -14, -26);
    c.quadraticCurveTo(-30, -4, -46, -28);
    c.quadraticCurveTo(-56, -160, -52, -302);
    c.closePath();
    c.fillStyle = vg(c, 0, -302, 300, l, m);
    c.fill();
    c.strokeStyle = d;
    c.lineWidth = 3.5;
    c.stroke();
    c.save();
    c.clip();
    for (let i = 0; i < 3; i++) ln(c, -30 + i * 30, -300, -38 + i * 34, -20, al(d, 0.35), 4);
    if (v === 'estrelas') pat(c, 'estrelas', -56, -300, 116, 300, lum(m) > 0.6 ? d : '#ffffff', 5, 0.6);
    if (v === 'florida') pat(c, 'flores', -56, -300, 116, 300, lum(m) > 0.6 ? d : '#ffffff', 6, 0.6);
    if (v === 'nuvens') pat(c, 'nuvens', -56, -300, 116, 300, lum(m) > 0.6 ? d : '#ffffff', 7, 0.6);
    c.restore();
    box(c, -54, -140, 110, 18, 9, accCol(o), d, 3);
    c.restore();
  };
  panel(-118);
  panel(118);
};

const chandelier: DrawerFn = (c, _o, e) => {
  const m = '#e8b64c',
    d = sh(m, -0.35),
    gl = e.glow || 0;
  ln(c, 0, 0, 0, 42, d, 5);
  circ(c, 0, 46, 9, m, d, 3);
  c.beginPath();
  c.moveTo(0, 52);
  c.quadraticCurveTo(-62, 60, -64, 92);
  c.strokeStyle = m;
  c.lineWidth = 6;
  c.stroke();
  c.beginPath();
  c.moveTo(0, 52);
  c.quadraticCurveTo(62, 60, 64, 92);
  c.stroke();
  ln(c, 0, 52, 0, 100, m, 6);
  const candle = (x: number, y: number) => {
    box(c, x - 7, y - 24, 14, 24, 4, '#fff8ec', d, 2.5);
    if (gl > 0) circ(c, x, y - 32, 10, al('#ffd54f', 0.5 * gl));
    ell(c, x, y - 30, 5, 8, gl > 0 ? '#ffc93c' : '#ffe082', sh('#ff9f43', -0.1), 2);
  };
  candle(-64, 92);
  candle(0, 100);
  candle(64, 92);
  const crystal = (x: number, y: number) =>
    poly(c, [[x, y], [x + 6, y + 10], [x, y + 22], [x - 6, y + 10]], al('#bfe6ff', 0.9), al('#ffffff', 0.8), 1.5);
  crystal(-32, 72);
  crystal(32, 72);
  crystal(0, 126);
  crystal(-64, 120);
  crystal(64, 120);
};

const ceilinglamp: DrawerFn = (c, o, e) => {
  const m = o.color,
    d = sh(m, -0.3),
    gl = e.glow || 0;
  ln(c, 0, 0, 0, 34, d, 5);
  c.beginPath();
  c.arc(0, 86, 54, Math.PI, TAU);
  c.closePath();
  c.fillStyle = vg(c, 0, 32, 54, sh(m, 0.3), m);
  c.fill();
  c.strokeStyle = d;
  c.lineWidth = 4;
  c.stroke();
  circ(c, 0, 92, 13, gl > 0 ? '#fff59d' : '#ffe9c9', d, 3);
  if (gl > 0) circ(c, 0, 92, 22, al('#ffd54f', 0.35 * gl));
  ln(c, 26, 86, 26, 108, d, 2.5);
  circ(c, 26, 112, 4, accCol(o), d, 2);
};

const lamp: DrawerFn = (c, o, e) => {
  const m = o.color,
    d = sh(m, -0.3),
    gl = e.glow || 0;
  shadowE(c, 0, 0, 95, 0.14);
  ell(c, 0, -6, 30, 9, d);
  box(c, -4, -142, 8, 134, 4, d);
  poly(c, [[-44, -184], [44, -184], [30, -128], [-30, -128]], vg(c, 0, -184, 56, sh(m, 0.3), m), d, 3.5);
  if (gl > 0) {
    poly(c, [[-38, -180], [38, -180], [26, -132], [-26, -132]], al('#fff59d', 0.5 * gl));
    circ(c, 0, -126, 12, al('#ffd54f', 0.5 * gl));
  }
  star(c, 0, -158, 10, al('#ffffff', 0.65));
};

const tablelamp: DrawerFn = (c, o, e) => {
  const m = o.color,
    d = sh(m, -0.3),
    gl = e.glow || 0;
  ell(c, 0, -3, 18, 6, d);
  box(c, -3, -52, 6, 48, 3, d);
  poly(c, [[-26, -88], [26, -88], [18, -50], [-18, -50]], vg(c, 0, -88, 38, sh(m, 0.3), m), d, 3);
  if (gl > 0) circ(c, 0, -48, 9, al('#ffd54f', 0.55 * gl));
  heart(c, 0, -70, 6, al('#ffffff', 0.7));
};

const nightlight: DrawerFn = (c, o, e) => {
  const m = o.color,
    d = sh(m, -0.3),
    gl = e.glow || 0;
  box(c, -18, -16, 36, 16, 7, sh(m, -0.1), d, 3);
  if (gl > 0) circ(c, 0, -42, 30, al('#fff59d', 0.3 * gl));
  star(c, 0, -42, 26, gl > 0 ? '#fff59d' : sh(m, 0.35), d, 3);
  circ(c, -7, -46, 2.6, d);
  circ(c, 7, -46, 2.6, d);
  c.beginPath();
  c.arc(0, -38, 6, 0.3, Math.PI - 0.3);
  c.strokeStyle = d;
  c.lineWidth = 2;
  c.stroke();
};

const moonlamp: DrawerFn = (c, _o, e) => {
  const gl = e.glow || 0,
    d = '#c9a24b';
  shadowE(c, 0, 0, 70, 0.12);
  box(c, -16, -12, 32, 12, 5, '#8d6e63', sh('#8d6e63', -0.3), 2.5);
  box(c, -4, -30, 8, 20, 3, d);
  if (gl > 0) circ(c, 0, -62, 38, al('#fff59d', 0.3 * gl));
  c.beginPath();
  c.arc(0, -62, 30, Math.PI * 0.32, Math.PI * 1.68);
  c.arc(15, -62, 23, Math.PI * 1.55, Math.PI * 0.45, true);
  c.closePath();
  c.fillStyle = gl > 0 ? '#fff59d' : '#ffe082';
  c.fill();
  c.strokeStyle = d;
  c.lineWidth = 3;
  c.stroke();
  circ(c, -12, -70, 3, al(d, 0.6));
  circ(c, -8, -52, 2.4, al(d, 0.5));
};

const unicornlamp: DrawerFn = (c, o, e) => {
  const m = o.color,
    d = sh(m, -0.25),
    gl = e.glow || 0;
  shadowE(c, 0, 0, 80, 0.12);
  box(c, -20, -12, 40, 12, 5, sh(m, -0.1), d, 2.5);
  if (gl > 0) circ(c, 0, -62, 40, al('#ff8fab', 0.28 * gl));
  circ(c, 0, -60, 28, gl > 0 ? sh(m, 0.45) : sh(m, 0.3), d, 3);
  poly(c, [[4, -84], [10, -108], [16, -82]], '#ffc93c', sh('#ffc93c', -0.3), 2.5);
  poly(c, [[-16, -80], [-22, -94], [-8, -84]], sh(m, 0.3), d, 2);
  circ(c, -6, -62, 3, '#241b4d');
  ln(c, -9, -67, -12, -70, '#241b4d', 2);
  c.beginPath();
  c.arc(10, -52, 10, Math.PI * 0.9, Math.PI * 1.9);
  c.strokeStyle = '#ff4fa3';
  c.lineWidth = 4;
  c.stroke();
  circ(c, 8, -52, 3, al('#ff4fa3', 0.5));
};

const galaxy: DrawerFn = (c) => {
  const d = '#241b4d';
  shadowE(c, 0, 0, 80, 0.13);
  box(c, -30, -44, 60, 44, 11, vg(c, 0, -44, 44, '#3d3180', d), '#171233', 3);
  circ(c, 0, -50, 15, '#38b6ff', '#171233', 3);
  circ(c, 0, -50, 8, '#bfe6ff');
  circ(c, -16, -18, 4, '#ff4fa3');
  circ(c, 0, -18, 4, '#3ddc97');
  circ(c, 16, -18, 4, '#ffc93c');
};

const glowstars: DrawerFn = (c, o, e) => {
  const t = e.t || 0,
    gl = e.glow || 0,
    R = rng(17),
    m = o.color;
  for (let i = 0; i < 5; i++) {
    const x = (R() - 0.5) * 190,
      y = -20 - R() * 95,
      s = 10 + R() * 9,
      tw = 0.6 + 0.4 * Math.sin(t * 2.4 + i * 2);
    if (gl > 0) circ(c, x, y, s * 2.6, al('#fff59d', 0.22 * gl * tw));
    star(c, x, y, s, gl > 0 ? sh(m, 0.35) : sh(m, 0.3), al('#ffffff', 0.75), 2, i);
  }
};

const ledstrip: DrawerFn = (c, _o, e) => {
  const gl = 0.35 + (e.glow || 0) * 0.65,
    t = e.t || 0;
  c.save();
  c.lineCap = 'round';
  const seg = (x1: number, y1: number, x2: number, y2: number) => {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `hsl(${(t * 24 + i * 70) % 360} 90% 65%)`);
    c.strokeStyle = g;
    c.lineWidth = 6;
    c.shadowColor = '#8b5cf6';
    c.shadowBlur = 16 * gl;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
    c.shadowBlur = 0;
  };
  seg(-390, -8, 390, -8);
  for (let i = 0; i < 10; i++) circ(c, -350 + i * 78, -8, 3.4, al('#ffffff', 0.85));
  c.restore();
};

export const DRAW: Record<string, DrawerFn> = {
  bed,
  wardrobe,
  desk,
  chair,
  nightstand,
  bookshelf,
  shelf,
  dresser,
  toybox,
  armchair,
  sofa,
  niche,
  rug,
  floorcushion,
  puff,
  teddy,
  doll,
  toycar,
  train,
  dino,
  robot,
  blocks,
  plane,
  rockettoy,
  ball,
  horse,
  unicornplush,
  dollhouse,
  track,
  frame,
  photo,
  clock,
  plant,
  books,
  globe,
  trophy,
  basket,
  cushion,
  letters,
  stickers,
  butterflies,
  ceilingstars,
  curtain,
  chandelier,
  ceilinglamp,
  lamp,
  tablelamp,
  nightlight,
  moonlamp,
  unicornlamp,
  galaxy,
  glowstars,
  ledstrip,
};
