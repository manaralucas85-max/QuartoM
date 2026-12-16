import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble,
  Frame,
  LampDesk,
  Layers,
  Paintbrush,
  Palette,
  Search,
  Sparkles,
  Square,
  ToyBrick,
  Tv,
  X,
} from 'lucide-react';
import {
  BGS,
  FLOOR_COLS,
  FLOOR_TYPES,
  META,
  PAINTS,
  PATTERNS,
  THEMES,
  VARIANTS,
} from '../engine/catalog';
import { DRAW } from '../engine/drawers';
import type { RoomProject } from '../engine/types';

export type LibCat =
  | 'temas'
  | 'paredes'
  | 'pisos'
  | 'camas'
  | 'moveis'
  | 'tapetes'
  | 'brinquedos'
  | 'quadros'
  | 'cortinas'
  | 'iluminacao'
  | 'acessorios'
  | 'cenarios';

const CATS: { id: LibCat; label: string; icon: React.ReactNode }[] = [
  { id: 'temas', label: 'Temas', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'paredes', label: 'Paredes', icon: <Paintbrush className="w-3.5 h-3.5" /> },
  { id: 'pisos', label: 'Pisos', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'camas', label: 'Camas', icon: <BedDouble className="w-3.5 h-3.5" /> },
  { id: 'moveis', label: 'Móveis', icon: <Tv className="w-3.5 h-3.5" /> },
  { id: 'tapetes', label: 'Tapetes', icon: <Square className="w-3.5 h-3.5" /> },
  { id: 'brinquedos', label: 'Brinquedos', icon: <ToyBrick className="w-3.5 h-3.5" /> },
  { id: 'quadros', label: 'Quadros', icon: <Frame className="w-3.5 h-3.5" /> },
  { id: 'cortinas', label: 'Cortinas', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'iluminacao', label: 'Luzes', icon: <LampDesk className="w-3.5 h-3.5" /> },
  { id: 'acessorios', label: 'Detalhes', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'cenarios', label: 'Cenários', icon: <Sparkles className="w-3.5 h-3.5" /> },
];

const SpriteThumb: React.FC<{
  type: string;
  variant?: string | null;
  color: string;
  pattern?: string | null;
  project: RoomProject;
}> = React.memo(({ type, variant, color, pattern, project }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, cv.width, cv.height);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const m = META[type];
    const sc = Math.min(116 / m.w, 96 / m.h);
    c.translate(72, m.anchor === 'top' ? 12 : 114);
    c.scale(sc, sc);
    try {
      DRAW[type](
        c,
        {
          type,
          variant: variant || 'padrao',
          color: color || '#ff8fab',
          color2: '#ffc93c',
          pattern: pattern || null,
        },
        {
          t: 0.8,
          glow: 0.6,
          build: { frame: 1, mattress: 1, pillow: 1, sheet: 1, blanket: 1, cushions: 1 },
          proj: project,
          thumb: true,
        }
      );
    } catch {
      // ignore thumbnail draw issue
    }
    c.restore();
  }, [type, variant, color, pattern, project.name]);

  return <canvas ref={ref} width={144} height={128} className="w-full h-14 object-contain pointer-events-none" />;
});

interface LibraryPanelProps {
  open: boolean;
  onClose: () => void;
  project: RoomProject;
  onApplyTheme: (themeId: string, gender: 'boy' | 'girl') => void;
  onAddItem: (type: string, variant?: string | null) => void;
  onChangeWallColor: (target: 'A' | 'B', color: string) => void;
  onChangeWallPattern: (pattern: string) => void;
  onChangeFloorType: (type: string) => void;
  onChangeFloorColor: (color: string) => void;
  onChangeBg: (bg: string) => void;
}

