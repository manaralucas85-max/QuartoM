import { META, NAMES, THEMES, VARIANTS } from './catalog';
import { mix, rng } from './math';
import { WIN } from './scene';
import type { LayoutPresetId, RandomMode, RoomItem, RoomProject } from './types';

interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const WALL_BOUNDS = { xMin: 225, xMax: 995, yMin: 120, yMax: 735 };
const FLOOR_BOUNDS = { xMin: 215, xMax: 1005, yBack: 788, yMid: 832, yFront: 868 };

function rectOverlap(a: Rect, b: Rect, pad = 12): boolean {
  return a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0;
}

function itemWallRect(type: string, x: number, y: number, sc: number): Rect {
  const m = META[type];
  const w = m.w * sc;
  const h = m.h * sc;
  return {
    x0: x - w / 2,
    x1: x + w / 2,
    y0: m.anchor === 'top' ? y : y - h,
    y1: m.anchor === 'top' ? y + h : y,
  };
}

function windowKeepoutRect(): Rect {
  return {
    x0: WIN.x - 56,
    x1: WIN.x + WIN.w + 56,
    y0: WIN.y - 54,
    y1: WIN.y + WIN.h + 32,
  };
}

const SURFACE_TOP_OFFSET: Record<string, number> = {
  nightstand: 108,
  desk: 146,
  dresser: 148,
  shelf: 30,
};

