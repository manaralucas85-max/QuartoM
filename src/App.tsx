import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  AlertTriangle,
  Film,
  FolderOpen,
  Grid,
  LayoutGrid,
  Monitor,
  PanelLeft,
  PanelRight,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Save,
  Shuffle,
  Smartphone,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { InspectorPanel, type InspTab } from './components/InspectorPanel';
import { LibraryPanel } from './components/LibraryPanel';
import { ExportModal, ProjectsModal } from './components/Modals';
import { TimelineBar } from './components/TimelineBar';
import { AudioManager } from './engine/audio';
import { META, THEMES, VARIANTS } from './engine/catalog';
import { ExportManager } from './engine/exporter';
import { organizeExistingRoom, RandomRoomGenerator } from './engine/layoutPlanner';
import { clamp, fmtT, mix } from './engine/math';
import { ProjectManager } from './engine/projects';
import { AnimationTimeline, RoomScene } from './engine/scene';
import type { LayoutPresetId, RandomMode, RoomItem, RoomProject, SavedProjectMeta } from './engine/types';

interface ToastMsg {
  id: number;
  msg: string;
  kind: 'ok' | 'warn' | 'err';
  undoFn?: () => void;
}

export default function App() {
  const genRef = useRef(new RandomRoomGenerator());
  const sceneRef = useRef(new RoomScene());
  const audioRef = useRef(new AudioManager());
  const pmRef = useRef(new ProjectManager());
  const exporterRef = useRef(new ExportManager(audioRef.current));

  const [project, setProject] = useState<RoomProject>(() => {
    const p = genRef.current.build('mixed', 20261217, null, 'espacomagico', 'classico');
    p.name = 'SONHOS';
    return p;
  });

  const projectRef = useRef(project);
  projectRef.current = project;

  const tlRef = useRef<AnimationTimeline>(new AnimationTimeline(project));
  const [tlTick, setTlTick] = useState(0);

  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const [loop, setLoop] = useState(false);
  const loopRef = useRef(loop);
  loopRef.current = loop;

  const [soundOn, setSoundOn] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedRef = useRef<number | null>(selectedId);
  selectedRef.current = selectedId;

  const [currentTime, setCurrentTime] = useState(project.duration);
  const tRef = useRef(project.duration);
  const dirtyRef = useRef(true);

  const [libOpen, setLibOpen] = useState(false);
  const [inspOpen, setInspOpen] = useState(false);
  const [inspTab, setInspTab] = useState<InspTab>('obj');
  const [exportOpen, setExportOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [saves, setSaves] = useState<SavedProjectMeta[]>([]);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const undoStackRef = useRef<string[]>([]);
  const uidRef = useRef(1000);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const fileJsonRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{
    mode: 'move' | 'scale' | 'rot';
    id: number;
    dx?: number;
    dy?: number;
    start?: { x: number; y: number };
    base?: number;
    moved?: boolean;
  } | null>(null);

  const toast = useCallback((msg: string, kind: 'ok' | 'warn' | 'err' = 'ok', undoFn?: () => void) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, msg, kind, undoFn }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, undoFn ? 6000 : 3600);
  }, []);

  const stageW = project.format === 'vertical' ? 1080 : 1920;
  const stageH = project.format === 'vertical' ? 1920 : 1080;

  const fitCanvas = useCallback(() => {
    const box = canvasBoxRef.current;
    const cv = canvasRef.current;
    if (!box || !cv) return;
    const aw = Math.max(80, box.clientWidth - 24);
    const ah = Math.max(80, box.clientHeight - 24);
    const p = projectRef.current;
    const w0 = p.format === 'vertical' ? 1080 : 1920;
    const h0 = p.format === 'vertical' ? 1920 : 1080;
    const ar = w0 / h0;
    let w = aw;
    let h = w / ar;
    if (h > ah) {
      h = ah;
      w = h * ar;
    }
    cv.style.width = `${Math.floor(w)}px`;
    cv.style.height = `${Math.floor(h)}px`;
    dirtyRef.current = true;
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (cv) {
      cv.width = stageW;
      cv.height = stageH;
    }
    fitCanvas();
  }, [stageW, stageH, fitCanvas]);

  useEffect(() => {
    const box = canvasBoxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => fitCanvas());
    ro.observe(box);
    window.addEventListener('resize', fitCanvas);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fitCanvas);
    };
  }, [fitCanvas]);

  const pushUndo = useCallback(() => {
    undoStackRef.current.push(JSON.stringify(projectRef.current));
    if (undoStackRef.current.length > 15) undoStackRef.current.shift();
  }, []);

  const commitProject = useCallback(
    (next: RoomProject, opts?: { rebuildTl?: boolean; clearBase?: boolean; seekTime?: number }) => {
      projectRef.current = next;
      setProject(next);
      if (opts?.clearBase) {
        sceneRef.current.baseKey = '';
        sceneRef.current.bgKey = '';
      }
      if (opts?.rebuildTl) {
        tlRef.current = new AnimationTimeline(next);
        setTlTick((v) => v + 1);
      } else {
        tlRef.current.p = next;
      }
      if (opts?.seekTime !== undefined) {
        tRef.current = clamp(opts.seekTime, 0, next.duration);
        setCurrentTime(tRef.current);
      }
      dirtyRef.current = true;
    },
    []
  );

  const undo = useCallback(() => {
    const s = undoStackRef.current.pop();
    if (!s) {
      toast('Nada para desfazer.', 'warn');
      return;
    }
    const p = JSON.parse(s) as RoomProject;
    setSelectedId(null);
    commitProject(p, {
      rebuildTl: true,
      clearBase: true,
      seekTime: Math.min(tRef.current, p.duration),
    });
    toast('Ação desfeita.');
  }, [commitProject, toast]);

  const setPlayingState = useCallback((v: boolean) => {
    playingRef.current = v;
    setPlaying(v);
    const p = projectRef.current;
    if (v) {
      if (tRef.current >= p.duration - 0.01) {
        tRef.current = 0;
        setCurrentTime(0);
      }
      setSelectedId(null);
      if (audioRef.current.on) {
        audioRef.current.ensure();
        audioRef.current.startMusic(tRef.current, p.seed);
      }
    } else {
      audioRef.current.stopMusic();
    }
    dirtyRef.current = true;
  }, []);

  // Main render loop
  useEffect(() => {
    let raf = 0;
    let lastFrame = 0;
    let uiSyncAcc = 0;

    const audioEvents = (prev: number, cur: number) => {
      const audio = audioRef.current;
      if (!audio.on || !audio.ctx) return;
      const p = projectRef.current;
      const tl = tlRef.current;
      let n = 0;
      for (const it of p.items) {
        const s = tl.sched.get(it.id);
        if (s && s.settle > prev && s.settle <= cur && n < 4) {
          audio.fx(META[it.type].snd);
          n++;
        }
      }
      const ls = tl.stage('lightson');
      if (prev < ls.start + ls.dur * 0.3 && cur >= ls.start + ls.dur * 0.3) audio.fx('magic');
      const fin = tl.stage('finale');
      if (prev < fin.start && cur >= fin.start) audio.fx('chime');
    };

    const step = (ts: number) => {
      raf = requestAnimationFrame(step);
      const dt = lastFrame ? Math.min(0.1, (ts - lastFrame) / 1000) : 0;
      lastFrame = ts;
      const p = projectRef.current;

      if (playingRef.current) {
        const prev = tRef.current;
        tRef.current += dt;
        audioEvents(prev, tRef.current);
        if (tRef.current >= p.duration) {
          if (loopRef.current) {
            tRef.current = 0;
            audioRef.current.startMusic(0, p.seed);
          } else {
            tRef.current = p.duration;
            setPlayingState(false);
          }
        }
        dirtyRef.current = true;
        uiSyncAcc += dt;
        if (uiSyncAcc >= 0.05 || !playingRef.current) {
          uiSyncAcc = 0;
          setCurrentTime(tRef.current);
        }
      }

      if (dirtyRef.current) {
        dirtyRef.current = false;
        const cv = canvasRef.current;
        const cx = cv?.getContext('2d');
        if (cv && cx) {
          sceneRef.current.render(cx, p, tRef.current, {
            W: cv.width,
            H: cv.height,
            tl: tlRef.current,
            edit: !playingRef.current,
            sel: selectedRef.current,
            guides: p.guides,
            vign: p.vign,
          });
        }
      }
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      audioRef.current.stopMusic();
    };
  }, [setPlayingState]);

  const replaceAndPlay = useCallback(
    (next: RoomProject) => {
      setSelectedId(null);
      commitProject(next, { rebuildTl: true, clearBase: true, seekTime: 0 });
      setPlayingState(true);
    },
    [commitProject, setPlayingState]
  );

  const handleGenerate = useCallback(
    (mode: RandomMode, themeId?: string) => {
      pushUndo();
      const next = genRef.current.generate(mode, projectRef.current, themeId);
      replaceAndPlay(next);
      toast('Novo quarto organizado gerado! Assistindo à montagem.');
    },
    [pushUndo, replaceAndPlay, toast]
  );

  const handleOrganizeRoom = useCallback(() => {
    pushUndo();
    const organized = organizeExistingRoom(projectRef.current);
    commitProject(organized, { rebuildTl: true });
    audioRef.current.ensure();
    audioRef.current.fx('magic');
    toast('Quarto organizado sem sobreposições.');
  }, [pushUndo, commitProject, toast]);

  const handleApplyLayout = useCallback(
    (layout: LayoutPresetId) => {
      pushUndo();
      const p = projectRef.current;
      const next = genRef.current.build(
        p.gender === 'boy' ? 'boy' : p.gender === 'girl' ? 'girl' : 'mixed',
        p.seed,
        p,
        p.theme,
        layout
      );
      commitProject(next, { rebuildTl: true, clearBase: true, seekTime: next.duration });
      setPlayingState(false);
      audioRef.current.ensure();
      audioRef.current.fx('pop');
      toast('Planta organizada aplicada.');
    },
    [pushUndo, commitProject, setPlayingState, toast]
  );

  const collidesAt = (type: string, x: number, y: number, sc: number, skipId?: number) => {
    const m = META[type];
    if (m.group !== 'floor') return false;
    const x0 = x - (m.w * sc) / 2;
    const x1 = x + (m.w * sc) / 2;
    for (const it of projectRef.current.items) {
      if (it.id === skipId || it.surfaceId) continue;
      const im = META[it.type];
      if (im.group !== 'floor') continue;
      if (Math.abs(it.y - y) > 48) continue;
      const ix0 = it.x - (im.w * it.scale) / 2;
      const ix1 = it.x + (im.w * it.scale) / 2;
      if (x0 < ix1 - 12 && x1 > ix0 + 12) return true;
    }
    return false;
  };

  const findSpot = (type: string) => {
    const m = META[type];
    if (m.group === 'wall') {
      const anchors: Record<string, [number, number][]> = {
        frame: [[312, 348], [442, 348], [558, 348], [312, 468]],
        photo: [[442, 348], [558, 348], [960, 470]],
        clock: [[558, 336], [960, 248], [312, 230]],
        shelf: [[435, 466], [315, 466]],
        niche: [[558, 352], [315, 352]],
        curtain: [[787, 434]],
        letters: [[428, 212], [435, 550]],
        stickers: [[960, 520], [275, 530]],
        butterflies: [[550, 175], [340, 185]],
        glowstars: [[428, 172], [550, 240]],
        ledstrip: [[610, 102]],
      };
      const list = anchors[type] || [[435, 320]];
      for (const [ax, ay] of list) {
        const clash = projectRef.current.items.some(
          (it) => META[it.type].group === 'wall' && Math.abs(it.x - ax) < 42 && Math.abs(it.y - ay) < 42
        );
        if (!clash) return { x: ax, y: ay, scale: type === 'curtain' ? 0.92 : 0.82 };
      }
      return { x: list[0][0] + 45, y: list[0][1] + 35, scale: 0.8 };
    }
    if (m.group === 'ceil') {
      const anchors: Record<string, [number, number][]> = {
        chandelier: [[580, 90]],
        ceilinglamp: [[580, 90], [390, 90]],
        ceilingstars: [[410, 62], [650, 62]],
      };
      const list = anchors[type] || [[540, 82]];
      for (const [ax, ay] of list) {
        const clash = projectRef.current.items.some((it) => it.type === type && Math.abs(it.x - ax) < 60);
        if (!clash) return { x: ax, y: ay, scale: 0.88 };
      }
      return { x: list[0][0] + 130, y: list[0][1], scale: 0.88 };
    }
    if (type === 'bed') return { x: 618, y: 798, scale: 0.84 };
    if (type === 'rug' || type === 'track') return { x: 618, y: 862, scale: 0.94 };

    const rows = m.group === 'rug' ? [862, 845] : m.cat === 'brinquedos' ? [860, 868] : [794, 860, 788];
    for (const y of rows) {
      const sc = m.cat === 'brinquedos' ? 0.78 : 0.84;
      for (let x = 260; x <= 970; x += 36) {
        if (!collidesAt(type, x, y, sc)) return { x, y, scale: sc };
      }
    }
    return { x: 560, y: 864, scale: 0.78 };
  };

  const handleAddItem = (type: string, variant?: string | null) => {
    pushUndo();
    const p = projectRef.current;
    const th = THEMES.find((t) => t.id === p.theme) || THEMES[0];
    const spot = findSpot(type);
    const m = META[type];
    const cols: Record<string, string> = {
      bed: th.bedCol,
      wardrobe: mix(th.wb, '#ffffff', 0.25),
      rug: th.rugCol,
      curtain: mix(th.wb, '#ffffff', 0.15),
    };
    const it: RoomItem = {
      id: ++uidRef.current + (Date.now() % 100000),
      type,
      variant: variant || (VARIANTS[type] ? VARIANTS[type][0][0] : 'padrao'),
      x: spot.x,
      y: spot.y,
      scale: spot.scale,
      rot: 0,
      z: 0,
      color: cols[type] || th.acc,
      color2: th.acc,
      pattern: type === 'bed' ? th.bedPat : type === 'stickers' ? th.pat : null,
      stage: m.stage,
    };
    const next: RoomProject = { ...p, items: [...p.items, it] };
    setSelectedId(it.id);
    setPlayingState(false);
    commitProject(next, { rebuildTl: true, seekTime: next.duration });
    audioRef.current.ensure();
    audioRef.current.fx(m.snd);
    toast(`${m.em} ${m.name} adicionado.`);
    setInspTab('obj');
    if (window.innerWidth < 1024) setInspOpen(true);
  };

  const handleRemoveItem = useCallback(
    (id: number) => {
      const p = projectRef.current;
      const it = p.items.find((x) => x.id === id);
      if (!it) return;
      pushUndo();
      const next: RoomProject = { ...p, items: p.items.filter((x) => x.id !== id) };
      if (selectedRef.current === id) setSelectedId(null);
      commitProject(next, { rebuildTl: true });
      toast(`${META[it.type].name} removido.`, 'warn', undo);
    },
    [pushUndo, commitProject, toast, undo]
  );

  const handleDuplicateItem = useCallback(
    (id: number) => {
      const p = projectRef.current;
      const it = p.items.find((x) => x.id === id);
      if (!it) return;
      pushUndo();
      const cp: RoomItem = JSON.parse(JSON.stringify(it));
      cp.id = ++uidRef.current + (Date.now() % 100000);
      delete cp.surfaceId;
      const spot = findSpot(cp.type);
      cp.x = clamp(it.x + 64, 220, 990);
      cp.y = it.y;
      if (collidesAt(cp.type, cp.x, cp.y, cp.scale)) {
        cp.x = spot.x;
        cp.y = spot.y;
      }
      const next: RoomProject = { ...p, items: [...p.items, cp] };
      setSelectedId(cp.id);
      commitProject(next, { rebuildTl: true });
      audioRef.current.fx('pop');
      toast('Objeto duplicado.');
    },
    [pushUndo, commitProject, toast]
  );

  const handleUpdateItem = useCallback(
    (id: number, patch: Partial<RoomItem>, rebuildTimeline = false) => {
      const p = projectRef.current;
      const next: RoomProject = {
        ...p,
        items: p.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
      };
      commitProject(next, { rebuildTl: rebuildTimeline });
    },
    [commitProject]
  );

  const handleReorderLayer = useCallback(
    (srcId: number, targetId: number) => {
      const p = projectRef.current;
      const arr = p.items.slice();
      const si = arr.findIndex((x) => x.id === srcId);
      const ti = arr.findIndex((x) => x.id === targetId);
      if (si < 0 || ti < 0) return;
      pushUndo();
      const [mov] = arr.splice(si, 1);
      arr.splice(ti, 0, mov);
      commitProject({ ...p, items: arr }, { rebuildTl: true });
    },
    [pushUndo, commitProject]
  );

  const handleUpdateProject = useCallback(
    (patch: Partial<RoomProject>, options?: { rebuildTl?: boolean; clearBase?: boolean }) => {
      const p = projectRef.current;
      const next: RoomProject = { ...p, ...patch };
      if (patch.name !== undefined) sceneRef.current.sprites.clear();
      commitProject(next, options);
    },
    [commitProject]
  );

  // Canvas pointer interaction
  const toStage = (clientX: number, clientY: number) => {
    const cv = canvasRef.current;
    if (!cv) return { x: 0, y: 0 };
    const r = cv.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * cv.width;
    const py = ((clientY - r.top) / r.height) * cv.height;
    const o = projectRef.current.format === 'vertical' ? { x: 0, y: 420 } : { x: 420, y: 0 };
    return { x: px - o.x, y: py - o.y };
  };

  const pickAt = (pt: { x: number; y: number }): RoomItem | null => {
    const ordered = sceneRef.current.order(projectRef.current);
    for (let i = ordered.length - 1; i >= 0; i--) {
      const it = ordered[i];
      const m = META[it.type];
      const w = (m.w * it.scale) / 2 + 10;
      const h = m.h * it.scale;
      const top = m.anchor === 'top' ? it.y - 10 : it.y - h - 10;
      const bot = m.anchor === 'top' ? it.y + h + 10 : it.y + 10;
      if (pt.x >= it.x - w && pt.x <= it.x + w && pt.y >= top && pt.y <= bot) return it;
    }
    return null;
  };

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (playingRef.current) return;
    audioRef.current.ensure();
    const cv = canvasRef.current;
    if (!cv) return;
    const pt = toStage(e.clientX, e.clientY);
    const sel = projectRef.current.items.find((x) => x.id === selectedRef.current);
    if (sel) {
      const m = META[sel.type];
      const w = (m.w * sel.scale) / 2;
      const h = m.h * sel.scale;
      const shY = m.anchor === 'top' ? sel.y + h : sel.y;
      const top = m.anchor === 'top' ? sel.y : sel.y - h;
      if (Math.hypot(pt.x - (sel.x + w + 8), pt.y - shY) < 28) {
        dragRef.current = { mode: 'scale', id: sel.id, start: pt, base: sel.scale };
        pushUndo();
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }
      if (Math.hypot(pt.x - sel.x, pt.y - (top - 30)) < 28) {
        dragRef.current = { mode: 'rot', id: sel.id, start: pt, base: sel.rot || 0 };
        pushUndo();
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }
    }

    const hit = pickAt(pt);
    if (hit) {
      setSelectedId(hit.id);
      setInspTab('obj');
      pushUndo();
      dragRef.current = { mode: 'move', id: hit.id, dx: hit.x - pt.x, dy: hit.y - pt.y, moved: false };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dirtyRef.current = true;
    } else {
      setSelectedId(null);
      dirtyRef.current = true;
    }
  };

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const dr = dragRef.current;
    if (!dr) return;
    const pt = toStage(e.clientX, e.clientY);
    const p = projectRef.current;
    const it = p.items.find((x) => x.id === dr.id);
    if (!it) return;
    const m = META[it.type];

    let patch: Partial<RoomItem> = {};
    if (dr.mode === 'move') {
      dr.moved = true;
      let nx = pt.x + (dr.dx || 0);
      let ny = pt.y + (dr.dy || 0);
      if (m.group === 'floor' || m.group === 'rug') {
        nx = clamp(nx, 195, 1020);
        ny = clamp(ny, 620, 876);
      } else if (m.group === 'wall') {
        nx = clamp(nx, 230, 995);
        ny = clamp(ny, 130, 740);
      } else {
        nx = clamp(nx, 260, 980);
        ny = clamp(ny, 40, 140);
      }
      patch = { x: Math.round(nx), y: Math.round(ny) };
      if (it.surfaceId) patch.surfaceId = undefined;
    } else if (dr.mode === 'scale' && dr.start && dr.base !== undefined) {
      patch = { scale: Number(clamp(dr.base + (pt.x - dr.start.x) / 220, 0.45, 1.7).toFixed(2)) };
    } else if (dr.mode === 'rot' && dr.start && dr.base !== undefined) {
      patch = { rot: Math.round(clamp(dr.base + (pt.x - dr.start.x) / 4, -30, 30)) };
    }

    handleUpdateItem(dr.id, patch);
  };

  const onCanvasPointerUp = () => {
    const dr = dragRef.current;
    if (!dr) return;
    if (dr.mode === 'move' && !dr.moved) undoStackRef.current.pop();
    const it = projectRef.current.items.find((x) => x.id === dr.id);
    if (it && (dr.mode !== 'move' || dr.moved)) {
      audioRef.current.fx(META[it.type].snd, undefined, undefined, 0.5);
    }
    dragRef.current = null;
    dirtyRef.current = true;
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = ((e.target as HTMLElement)?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (e.code === 'Space') {
        e.preventDefault();
        audioRef.current.ensure();
        setPlayingState(!playingRef.current);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedRef.current) {
        e.preventDefault();
        handleRemoveItem(selectedRef.current);
      } else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        undo();
      } else if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (selectedRef.current) handleDuplicateItem(selectedRef.current);
      } else if (
        selectedRef.current &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
      ) {
        e.preventDefault();
        const it = projectRef.current.items.find((x) => x.id === selectedRef.current);
        if (!it) return;
        const d = e.shiftKey ? 12 : 4;
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
        const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
        handleUpdateItem(it.id, { x: it.x + dx, y: it.y + dy });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleDuplicateItem, handleRemoveItem, handleUpdateItem, setPlayingState, undo]);

  const orderedItems = useMemo(() => sceneRef.current.order(project), [project]);
  const stages = useMemo(() => {
    void tlTick;
    return tlRef.current.stages;
  }, [project, tlTick]);
  const currentStageKey = tlRef.current.stageAt(currentTime).key;

  return (
    <div className="h-screen h-[100dvh] bg-[#0c0e14] text-slate-100 grid grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
      {/* TOP BAR (3-Zone Clean Studio Header) */}
      <header className="h-14 px-4 border-b border-white/[0.08] bg-[#131620] flex items-center justify-between gap-4 z-40">
        {/* Zone 1: Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setLibOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg bg-[#1c2130] border border-white/10 text-slate-200"
            aria-label="Abrir biblioteca"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <BedDouble className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
            Dream Bedroom
          </span>
        </div>

        {/* Zone 2: Format & Sound */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-[#0c0e14] border border-white/[0.08]">
            <button
              onClick={() => handleUpdateProject({ format: 'vertical' })}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                project.format === 'vertical'
                  ? 'bg-[#22273a] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Vertical 1080×1920 · Shorts"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>9:16</span>
            </button>
            <button
              onClick={() => handleUpdateProject({ format: 'horizontal' })}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                project.format === 'horizontal'
                  ? 'bg-[#22273a] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Horizontal 1920×1080"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>16:9</span>
            </button>
          </div>

          <button
            onClick={() => {
              audioRef.current.ensure();
              const next = !soundOn;
              audioRef.current.setOn(next);
              setSoundOn(next);
              if (next && playingRef.current) audioRef.current.startMusic(tRef.current, project.seed);
              toast(next ? 'Som ativado.' : 'Som desativado.');
            }}
            className="p-2 rounded-lg bg-[#181c28] border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/20"
            title={soundOn ? 'Desativar som' : 'Ativar som'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
        </div>

        {/* Zone 3: Project Actions & Primary Export CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              if (pmRef.current.save(project)) toast('Projeto salvo no navegador.');
              else toast('Não foi possível salvar (espaço insuficiente).', 'err');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181c28] border border-white/[0.08] hover:border-white/20 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salvar</span>
          </button>
          <button
            onClick={() => {
              setSaves(pmRef.current.list());
              setProjectsOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181c28] border border-white/[0.08] hover:border-white/20 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Projetos</span>
          </button>
          <button
            onClick={() => {
              if (exporterRef.current.busy) return;
              setPlayingState(false);
              setExportOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Film className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exportar MP4</span>
          </button>
          <button
            onClick={() => setInspOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg bg-[#1c2130] border border-white/10 text-slate-200"
            aria-label="Abrir painel de criação"
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)_316px] min-h-0">
        {/* LEFT LIBRARY */}
        <LibraryPanel
          open={libOpen}
          onClose={() => setLibOpen(false)}
          project={project}
          onApplyTheme={(themeId, g) => {
            pushUndo();
            const next = genRef.current.generate(g, projectRef.current, themeId);
            replaceAndPlay(next);
            const th = THEMES.find((t) => t.id === themeId);
            toast(`Tema ${th?.name || ''} montado com layout organizado.`);
          }}
          onAddItem={handleAddItem}
          onChangeWallColor={(target, color) => {
            const patch =
              target === 'A'
                ? { wallA: { ...project.wallA, color } }
                : { wallB: { color } };
            handleUpdateProject(patch, { clearBase: true });
            audioRef.current.fx('pop');
          }}
          onChangeWallPattern={(pattern) => {
            handleUpdateProject({ wallA: { ...project.wallA, pattern } }, { clearBase: true });
            audioRef.current.fx('fabric');
          }}
          onChangeFloorType={(type) => {
            handleUpdateProject({ floor: { ...project.floor, type } }, { clearBase: true });
            audioRef.current.fx('wood');
          }}
          onChangeFloorColor={(color) => {
            handleUpdateProject({ floor: { ...project.floor, color } }, { clearBase: true });
            audioRef.current.fx('pop');
          }}
          onChangeBg={(bg) => {
            handleUpdateProject({ bg }, { clearBase: true });
            toast('Cenário atualizado.');
          }}
        />

        {/* CENTER STAGE */}
        <main className="flex flex-col min-w-0 min-h-0 px-3 py-2.5 gap-2.5 bg-[#0c0e14]">
          {/* Generator & Organize Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => handleGenerate('mixed')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Gerar Quarto</span>
              </button>

              <div className="flex items-center p-0.5 rounded-lg bg-[#131620] border border-white/[0.08]">
                {(
                  [
                    ['boy', 'Menino'],
                    ['girl', 'Menina'],
                    ['mixed', 'Misto'],
                    ['luxury', 'Luxo'],
                    ['tiny', 'Compacto'],
                  ] as [RandomMode, string][]
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    onClick={() => handleGenerate(m)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleOrganizeRoom}
                title="Reorganiza todos os móveis e brinquedos sem sobreposições"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181c28] border border-emerald-500/30 hover:border-emerald-400/60 text-emerald-300 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Organizar Quarto</span>
              </button>
              <button
                onClick={() => handleUpdateProject({ guides: !project.guides })}
                title="Mostrar guias de organização"
                className={`p-1.5 rounded-lg border text-xs transition-colors ${
                  project.guides
                    ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-300'
                    : 'bg-[#181c28] border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={undo}
                title="Desfazer (Ctrl+Z)"
                className="p-1.5 rounded-lg bg-[#181c28] border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/20"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stage Canvas Viewport */}
          <div
            ref={canvasBoxRef}
            className="flex-1 min-h-[140px] relative rounded-2xl bg-[#090b10] border border-white/[0.08] overflow-hidden flex items-center justify-center"
          >
            <canvas
              ref={canvasRef}
              width={stageW}
              height={stageH}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerUp}
              onPointerCancel={onCanvasPointerUp}
              className={`rounded-xl shadow-[0_18px_50px_rgba(0,0,0,0.65)] touch-none block ${
                playing ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
              }`}
            />

            {/* Unboxed Metadata Readout */}
            <div className="absolute top-3 right-3 text-[11px] font-mono-tabular text-slate-300/80 bg-[#0c0e14]/75 backdrop-blur-sm px-2.5 py-1 rounded-md border border-white/[0.08] pointer-events-none">
              {stageW} × {stageH} · {project.format === 'vertical' ? '9:16' : '16:9'}
            </div>

            {!playing && (
              <div className="hidden sm:block absolute bottom-3 left-3 text-[11px] text-slate-300/85 bg-[#0c0e14]/80 backdrop-blur-sm px-3 py-1 rounded-md border border-white/[0.08] pointer-events-none">
                Arraste objetos para ajustar · clique para editar · pressione Play para assistir à montagem
              </div>
            )}
          </div>

          {/* Transport Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 py-0.5">
            <button
              onClick={() => {
                audioRef.current.ensure();
                tRef.current = 0;
                setCurrentTime(0);
                setPlayingState(true);
              }}
              className="p-2 rounded-full bg-[#181c28] border border-white/[0.1] hover:border-white/25 text-slate-200"
              title="Reiniciar do zero"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                audioRef.current.ensure();
                setPlayingState(!playing);
              }}
              className="w-11 h-11 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 transition-transform active:scale-95"
              title="Play / Pausar (Espaço)"
            >
              {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <div className="px-3 py-1.5 rounded-lg bg-[#131620] border border-white/[0.08] font-mono-tabular text-xs text-amber-400 min-w-[116px] text-center">
              {fmtT(currentTime)} / {fmtT(project.duration)}
            </div>

            <button
              onClick={() => {
                const next = !loop;
                setLoop(next);
                toast(next ? 'Repetição ativada.' : 'Repetição desativada.');
              }}
              className={`p-2 rounded-lg border text-xs transition-colors ${
                loop
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-[#181c28] border-white/[0.08] text-slate-400 hover:text-white'
              }`}
              title="Repetir"
            >
              <Repeat className="w-4 h-4" />
            </button>

            <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>Duração</span>
              <select
                value={project.duration}
                onChange={(e) => {
                  const dur = parseInt(e.target.value, 10);
                  const next = { ...project, duration: dur };
                  commitProject(next, {
                    rebuildTl: true,
                    seekTime: Math.min(tRef.current, dur),
                  });
                }}
                className="px-2 py-1.5 rounded-lg bg-[#131620] border border-white/[0.08] text-xs font-mono-tabular text-slate-200"
              >
                <option value={30}>30 s</option>
                <option value={60}>60 s</option>
                <option value={90}>90 s</option>
                <option value={120}>2 min</option>
                <option value={180}>3 min</option>
                <option value={300}>5 min</option>
                <option value={600}>10 min</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>FPS</span>
              <select
                value={project.fps}
                onChange={(e) => handleUpdateProject({ fps: parseInt(e.target.value, 10) })}
                className="px-2 py-1.5 rounded-lg bg-[#131620] border border-white/[0.08] text-xs font-mono-tabular text-slate-200"
              >
                <option value={30}>30</option>
                <option value={60}>60</option>
              </select>
            </label>

            <button
              onClick={() => {
                pushUndo();
                setSelectedId(null);
                setPlayingState(false);
                const next: RoomProject = {
                  ...project,
                  items: [],
                  wallA: { color: '#faf7f2', pattern: 'nenhum' },
                  wallB: { color: '#efe9f7' },
                  floor: { type: 'madeira', color: '#c89b6d' },
                };
                commitProject(next, { rebuildTl: true, clearBase: true, seekTime: next.duration });
                toast('Quarto limpo. Pronto para criar do zero.', 'warn', undo);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181c28] border border-white/[0.08] hover:border-rose-500/40 text-xs font-medium text-slate-300 hover:text-rose-300 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Limpar</span>
            </button>
          </div>
        </main>

        {/* RIGHT INSPECTOR */}
        <InspectorPanel
          open={inspOpen}
          onClose={() => setInspOpen(false)}
          tab={inspTab}
          onTabChange={setInspTab}
          project={project}
          orderedItems={orderedItems}
          tl={tlRef.current}
          selectedId={selectedId}
          onSelectItem={(id) => {
            setSelectedId(id);
            tRef.current = project.duration;
            setCurrentTime(project.duration);
            dirtyRef.current = true;
          }}
          onUpdateItem={handleUpdateItem}
          onRemoveItem={handleRemoveItem}
          onDuplicateItem={handleDuplicateItem}
          onReorderLayer={handleReorderLayer}
          onUpdateProject={handleUpdateProject}
          onApplyLayout={handleApplyLayout}
          onOrganizeRoom={handleOrganizeRoom}
          onResetAnim={() => {
            const next: RoomProject = {
              ...project,
              anim: { style: 'deslizar', ease: 'elastica', enterDur: 1.1, particles: 0.7, glow: 1 },
              weights: {},
            };
            commitProject(next, { rebuildTl: true });
            toast('Animação padrão restaurada.');
          }}
        />
      </div>

      {/* BOTTOM TIMELINE */}
      <TimelineBar
        project={project}
        stages={stages}
        currentTime={currentTime}
        currentStageKey={currentStageKey}
        onSeek={(time) => {
          tRef.current = clamp(time, 0, project.duration);
          setCurrentTime(tRef.current);
          if (playingRef.current) audioRef.current.startMusic(tRef.current, project.seed);
          dirtyRef.current = true;
        }}
        onUpdateWeight={(key, weight) => {
          const next: RoomProject = {
            ...project,
            weights: { ...project.weights, [key]: weight },
          };
          commitProject(next, { rebuildTl: true });
        }}
      />

      {/* MODALS */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        project={project}
        exporter={exporterRef.current}
        onSuccess={() => audioRef.current.fx('chime')}
        onToast={toast}
      />

      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        saves={saves}
        onSaveNow={() => {
          if (pmRef.current.save(project)) {
            setSaves(pmRef.current.list());
            toast('Projeto salvo!');
          }
        }}
        onLoadSave={(data) => {
          try {
            const parsed = JSON.parse(data);
            if (!pmRef.current.validate(parsed)) throw new Error('invalid');
            pushUndo();
            setPlayingState(false);
            setSelectedId(null);
            commitProject(parsed, { rebuildTl: true, clearBase: true, seekTime: parsed.duration });
            setProjectsOpen(false);
            toast('Projeto carregado.');
          } catch {
            toast('Arquivo de projeto inválido.', 'err');
          }
        }}
        onDeleteSave={(id) => {
          pmRef.current.remove(id);
          setSaves(pmRef.current.list());
        }}
        onExportJson={() => {
          pmRef.current.download(project);
          toast('JSON do projeto baixado.');
        }}
        onImportJsonClick={() => fileJsonRef.current?.click()}
      />

      <input
        ref={fileJsonRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const parsed = JSON.parse(await f.text());
            if (!pmRef.current.validate(parsed)) throw new Error('invalid');
            pushUndo();
            setPlayingState(false);
            setSelectedId(null);
            commitProject(parsed, { rebuildTl: true, clearBase: true, seekTime: parsed.duration });
            setProjectsOpen(false);
            toast('Projeto importado com sucesso.');
          } catch {
            toast('Arquivo de projeto inválido.', 'err');
          }
          e.target.value = '';
        }}
      />

      {/* TOASTS (No thick left borders, clean icon + text) */}
      <div className="fixed left-4 bottom-32 z-50 flex flex-col gap-2 max-w-xs pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#1b2030] border border-white/15 shadow-xl text-xs font-medium text-slate-100"
          >
            {t.kind === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {t.kind === 'warn' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
            {t.kind === 'err' && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            <span className="flex-1">{t.msg}</span>
            {t.undoFn && (
              <button
                onClick={() => {
                  t.undoFn?.();
                  setToasts((prev) => prev.filter((x) => x.id !== t.id));
                }}
                className="text-amber-400 hover:underline font-semibold shrink-0"
              >
                Desfazer
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
