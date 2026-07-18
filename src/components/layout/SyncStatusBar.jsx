import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, RefreshCw, CheckCircle, CloudOff } from 'lucide-react';

export default function SyncStatusBar({ isOnline, isSyncing, pendingCount, lastSynced, onSyncNow }) {
  const showBar = !isOnline || isSyncing || pendingCount > 0;

  return (
    <AnimatePresence>
      {showBar && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden flex-shrink-0"
        >
          <div className={`flex items-center gap-2 px-4 py-1.5 text-xs font-medium ${
            !isOnline
              ? 'bg-sanctum-red/10 border-b border-sanctum-red/20 text-sanctum-red'
              : isSyncing
              ? 'bg-sanctum-blue/10 border-b border-sanctum-blue/20 text-sanctum-blue'
              : 'bg-sanctum-gold/10 border-b border-sanctum-gold/20 text-sanctum-gold'
          }`}>
            {!isOnline && (
              <>
                <WifiOff className="w-3 h-3 flex-shrink-0" />
                <span>You're offline — changes are saved locally and will sync when you reconnect</span>
                {pendingCount > 0 && (
                  <span className="ml-auto font-mono opacity-70">{pendingCount} pending</span>
                )}
              </>
            )}
            {isOnline && isSyncing && (
              <>
                <RefreshCw className="w-3 h-3 flex-shrink-0 animate-spin" />
                <span>Syncing {pendingCount} change{pendingCount !== 1 ? 's' : ''} to cloud…</span>
              </>
            )}
            {isOnline && !isSyncing && pendingCount > 0 && (
              <>
                <CloudOff className="w-3 h-3 flex-shrink-0" />
                <span>{pendingCount} change{pendingCount !== 1 ? 's' : ''} pending sync</span>
                <button
                  onClick={onSyncNow}
                  className="ml-auto underline underline-offset-2 hover:opacity-80 transition-opacity"
                >
                  Sync now
                </button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}