export class RandomRoomGenerator {
  generate(mode: RandomMode, keepSettings?: Partial<RoomProject> | null, themeId?: string, layoutOverride?: LayoutPresetId): RoomProject {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffff)) >>> 0;
    return this.build(mode, seed, keepSettings, themeId, layoutOverride);
  }

  build(
    mode: RandomMode,
    seed: number,
    keep?: Partial<RoomProject> | null,
    themeId?: string,
    layoutOverride?: LayoutPresetId
  ): RoomProject {
    const R = rng(seed);
    let th = themeId ? THEMES.find((t) => t.id === themeId) : undefined;
    if (!th) {
      let pool = THEMES;
      if (mode === 'boy') pool = THEMES.filter((t) => t.g === 'boy');
      if (mode === 'girl') pool = THEMES.filter((t) => t.g === 'girl');
      th = pool[Math.floor(R() * pool.length)];
    }

    const tiny = mode === 'tiny';
    const lux = mode === 'luxury';
    const old = keep || {};
    const layoutChoice: LayoutPresetId =
      layoutOverride && layoutOverride !== 'auto'
        ? layoutOverride
        : tiny
        ? 'aconchego'
        : lux
        ? 'suite'
        : (['classico', 'estudo', 'aconchego', 'suite'] as LayoutPresetId[])[Math.floor(R() * 4)];

    const p: RoomProject = {
      version: 4,
      seed,
      theme: th.id,
      gender: th.g,
      layout: layoutChoice,
      name: NAMES[Math.floor(R() * NAMES.length)],
      format: old.format || 'vertical',
      duration: old.duration || 90,
      fps: old.fps || 30,
      bg: th.bg,
      ceiling: true,
      guides: old.guides ?? false,
      vign: old.vign ?? true,
      accent: th.acc,
      wallA: { color: th.wa, pattern: th.pat },
      wallB: { color: th.wb },
      floor: { type: th.floor[0], color: th.floor[1] },
      weights: old.weights ? { ...old.weights } : {},
      anim: old.anim ? { ...old.anim } : { style: 'deslizar', ease: 'elastica', enterDur: 1.1, particles: 0.7, glow: 1 },
      items: [],
    };

    let nid = 1;
    const pick = <T,>(a: T[]): T => a[Math.floor(R() * a.length)];
    const defVariant = (t: string) => (VARIANTS[t] ? VARIANTS[t][0][0] : 'padrao');
    const wood = '#c89b6d';
    const cream = '#fdf6ec';

    const add = (
      type: string,
      x: number,
      y: number,
      opt: Partial<RoomItem> = {}
    ): RoomItem => {
      const m = META[type];
      const it: RoomItem = {
        id: nid++,
        type,
        variant: opt.variant || defVariant(type),
        x: Math.round(x),
        y: Math.round(y),
        scale: opt.scale ?? 0.88,
        rot: opt.rot || 0,
        z: opt.z || 0,
        color: opt.color || th!.acc,
        color2: opt.color2 ?? th!.acc,
        pattern: opt.pattern ?? null,
        stage: opt.stage || m.stage,
        ...(opt.surfaceId ? { surfaceId: opt.surfaceId } : {}),
        ...(opt.at != null ? { at: opt.at } : {}),
      };
      p.items.push(it);
      return it;
    };

    // --- 1. ORGANIZED BACK-WALL FURNITURE PLAN (Zero Overlap, Left Doorway Clear x<215) ---
    let bedItem: RoomItem;
    let nightstandItem: RoomItem | null = null;
    let deskItem: RoomItem | null = null;
    let shelfItem: RoomItem | null = null;

    if (layoutChoice === 'estudo') {
      // Bookshelf left | Bed center-left | Nightstand | Desk + Chair right
      add('bookshelf', 292, 790, { color: wood, scale: 0.82 });
      bedItem = add('bed', 536, 798, {
        variant: th.bed,
        color: th.bedCol,
        color2: th.acc,
        pattern: th.bedPat,
        scale: 0.84,
      });
      nightstandItem = add('nightstand', 734, 794, { color: wood, scale: 0.84 });
      deskItem = add('desk', 896, 794, {
        variant: pick(['infantil', 'desenho', 'estudos', 'gamer', 'astronauta', 'gavetas']),
        color: pick([cream, wood, mix(th.wa, '#ffffff', 0.4)]),
        scale: 0.84,
      });
      add('chair', 892, 858, {
        variant: pick(['colorida', 'giratoria', 'gamer', 'animal']),
        color: th.bedCol,
        scale: 0.84,
      });
    } else if (layoutChoice === 'aconchego') {
      // Wardrobe left | Bed center | Nightstand | Reading Armchair + Plant right
      add('wardrobe', 302, 790, {
        variant: tiny ? 'pequeno' : pick(['duas', 'tres', 'colorido', 'espelho', 'casinha']),
        color: mix(th.wb, '#ffffff', 0.25),
        scale: 0.82,
      });
      bedItem = add('bed', 562, 798, {
        variant: th.bed,
        color: th.bedCol,
        color2: th.acc,
        pattern: th.bedPat,
        scale: 0.85,
      });
      nightstandItem = add('nightstand', 762, 794, { color: wood, scale: 0.84 });
      if (!tiny) {
        add('armchair', 900, 798, {
          color: mix(th.wb, '#ffffff', 0.25),
          scale: 0.84,
        });
      } else {
        add('puff', 890, 846, { color: pick([th.acc, '#ff8fab', '#4dd0e1']), scale: 0.92 });
      }
    } else if (layoutChoice === 'suite') {
      // Wardrobe left | Nightstand | Bed center | Desk + Chair right | Toybox front-left
      add('wardrobe', 298, 790, {
        variant: pick(['duas', 'tres', 'colorido', 'espelho', 'grande', 'casinha']),
        color: mix(th.wb, '#ffffff', 0.25),
        scale: 0.82,
      });
      nightstandItem = add('nightstand', 428, 794, { color: wood, scale: 0.82 });
      bedItem = add('bed', 618, 798, {
        variant: th.bed,
        color: th.bedCol,
        color2: th.acc,
        pattern: th.bedPat,
        scale: 0.84,
      });
      deskItem = add('desk', 892, 794, {
        variant: pick(['infantil', 'desenho', 'estudos', 'gamer', 'astronauta', 'gavetas']),
        color: pick([cream, wood, mix(th.wa, '#ffffff', 0.4)]),
        scale: 0.84,
      });
      add('chair', 888, 858, {
        variant: pick(['colorida', 'giratoria', 'gamer', 'animal']),
        color: th.bedCol,
        scale: 0.84,
      });
      add('toybox', 282, 868, { color: th.bedCol, scale: 0.82 });
    } else {
      // 'classico': Wardrobe left | Nightstand | Bed center | Desk + Chair right
      add('wardrobe', 302, 790, {
        variant: pick(['duas', 'tres', 'colorido', 'espelho', 'casinha']),
        color: mix(th.wb, '#ffffff', 0.25),
        scale: 0.82,
      });
      nightstandItem = add('nightstand', 432, 794, { color: wood, scale: 0.82 });
      bedItem = add('bed', 622, 798, {
        variant: th.bed,
        color: th.bedCol,
        color2: th.acc,
        pattern: th.bedPat,
        scale: 0.84,
      });
      deskItem = add('desk', 894, 794, {
        variant: pick(['infantil', 'desenho', 'estudos', 'gamer', 'astronauta', 'gavetas']),
        color: pick([cream, wood, mix(th.wa, '#ffffff', 0.4)]),
        scale: 0.84,
      });
      add('chair', 890, 858, {
        variant: pick(['colorida', 'giratoria', 'gamer', 'animal']),
        color: th.bedCol,
        scale: 0.84,
      });
    }

    // --- 2. FOREGROUND RUG & ORGANIZED SIDE ACCENTS ---
    const rugX = bedItem.x;
    add('rug', rugX, 862, {
      variant: th.rug,
      color: th.rugCol,
      scale: 0.94,
    });

    // Side plant neatly on far right corner (never blocking desk/chair)
    add('plant', 986, 868, {
      variant: pick(['folhagem', 'florida', 'cacto']),
      color: pick(['#ff8fab', '#e07a5f', '#4dd0e1']),
      scale: 0.84,
    });

    if (!tiny && layoutChoice !== 'suite') {
      add('basket', 268, 868, { color: pick(['#d7b98f', '#e8c9d5']), scale: 0.86 });
    }

    if (lux) {
      add('puff', 414, 868, { color: pick([th.acc, '#ff8fab', '#4dd0e1']), color2: th.bedCol, scale: 0.86 });
    }

    // --- 3. CURATED NON-OVERLAPPING PLAY ZONE FOR TOYS ---
    const toySet = th.toys.slice();
    if (mode === 'mixed') {
      const opp = THEMES.filter((t) => t.g !== th!.g);
      toySet.push(pick(pick(opp).toys));
    }

    // Pre-calculated play slots centered on the rug with generous horizontal spacing
    const playSpots: [number, number][] = [
      [rugX - 96, 860],
      [rugX + 24, 866],
      [rugX + 128, 858],
    ];
    if (lux && !deskItem) {
      playSpots.push([rugX - 180, 866]);
    }
    const maxToys = tiny ? 2 : lux ? 3 : 3;
    const placedToyRects: { x0: number; x1: number }[] = [];

    for (let i = 0; i < Math.min(maxToys, playSpots.length); i++) {
      const ty = toySet[i % toySet.length];
      // Avoid large track overlapping other floor toys
      const toyType = ty === 'track' && i > 0 ? 'toycar' : ty;
      const m = META[toyType];
      const sc = toyType === 'track' ? 0.68 : 0.78;
      let tx = playSpots[i][0];
      const tyPos = playSpots[i][1];

      // Guarantee zero horizontal overlap with previously placed toys and chair/basket
      const halfW = (m.w * sc) / 2;
      const clashes = (cx: number) => {
        if (cx - halfW < 340 || cx + halfW > 815) return true;
        return placedToyRects.some((r) => cx - halfW - 18 < r.x1 && cx + halfW + 18 > r.x0);
      };

      if (clashes(tx)) {
        let found = false;
        for (const dx of [30, -30, 60, -60, 90, -90]) {
          if (!clashes(tx + dx)) {
            tx += dx;
            found = true;
            break;
          }
        }
        if (!found) continue;
      }

      placedToyRects.push({ x0: tx - halfW, x1: tx + halfW });
      add(toyType, tx, tyPos, {
        color: pick([th.acc, th.bedCol, '#ff6b6b', '#38b6ff', '#3ddc97', '#ff8fab']),
        color2: th.acc,
        scale: sc,
      });
    }

    // --- 4. SURFACE PROPS (Strictly attached above Nightstand / Desk / Shelf) ---
    if (nightstandItem) {
      const lampType = ['nightlight', 'moonlamp', 'unicornlamp'].includes(th.light) ? th.light : 'tablelamp';
      add(lampType, nightstandItem.x, nightstandItem.y - Math.round(108 * nightstandItem.scale), {
        color: pick([th.acc, '#ff8fab', '#ffc93c']),
        scale: 0.78,
        z: 2,
        surfaceId: nightstandItem.id,
      });
    }

    if (deskItem) {
      const topY = deskItem.y - Math.round(146 * deskItem.scale);
      add('books', deskItem.x - 42, topY, {
        color: th.bedCol,
        scale: 0.58,
        z: 2,
        surfaceId: deskItem.id,
      });
      if (lux || R() > 0.35) {
        add('globe', deskItem.x + 48, topY, {
          color: '#38b6ff',
          scale: 0.58,
          z: 2,
          surfaceId: deskItem.id,
        });
      }
    }

    // --- 5. CLEAN WALL DECORATION GRID (Zero collision with Window x:620..955 or Wardrobe/Bed tops) ---
    const windowCenter = WIN.x + WIN.w / 2; // 787.5
    add('curtain', windowCenter, 434, {
      variant: th.curt,
      color: mix(th.wb, '#ffffff', 0.15),
      scale: 0.92,
    });

    // Left-center wall band: x = 235..605 (completely clear of window/curtain!)
    // Top row: Nameplate letters centered over left-center wall
    add('letters', 428, 212, { color: th.acc, scale: 0.92 });

    // Middle row: Balanced framed art pair
    add('frame', 312, 348, { variant: th.frame, color: pick([cream, wood, th.acc]), scale: 0.8 });
    if (!tiny) {
      add('frame', 442, 348, {
        variant: pick(['estrela', 'coracao', 'arcoiris', 'planeta']),
        color: cream,
        scale: 0.76,
      });
      add('clock', 558, 336, { color: th.bedCol, scale: 0.76 });
    }

    // Shelf positioned cleanly between middle art (y=348) and bed/wardrobe tops (y>=540)
    if (!tiny) {
      shelfItem = add('shelf', 435, 466, { color: wood, scale: 0.86 });
      const shelfTopY = shelfItem.y - Math.round(30 * shelfItem.scale);
      add(pick(['teddy', 'robot', 'unicornplush', 'dino']), shelfItem.x + 44, shelfTopY, {
        color: th.acc,
        scale: 0.5,
        z: 2,
        surfaceId: shelfItem.id,
      });
      if (lux) {
        add('trophy', shelfItem.x - 10, shelfTopY, {
          color: '#ffc93c',
          scale: 0.52,
          z: 2,
          surfaceId: shelfItem.id,
        });
      }
    }

    // Right edge wall (x = 964, clear of curtain right edge ~944)
    add('stickers', 960, 520, {
      color: th.acc,
      pattern: th.pat === 'listras' ? 'estrelas' : th.pat,
      scale: 0.62,
    });

    if (th.g === 'girl' || mode === 'mixed') {
      add('butterflies', 550, 175, { color: '#ff8fab', color2: '#4dd0e1', scale: 0.82 });
    }

    // --- 6. CEILING & LIGHTING ---
    add('ceilingstars', 410, 62, { color: '#ffc93c', scale: 0.84 });

    if (th.light === 'chandelier' || th.light === 'ceilinglamp') {
      add(th.light, 580, 90, { color: th.acc, scale: 0.9 });
    } else if (th.light === 'galaxy') {
      add('galaxy', 962, 868, { color: '#38b6ff', scale: 0.85 });
      add('ceilinglamp', 580, 90, { color: th.bedCol, scale: 0.82 });
    } else if (th.light === 'lamp') {
      add('lamp', 960, 810, { color: th.acc, scale: 0.86 });
    } else if (th.light === 'glowstars') {
      add('glowstars', 428, 172, { color: '#ffc93c', scale: 0.86 });
    }

    if (lux && th.light !== 'chandelier') {
      add('chandelier', 580, 90, { color: '#ffc93c', scale: 0.86 });
    }
    if (!tiny) {
      add('ledstrip', 610, 102, { color: th.acc, scale: 1 });
    }

    return p;
  }
}

