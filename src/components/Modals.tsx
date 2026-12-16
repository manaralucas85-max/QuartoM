import React, { useEffect, useState } from 'react';
import { Download, FolderOpen, Save, Trash2, Upload, X } from 'lucide-react';
import { fmtT } from '../engine/math';
import type { ExportManager } from '../engine/exporter';
import type { RoomProject, SavedProjectMeta } from '../engine/types';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  project: RoomProject;
  exporter: ExportManager;
  onSuccess: () => void;
  onToast: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  project,
  exporter,
  onSuccess,
  onToast,
}) => {
  const [res, setRes] = useState<'v' | 'h'>(project.format === 'vertical' ? 'v' : 'h');
  const [fps, setFps] = useState<number>(project.fps);
  const [bitrate, setBitrate] = useState<number>(8000000);
  const [audio, setAudio] = useState<boolean>(true);
  const [phase, setPhase] = useState<'config' | 'progress' | 'done'>('config');
  const [pct, setPct] = useState(0);
  const [label, setLabel] = useState('Preparando…');
  const [result, setResult] = useState<{ url: string; fname: string; sizeMB: string; dims: string } | null>(null);

  useEffect(() => {
    if (open) {
      setRes(project.format === 'vertical' ? 'v' : 'h');
      setFps(project.fps);
      setPhase('config');
    }
  }, [open, project.format, project.fps]);

  if (!open) return null;

  const hasWebCodecs = typeof VideoEncoder !== 'undefined';

  const startExport = async () => {
    const W = res === 'v' ? 1080 : 1920;
    const H = res === 'v' ? 1920 : 1080;
    setPhase('progress');
    setPct(0);
    setLabel('Preparando renderização…');
    try {
      const { blob, fname } = await exporter.export(
        project,
        { W, H, fps, bitrate, audio },
        (p, lbl) => {
          setPct(Math.round(p * 100));
          setLabel(lbl);
        }
      );
      if (exporter.lastURL) URL.revokeObjectURL(exporter.lastURL);
      const url = URL.createObjectURL(blob);
      exporter.lastURL = url;
      setResult({
        url,
        fname,
        sizeMB: (blob.size / 1048576).toFixed(1),
        dims: `${W}×${H} · ${fps} FPS · ${fmtT(project.duration)}`,
      });
      setPhase('done');
      onSuccess();
      onToast('Vídeo exportado com sucesso!');
    } catch (e: unknown) {
      setPhase('config');
      const errObj = e as { cancelled?: boolean; message?: string };
      if (errObj?.cancelled) onToast('Exportação cancelada.', 'warn');
      else onToast('Falha na exportação: ' + (errObj?.message || 'erro desconhecido'), 'err');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#161a26] border border-white/15 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Exportar vídeo</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Renderização quadro a quadro idêntica à prévia.
            </p>
          </div>
          {phase !== 'progress' && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {phase === 'config' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Resolução
                </label>
                <select
                  value={res}
                  onChange={(e) => setRes(e.target.value as 'v' | 'h')}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100"
                >
                  <option value="v">1080 × 1920 · Vertical 9:16</option>
                  <option value="h">1920 × 1080 · Horizontal 16:9</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">FPS</label>
                <select
                  value={fps}
                  onChange={(e) => setFps(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100"
                >
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Qualidade
                </label>
                <select
                  value={bitrate}
                  onChange={(e) => setBitrate(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100"
                >
                  <option value={12000000}>Alta · 12 Mbps</option>
                  <option value={8000000}>Média · 8 Mbps</option>
                  <option value={5000000}>Leve · 5 Mbps</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Áudio
                </label>
                <select
                  value={audio ? '1' : '0'}
                  onChange={(e) => setAudio(e.target.value === '1')}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e14] border border-white/[0.1] text-xs text-slate-100"
                >
                  <option value="1">Incluir trilha e efeitos</option>
                  <option value="0">Somente vídeo</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-[#0c0e14] border border-white/[0.08] p-3 text-xs text-slate-400">
              {hasWebCodecs
                ? 'Motor WebCodecs H.264 + MP4 muxer — renderização offline mais rápida que o tempo real.'
                : 'Motor MediaRecorder — gravação direta no navegador.'}
            </div>

            <button
              onClick={startExport}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors"
            >
              Iniciar exportação
            </button>
          </div>
        )}

        {phase === 'progress' && (
          <div className="py-4 text-center space-y-4">
            <div className="text-3xl font-bold font-mono-tabular text-amber-400">{pct}%</div>
            <div className="h-2.5 rounded-full bg-[#0c0e14] border border-white/[0.08] overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className="h-full bg-amber-400 transition-all duration-150"
              />
            </div>
            <p className="text-xs text-slate-300">{label}</p>
            <button
              onClick={() => {
                exporter.cancelled = true;
              }}
              className="py-2 px-4 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/25"
            >
              Cancelar
            </button>
          </div>
        )}

        {phase === 'done' && result && (
          <div className="space-y-4 text-center">
            <video
              src={result.url}
              controls
              loop
              playsInline
              className="w-full max-h-72 rounded-xl bg-black border border-white/10"
            />
            <div className="text-xs font-mono-tabular text-slate-400">
              {result.sizeMB} MB · {result.dims} · {result.fname.endsWith('.mp4') ? 'MP4' : 'WebM'}
            </div>
            <div className="flex gap-2">
              <a
                href={result.url}
                download={result.fname}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Baixar vídeo</span>
              </a>
              <button
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl bg-[#1e2334] border border-white/10 text-xs font-medium text-slate-200 hover:bg-[#252b40]"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  saves: SavedProjectMeta[];
  onSaveNow: () => void;
  onLoadSave: (data: string) => void;
  onDeleteSave: (id: number) => void;
  onExportJson: () => void;
  onImportJsonClick: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  open,
  onClose,
  saves,
  onSaveNow,
  onLoadSave,
  onDeleteSave,
  onExportJson,
  onImportJsonClick,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#161a26] border border-white/15 rounded-2xl p-6 shadow-2xl max-h-[88vh] flex flex-col">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Projetos salvos</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Salve variações do quarto no navegador ou exporte em arquivo JSON.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <button
            onClick={onSaveNow}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Salvar atual</span>
          </button>
          <button
            onClick={onExportJson}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1e2334] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar JSON</span>
          </button>
          <button
            onClick={onImportJsonClick}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1e2334] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar JSON</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
          {saves.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#0c0e14] p-6 text-center text-xs text-slate-400">
              Nenhum projeto salvo ainda. Clique em <strong className="text-slate-200">Salvar atual</strong> para guardar este quarto.
            </div>
          ) : (
            saves.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-[#1c2130] border border-white/[0.08]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">{s.name}</div>
                  <div className="text-[11px] font-mono-tabular text-slate-400">
                    {s.date} · {s.n} objetos
                  </div>
                </div>
                <button
                  onClick={() => onLoadSave(s.data)}
                  className="flex items-center gap-1 py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Carregar</span>
                </button>
                <button
                  onClick={() => onDeleteSave(s.id)}
                  className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 hover:bg-rose-500/25"
                  aria-label="Excluir"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
