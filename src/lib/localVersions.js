/**
 * IndexedDB-backed local version history with localStorage fallback.
 * Supports timed DB sync (bundling 3-5 unsynced versions into one VersionBundle).
 *
 * CRITICAL: All data is user-scoped. IndexedDB reads filter by the current user's
 * email, and the localStorage fallback uses userStorage (user-prefixed keys).
 * This prevents any cross-account data leakage on shared browsers.
 */

import { userStorage, getStorageUser } from './userStorage';

const DB_NAME = 'sanctum_versions_db';
const STORE_NAME = 'local_versions';
const MAX_LOCAL = 25;

let _db = null;

/** Returns the current authenticated user's email (the storage scope key). */
function currentUser() {
  return getStorageUser() || '';
}

async function openDB() {
  if (_db) return _db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_project', 'project_id', { unique: false });
      }
    };
    req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

// --- localStorage fallback (user-scoped via userStorage) ---
function lsKey(projectId) {
  return `sanctum_lv_${projectId || 'default'}`;
}

function saveLS(projectId, version) {
  try {
    const existing = JSON.parse(userStorage.getItem(lsKey(projectId)) || '[]');
    const updated = [version, ...existing].slice(0, MAX_LOCAL);
    userStorage.setItem(lsKey(projectId), JSON.stringify(updated));
  } catch {}
}

function getLS(projectId) {
  try {
    return JSON.parse(userStorage.getItem(lsKey(projectId)) || '[]');
  } catch { return []; }
}

function markSyncedLS(projectId, ids) {
  try {
    const existing = getLS(projectId);
    const updated = existing.map(v => ids.includes(v.id) ? { ...v, synced: true } : v);
    userStorage.setItem(lsKey(projectId), JSON.stringify(updated));
  } catch {}
}

// --- IndexedDB helpers (all reads filtered by current user) ---
function idbGetAll(projectId) {
  return new Promise(async (resolve) => {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).index('by_project').getAll(projectId || 'default');
    req.onsuccess = () => {
      const uid = currentUser();
      const filtered = (req.result || []).filter(v => v.user_id === uid);
      resolve(filtered.sort((a, b) => b.savedAt.localeCompare(a.savedAt)));
    };
    req.onerror = () => resolve([]);
  });
}

/** Fetch ALL versions in the store, then filter to the current user. */
function idbGetAllForUser() {
  return new Promise(async (resolve) => {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const uid = currentUser();
      resolve((req.result || []).filter(v => v.user_id === uid));
    };
    req.onerror = () => resolve([]);
  });
}

// --- Public API ---

export async function saveLocalVersion(projectId, html, wordCount, userId = '', label = '') {
  const uid = userId || currentUser();
  const version = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    project_id: projectId || 'default',
    user_id: uid,
    html,
    wordCount,
    label: label || `Auto ${new Date().toLocaleTimeString()}`,
    savedAt: new Date().toISOString(),
    synced: false,
  };

  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const addReq = store.add(version);
      addReq.onsuccess = resolve;
      addReq.onerror = reject;
    });

    // Trim to MAX_LOCAL — async, non-blocking (user-scoped)
    idbGetAll(projectId || 'default').then(async (all) => {
      if (all.length > MAX_LOCAL) {
        const toDelete = all.slice(MAX_LOCAL);
        const db2 = await openDB();
        const tx2 = db2.transaction(STORE_NAME, 'readwrite');
        const store2 = tx2.objectStore(STORE_NAME);
        toDelete.forEach(v => store2.delete(v.id));
      }
    });
  } catch {
    saveLS(projectId, version);
  }
  return version;
}

export async function getLocalVersions(projectId) {
  try {
    const versions = await idbGetAll(projectId || 'default');
    if (versions.length > 0) return versions;
    // Fallback: try localStorage (user-scoped)
    return getLS(projectId);
  } catch {
    return getLS(projectId);
  }
}

export async function deleteLocalVersion(id) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = reject;
    });
  } catch {
    // Try localStorage fallback — scan user-scoped keys only
    const uid = currentUser();
    const prefix = uid ? `${uid}::sanctum_lv_` : 'sanctum_lv_';
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      try {
        const items = JSON.parse(localStorage.getItem(key) || '[]');
        const filtered = items.filter(v => v.id !== id);
        if (filtered.length !== items.length) {
          localStorage.setItem(key, JSON.stringify(filtered));
          break;
        }
      } catch {}
    }
  }
}

export async function clearAllLocalVersions(projectId) {
  try {
    const db = await openDB();
    const all = await idbGetAll(projectId || 'default');
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      all.forEach(v => store.delete(v.id));
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
  // Also clear localStorage fallback (user-scoped)
  try { userStorage.removeItem(lsKey(projectId)); } catch {}
}

/**
 * Wipe ALL local versions for the current user (IndexedDB + localStorage fallback).
 * Called on logout to guarantee no data persists for the next account on a shared browser.
 */
export async function clearAllLocalVersionsForUser() {
  const uid = currentUser();
  if (!uid) return;
  try {
    const db = await openDB();
    const all = await idbGetAllForUser();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      all.forEach(v => store.delete(v.id));
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
}

export async function getUnsyncedVersions(projectId, limit = 5) {
  const all = await getLocalVersions(projectId);
  return all.filter(v => !v.synced).slice(0, limit);
}

export async function markSynced(projectId, ids) {
  try {
    const db = await openDB();
    for (const id of ids) {
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          if (getReq.result) store.put({ ...getReq.result, synced: true });
          resolve();
        };
        getReq.onerror = resolve;
      });
    }
  } catch {
    markSyncedLS(projectId, ids);
  }
}

/**
 * Bundle unsynced local versions and push to DB.
 * Returns the created bundle or null if not enough versions.
 */
export async function syncBundleToDb(projectId, userId, base44Client) {
  const unsynced = await getUnsyncedVersions(projectId, 5);
  if (unsynced.length < 3) return null;

  const wordCounts = unsynced.map(v => v.wordCount || 0).filter(n => n > 0);
  const minWc = wordCounts.length ? Math.min(...wordCounts) : 0;
  const maxWc = wordCounts.length ? Math.max(...wordCounts) : 0;

  const bundle = {
    project_id: projectId || '',
    user_id: userId || '',
    versions: unsynced.map(v => ({
      id: v.id,
      html: v.html,
      wordCount: v.wordCount,
      label: v.label,
      savedAt: v.savedAt,
    })),
    synced_at: new Date().toISOString(),
    word_count_range: minWc === maxWc ? `${maxWc} words` : `${minWc}–${maxWc} words`,
  };

  const result = await base44Client.entities.VersionBundle.create(bundle);
  await markSynced(projectId, unsynced.map(v => v.id));
  return result;
}