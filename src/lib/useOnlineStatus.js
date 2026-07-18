import db from '@/api/base44Client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { flushQueue, getPendingCount } from './offlineQueue';

/**
 * Hook that tracks online/offline status and triggers background sync on reconnect.
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSynced, setLastSynced] = useState(null);
  const syncLockRef = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    const count = await getPendingCount();
    setPendingCount(count);
  }, []);

  const sync = useCallback(async () => {
    if (syncLockRef.current || !navigator.onLine) return;
    const count = await getPendingCount();
    if (count === 0) return;

    syncLockRef.current = true;
    setIsSyncing(true);
    try {
      await flushQueue(db.entities);
      setLastSynced(new Date());
    } finally {
      syncLockRef.current = false;
      setIsSyncing(false);
      await refreshPendingCount();
    }
  }, [refreshPendingCount]);

  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      sync();
    };
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [sync]);

  // Poll pending count every 10s
  useEffect(() => {
    refreshPendingCount();
    const t = setInterval(refreshPendingCount, 10000);
    return () => clearInterval(t);
  }, [refreshPendingCount]);

  // Attempt sync on mount if online
  useEffect(() => {
    if (navigator.onLine) sync();
  }, [sync]);

  return { isOnline, isSyncing, pendingCount, lastSynced, sync, refreshPendingCount };
}