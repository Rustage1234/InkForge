import db from '@/api/base44Client';
import React, { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, ChevronDown, Copy, Loader2, Wand2, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useSanctum } from '@/lib/SanctumContext';
import { Link } from 'react-router-dom';
import { userStorage } from '@/lib/userStorage';

const QUICK_ACTIONS = [
  { label: '✏️ Continue writing', prompt: (text) => `Continue this story naturally from where it leaves off (write 2-3 paragraphs, match the tone):\n\n${text.slice(-500)}` },
  { label: '🔁 Rewrite (cleaner)', prompt: (text) => `Rewrite the following text to be cleaner and more engaging, keep the same meaning:\n\n${getSelection(text)}` },
  { label: '📖 Expand', prompt: (text) => `Expand the following passage with more detail and vivid description:\n\n${getSelection(text)}` },
  { label: '✂️ Simplify', prompt: (text) => `Simplify the following text to be clearer and more concise:\n\n${getSelection(text)}` },
  { label: '🎭 Change tone → dramatic', prompt: (text) => `Rewrite this passage with a more dramatic, intense tone:\n\n${getSelection(text)}` },
  { label: '😄 Change tone → lighter', prompt: (text) => `Rewrite this passage with a lighter, more conversational tone:\n\n${getSelection(text)}` },
  { label: '💬 Generate dialogue', prompt: (text) => `Generate realistic dialogue between characters that fits this scene:\n\n${text.slice(-400)}` },
  { label: '📝 Summarize chapter', prompt: (text) => `Write a brief summary of this chapter/section:\n\n${text}` },
  { label: '🔍 Find plot holes', prompt: (text) => `Review this story excerpt and identify any potential plot holes, inconsistencies, or logical gaps:\n\n${text}` },
  { label: '💡 Suggest next scene', prompt: (text) => `Based on the story so far, suggest 3 compelling next scenes with a brief description each:\n\n${text.slice(-600)}` },
];

function getSelection(text) {
  const sel = window.getSelection()?.toString();
  return sel && sel.length > 10 ? sel : text.slice(-500);
}

const AI_USES_KEY = 'ai_assist_uses';
const AI_COOLDOWN_KEY = 'ai_assist_last_use';
const MAX_USES = 5;
const COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes

function getAIUsesLeft() {
  return MAX_USES - parseInt(userStorage.getItem(AI_USES_KEY) || '0', 10);
}
function getAICooldownLeft() {
  const last = parseInt(userStorage.getItem(AI_COOLDOWN_KEY) || '0', 10);
  if (!last) return 0;
  return Math.max(0, Math.ceil((COOLDOWN_MS - (Date.now() - last)) / 60000));
}
function consumeAIUse() {
  const used = parseInt(userStorage.getItem(AI_USES_KEY) || '0', 10);
  userStorage.setItem(AI_USES_KEY, String(used + 1));
  userStorage.setItem(AI_COOLDOWN_KEY, String(Date.now()));
}

