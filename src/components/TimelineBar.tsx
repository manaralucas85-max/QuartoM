import React, { useEffect, useRef, useState } from 'react';
import { fmtT } from '../engine/math';
import type { ComputedStage, RoomProject } from '../engine/types';

interface TimelineBarProps {
  project: RoomProject;
  stages: ComputedStage[];
  currentTime: number;
  currentStageKey: string;
  onSeek: (time: number) => void;
  onUpdateWeight: (stageKey: string, weight: number) => void;
}

export const TimelineBar: React.FC<TimelineBarProps> = ({
  project,
  stages,
  currentTime,
  currentStageKey,
  onSeek,
  onUpdateWeight,
}) => {
  const rulerRef = useRef<HTMLDivElement>(null);
  const scrubbingRef = useRef(false);
  const [popStage, setPopStage] = useState<{
    stage: ComputedStage;
    x: number;
    y: number;
  } | null>(null);

  const counts = React.useMemo(() => {
    const map: Record<string, number> = {};
    project.items.forEach((it) => {
      map[it.stage] = (map[it.stage] || 0) + 1;
    });
    return map;
  }, [project.items]);

  const scrubAt = (clientX: number) => {
    const el = rulerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(frac * project.duration);
  };

  useEffect(() => {
    if (!popStage) return;
    const close = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-stage-pop="true"]')) return;
      setPopStage(null);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [popStage]);

  const activeStage = popStage ? stages.find((s) => s.key === popStage.stage.key) || popStage.stage : null;

  return (
    <footer className="border-t border-white/[0.08] bg-[#131620] px-4 py-2.5 z-30 select-none">
      <div className="flex items-center justify-between gap-4 mb-1.5">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-slate-200">Timeline da Montagem</span>
          <span className="text-slate-500 hidden sm:inline">·</span>
          <span className="text-slate-400 font-mono-tabular hidden sm:inline">
            17 etapas · {fmtT(project.duration)} · {project.items.length} objetos
          </span>
        </div>
        <span className="text-[11px] text-slate-400 hidden md:inline">
          Clique num bloco para ajustar a duração · arraste a régua para navegar
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[840px]">
          {/* Ruler */}
          <div
            ref={rulerRef}
            onPointerDown={(e) => {
              scrubbingRef.current = true;
              try {
                rulerRef.current?.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              scrubAt(e.clientX);
            }}
            onPointerMove={(e) => {
              if (scrubbingRef.current) scrubAt(e.clientX);
            }}
            onPointerUp={() => {
              scrubbingRef.current = false;
            }}
            className="h-4 relative cursor-ew-resize rounded bg-[#0c0e14] border border-white/[0.08] mb-1 overflow-hidden"
          >
            {Array.from({ length: 11 }).map((_, i) => (
              <span
                key={i}
                style={{ left: `${i * 10}%` }}
                className="absolute top-0 bottom-0 border-l border-white/[0.1] pl-1 text-[9px] leading-4 text-slate-400 font-mono-tabular pointer-events-none"
              >
                {fmtT((project.duration * i) / 10)}
              </span>
            ))}
          </div>

          {/* Stage Blocks */}
          <div className="flex gap-1 h-12">
            {stages.map((st) => {
              const active = currentStageKey === st.key;
              const cnt = counts[st.key] || 0;
              return (
                <button
                  key={st.key}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setPopStage({
                      stage: st,
                      x: Math.max(12, Math.min(rect.left, window.innerWidth - 268)),
                      y: Math.max(12, rect.top - 134),
                    });
                  }}
                  style={{
                    flexGrow: Math.max(0.35, st.dur),
                    flexBasis: 0,
                  }}
                  title={`${st.label} (${st.dur.toFixed(1)} s)`}
                  className={`relative rounded-lg px-2 py-1 text-left min-w-[42px] overflow-hidden transition-all border ${
                    active
                      ? 'border-amber-400 bg-[#23283d] shadow-[0_0_0_1px_rgba(245,158,11,0.4)]'
                      : 'border-white/[0.08] bg-[#181c28] hover:bg-[#1e2334] hover:border-white/20'
                  }`}
                >
                  <div
                    className="absolute top-0 inset-x-0 h-[3px]"
                    style={{ backgroundColor: st.col }}
                  />
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-xs leading-none">{st.icon}</span>
                    {cnt > 0 && (
                      <span className="text-[9px] font-mono-tabular text-slate-400">
                        {cnt}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-medium text-slate-200 truncate leading-tight mt-0.5">
                    {st.label}
                  </div>
                  <div className="text-[9px] font-mono-tabular text-slate-400 leading-none">
                    {st.dur.toFixed(1)}s
                  </div>
                </button>
              );
            })}
          </div>

          {/* Playhead */}
          <div
            style={{ left: `${(currentTime / Math.max(0.1, project.duration)) * 100}%` }}
            className="absolute top-0 bottom-0 w-0.5 bg-amber-400 pointer-events-none z-10 shadow-[0_0_8px_rgba(245,158,11,0.8)]"
          >
            <div className="w-2.5 h-2.5 bg-amber-400 rotate-45 -translate-x-[4px] -translate-y-1 rounded-[1px]" />
          </div>
        </div>
      </div>

      {/* Stage Duration Popover */}
      {activeStage && popStage && (
        <div
          data-stage-pop="true"
          style={{ left: popStage.x, top: popStage.y }}
          className="fixed z-50 w-64 bg-[#1b2030] border border-white/15 rounded-xl p-3.5 shadow-2xl"
        >
          <div className="text-xs font-semibold text-amber-400 mb-2 flex items-center gap-1.5">
            <span>{activeStage.icon}</span>
            <span>{activeStage.label}</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.05}
            value={project.weights[activeStage.key] ?? activeStage.w}
            onChange={(e) => onUpdateWeight(activeStage.key, parseFloat(e.target.value))}
            className="studio-range"
          />
          <div className="text-[11px] font-mono-tabular text-slate-300 mt-1 flex justify-between">
            <span>Duração: {activeStage.dur.toFixed(1)} s</span>
            <span>Peso: {(project.weights[activeStage.key] ?? activeStage.w).toFixed(2)}</span>
          </div>
        </div>
      )}
    </footer>
  );
};
