import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  LayoutGrid,
  RotateCcw,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { BEDPATS, BGS, ITEM_COLORS, META, PATTERNS, STAGES, VARIANTS } from '../engine/catalog';
import { clamp } from '../engine/math';
import type { AnimationTimeline } from '../engine/scene';
import type { AnimEase, AnimStyle, LayoutPresetId, RoomItem, RoomProject } from '../engine/types';

export type InspTab = 'obj' | 'layers' | 'scene' | 'anim';

interface InspectorPanelProps {
  open: boolean;
  onClose: () => void;
  tab: InspTab;
  onTabChange: (tab: InspTab) => void;
  project: RoomProject;
  orderedItems: RoomItem[];
  tl: AnimationTimeline;
  selectedId: number | null;
  onSelectItem: (id: number) => void;
  onUpdateItem: (id: number, patch: Partial<RoomItem>, rebuildTimeline?: boolean) => void;
  onRemoveItem: (id: number) => void;
  onDuplicateItem: (id: number) => void;
  onReorderLayer: (srcId: number, targetId: number) => void;
  onUpdateProject: (patch: Partial<RoomProject>, options?: { rebuildTl?: boolean; clearBase?: boolean }) => void;
  onApplyLayout: (layout: LayoutPresetId) => void;
  onOrganizeRoom: () => void;
  onResetAnim: () => void;
}

