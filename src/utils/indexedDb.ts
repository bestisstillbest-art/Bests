import type { AppSettings, WheelData } from '../types/wheel';
import type { PersistedState } from './storage';
import { loadPersistedState, savePersistedState } from './storage';

const DB_NAME = 'bests_wheels_db';
const DB_VERSION = 1;
const STORE_WHEELS = 'wheels';
const STORE_META = 'meta';
const META_KEY = 'workspace_meta_v1';

interface WorkspaceMeta {
  activeWheelId: string;
  appSettings: AppSettings;
  savedAt: number;
  wheelOrder: string[];
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_WHEELS)) {
        db.createObjectStore(STORE_WHEELS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

export async function saveWorkspaceToIndexedDb(state: PersistedState): Promise<boolean> {
  if (!isIndexedDbSupported()) {
    return savePersistedState(state);
  }
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_WHEELS, STORE_META], 'readwrite');
      const wheelStore = tx.objectStore(STORE_WHEELS);
      const metaStore = tx.objectStore(STORE_META);

      wheelStore.clear();
      for (const wheel of state.wheels) {
        wheelStore.put(wheel);
      }

      const meta: WorkspaceMeta = {
        activeWheelId: state.activeWheelId,
        appSettings: state.appSettings,
        savedAt: state.savedAt,
        wheelOrder: state.wheels.map((w) => w.id),
      };
      metaStore.put(meta, META_KEY);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
    db.close();

    // Also keep lightweight localStorage mirror for instant sync boot & rolling backup
    savePersistedState(state);
    return true;
  } catch {
    return savePersistedState(state);
  }
}

export async function loadWorkspaceFromIndexedDb(): Promise<PersistedState | null> {
  if (!isIndexedDbSupported()) {
    return loadPersistedState();
  }
  try {
    const db = await openDatabase();
    const result = await new Promise<{ wheels: WheelData[]; meta: WorkspaceMeta | undefined }>(
      (resolve, reject) => {
        const tx = db.transaction([STORE_WHEELS, STORE_META], 'readonly');
        const wheelStore = tx.objectStore(STORE_WHEELS);
        const metaStore = tx.objectStore(STORE_META);

        const wheelsReq = wheelStore.getAll();
        const metaReq = metaStore.get(META_KEY);

        tx.oncomplete = () => {
          resolve({
            wheels: Array.isArray(wheelsReq.result) ? (wheelsReq.result as WheelData[]) : [],
            meta: metaReq.result as WorkspaceMeta | undefined,
          });
        };
        tx.onerror = () => reject(tx.error ?? new Error('Failed reading IndexedDB'));
      }
    );
    db.close();

    if (result.wheels.length > 0 && result.meta) {
      const orderMap = new Map(result.meta.wheelOrder.map((id, idx) => [id, idx]));
      const ordered = [...result.wheels].sort((a, b) => {
        const ia = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
        const ib = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
        return ia - ib;
      });
      return {
        wheels: ordered,
        activeWheelId: result.meta.activeWheelId,
        appSettings: result.meta.appSettings,
        savedAt: result.meta.savedAt,
      };
    }

    // One-time safe migration from localStorage if IndexedDB is empty
    const legacy = loadPersistedState();
    if (legacy && legacy.wheels.length > 0) {
      await saveWorkspaceToIndexedDb(legacy);
      return legacy;
    }
    return null;
  } catch {
    return loadPersistedState();
  }
}

export async function getIndexedDbStats(): Promise<{ supported: boolean; count: number; estimatedKb: number }> {
  if (!isIndexedDbSupported()) {
    return { supported: false, count: 0, estimatedKb: 0 };
  }
  try {
    const db = await openDatabase();
    const count = await new Promise<number>((resolve, reject) => {
      const tx = db.transaction([STORE_WHEELS], 'readonly');
      const req = tx.objectStore(STORE_WHEELS).count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();

    let estimatedKb = 0;
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      estimatedKb = Math.round((est.usage ?? 0) / 1024);
    }
    return { supported: true, count, estimatedKb };
  } catch {
    return { supported: false, count: 0, estimatedKb: 0 };
  }
}
