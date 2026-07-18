/**
 * User-scoped localStorage wrapper.
 * All keys are prefixed with the user's email so data never leaks between accounts.
 */

let _userEmail = null;

export function setStorageUser(email) {
  _userEmail = email || null;
}

export function getStorageUser() {
  return _userEmail;
}

function scopedKey(key) {
  if (!_userEmail) return key; // fallback (unauthenticated)
  return `${_userEmail}::${key}`;
}

export const userStorage = {
  getItem(key) {
    try { return localStorage.getItem(scopedKey(key)); } catch { return null; }
  },
  setItem(key, value) {
    try { localStorage.setItem(scopedKey(key), value); } catch (e) {
      console.warn('userStorage.setItem failed:', e);
    }
  },
  removeItem(key) {
    try { localStorage.removeItem(scopedKey(key)); } catch {}
  },
  /** Remove all keys for the current user (on logout) */
  clearAll() {
    if (!_userEmail) return;
    const prefix = `${_userEmail}::`;
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) toRemove.push(k);
    }
    toRemove.forEach(k => localStorage.removeItem(k));
  },
};