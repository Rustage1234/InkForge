import React from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function LockdownBar() {
  const { lockdownActive, tabSwitchCount, session } = useSanctum();

  if (!session?.active) return null;

  return (
    <AnimatePresence>
      {lockdownActive && (
        <motion.div
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          className="fixed top-0 left-16 lg:left-56 right-0 z-50 bg-sanctum-red/90 backdrop-blur-sm text-white px-4 py-2.5 flex items-center justify-center gap-3"
        >
          <ShieldAlert className="w-4 h-4 animate-pulse" />
          <span className="text-sm font-bold tracking-wider">LOCKDOWN ACTIVE</span>
          <span className="text-xs opacity-80">— Tab switches: {tabSwitchCount}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}