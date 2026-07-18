import db from '@/api/base44Client';
import React, { useEffect, useRef, useState } from 'react';

import { useSanctum } from '@/lib/SanctumContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Lock, X, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { userStorage } from '@/lib/userStorage';

const INACTIVITY_MS = 5 * 60 * 1000; // 5 minutes
const AI_ASSIST_ITEM_ID = 'ai_assist';
const AI_USES_KEY = 'ai_assist_uses';
const AI_COOLDOWN_KEY = 'ai_assist_last_use';
const MAX_USES = 5;
const COOLDOWN_MS = 30 * 60 * 1000;

function canUseAI() {
  const used = parseInt(userStorage.getItem(AI_USES_KEY) || '0', 10);
  if (used >= MAX_USES) return false;
  const last = parseInt(userStorage.getItem(AI_COOLDOWN_KEY) || '0', 10);
  if (last && Date.now() - last < COOLDOWN_MS) return false;
  return true;
}
function consumeAIUse() {
  const used = parseInt(userStorage.getItem(AI_USES_KEY) || '0', 10);
  userStorage.setItem(AI_USES_KEY, String(used + 1));
  userStorage.setItem(AI_COOLDOWN_KEY, String(Date.now()));
}

export default function AIInactivityAssist({ getText, onInsert, lastTyped }) {
  const { profile } = useSanctum();
  const [suggestion, setSuggestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const timerRef = useRef(null);
  const activeRef = useRef(false); // track if a fetch is in flight
  const getTextRef = useRef(getText);

  useEffect(() => { getTextRef.current = getText; }, [getText]);

  // Check if user owns ai_assist item
  const hasAssist = (profile?.inventory || []).some(i => i.item_id === AI_ASSIST_ITEM_ID && i.quantity > 0)
    || (profile?.active_boosts || []).some(i => i.item_id === AI_ASSIST_ITEM_ID);

  // When user types, dismiss any existing suggestion and reset the timer
  useEffect(() => {
    // If a suggestion is showing, dismiss it on new keypress
    if (suggestion || loading) {
      setSuggestion(null);
      setLoading(false);
      activeRef.current = false;
    }
    setDismissed(false);
    clearTimeout(timerRef.current);

    if (!hasAssist) return;

    timerRef.current = setTimeout(async () => {
      if (!canUseAI()) return; // out of uses or on cooldown
      const text = getTextRef.current();
      if (!text || text.trim().length < 50) return;
      activeRef.current = true;
      setLoading(true);
      consumeAIUse();
      const result = await db.integrations.Core.InvokeLLM({
        prompt: `You are a creative writing assistant. The user has been inactive for 5 minutes. Based on the following story excerpt, write EXACTLY 2 short continuation sentences (no more, no less) that feel natural and help the writer resume. Do not add explanations or labels — just the 2 sentences.

Story excerpt (last ~400 chars):
"""${text.slice(-400)}"""

Output only the 2 sentences, separated by a space.`,
      });
      if (activeRef.current) {
        setSuggestion(result?.trim() || null);
        setLoading(false);
      }
      activeRef.current = false;
    }, INACTIVITY_MS);

    return () => {
      clearTimeout(timerRef.current);
    };
  }, [lastTyped, hasAssist]);

  if (!hasAssist) return null;
  if (dismissed) return null;
  if (!loading && !suggestion) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        className="mx-auto max-w-2xl px-6 mb-3"
      >
        <div className="bg-sanctum-purple/10 border border-sanctum-purple/30 rounded-xl px-4 py-3 flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-sanctum-purple flex-shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1 min-w-0">
            {loading ? (
              <p className="text-xs text-sanctum-purple/70 italic">Generating continuation…</p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground mb-1 font-medium">AI Assist — suggested continuation:</p>
                <p className="text-sm text-foreground leading-relaxed italic">"{suggestion}"</p>
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    className="h-6 text-xs bg-sanctum-purple/20 text-sanctum-purple hover:bg-sanctum-purple/30 border border-sanctum-purple/30 px-2"
                    onClick={() => { onInsert(suggestion); setDismissed(true); setSuggestion(null); }}
                  >
                    <ChevronRight className="w-3 h-3 mr-1" /> Insert
                  </Button>
                  <button onClick={() => { setDismissed(true); setSuggestion(null); }} className="text-muted-foreground hover:text-foreground transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// Locked teaser shown in shop / when user doesn't own it
export function AIAssistLockedBadge() {
  return (
    <div className="flex items-center gap-2 bg-sanctum-purple/5 border border-sanctum-purple/20 rounded-lg px-3 py-2 text-xs text-muted-foreground">
      <Lock className="w-3.5 h-3.5 text-sanctum-purple" />
      <span>AI Inactivity Assist — available in Shop</span>
    </div>
  );
}