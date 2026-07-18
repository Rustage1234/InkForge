/**
 * Offline Queue — persists write operations in IndexedDB and replays them when online.
 * Strategy: last-write-wins, ordered by timestamp.
 *
 * CRITICAL: Every queued item is stamped with the current user's email and all reads
 * are filtered by user. This prevents queued writes from one account being replayed
 * into another account on a shared browser.
 */

import { getStorageUser } from './userStorage';

const DB_NAME = 'sanctum_offline';
const STORE = 'queue';
const DB_VERSION = 2;

let _db = null;

function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'queueId', autoIncrement: true });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('by_user', 'user_id', { unique: false });
      } else if (e.oldVersion < 2) {
        // Upgrade existing store: add by_user index
        const store = e.target.transaction.objectStore(STORE);
        if (!store.indexNames.contains('by_user')) {
          store.createIndex('by_user', 'user_id', { unique: false });
        }
      }
    };
    req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function tx(mode, fn) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const req = fn(store);
    if (req && req.onsuccess !== undefined) {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } else {
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    }
  }));
}

function currentUser() {
  return getStorageUser() || '';
}

export async function enqueue(entityName, operation, data, recordId = null) {
  await tx('readwrite', store => store.add({
    entityName,
    operation, // 'create' | 'update' | 'delete'
    data,
    recordId,
    user_id: currentUser(),
    timestamp: Date.now(),
  }));
}

export async function getPendingCount() {
  const all = await tx('readonly', store => store.getAll());
  if (!all) return 0;
  const uid = currentUser();
  return all.filter(i => i.user_id === uid).length;
}

export async function getAllPending() {
  const all = await tx('readonly', store => store.getAll());
  if (!all) return [];
  const uid = currentUser();
  return all.filter(i => i.user_id === uid);
}

export async function removeFromQueue(queueId) {
  return tx('readwrite', store => store.delete(queueId));
}

export async function clearQueue() {
  return tx('readwrite', store => store.clear());
}

/**
 * Wipe ALL queued operations for the current user.
 * Called on logout to guarantee no queued writes are replayed for the next account.
 */
export async function clearQueueForUser() {
  const items = await getAllPending();
  for (const item of items) {
    await removeFromQueue(item.queueId);
  }
}

/**
 * Flush all queued operations against the live base44 entities.
 * Strategy: deduplicate updates (keep only the latest per recordId),
 * skip updates/deletes for records that were also queued for deletion.
 * Returns { success, failed } counts.
 */
export async function flushQueue(entities) {
  const items = await getAllPending();
  if (!items || items.length === 0) return { success: 0, failed: 0 };

  // Sort by timestamp (oldest first)
  items.sort((a, b) => a.timestamp - b.timestamp);

  // Deduplicate: for updates to the same recordId, keep only the last one
  const deduped = [];
  const seenUpdates = new Map(); // recordId -> index in deduped
  const deletedIds = new Set();

  for (const item of items) {
    if (item.operation === 'delete' && item.recordId) {
      deletedIds.add(item.recordId);
    }
  }

  for (const item of items) {
    if (item.operation === 'update' && item.recordId) {
      if (deletedIds.has(item.recordId)) {
        // Record will be deleted — skip updates
        await removeFromQueue(item.queueId);
        continue;
      }
      if (seenUpdates.has(item.recordId)) {
        // Remove older update entry from deduped
        const oldIdx = seenUpdates.get(item.recordId);
        deduped.splice(oldIdx, 1);
        // Adjust indices
        for (const [k, v] of seenUpdates.entries()) {
          if (v > oldIdx) seenUpdates.set(k, v - 1);
        }
      }
      seenUpdates.set(item.recordId, deduped.length);
      deduped.push(item);
    } else {
      deduped.push(item);
    }
  }

  let success = 0;
  let failed = 0;

  for (const item of deduped) {
    const entity = entities[item.entityName];
    if (!entity) { failed++; continue; }

    try {
      if (item.operation === 'create') {
        await entity.create(item.data);
      } else if (item.operation === 'update' && item.recordId) {
        await entity.update(item.recordId, item.data);
      } else if (item.operation === 'delete' && item.recordId) {
        await entity.delete(item.recordId);
      }
      await removeFromQueue(item.queueId);
      success++;
    } catch (err) {
      // Keep in queue for retry — skip to next
      failed++;
    }
  }

  return { success, failed };
}