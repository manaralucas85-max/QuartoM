import { THEMES } from './catalog';
import type { RoomProject, SavedProjectMeta } from './types';

const STORAGE_KEY = 'dreambedroom_saves_v4';

export class ProjectManager {
  list(): SavedProjectMeta[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('dreambedroom_saves_v3');
      return raw ? (JSON.parse(raw) as SavedProjectMeta[]) : [];
    } catch {
      return [];
    }
  }

  save(p: RoomProject): boolean {
    const list = this.list();
    const th = THEMES.find((t) => t.id === p.theme);
    list.unshift({
      id: Date.now(),
      name: (th ? `${th.emoji} ${th.name}` : '🎨 Quarto') + ` · ${p.name}`,
      date: new Date().toLocaleString('pt-BR'),
      n: p.items.length,
      data: JSON.stringify(p),
    });
    while (list.length > 14) list.pop();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  remove(id: number): void {
    const list = this.list().filter((s) => s.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore quota errors
    }
  }

  validate(p: unknown): p is RoomProject {
    if (!p || typeof p !== 'object') return false;
    const obj = p as Partial<RoomProject>;
    return (
      Array.isArray(obj.items) &&
      Boolean(obj.wallA) &&
      Boolean(obj.floor) &&
      typeof obj.duration === 'number'
    );
  }

  download(p: RoomProject): void {
    const blob = new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'quarto-dos-sonhos-' + (p.name || 'projeto').toLowerCase() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
}
