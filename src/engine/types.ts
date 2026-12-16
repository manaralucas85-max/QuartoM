export type ProjectFormat = 'vertical' | 'horizontal';
export type GenderMode = 'boy' | 'girl' | 'mixed';
export type RandomMode = 'boy' | 'girl' | 'mixed' | 'luxury' | 'tiny';
export type AnimStyle = 'deslizar' | 'saltar' | 'pop' | 'girar';
export type AnimEase = 'elastica' | 'suave';
export type ItemGroup = 'floor' | 'wall' | 'rug' | 'ceil';
export type ItemCategory =
  | 'camas'
  | 'moveis'
  | 'tapetes'
  | 'brinquedos'
  | 'quadros'
  | 'cortinas'
  | 'iluminacao'
  | 'acessorios';

export type LayoutPresetId = 'auto' | 'classico' | 'estudo' | 'aconchego' | 'suite';

export interface RoomItem {
  id: number;
  type: string;
  variant: string;
  x: number;
  y: number;
  scale: number;
  rot: number;
  z: number;
  color: string;
  color2: string | null;
  pattern: string | null;
  stage: string;
  at?: number;
  durOv?: number;
  surfaceId?: number;
}

export interface RoomProject {
  version: number;
  seed: number;
  theme: string;
  gender: GenderMode;
  layout?: LayoutPresetId;
  name: string;
  format: ProjectFormat;
  duration: number;
  fps: number;
  bg: string;
  ceiling: boolean;
  guides: boolean;
  vign: boolean;
  accent: string;
  wallA: { color: string; pattern: string };
  wallB: { color: string };
  floor: { type: string; color: string };
  weights: Record<string, number>;
  anim: {
    style: AnimStyle;
    ease: AnimEase;
    enterDur: number;
    particles: number;
    glow: number;
  };
  items: RoomItem[];
}

export interface ThemeDef {
  id: string;
  g: 'boy' | 'girl';
  name: string;
  emoji: string;
  wa: string;
  wb: string;
  pat: string;
  floor: [string, string];
  bed: string;
  bedPat: string;
  bedCol: string;
  rug: string;
  rugCol: string;
  curt: string;
  light: string;
  bg: string;
  toys: string[];
  frame: string;
  acc: string;
}

export interface ItemMeta {
  w: number;
  h: number;
  group: ItemGroup;
  stage: string;
  snd: 'pop' | 'wood' | 'drawer' | 'fabric' | 'magic' | 'chime' | 'squeak';
  cat: ItemCategory;
  em: string;
  name: string;
  anchor?: 'top';
}

export interface StageDef {
  key: string;
  label: string;
  icon: string;
  w: number;
  col: string;
}

export interface ComputedStage extends StageDef {
  start: number;
  end: number;
  dur: number;
  idx: number;
}

export interface SavedProjectMeta {
  id: number;
  name: string;
  date: string;
  n: number;
  data: string;
}
