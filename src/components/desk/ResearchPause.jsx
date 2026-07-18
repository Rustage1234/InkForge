import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * ResearchPause — pauses session with no penalty for a user-set duration.
 * After the grace period expires, deducts 5 coins every 30 seconds.
 */
export default function ResearchPause({ onPause, onResume, onDeductCoins, isSessionPaused }) {
  const [showDialog, setShowDialog] = useState(false);
  const [minutes, setMinutes] = useState('5');
  const [active, setActive] = useState(false);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState(0);
  const [overrunSeconds, setOverrunSeconds] = useState(0);
  const [nextDeductIn, setNextDeductIn] = useState(30);
  const intervalRef = useRef(null);

  const startPause = () => {
    const mins = Math.max(1, parseInt(minutes) || 5);
    setShowDialog(false);
    setActive(true);
    setGraceSecondsLeft(mins * 60);
    setOverrunSeconds(0);
    setNextDeductIn(30);
    onPause();
  };

  const endPause = () => {
    clearInterval(intervalRef.current);
    setActive(false);
    setGraceSecondsLeft(0);
    setOverrunSeconds(0);
    onResume();
  };

  useEffect(() => {
    if (!active) return;

    intervalRef.current = setInterval(() => {
      setGraceSecondsLeft(prev => {
        if (prev > 0) return prev - 1;

        // Grace expired — overrun mode
        setOverrunSeconds(s => s + 1);
        setNextDeductIn(d => {
          if (d <= 1) {
            onDeductCoins(5);
            return 30;
          }
          return d - 1;
        });
        return 0;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [active, onDeductCoins]);

  const fmt = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const isOverrun = active && graceSecondsLeft === 0;

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => { if (!active) setShowDialog(true); else endPause(); }}
        title={active ? 'End research break' : 'Research break (pause without penalty)'}
        className={`p-1.5 rounded transition-colors relative ${
          active
            ? isOverrun
              ? 'text-sanctum-red animate-pulse'
              : 'text-sanctum-gold'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <Search className="w-3.5 h-3.5" />
        {active && (
          <span className={`absolute -top-1 -right-1 text-[9px] font-mono font-bold leading-none px-0.5 rounded ${isOverrun ? 'text-sanctum-red' : 'text-sanctum-gold'}`}>
            {isOverrun ? `-${fmt(overrunSeconds)}` : fmt(graceSecondsLeft)}
          </span>
        )}
      </button>

      {/* Active banner — portaled to body so it's always on top */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999 }}
            className={`flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium shadow-lg ${
              isOverrun
                ? 'bg-sanctum-red/90 text-white border-b border-sanctum-red'
                : 'bg-sanctum-gold/90 text-background border-b border-sanctum-gold'
            }`}
          >
            <Search className="w-4 h-4 flex-shrink-0" />
            <span>
              {isOverrun
                ? `Research overrun — losing 5 ¤ / 30s (next in ${nextDeductIn}s)`
                : `Research break — ${fmt(graceSecondsLeft)} remaining · no penalty`
              }
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); endPause(); }}
              className="ml-2 opacity-70 hover:opacity-100 flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Setup dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-card border-border text-foreground max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Search className="w-4 h-4 text-sanctum-gold" />
              Research Break
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Pause your session to search the web. No penalties during the grace period — after it ends, you'll lose <strong className="text-sanctum-red">5 ¤ every 30 seconds</strong>.
          </p>
          <div className="flex items-center gap-3">
            <label className="text-sm text-muted-foreground whitespace-nowrap">Research Period (Minutes):</label>
            <Input
              type="number"
              min={1}
              max={60}
              value={minutes}
              onChange={e => setMinutes(e.target.value)}
              className="w-20 text-center"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && startPause()}
            />
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowDialog(false)} className="flex-1">Cancel</Button>
            <Button onClick={startPause} className="flex-1 bg-sanctum-gold/20 text-sanctum-gold hover:bg-sanctum-gold/30 border border-sanctum-gold/30">
              Start Break
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}