export default function AIPanel({ getText, onInsert }) {
  const { profile } = useSanctum();
  const [open, setOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeAction, setActiveAction] = useState(null);
  const [, forceUpdate] = useState(0);

  const hasAI = (profile?.inventory || []).some(i => i.item_id === 'ai_assist' && i.quantity > 0);
  const usesLeft = getAIUsesLeft();
  const cooldownLeft = getAICooldownLeft();
  const canUse = usesLeft > 0 && cooldownLeft === 0;

  const runPrompt = async (promptFn, label) => {
    if (!canUse) {
      if (usesLeft <= 0) toast.error('No AI uses remaining. Purchase more from the Shop.');
      else toast.error(`AI on cooldown — ${cooldownLeft} min remaining.`);
      return;
    }
    const text = getText();
    if (!text.trim() && !customPrompt.trim()) {
      toast.error('Write something first!');
      return;
    }
    consumeAIUse();
    forceUpdate(n => n + 1);
    setLoading(true);
    setActiveAction(label);
    setResult('');
    const prompt = promptFn ? promptFn(text) : customPrompt;
    try {
      const res = await db.integrations.Core.InvokeLLM({ prompt });
      setResult(res);
    } catch (err) {
      toast.error('AI request failed. Please try again.');
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  const handleCustom = () => {
    if (!customPrompt.trim()) return;
    runPrompt(null, 'Custom');
  };

  if (!hasAI) {
    return (
      <div className="border-l border-border bg-card/60 backdrop-blur-sm flex flex-col w-11">
        <div
          className="w-full flex items-center justify-center px-3 py-3 text-muted-foreground/40 border-b border-border cursor-default"
          title="AI Writing Assistant — purchase from Shop to unlock"
        >
          <Lock className="w-4 h-4 flex-shrink-0" />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-2 p-2">
          <Wand2 className="w-4 h-4 text-muted-foreground/30" />
          <Link
            to="/Shop"
            className="text-[9px] text-muted-foreground/50 hover:text-sanctum-purple transition-colors text-center leading-tight"
            title="Go to Shop"
          >
            Unlock<br/>AI
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="border-l border-border bg-card/60 backdrop-blur-sm flex flex-col" style={{ width: open ? 320 : 44 }}>
      {/* Toggle */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-3 py-3 text-muted-foreground hover:text-sanctum-purple transition-colors border-b border-border"
        title="AI Writing Tools"
      >
        <Wand2 className="w-4 h-4 flex-shrink-0 text-sanctum-purple" />
        {open && <span className="text-xs font-medium text-sanctum-purple">AI Tools</span>}
        {open && <span className="text-[10px] ml-auto text-muted-foreground">{usesLeft} left</span>}
        {open && <ChevronDown className="w-3 h-3" />}
      </button>

      {open && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {/* Uses/cooldown status */}
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Quick Actions</p>
            <span className={`text-[10px] font-medium ${usesLeft <= 0 ? 'text-sanctum-red' : cooldownLeft > 0 ? 'text-sanctum-gold' : 'text-sanctum-green'}`}>
              {usesLeft <= 0 ? 'No uses left' : cooldownLeft > 0 ? `${cooldownLeft}min cooldown` : `${usesLeft}/${MAX_USES} uses`}
            </span>
          </div>
          {QUICK_ACTIONS.map(action => (
            <button
              key={action.label}
              onClick={() => runPrompt(action.prompt, action.label)}
              disabled={loading}
              className={`w-full text-left text-xs px-2.5 py-2 rounded-lg border transition-colors ${
                activeAction === action.label && loading
                  ? 'border-sanctum-purple/40 bg-sanctum-purple/10 text-sanctum-purple'
                  : 'border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {activeAction === action.label && loading ? (
                <span className="flex items-center gap-1.5"><Loader2 className="w-3 h-3 animate-spin" /> Thinking...</span>
              ) : action.label}
            </button>
          ))}

          {/* Custom prompt */}
          <div className="pt-2 border-t border-border">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-2">Custom Prompt</p>
            <Textarea
              value={customPrompt}
              onChange={e => setCustomPrompt(e.target.value)}
              placeholder="Ask the AI anything about your story..."
              className="text-xs min-h-[80px] bg-muted/40 border-border resize-none"
              onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) handleCustom(); }}
            />
            <Button
              size="sm"
              onClick={handleCustom}
              disabled={loading || !customPrompt.trim() || !canUse}
              className="w-full mt-2 bg-sanctum-purple hover:bg-sanctum-purple/90 text-white text-xs h-7"
            >
              {loading && activeAction === 'Custom' ? <><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Running...</> : <><Sparkles className="w-3 h-3 mr-1" /> Ask AI</>}
            </Button>
          </div>

          {/* Result */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="pt-2 border-t border-border"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Result</p>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { navigator.clipboard.writeText(result); toast.success('Copied!'); }}
                      className="text-muted-foreground hover:text-foreground p-1 rounded"
                      title="Copy result"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onInsert(result)}
                      className="text-xs px-2 py-0.5 rounded bg-sanctum-green/20 text-sanctum-green hover:bg-sanctum-green/30 border border-sanctum-green/30"
                      title="Insert into editor"
                    >
                      Insert
                    </button>
                  </div>
                </div>
                <div className="bg-muted/60 rounded-lg p-3 text-xs text-foreground leading-relaxed max-h-64 overflow-y-auto">
                  {result}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}