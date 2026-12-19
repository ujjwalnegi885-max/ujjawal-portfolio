import type { PortfolioState } from '../types/portfolio';

const DB_NAME = 'kino_cut_portfolio_db';
const DB_VERSION = 1;
const STORE_STATE = 'app_state';
const STORE_MEDIA = 'media_blobs';
const STATE_KEY = 'portfolio_state_v1';

const objectUrlCache = new Map<string, string>();

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

export async function loadPortfolioState(): Promise<PortfolioState | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const store = tx.objectStore(STORE_STATE);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        resolve((req.result as PortfolioState) || null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    try {
      const fallback = localStorage.getItem(STATE_KEY);
      return fallback ? (JSON.parse(fallback) as PortfolioState) : null;
    } catch {
      return null;
    }
  }
}

export async function savePortfolioState(state: PortfolioState): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      const store = tx.objectStore(STORE_STATE);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // quota exceeded fallback ignored gracefully
    }
  }
}

export async function saveMediaBlob(
  blob: Blob,
  meta?: { name?: string; type?: string }
): Promise<string> {
  const key = `media_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    const store = tx.objectStore(STORE_MEDIA);
    const req = store.put(
      {
        blob,
        name: meta?.name || key,
        type: meta?.type || blob.type,
        size: blob.size,
        savedAt: new Date().toISOString(),
      },
      key
    );
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  const url = URL.createObjectURL(blob);
  objectUrlCache.set(key, url);
  return `idb:${key}`;
}

export async function getMediaBlobUrl(idbRef: string): Promise<string | null> {
  if (!idbRef || !idbRef.startsWith('idb:')) return idbRef || null;
  const key = idbRef.slice(4);
  const cached = objectUrlCache.get(key);
  if (cached) return cached;

  try {
    const db = await openDB();
    const record = await new Promise<{ blob?: Blob } | Blob | null>((resolve) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const store = tx.objectStore(STORE_MEDIA);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });

    if (!record) return null;
    const blob = record instanceof Blob ? record : record.blob;
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(idbRef: string): Promise<void> {
  if (!idbRef || !idbRef.startsWith('idb:')) return;
  const key = idbRef.slice(4);
  const cached = objectUrlCache.get(key);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(key);
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      const store = tx.objectStore(STORE_MEDIA);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
    // ignore cleanup errors
  }
}

export interface MediaStorageStats {
  count: number;
  totalBytes: number;
  items: Array<{ key: string; name: string; type: string; size: number; savedAt: string }>;
}

export async function getMediaStorageStats(): Promise<MediaStorageStats> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const store = tx.objectStore(STORE_MEDIA);
      const items: MediaStorageStats['items'] = [];
      let totalBytes = 0;

      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as {
            blob?: Blob;
            name?: string;
            type?: string;
            size?: number;
            savedAt?: string;
          };
          const size = val?.size || val?.blob?.size || 0;
          totalBytes += size;
          items.push({
            key: String(cursor.key),
            name: val?.name || String(cursor.key),
            type: val?.type || val?.blob?.type || 'application/octet-stream',
            size,
            savedAt: val?.savedAt || '',
          });
          cursor.continue();
        } else {
          resolve({ count: items.length, totalBytes, items });
        }
      };
      cursorReq.onerror = () => resolve({ count: 0, totalBytes: 0, items: [] });
    });
  } catch {
    return { count: 0, totalBytes: 0, items: [] };
  }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