export const LibraryPanel: React.FC<LibraryPanelProps> = ({
  open,
  onClose,
  project,
  onApplyTheme,
  onAddItem,
  onChangeWallColor,
  onChangeWallPattern,
  onChangeFloorType,
  onChangeFloorColor,
  onChangeBg,
}) => {
  const [cat, setCat] = useState<LibCat>('temas');
  const [search, setSearch] = useState('');
  const [wallTarget, setWallTarget] = useState<'A' | 'B'>('A');

  const theme = useMemo(
    () => THEMES.find((t) => t.id === project.theme) || THEMES[0],
    [project.theme]
  );

  const q = search.trim().toLowerCase();
  const match = (s: string) => !q || s.toLowerCase().includes(q);

  const spriteItems = useMemo(() => {
    const list: { type: string; variant: string | null; name: string }[] = [];
    if (cat === 'camas') {
      VARIANTS.bed.forEach(([id, nm]) => list.push({ type: 'bed', variant: id, name: nm }));
    } else if (cat === 'moveis') {
      VARIANTS.wardrobe.forEach(([id, nm]) => list.push({ type: 'wardrobe', variant: id, name: `Guarda-roupa ${nm}` }));
      VARIANTS.desk.forEach(([id, nm]) => list.push({ type: 'desk', variant: id, name: nm }));
      VARIANTS.chair.forEach(([id, nm]) => list.push({ type: 'chair', variant: id, name: `Cadeira ${nm}` }));
      ['nightstand', 'bookshelf', 'shelf', 'dresser', 'toybox', 'armchair', 'sofa', 'niche'].forEach((t) =>
        list.push({ type: t, variant: null, name: META[t].name })
      );
    } else if (cat === 'tapetes') {
      VARIANTS.rug.forEach(([id, nm]) => list.push({ type: 'rug', variant: id, name: `Tapete ${nm}` }));
      list.push({ type: 'floorcushion', variant: null, name: 'Almofada de chão' });
      list.push({ type: 'puff', variant: null, name: 'Puff infantil' });
    } else if (cat === 'brinquedos') {
      [
        'teddy',
        'doll',
        'toycar',
        'train',
        'dino',
        'robot',
        'blocks',
        'plane',
        'rockettoy',
        'ball',
        'horse',
        'unicornplush',
        'dollhouse',
        'track',
      ].forEach((t) => list.push({ type: t, variant: null, name: META[t].name }));
    } else if (cat === 'quadros') {
      VARIANTS.frame.forEach(([id, nm]) => list.push({ type: 'frame', variant: id, name: `Quadro ${nm}` }));
      list.push({ type: 'photo', variant: null, name: 'Porta-retrato' });
      list.push({ type: 'clock', variant: null, name: 'Relógio' });
    } else if (cat === 'cortinas') {
      VARIANTS.curtain.forEach(([id, nm]) => list.push({ type: 'curtain', variant: id, name: `Cortina ${nm}` }));
    } else if (cat === 'iluminacao') {
      [
        'chandelier',
        'ceilinglamp',
        'lamp',
        'tablelamp',
        'ledstrip',
        'nightlight',
        'glowstars',
        'galaxy',
        'moonlamp',
        'unicornlamp',
      ].forEach((t) => list.push({ type: t, variant: null, name: META[t].name }));
    } else if (cat === 'acessorios') {
      list.push({ type: 'letters', variant: null, name: 'Letras do nome' });
      list.push({ type: 'stickers', variant: null, name: 'Adesivos' });
      list.push({ type: 'butterflies', variant: null, name: 'Borboletas' });
      list.push({ type: 'ceilingstars', variant: null, name: 'Estrelas no teto' });
      VARIANTS.plant.forEach(([id, nm]) => list.push({ type: 'plant', variant: id, name: `Planta ${nm}` }));
      ['books', 'globe', 'trophy', 'basket', 'cushion'].forEach((t) =>
        list.push({ type: t, variant: null, name: META[t].name })
      );
    }
    return list.filter((x) => match(x.name));
  }, [cat, q]);

  return (
    <aside
      className={`bg-[#131620] border-r border-white/[0.08] flex flex-col min-h-0 z-30 lg:relative lg:translate-x-0 fixed inset-y-0 left-0 w-[290px] transition-transform duration-200 ${
        open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
    >
      <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between border-b border-white/[0.06]">
        <h2 className="text-sm font-semibold tracking-tight text-slate-100">Biblioteca</h2>
        <button
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
          aria-label="Fechar biblioteca"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Category Switcher */}
      <div className="px-3 pt-3 pb-2 grid grid-cols-3 gap-1">
        {CATS.map((c) => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              {c.icon}
              <span className="truncate">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="px-3 pb-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar item ou tema…"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0c0e14] border border-white/[0.08] text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400/60"
          />
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 min-h-0">
        {cat === 'temas' && (
          <div className="space-y-1.5">
            {THEMES.filter((t) => match(t.name)).map((th) => {
              const active = project.theme === th.id;
              return (
                <button
                  key={th.id}
                  onClick={() => onApplyTheme(th.id, th.g)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-amber-500/10 border-amber-400/40 text-white'
                      : 'bg-[#181c28] border-white/[0.06] hover:border-white/20 text-slate-200'
                  }`}
                >
                  <span className="text-xl shrink-0">{th.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{th.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {th.g === 'boy' ? 'Menino' : 'Menina'} · montar tema
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {cat === 'paredes' && (
          <div className="space-y-4">
            <div className="flex gap-1 p-1 rounded-lg bg-[#0c0e14] border border-white/[0.06]">
              {(['A', 'B'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setWallTarget(k)}
                  className={`flex-1 py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                    wallTarget === k ? 'bg-[#1e2335] text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {k === 'A' ? 'Parede principal' : 'Parede lateral'}
                </button>
              ))}
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-2">Cores de tinta</div>
              <div className="grid grid-cols-5 gap-2">
                {PAINTS.map(([nm, col]) => {
                  const cur = wallTarget === 'A' ? project.wallA.color : project.wallB.color;
                  return (
                    <button
                      key={col}
                      title={nm}
                      onClick={() => onChangeWallColor(wallTarget, col)}
                      style={{ backgroundColor: col }}
                      className={`aspect-square rounded-lg border-2 transition-transform hover:scale-105 ${
                        cur === col ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-white/20'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-2">Papel de parede</div>
              <div className="space-y-1.5">
                {PATTERNS.filter(([nm]) => match(nm)).map(([nm, id, em]) => (
                  <button
                    key={id}
                    onClick={() => onChangeWallPattern(id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                      project.wallA.pattern === id
                        ? 'bg-amber-500/10 border-amber-400/40 text-white'
                        : 'bg-[#181c28] border-white/[0.06] hover:border-white/20 text-slate-300'
                    }`}
                  >
                    <span>{em}</span>
                    <span>{nm}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {cat === 'pisos' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              {FLOOR_TYPES.filter(([nm]) => match(nm)).map(([nm, id, em]) => (
                <button
                  key={id}
                  onClick={() => onChangeFloorType(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    project.floor.type === id
                      ? 'bg-amber-500/10 border-amber-400/40 text-white'
                      : 'bg-[#181c28] border-white/[0.06] hover:border-white/20 text-slate-300'
                  }`}
                >
                  <span>{em}</span>
                  <span>{nm}</span>
                </button>
              ))}
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-2">Cor do piso</div>
              <div className="grid grid-cols-4 gap-2">
                {FLOOR_COLS.map((col) => (
                  <button
                    key={col}
                    onClick={() => onChangeFloorColor(col)}
                    style={{ backgroundColor: col }}
                    className={`aspect-square rounded-lg border-2 transition-transform hover:scale-105 ${
                      project.floor.color === col ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-white/20'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {cat === 'cenarios' && (
          <div className="space-y-1.5">
            {BGS.filter(([nm]) => match(nm)).map(([nm, id, em]) => (
              <button
                key={id}
                onClick={() => onChangeBg(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  project.bg === id
                    ? 'bg-amber-500/10 border-amber-400/40 text-white'
                    : 'bg-[#181c28] border-white/[0.06] hover:border-white/20 text-slate-300'
                }`}
              >
                <span>{em}</span>
                <span>{nm}</span>
              </button>
            ))}
          </div>
        )}

        {cat !== 'temas' && cat !== 'paredes' && cat !== 'pisos' && cat !== 'cenarios' && (
          <div className="grid grid-cols-2 gap-2">
            {spriteItems.map((item, idx) => (
              <button
                key={`${item.type}-${item.variant || 'def'}-${idx}`}
                onClick={() => onAddItem(item.type, item.variant)}
                className="group bg-[#181c28] border border-white/[0.06] hover:border-amber-400/50 rounded-xl p-2 text-center transition-all hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <SpriteThumb
                  type={item.type}
                  variant={item.variant}
                  color={theme.bedCol}
                  pattern={theme.bedPat}
                  project={project}
                />
                <span className="block text-[11px] font-medium text-slate-200 group-hover:text-white leading-tight mt-1 truncate">
                  {item.name}
                </span>
              </button>
            ))}
            {spriteItems.length === 0 && (
              <div className="col-span-2 text-center py-8 text-xs text-slate-400">
                Nenhum item encontrado para &ldquo;{search}&rdquo;.
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
