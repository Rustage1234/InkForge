import db from '@/api/base44Client';
/**
 * offlineEntity — wraps base44 entity calls so that writes are queued
 * in IndexedDB when the device is offline, and reads fall back to a
 * local cache stored in localStorage (for lightweight reads).
 */

import { enqueue } from './offlineQueue';
import { userStorage } from './userStorage';

const CACHE_PREFIX = 'sanctum_cache_';

function cacheKey(entityName, suffix = '') {
  return `${CACHE_PREFIX}${entityName}${suffix ? '_' + suffix : ''}`;
}

function readCache(key) {
  try {
    const raw = userStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function writeCache(key, value) {
  try {
    userStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage full — ignore */ }
}

/**
 * Returns a proxy object for an entity that transparently falls back
 * to local cache / queue when the device is offline.
 *
 * Usage: const Profile = offlineEntity('UserProfile');
 *        await Profile.list();
 *        await Profile.create({ ... });
 */
export function offlineEntity(entityName) {
  const entity = db.entities[entityName];

  async function list(sort, limit) {
    if (navigator.onLine) {
      try {
        const result = await entity.list(sort, limit);
        writeCache(cacheKey(entityName, 'list'), result);
        return result;
      } catch (e) {
        return readCache(cacheKey(entityName, 'list')) || [];
      }
    }
    return readCache(cacheKey(entityName, 'list')) || [];
  }

  async function filter(query, sort, limit) {
    if (navigator.onLine) {
      try {
        const result = await entity.filter(query, sort, limit);
        const cKey = cacheKey(entityName, JSON.stringify(query));
        writeCache(cKey, result);
        return result;
      } catch (e) {
        const cKey = cacheKey(entityName, JSON.stringify(query));
        return readCache(cKey) || [];
      }
    }
    const cKey = cacheKey(entityName, JSON.stringify(query));
    return readCache(cKey) || [];
  }

  async function create(data) {
    if (navigator.onLine) {
      return entity.create(data);
    }
    // Queue for later sync
    await enqueue(entityName, 'create', data, null);
    // Optimistically update list cache
    const cached = readCache(cacheKey(entityName, 'list')) || [];
    const optimistic = { ...data, id: `_offline_${Date.now()}`, created_date: new Date().toISOString() };
    writeCache(cacheKey(entityName, 'list'), [...cached, optimistic]);
    return optimistic;
  }

  async function update(id, data) {
    if (navigator.onLine) {
      return entity.update(id, data);
    }
    await enqueue(entityName, 'update', data, id);
    return { id, ...data };
  }

  async function del(id) {
    if (navigator.onLine) {
      return entity.delete(id);
    }
    await enqueue(entityName, 'delete', {}, id);
  }

  return { list, filter, create, update, delete: del };
}