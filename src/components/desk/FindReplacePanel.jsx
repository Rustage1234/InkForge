import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, ChevronUp, ChevronDown, CaseSensitive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';

/**
 * Collects all Text nodes inside `root` in document order.
 */
function getTextNodes(root) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let node;
  while ((node = walker.nextNode())) nodes.push(node);
  return nodes;
}

/**
 * Find all matches of `query` in the editor's plain text, returning
 * { nodeIndex, offset } pairs mapped against the flat text nodes list.
 */
function findMatches(textNodes, query, matchCase) {
  if (!query) return [];
  const matches = [];
  const q = matchCase ? query : query.toLowerCase();

  for (let ni = 0; ni < textNodes.length; ni++) {
    const raw = textNodes[ni].textContent;
    const src = matchCase ? raw : raw.toLowerCase();
    let offset = 0;
    while (offset <= src.length - q.length) {
      const idx = src.indexOf(q, offset);
      if (idx === -1) break;
      matches.push({ nodeIndex: ni, offset: idx });
      offset = idx + 1;
    }
  }
  return matches;
}

/**
 * Highlight a single match by selecting it in the browser.
 */
function highlightMatch(textNodes, match, queryLen) {
  if (!match || !textNodes[match.nodeIndex]) return;
  try {
    const range = document.createRange();
    range.setStart(textNodes[match.nodeIndex], match.offset);
    range.setEnd(textNodes[match.nodeIndex], match.offset + queryLen);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    // Scroll match into view
    const rect = range.getBoundingClientRect();
    if (rect) {
      const node = textNodes[match.nodeIndex].parentElement;
      node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  } catch {}
}

export default function FindReplacePanel({ editorRef, onClose }) {
  const [query, setQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [matches, setMatches] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const queryRef = useRef(query);
  const matchCaseRef = useRef(matchCase);

  queryRef.current = query;
  matchCaseRef.current = matchCase;

  const refresh = useCallback((q = query, mc = matchCase) => {
    const el = editorRef.current;
    if (!el) return [];
    const nodes = getTextNodes(el);
    const found = findMatches(nodes, q, mc);
    setMatches(found);
    setCurrentIdx(prev => (found.length > 0 ? Math.min(prev, found.length - 1) : 0));
    return found;
  }, [editorRef, query, matchCase]);

  // Re-run search whenever query or matchCase changes — do NOT highlight (would steal focus)
  useEffect(() => {
    refresh(query, matchCase);
    setCurrentIdx(0);
  }, [query, matchCase]);

  const goNext = () => {
    if (!matches.length) return;
    const next = (currentIdx + 1) % matches.length;
    setCurrentIdx(next);
    const nodes = getTextNodes(editorRef.current);
    highlightMatch(nodes, matches[next], query.length);
  };

  const goPrev = () => {
    if (!matches.length) return;
    const prev = (currentIdx - 1 + matches.length) % matches.length;
    setCurrentIdx(prev);
    const nodes = getTextNodes(editorRef.current);
    highlightMatch(nodes, matches[prev], query.length);
  };

  const replaceCurrent = () => {
    const el = editorRef.current;
    if (!el || !matches.length || !query) return;
    const nodes = getTextNodes(el);
    const match = matches[currentIdx];
    if (!nodes[match.nodeIndex]) return;
    const node = nodes[match.nodeIndex];
    const before = node.textContent.slice(0, match.offset);
    const after = node.textContent.slice(match.offset + query.length);
    node.textContent = before + replaceText + after;
    // Re-index after DOM change
    const updated = refresh(query, matchCase);
    const next = Math.min(currentIdx, updated.length - 1);
    setCurrentIdx(Math.max(0, next));
    if (updated.length > 0) {
      const newNodes = getTextNodes(el);
      highlightMatch(newNodes, updated[Math.max(0, next)], query.length);
    }
  };

  const replaceAll = () => {
    const el = editorRef.current;
    if (!el || !query) return;
    // Walk nodes in reverse to avoid offset shift issues
    const nodes = getTextNodes(el);
    const found = findMatches(nodes, query, matchCase);
    // Group by node, process in reverse order within each node
    const byNode = new Map();
    for (const m of found) {
      if (!byNode.has(m.nodeIndex)) byNode.set(m.nodeIndex, []);
      byNode.get(m.nodeIndex).push(m.offset);
    }
    byNode.forEach((offsets, ni) => {
      const node = nodes[ni];
      if (!node) return;
      // Process offsets in reverse so indices don't shift
      offsets.sort((a, b) => b - a);
      let text = node.textContent;
      for (const off of offsets) {
        text = text.slice(0, off) + replaceText + text.slice(off + query.length);
      }
      node.textContent = text;
    });
    setMatches([]);
    setCurrentIdx(0);
  };

  // Keyboard: Enter = next, Shift+Enter = prev, Escape = close
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.shiftKey ? goPrev() : goNext();
    }
  };

  const countLabel = matches.length === 0
    ? (query ? '0 matches' : '')
    : `${currentIdx + 1} of ${matches.length}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.15 }}
      className="border-b border-border bg-card/95 backdrop-blur-sm px-3 py-2 flex flex-wrap items-center gap-2"
      onKeyDown={handleKeyDown}
    >
      {/* Find row */}
      <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
        <Input
          autoFocus
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Find…"
          className="h-7 text-xs bg-background w-full"
        />
        {/* Match case toggle */}
        <button
          title="Match Case"
          onClick={() => setMatchCase(mc => !mc)}
          className={`w-7 h-7 flex items-center justify-center rounded text-xs flex-shrink-0 transition-colors border ${
            matchCase
              ? 'bg-sanctum-green/20 text-sanctum-green border-sanctum-green/30'
              : 'text-muted-foreground hover:text-foreground border-border'
          }`}
        >
          <CaseSensitive className="w-3.5 h-3.5" />
        </button>
        {/* Counter */}
        <span className="text-xs text-muted-foreground font-mono whitespace-nowrap min-w-[52px] text-right">
          {countLabel}
        </span>
        {/* Prev / Next */}
        <button onClick={goPrev} disabled={!matches.length} title="Previous (Shift+Enter)"
          className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button onClick={goNext} disabled={!matches.length} title="Next (Enter)"
          className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Replace row */}
      <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
        <Input
          value={replaceText}
          onChange={e => setReplaceText(e.target.value)}
          placeholder="Replace with…"
          className="h-7 text-xs bg-background w-full"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={replaceCurrent}
          disabled={!matches.length}
          className="h-7 text-xs px-2 flex-shrink-0"
        >
          Replace
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={replaceAll}
          disabled={!matches.length}
          className="h-7 text-xs px-2 flex-shrink-0"
        >
          All
        </Button>
      </div>

      {/* Close */}
      <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}