const LAYOUT_OPTIONS: { id: LayoutPresetId; label: string; desc: string }[] = [
  { id: 'classico', label: 'Clássico', desc: 'Guarda-roupa + cama + escrivaninha' },
  { id: 'estudo', label: 'Estudo', desc: 'Estante + cama + mesa de estudos' },
  { id: 'aconchego', label: 'Aconchego', desc: 'Canto de leitura com poltrona' },
  { id: 'suite', label: 'Suíte', desc: 'Suíte completa com baú de brinquedos' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  open,
  onClose,
  tab,
  onTabChange,
  project,
  orderedItems,
  tl,
  selectedId,
  onSelectItem,
  onUpdateItem,
  onRemoveItem,
  onDuplicateItem,
  onReorderLayer,
  onUpdateProject,
  onApplyLayout,
  onOrganizeRoom,
  onResetAnim,
}) => {
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const selectedItem = project.items.find((x) => x.id === selectedId) || null;
  const selectedSched = selectedItem ? tl.sched.get(selectedItem.id) : undefined;

  return (
    <aside
      className={`bg-[#131620] border-l border-white/[0.08] flex flex-col min-h-0 z-30 lg:relative lg:translate-x-0 fixed inset-y-0 right-0 w-[316px] transition-transform duration-200 ${
        open ? 'translate-x-0 shadow-2xl' : 'translate-x-full'
      }`}
    >
      <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between border-b border-white/[0.06]">
        <h2 className="text-sm font-semibold tracking-tight text-slate-100">Painel de Criação</h2>
        <button
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
          aria-label="Fechar painel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="px-3 pt-2.5 pb-2 grid grid-cols-4 gap-1 border-b border-white/[0.06]">
        {(
          [
            ['obj', 'Objeto'],
            ['layers', 'Camadas'],
            ['scene', 'Cena'],
            ['anim', 'Animação'],
          ] as [InspTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              tab === id
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 min-h-0">
        {tab === 'obj' && (
          <>
            {!selectedItem ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-dashed border-white/15 bg-[#181c28] p-4 text-center space-y-2">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Clique em qualquer objeto no quarto para ajustar cor, tamanho, rotação, camada e momento de entrada.
                  </p>
                </div>
                <button
                  onClick={onOrganizeRoom}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Organizar quarto automaticamente</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Title */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#181c28] border border-white/[0.08]">
                  <span className="text-2xl">{META[selectedItem.type].em}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">
                      {META[selectedItem.type].name}
                    </div>
                    {selectedSched && (
                      <div className="text-[11px] font-mono-tabular text-slate-400">
                        Entra em {selectedSched.enter.toFixed(1)}s · {selectedSched.dur.toFixed(1)}s
                      </div>
                    )}
                  </div>
                </div>

                {/* Variant */}
                {VARIANTS[selectedItem.type] && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                      Modelo / variação
                    </label>
                    <select
                      value={selectedItem.variant}
                      onChange={(e) => onUpdateItem(selectedItem.id, { variant: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
                    >
                      {VARIANTS[selectedItem.type].map(([id, nm]) => (
                        <option key={id} value={id}>
                          {nm}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Primary Color */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    Cor principal
                  </label>
                  <div className="flex flex-wrap gap-1.5 items-center">
                    {ITEM_COLORS.map((col) => (
                      <button
                        key={col}
                        onClick={() => onUpdateItem(selectedItem.id, { color: col })}
                        style={{ backgroundColor: col }}
                        className={`w-6 h-6 rounded-lg border-2 transition-transform hover:scale-110 ${
                          selectedItem.color === col
                            ? 'border-amber-400 ring-2 ring-amber-400/30'
                            : 'border-white/20'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={selectedItem.color}
                      onChange={(e) => onUpdateItem(selectedItem.id, { color: e.target.value })}
                      className="w-7 h-7 rounded-lg bg-[#0c0e14] border border-white/20 cursor-pointer p-0.5"
                      title="Cor personalizada"
                    />
                  </div>
                </div>

                {/* Accent Color */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    Cor de detalhe
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {['#ffc93c', '#ff4fa3', '#38b6ff', '#3ddc97', '#ffffff'].map((col) => (
                      <button
                        key={col}
                        onClick={() => onUpdateItem(selectedItem.id, { color2: col })}
                        style={{ backgroundColor: col }}
                        className={`w-6 h-6 rounded-lg border-2 transition-transform hover:scale-110 ${
                          selectedItem.color2 === col
                            ? 'border-amber-400 ring-2 ring-amber-400/30'
                            : 'border-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Bed / Sticker Pattern */}
                {(selectedItem.type === 'bed' || selectedItem.type === 'stickers') && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                      {selectedItem.type === 'bed' ? 'Estampa da roupa de cama' : 'Motivo dos adesivos'}
                    </label>
                    <select
                      value={selectedItem.pattern || 'estrelas'}
                      onChange={(e) => onUpdateItem(selectedItem.id, { pattern: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
                    >
                      {(selectedItem.type === 'bed'
                        ? BEDPATS
                        : PATTERNS.map((p) => p[1]).filter((p) => p !== 'nenhum')
                      ).map((id) => (
                        <option key={id} value={id}>
                          {id[0].toUpperCase() + id.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Sliders */}
                <div className="space-y-3 pt-1 border-t border-white/[0.06]">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Tamanho</span>
                      <span className="font-mono-tabular text-amber-400">
                        {Math.round(selectedItem.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.45}
                      max={1.7}
                      step={0.01}
                      value={selectedItem.scale}
                      onChange={(e) => onUpdateItem(selectedItem.id, { scale: parseFloat(e.target.value) })}
                      className="studio-range"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Rotação</span>
                      <span className="font-mono-tabular text-amber-400">{selectedItem.rot || 0}°</span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={selectedItem.rot || 0}
                      onChange={(e) => onUpdateItem(selectedItem.id, { rot: parseInt(e.target.value, 10) })}
                      className="studio-range"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Camada (frente ↔ fundo)</span>
                      <span className="font-mono-tabular text-amber-400">
                        {(selectedItem.z || 0) > 0 ? `+${selectedItem.z}` : selectedItem.z || 0}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-3}
                      max={3}
                      step={1}
                      value={selectedItem.z || 0}
                      onChange={(e) => onUpdateItem(selectedItem.id, { z: parseInt(e.target.value, 10) })}
                      className="studio-range"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                      Etapa de entrada
                    </label>
                    <select
                      value={selectedItem.stage}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { stage: e.target.value, at: undefined }, true)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
                    >
                      {STAGES.map((st) => (
                        <option key={st.key} value={st.key}>
                          {st.icon} {st.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Posição na etapa</span>
                      <span className="font-mono-tabular text-amber-400">
                        {Math.round((selectedItem.at ?? 0.3) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.95}
                      step={0.01}
                      value={selectedItem.at ?? 0.3}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { at: parseFloat(e.target.value) }, true)
                      }
                      className="studio-range"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Duração da entrada</span>
                      <span className="font-mono-tabular text-amber-400">
                        {(selectedItem.durOv || project.anim.enterDur).toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={3}
                      step={0.1}
                      value={selectedItem.durOv || project.anim.enterDur}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { durOv: parseFloat(e.target.value) }, true)
                      }
                      className="studio-range"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.06]">
                  <button
                    onClick={() => onDuplicateItem(selectedItem.id)}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#181c28] border border-white/[0.08] hover:border-white/25 text-xs font-medium text-slate-200"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar</span>
                  </button>
                  <button
                    onClick={() => onRemoveItem(selectedItem.id)}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 text-xs font-medium text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'layers' && (
          <div className="space-y-2">
            {orderedItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#181c28] p-4 text-center text-xs text-slate-400">
                O quarto está vazio. Adicione móveis ou objetos pela biblioteca à esquerda.
              </div>
            ) : (
              <>
                <p className="text-[11px] text-slate-400 mb-2">
                  Arraste para reordenar a montagem ou ajuste a profundidade com as setas.
                </p>
                {orderedItems
                  .slice()
                  .reverse()
                  .map((it) => {
                    const m = META[it.type];
                    const active = it.id === selectedId;
                    return (
                      <div
                        key={it.id}
                        draggable
                        onClick={() => {
                          onSelectItem(it.id);
                          onTabChange('obj');
                        }}
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', String(it.id))}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverId(it.id);
                        }}
                        onDragLeave={() => setDragOverId(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverId(null);
                          const srcId = parseInt(e.dataTransfer.getData('text/plain'), 10);
                          if (!isNaN(srcId) && srcId !== it.id) onReorderLayer(srcId, it.id);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                          dragOverId === it.id
                            ? 'border-emerald-400 border-dashed bg-emerald-500/10'
                            : active
                            ? 'border-amber-400/50 bg-amber-500/10'
                            : 'border-white/[0.06] bg-[#181c28] hover:border-white/20'
                        }`}
                      >
                        <span className="text-base shrink-0">{m.em}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-slate-100 truncate">{m.name}</div>
                          <div className="text-[10px] font-mono-tabular text-slate-400">
                            {m.group} · z {it.z || 0} · {Math.round(it.x)},{Math.round(it.y)}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateItem(it.id, { z: clamp((it.z || 0) + 1, -3, 3) });
                          }}
                          className="p-1 rounded text-slate-400 hover:text-amber-400 hover:bg-white/[0.06]"
                          title="Trazer para frente"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateItem(it.id, { z: clamp((it.z || 0) - 1, -3, 3) });
                          }}
                          className="p-1 rounded text-slate-400 hover:text-amber-400 hover:bg-white/[0.06]"
                          title="Enviar para trás"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveItem(it.id);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-white/[0.06]"
                          title="Remover"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
              </>
            )}
          </div>
        )}

        {tab === 'scene' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Nome do quarto (letreiro)
              </label>
              <input
                type="text"
                maxLength={14}
                value={project.name}
                onChange={(e) => onUpdateProject({ name: e.target.value || 'SONHOS' })}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs font-semibold text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Planta organizada do quarto
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onApplyLayout(opt.id)}
                    title={opt.desc}
                    className={`py-2 px-2.5 rounded-lg border text-left transition-colors ${
                      project.layout === opt.id
                        ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                        : 'bg-[#181c28] border-white/[0.06] hover:border-white/20 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Cenário de fundo
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {BGS.map(([nm, id, em]) => (
                  <button
                    key={id}
                    onClick={() => onUpdateProject({ bg: id })}
                    className={`rounded-lg border py-2 px-1 text-center transition-colors ${
                      project.bg === id
                        ? 'bg-amber-500/15 border-amber-400/50 text-white'
                        : 'bg-[#181c28] border-white/[0.06] hover:border-white/20 text-slate-300'
                    }`}
                  >
                    <span className="block text-base leading-none mb-1">{em}</span>
                    <span className="block text-[10px] truncate">{nm}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              {(
                [
                  ['Teto do quarto', project.ceiling, () => onUpdateProject({ ceiling: !project.ceiling }, { clearBase: true })],
                  ['Guias de organização', project.guides, () => onUpdateProject({ guides: !project.guides })],
                  ['Vinheta cinematográfica', project.vign, () => onUpdateProject({ vign: !project.vign })],
                ] as [string, boolean, () => void][]
              ).map(([label, val, toggle]) => (
                <div
                  key={label}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#181c28] border border-white/[0.06]"
                >
                  <span className="text-xs font-medium text-slate-200">{label}</span>
                  <button
                    onClick={toggle}
                    className={`w-10 h-5 rounded-full transition-colors relative ${
                      val ? 'bg-emerald-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                        val ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-2 border-t border-white/[0.06]">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">Partículas ambientes</span>
                  <span className="font-mono-tabular text-amber-400">
                    {Math.round(project.anim.particles * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={project.anim.particles}
                  onChange={(e) =>
                    onUpdateProject({ anim: { ...project.anim, particles: parseFloat(e.target.value) } })
                  }
                  className="studio-range"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">Intensidade do brilho</span>
                  <span className="font-mono-tabular text-amber-400">
                    {Math.round(project.anim.glow * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={project.anim.glow}
                  onChange={(e) =>
                    onUpdateProject({ anim: { ...project.anim, glow: parseFloat(e.target.value) } })
                  }
                  className="studio-range"
                />
              </div>
            </div>

            <button
              onClick={() =>
                onUpdateProject({ seed: (Math.random() * 1e9) >>> 0 }, { clearBase: true })
              }
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#181c28] border border-white/[0.1] hover:border-white/25 text-xs font-medium text-slate-200"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Variar texturas e brilhos</span>
            </button>
          </div>
        )}

        {tab === 'anim' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Estilo de entrada dos móveis
              </label>
              <select
                value={project.anim.style}
                onChange={(e) =>
                  onUpdateProject({ anim: { ...project.anim, style: e.target.value as AnimStyle } })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
              >
                <option value="deslizar">Deslizar organizado até o lugar</option>
                <option value="saltar">Saltar e encaixar</option>
                <option value="pop">Pop crescendo</option>
                <option value="girar">Girar suavemente</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Suavização (easing)
              </label>
              <select
                value={project.anim.ease}
                onChange={(e) =>
                  onUpdateProject({ anim: { ...project.anim, ease: e.target.value as AnimEase } })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
              >
                <option value="elastica">Elástica (com quique)</option>
                <option value="suave">Suave</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-400">Duração de cada entrada</span>
                <span className="font-mono-tabular text-amber-400">
                  {project.anim.enterDur.toFixed(1)} s
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={3}
                step={0.1}
                value={project.anim.enterDur}
                onChange={(e) =>
                  onUpdateProject(
                    { anim: { ...project.anim, enterDur: parseFloat(e.target.value) } },
                    { rebuildTl: true }
                  )
                }
                className="studio-range"
              />
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#181c28] p-3.5 text-xs text-slate-400 leading-relaxed">
              Itens apoiados em móveis (como luminárias, livros e globos) sempre aguardam o móvel principal se posicionar antes de entrar.
            </div>

            <button
              onClick={onResetAnim}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#181c28] border border-white/[0.1] hover:border-white/25 text-xs font-medium text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar animação padrão</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
