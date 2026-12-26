import type { AppSettings, WheelData, WinnerRecord } from '../types/wheel';

const STORAGE_KEY = 'orbit_spin_state_v1';
const BACKUP_KEY = 'orbit_spin_backup_v1';

export interface PersistedState {
  wheels: WheelData[];
  activeWheelId: string;
  appSettings: AppSettings;
  savedAt: number;
}

export function loadPersistedState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!Array.isArray(parsed.wheels) || parsed.wheels.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedState): boolean {
  try {
    const serialized = JSON.stringify(state);
    // Keep a rolling backup before overwriting
    const prev = localStorage.getItem(STORAGE_KEY);
    if (prev && prev !== serialized) {
      localStorage.setItem(BACKUP_KEY, prev);
    }
    localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadBackupState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!Array.isArray(parsed.wheels) || parsed.wheels.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function compressImageFile(file: File, maxDim = 420, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/webp';
        try {
          resolve(canvas.toDataURL(mime, quality));
        } catch {
          resolve(canvas.toDataURL('image/jpeg', quality));
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportHistoryToCsv(records: WinnerRecord[]): string {
  const header = ['Round', 'Winner', 'Wheel', 'Status', 'Timestamp'];
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const rows = records.map((r) => [
    String(r.roundNumber),
    escapeCsv(r.label),
    escapeCsv(r.wheelName),
    r.eliminated ? 'Eliminated' : 'Kept',
    new Date(r.timestamp).toISOString(),
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
