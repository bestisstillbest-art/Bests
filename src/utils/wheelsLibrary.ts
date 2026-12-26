import type { WheelData, WheelSettings } from '../types/wheel';
import { generateId } from './wheelMath';

export interface SaveWheelMetaInput {
  name: string;
  description?: string;
  favorite?: boolean;
  saveAsCopy?: boolean;
}

export type WheelSortMode = 'updated' | 'name' | 'favorites';

export function filterAndSortWheels(
  wheels: WheelData[],
  query: string,
  onlyFavorites: boolean,
  sortMode: WheelSortMode = 'favorites'
): WheelData[] {
  const q = query.trim().toLowerCase();
  const filtered = wheels.filter((w) => {
    if (onlyFavorites && !w.favorite) return false;
    if (!q) return true;
    const inName = w.name.toLowerCase().includes(q);
    const inDesc = (w.description ?? '').toLowerCase().includes(q);
    const inSlices = w.slices.some((s) => s.label.toLowerCase().includes(q));
    return inName || inDesc || inSlices;
  });

  return [...filtered].sort((a, b) => {
    if (sortMode === 'favorites') {
      const fa = a.favorite ? 1 : 0;
      const fb = b.favorite ? 1 : 0;
      if (fb !== fa) return fb - fa;
      return b.updatedAt - a.updatedAt;
    }
    if (sortMode === 'name') {
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    }
    return b.updatedAt - a.updatedAt;
  });
}

export function saveWheelSnapshot(
  wheels: WheelData[],
  targetWheelId: string,
  input: SaveWheelMetaInput,
  now = Date.now()
): { wheels: WheelData[]; activeWheelId: string; savedWheel: WheelData } | null {
  const source = wheels.find((w) => w.id === targetWheelId);
  if (!source) return null;

  const cleanName = input.name.trim() || source.name;
  const cleanDesc = input.description?.trim() ?? source.description;
  const nextFav = input.favorite ?? source.favorite ?? false;

  if (input.saveAsCopy) {
    const copy: WheelData = {
      ...source,
      id: generateId('wheel'),
      name: cleanName,
      description: cleanDesc,
      favorite: nextFav,
      isSaved: true,
      slices: source.slices.map((s) => ({ ...s, id: generateId('sl') })),
      settings: { ...source.settings },
      history: [...source.history],
      createdAt: now,
      updatedAt: now,
    };
    return {
      wheels: [copy, ...wheels],
      activeWheelId: copy.id,
      savedWheel: copy,
    };
  }

  let updatedWheel: WheelData = source;
  const nextWheels = wheels.map((w) => {
    if (w.id !== targetWheelId) return w;
    updatedWheel = {
      ...w,
      name: cleanName,
      description: cleanDesc,
      favorite: nextFav,
      isSaved: true,
      updatedAt: now,
    };
    return updatedWheel;
  });

  return {
    wheels: nextWheels,
    activeWheelId: targetWheelId,
    savedWheel: updatedWheel,
  };
}

export function toggleWheelFavorite(wheels: WheelData[], wheelId: string, now = Date.now()): WheelData[] {
  return wheels.map((w) =>
    w.id === wheelId ? { ...w, favorite: !w.favorite, updatedAt: now } : w
  );
}

export function updateWheelMetadata(
  wheels: WheelData[],
  wheelId: string,
  patch: { name?: string; description?: string; favorite?: boolean },
  now = Date.now()
): WheelData[] {
  return wheels.map((w) => {
    if (w.id !== wheelId) return w;
    const nextName = patch.name !== undefined ? patch.name.trim() || w.name : w.name;
    return {
      ...w,
      name: nextName,
      description: patch.description !== undefined ? patch.description.trim() : w.description,
      favorite: patch.favorite !== undefined ? patch.favorite : w.favorite,
      isSaved: true,
      updatedAt: now,
    };
  });
}

export function duplicateWheelItem(
  wheels: WheelData[],
  wheelId: string,
  now = Date.now()
): { wheels: WheelData[]; copy: WheelData | null } {
  const source = wheels.find((w) => w.id === wheelId);
  if (!source) return { wheels, copy: null };
  const copy: WheelData = {
    ...source,
    id: generateId('wheel'),
    name: `${source.name} (2)`,
    slices: source.slices.map((s) => ({ ...s, id: generateId('sl') })),
    settings: { ...source.settings },
    history: [],
    roundCounter: 0,
    favorite: false,
    isSaved: true,
    createdAt: now,
    updatedAt: now,
  };
  return { wheels: [copy, ...wheels], copy };
}

export function normalizeImportedWheels(
  imported: unknown[],
  defaultSettings: WheelSettings,
  now = Date.now()
): WheelData[] {
  const out: WheelData[] = [];
  for (const item of imported) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<WheelData>;
    if (typeof raw.name !== 'string' || !Array.isArray(raw.slices)) continue;
    out.push({
      id: generateId('wheel'),
      name: raw.name.trim() || 'Wheel',
      description: typeof raw.description === 'string' ? raw.description : undefined,
      slices: raw.slices
        .filter((s) => s && typeof s.label === 'string')
        .map((s) => ({
          ...s,
          id: generateId('sl'),
          weight: typeof s.weight === 'number' && s.weight > 0 ? s.weight : 1,
        })),
      settings: { ...defaultSettings, ...(raw.settings ?? {}) },
      history: Array.isArray(raw.history) ? raw.history : [],
      roundCounter: typeof raw.roundCounter === 'number' ? raw.roundCounter : 0,
      favorite: Boolean(raw.favorite),
      isSaved: true,
      createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
      updatedAt: now,
    });
  }
  return out;
}
