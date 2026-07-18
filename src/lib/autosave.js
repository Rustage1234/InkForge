/**
 * Autosave system with localStorage crash recovery and version history.
 * All keys are user-scoped via userStorage to prevent cross-account data leakage.
 */

import { userStorage } from './userStorage';

const AUTOSAVE_KEY = 'sanctum_autosave';
const VERSIONS_KEY = 'sanctum_versions';
const MAX_VERSIONS = 20;

export function getAutosaveKey(projectId) {
  return `${AUTOSAVE_KEY}_${projectId || 'default'}`;
}

export function getVersionsKey(projectId) {
  return `${VERSIONS_KEY}_${projectId || 'default'}`;
}

export function saveLocal(projectId, html, wordCount) {
  const key = getAutosaveKey(projectId);
  const entry = { html, wordCount, savedAt: new Date().toISOString() };
  userStorage.setItem(key, JSON.stringify(entry));
}

export function loadLocal(projectId) {
  const key = getAutosaveKey(projectId);
  try {
    const raw = userStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearLocal(projectId) {
  userStorage.removeItem(getAutosaveKey(projectId));
}

export function saveVersion(projectId, html, wordCount, label) {
  const key = getVersionsKey(projectId);
  try {
    const existing = getVersions(projectId);
    const newVersion = {
      id: Date.now().toString(),
      html,
      wordCount,
      savedAt: new Date().toISOString(),
      label: label || `Auto ${new Date().toLocaleTimeString()}`,
    };
    const updated = [newVersion, ...existing].slice(0, MAX_VERSIONS);
    userStorage.setItem(key, JSON.stringify(updated));
    return newVersion;
  } catch (e) {
    console.warn('Version save failed:', e);
    return null;
  }
}

export function getVersions(projectId) {
  const key = getVersionsKey(projectId);
  try {
    const raw = userStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function deleteVersion(projectId, versionId) {
  const key = getVersionsKey(projectId);
  const versions = getVersions(projectId).filter(v => v.id !== versionId);
  userStorage.setItem(key, JSON.stringify(versions));
}

export function saveVersionList(projectId, versions) {
  const key = getVersionsKey(projectId);
  userStorage.setItem(key, JSON.stringify(versions));
}