/**
 * Organizes any existing RoomProject (even after manual item additions or messy dragging)
 * into clean, non-overlapping architectural zones without changing user colors/variants/items.
 */
export function organizeExistingRoom(project: RoomProject): RoomProject {
  const p: RoomProject = JSON.parse(JSON.stringify(project));
  const items = p.items;

  // 1. Separate items by architectural role
  const curtains = items.filter((i) => i.type === 'curtain');
  const ledstrips = items.filter((i) => i.type === 'ledstrip');
  const ceilItems = items.filter((i) => META[i.type]?.group === 'ceil');
  const wallDecor = items.filter(
    (i) => META[i.type]?.group === 'wall' && i.type !== 'curtain' && i.type !== 'ledstrip' && !i.surfaceId
  );
  const rugs = items.filter((i) => META[i.type]?.group === 'rug' && i.type !== 'track');

  const backPriority = ['wardrobe', 'bookshelf', 'dresser', 'nightstand', 'bed', 'desk', 'sofa', 'armchair'];
  const backFurniture = items
    .filter((i) => backPriority.includes(i.type) && !i.surfaceId)
    .sort((a, b) => backPriority.indexOf(a.type) - backPriority.indexOf(b.type));

  const chairs = items.filter((i) => i.type === 'chair');
  const sideAcc = items.filter((i) => ['toybox', 'basket', 'plant', 'puff', 'lamp', 'galaxy'].includes(i.type) && !i.surfaceId);
  const surfaceProps = items.filter((i) =>
    ['tablelamp', 'nightlight', 'moonlamp', 'unicornlamp', 'books', 'globe', 'trophy'].includes(i.type)
  );
  const floorToys = items.filter(
    (i) =>
      META[i.type]?.cat === 'brinquedos' ||
      i.type === 'cushion' ||
      (META[i.type]?.group === 'floor' &&
        !backPriority.includes(i.type) &&
        !chairs.includes(i) &&
        !sideAcc.includes(i) &&
        !surfaceProps.includes(i))
  );

  // 2. Anchor Curtains & Ceiling & LED
  curtains.forEach((c) => {
    c.x = Math.round(WIN.x + WIN.w / 2);
    c.y = 434;
    c.scale = 0.92;
    c.rot = 0;
  });
  ledstrips.forEach((l) => {
    l.x = 610;
    l.y = 102;
    l.scale = 1;
    l.rot = 0;
  });

  let ceilX = 580;
  ceilItems.forEach((it) => {
    if (it.type === 'ceilingstars') {
      it.x = 400;
      it.y = 62;
      it.scale = 0.85;
    } else {
      it.x = ceilX;
      it.y = 90;
      it.scale = 0.88;
      ceilX = ceilX === 580 ? 390 : ceilX + 160;
    }
    it.rot = 0;
  });

  // 3. Pack Back-Wall Furniture cleanly left-to-right (x: 220..995)
  const totalRequestedW = backFurniture.reduce((sum, it) => sum + META[it.type].w * Math.min(it.scale, 0.88), 0);
  const maxSpan = FLOOR_BOUNDS.xMax - FLOOR_BOUNDS.xMin;
  const gap = 14;
  const fitFactor = totalRequestedW + gap * Math.max(0, backFurniture.length - 1) > maxSpan
    ? (maxSpan - gap * Math.max(0, backFurniture.length - 1)) / Math.max(1, totalRequestedW)
    : 1;

  let cursorX = FLOOR_BOUNDS.xMin;
  for (const it of backFurniture) {
    const sc = Math.max(0.62, Math.min(it.scale, 0.88) * fitFactor);
    const w = META[it.type].w * sc;
    it.scale = Number(sc.toFixed(2));
    it.x = Math.round(cursorX + w / 2);
    it.y = it.type === 'bed' ? 798 : it.type === 'wardrobe' || it.type === 'bookshelf' ? 790 : 794;
    it.rot = 0;
    cursorX += w + gap;
  }

  // Center the whole back row nicely if there's spare horizontal space
  const usedW = cursorX - gap - FLOOR_BOUNDS.xMin;
  if (usedW < maxSpan - 30) {
    const shift = Math.round((maxSpan - usedW) / 2);
    backFurniture.forEach((it) => {
      it.x += shift;
    });
  }

  // 4. Position Chair cleanly in front of Desk (or free spot)
  const desk = backFurniture.find((i) => i.type === 'desk');
  chairs.forEach((ch, idx) => {
    ch.scale = 0.84;
    ch.rot = 0;
    ch.x = desk ? desk.x + idx * 70 : 880 - idx * 80;
    ch.y = 858;
  });

  // 5. Center Rug in front of Bed
  const bed = backFurniture.find((i) => i.type === 'bed');
  const rugX = bed ? bed.x : 580;
  rugs.forEach((r, idx) => {
    r.scale = idx === 0 ? 0.94 : 0.78;
    r.x = idx === 0 ? rugX : Math.min(930, rugX + 190);
    r.y = 862;
    r.rot = 0;
  });

  // 6. Side & Corner Floor Accents (left corner x=265, right corner x=975)
  const leftCorners = [268, 348];
  const rightCorners = [982, 930];
  let lc = 0,
    rc = 0;
  sideAcc.forEach((it) => {
    it.scale = 0.84;
    it.rot = 0;
    if (it.type === 'plant' || it.type === 'lamp' || it.type === 'galaxy') {
      it.x = rightCorners[rc % rightCorners.length];
      it.y = it.type === 'lamp' ? 812 : 868;
      rc++;
    } else {
      it.x = leftCorners[lc % leftCorners.length];
      it.y = 868;
      lc++;
    }
  });

  // 7. Attach Surface Props to Nightstand / Desk / Dresser / Shelf
  const hosts = [
    ...backFurniture.filter((i) => ['nightstand', 'desk', 'dresser'].includes(i.type)),
    ...wallDecor.filter((i) => i.type === 'shelf'),
  ];
  const hostUsage = new Map<number, number>();
  surfaceProps.forEach((prop) => {
    const isLamp = ['tablelamp', 'nightlight', 'moonlamp', 'unicornlamp'].includes(prop.type);
    const preferredHost = isLamp
      ? hosts.find((h) => h.type === 'nightstand' && (hostUsage.get(h.id) || 0) === 0) ||
        hosts.find((h) => h.type === 'desk' && (hostUsage.get(h.id) || 0) < 2)
      : hosts.find((h) => h.type === 'desk' && (hostUsage.get(h.id) || 0) < 2) ||
        hosts.find((h) => h.type === 'shelf' && (hostUsage.get(h.id) || 0) < 2) ||
        hosts.find((h) => h.type === 'dresser' && (hostUsage.get(h.id) || 0) < 2);

    if (preferredHost) {
      const count = hostUsage.get(preferredHost.id) || 0;
      hostUsage.set(preferredHost.id, count + 1);
      const topOffset = SURFACE_TOP_OFFSET[preferredHost.type] || 110;
      prop.surfaceId = preferredHost.id;
      prop.z = 2;
      prop.scale = preferredHost.type === 'nightstand' ? 0.78 : 0.58;
      prop.x = preferredHost.x + (preferredHost.type === 'nightstand' ? 0 : count === 0 ? -42 : 46);
      prop.y = preferredHost.y - Math.round(topOffset * preferredHost.scale);
      prop.rot = 0;
    } else {
      delete prop.surfaceId;
      prop.z = 0;
      prop.scale = 0.78;
      floorToys.push(prop);
    }
  });

  // 8. Pack Floor Toys cleanly without overlapping each other or chairs/corners
  const occupiedFloor: { x0: number; x1: number }[] = [];
  chairs.forEach((c) => {
    const hw = (META[c.type].w * c.scale) / 2;
    occupiedFloor.push({ x0: c.x - hw, x1: c.x + hw });
  });
  sideAcc.forEach((s) => {
    if (s.y >= 840) {
      const hw = (META[s.type].w * s.scale) / 2;
      occupiedFloor.push({ x0: s.x - hw, x1: s.x + hw });
    }
  });

  const toyOrder = floorToys.slice();
  const minToyX = 365;
  const maxToyX = 830;
  toyOrder.forEach((toy, idx) => {
    const m = META[toy.type];
    toy.scale = toy.type === 'track' ? 0.68 : 0.76;
    toy.rot = 0;
    delete toy.surfaceId;
    const hw = (m.w * toy.scale) / 2;
    const rowY = idx % 2 === 0 ? 860 : 868;
    toy.y = rowY;

    let placed = false;
    for (let x = Math.max(minToyX + hw, rugX - 160 + idx * 52); x <= maxToyX - hw; x += 24) {
      if (!occupiedFloor.some((r) => x - hw - 16 < r.x1 && x + hw + 16 > r.x0)) {
        toy.x = Math.round(x);
        occupiedFloor.push({ x0: x - hw, x1: x + hw });
        placed = true;
        break;
      }
    }
    if (!placed) {
      for (let x = minToyX + hw; x <= maxToyX - hw; x += 24) {
        if (!occupiedFloor.some((r) => x - hw - 14 < r.x1 && x + hw + 14 > r.x0)) {
          toy.x = Math.round(x);
          occupiedFloor.push({ x0: x - hw, x1: x + hw });
          placed = true;
          break;
        }
      }
    }
    if (!placed) {
      toy.x = clampX(rugX + (idx - 1) * 90, minToyX + hw, maxToyX - hw);
    }
  });

  // 9. Organize Wall Decor cleanly avoiding Window + Curtain & Furniture tops
  const placedWall: Rect[] = [windowKeepoutRect()];
  // Keep space above tall wardrobe/bed clear
  const wallMaxY = 478;
  const wallCandidates = [
    { x: 428, y: 212 },
    { x: 312, y: 348 },
    { x: 442, y: 348 },
    { x: 558, y: 336 },
    { x: 435, y: 466 },
    { x: 962, y: 515 },
    { x: 962, y: 248 },
    { x: 290, y: 466 },
  ];

  // Put letters and shelves first so they claim their ideal spots
  const sortedWall = wallDecor.sort((a, b) => {
    const prio = (t: string) => (t === 'letters' ? 0 : t === 'shelf' ? 1 : t === 'frame' ? 2 : 3);
    return prio(a.type) - prio(b.type);
  });

  for (const wd of sortedWall) {
    wd.rot = 0;
    wd.scale = wd.type === 'letters' ? 0.9 : wd.type === 'stickers' ? 0.64 : 0.78;
    let placed = false;

    const trySpots =
      wd.type === 'letters'
        ? [{ x: 428, y: 212 }, { x: 428, y: 185 }]
        : wd.type === 'shelf'
        ? [{ x: 435, y: 466 }, { x: 320, y: 466 }]
        : wallCandidates;

    for (const sp of trySpots) {
      const r = itemWallRect(wd.type, sp.x, sp.y, wd.scale);
      if (
        r.x0 >= WALL_BOUNDS.xMin &&
        r.x1 <= WALL_BOUNDS.xMax &&
        r.y0 >= WALL_BOUNDS.yMin &&
        r.y1 <= wallMaxY + 45 &&
        !placedWall.some((o) => rectOverlap(r, o, 10))
      ) {
        wd.x = sp.x;
        wd.y = sp.y;
        placedWall.push(r);
        placed = true;
        break;
      }
    }

    if (!placed) {
      // Fallback grid scan on left-center wall
      outer: for (let y = 195; y <= wallMaxY; y += 45) {
        for (let x = 285; x <= 600; x += 45) {
          const r = itemWallRect(wd.type, x, y, wd.scale);
          if (
            r.x0 >= WALL_BOUNDS.xMin &&
            r.x1 <= WALL_BOUNDS.xMax &&
            !placedWall.some((o) => rectOverlap(r, o, 8))
          ) {
            wd.x = x;
            wd.y = y;
            placedWall.push(r);
            placed = true;
            break outer;
          }
        }
      }
    }
  }

  // Update surface props attached to shelves after shelf moved
  if (sortedWall.some((w) => w.type === 'shelf')) {
    const shItem = sortedWall.find((w) => w.type === 'shelf')!;
    surfaceProps.forEach((sp) => {
      if (sp.surfaceId === shItem.id) {
        sp.x = shItem.x + 40;
        sp.y = shItem.y - Math.round(30 * shItem.scale);
      }
    });
  }

  return p;
}

function clampX(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}
