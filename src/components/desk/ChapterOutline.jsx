import React, { useState, useEffect, useCallback } from 'react';
import { ChevronRight, ChevronDown, BookOpen, Hash } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Detect heading level from an element's inline font-size style or tag name
function detectHeadingLevel(el) {
  if (!el || !el.tagName) return 0;
  const tag = el.tagName.toLowerCase();
  if (tag === 'h1') return 1;
  if (tag === 'h2') return 2;
  if (tag === 'h3') return 3;
  const fs = parseFloat(el.style?.fontSize || '0');
  if (fs >= 28) return 1;
  if (fs >= 20) return 2;
  if (fs >= 16 && (el.style?.fontWeight === 'bold' || el.style?.fontWeight === '700')) return 3;
  return 0;
}

// Find the nearest heading ancestor or self, walking up the DOM
function findHeadingSelfOrAncestor(el) {
  let node = el;
  while (node && node !== document.body && node.nodeType === 1) {
    const lvl = detectHeadingLevel(node);
    if (lvl > 0) return { el: node, level: lvl };
    node = node.parentElement;
  }
  return null;
}

// Collect all text nodes within a root, with their containing heading context
function collectTextNodesWithContext(editorEl) {
  const nodes = [];
  const walker = document.createTreeWalker(editorEl, NodeFilter.SHOW_TEXT, null, false);
  let textNode;
  while ((textNode = walker.nextNode())) {
    const text = textNode.textContent || '';
    if (!text.trim()) continue;
    // Find the closest heading element that contains this text node
    const heading = findHeadingSelfOrAncestor(textNode.parentElement);
    nodes.push({ textNode, text, heading });
  }
  return nodes;
}

// Build chapters by scanning text nodes in DOM order between heading boundaries
function parseChaptersFromDOM(editorEl) {
  if (!editorEl) return [];

  const textNodes = collectTextNodesWithContext(editorEl);
  if (textNodes.length === 0) return [];

  const chapters = [];
  let chapterIndex = 0;
  let current = null; // { id, title, level, words, domEl, headingNode }

  for (const { textNode, text, heading } of textNodes) {
    const wordCount = text.trim().split(/\s+/).length;

    if (heading && (heading.level === 1 || heading.level === 2)) {
      // Is this a NEW heading boundary? Only if it's different from the current chapter's heading node
      const headingNode = heading.el;
      const isNewHeading = !current || headingNode !== current.headingNode;

      if (isNewHeading) {
        // Push previous chapter
        if (current) chapters.push(current);
        chapterIndex++;
        current = {
          id: `ch-${chapterIndex}`,
          title: heading.el.textContent.trim().substring(0, 60) || `Chapter ${chapterIndex}`,
          level: heading.level,
          words: wordCount,
          domEl: heading.el,
          headingNode,
          index: chapterIndex,
        };
        continue;
      }
      // Same heading element (e.g. heading spans multiple text nodes) — add to current chapter
      if (current) {
        current.words += wordCount;
      }
    } else {
      // Non-heading text — add to current chapter, or accumulate as preamble
      if (current) {
        current.words += wordCount;
      } else {
        // Preamble: text before any heading — will become part of first chapter
        // Create a placeholder first chapter to collect preamble
        chapterIndex++;
        current = {
          id: `ch-${chapterIndex}`,
          title: 'Untitled',
          level: 1,
          words: wordCount,
          domEl: null,
          headingNode: null,
          index: chapterIndex,
        };
      }
    }
  }

  if (current) chapters.push(current);
  return chapters;
}

export default function ChapterOutline({ editorRef, totalWords }) {
  const [chapters, setChapters] = useState([]);
  const [collapsed, setCollapsed] = useState({});
  const [activeChapter, setActiveChapter] = useState(null);

  const refresh = useCallback(() => {
    if (!editorRef.current) return;
    setChapters(parseChaptersFromDOM(editorRef.current));
  }, [editorRef]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 800);
    return () => clearInterval(interval);
  }, [refresh]);

  const scrollToChapter = (ch) => {
    if (!editorRef.current) return;
    setActiveChapter(ch.id);
    // Use the stored domEl reference if available
    if (ch.domEl && ch.domEl.isConnected) {
      ch.domEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // Fallback: search for heading by title text
    const candidates = Array.from(editorRef.current.querySelectorAll('*'))
      .filter(el => {
        const lvl = detectHeadingLevel(el);
        return lvl === ch.level && el.textContent.trim().startsWith(ch.title);
      });
    const target = candidates[0];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleCollapse = (id) => {
    setCollapsed(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const totalPages = Math.max(1, Math.ceil(totalWords / 250));

  if (chapters.length === 0) {
    return (
      <div className="p-3 text-center">
        <BookOpen className="w-5 h-5 text-muted-foreground mx-auto mb-2 opacity-50" />
        <p className="text-xs text-muted-foreground leading-relaxed">Add headings (H1/H2) to build your outline</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-3 py-2 border-b border-border">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Outline</span>
          <Hash className="w-3 h-3 text-muted-foreground" />
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{totalWords}w</span>
          <span>{totalPages}pg</span>
        </div>
      </div>

      {/* Chapter list */}
      <div className="flex-1 overflow-y-auto py-1">
        {chapters.map((ch) => {
          const isCollapsed = collapsed[ch.id];
          const isActive = activeChapter === ch.id;
          return (
            <div key={ch.id}>
              <div
                className={`flex items-center gap-1.5 py-1.5 cursor-pointer group transition-colors hover:bg-muted/50 ${isActive ? 'bg-sanctum-green/10' : ''}`}
                style={{ paddingLeft: ch.level === 2 ? '1.5rem' : '0.75rem', paddingRight: '0.5rem' }}
              >
                <button
                  onClick={() => toggleCollapse(ch.id)}
                  className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
                >
                  {isCollapsed
                    ? <ChevronRight className="w-3 h-3" />
                    : <ChevronDown className="w-3 h-3" />}
                </button>
                <button
                  onClick={() => scrollToChapter(ch)}
                  className={`flex-1 text-left text-xs truncate transition-colors ${isActive ? 'text-sanctum-green font-medium' : 'text-foreground group-hover:text-foreground'}`}
                >
                  {ch.title}
                </button>
                <span className="text-xs text-muted-foreground flex-shrink-0 font-mono">{ch.words}w</span>
              </div>

              <AnimatePresence>
                {!isCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      style={{ paddingLeft: ch.level === 2 ? '3rem' : '2.25rem' }}
                      className="pb-1 pr-3"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-sanctum-green/50 transition-all"
                            style={{ width: `${Math.min((ch.words / Math.max(totalWords, 1)) * 100 * Math.max(chapters.length, 1), 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground font-mono">{Math.ceil(ch.words / 250)}pg</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}