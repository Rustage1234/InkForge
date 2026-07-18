import React, { useState, useEffect, useRef } from 'react';
import {
  Bold, Italic, Underline, Strikethrough,
  Heading1, Heading2, Heading3,
  AlignLeft, AlignCenter, AlignRight,
  List, ListOrdered, Quote,
  Minus, Type, CaseSensitive, FileText
} from 'lucide-react';

const FONTS = [
  { label: 'Default', value: '' },
];

const SIZES = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

const ToolBtn = ({ onClick, title, active, children }) => (
  <button
    onMouseDown={e => { e.preventDefault(); onClick(); }}
    title={title}
    className={`w-7 h-7 flex items-center justify-center rounded text-xs transition-colors ${
      active
        ? 'bg-sanctum-green/20 text-sanctum-green'
        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
    }`}
  >
    {children}
  </button>
);

const Sep = () => <div className="w-px h-5 bg-border mx-1 flex-shrink-0" />;

/**
 * Applies a style to a saved range (not the live selection, since clicking the toolbar
 * loses the editor selection). Pass a Range object captured before focus left the editor.
 * If range is collapsed (no text selected), inserts a zero-width span so next typed chars
 * inherit the style — matching Google Docs "pending format" behaviour.
 */
function applyStyleToRange(styleProperty, styleValue, range, editorRef) {
  if (!range) return;

  const sel = window.getSelection();

  if (!range.collapsed) {
    // There IS a selection — wrap it in a span
    const span = document.createElement('span');
    span.style[styleProperty] = styleValue;
    try {
      range.surroundContents(span);
    } catch {
      const frag = range.extractContents();
      span.appendChild(frag);
      range.insertNode(span);
    }
    // Restore caret to end of inserted span
    const newRange = document.createRange();
    newRange.setStartAfter(span);
    newRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(newRange);
  } else {
    // No selection — insert zero-width span so next chars inherit the style
    const span = document.createElement('span');
    span.style[styleProperty] = styleValue;
    span.appendChild(document.createTextNode('\u200B'));
    range.insertNode(span);
    const newRange = document.createRange();
    newRange.setStart(span.firstChild, 1);
    newRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(newRange);
  }

  editorRef.current?.focus();
}

// Legacy wrapper kept for font family (which still works fine with live selection)
function applyStyleToSelection(styleProperty, styleValue, editorRef) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  applyStyleToRange(styleProperty, styleValue, sel.getRangeAt(0).cloneRange(), editorRef);
}

export default function WritingToolbar({ editorRef, dropCap, onDropCapToggle }) {
  const [font, setFont] = useState('');
  const [fontSize, setFontSize] = useState('');
  // Saved selection range — captured when focus leaves the editor
  const savedRangeRef = useRef(null);
  // Prevent the cursor-sync from overwriting what the user typed
  const suppressSyncRef = useRef(false);

  // Save the current selection whenever the user interacts with the editor
  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  // Keep font size display in sync with cursor/selection position
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const updateSize = () => {
      saveSelection();
      if (suppressSyncRef.current) return;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const node = sel.getRangeAt(0).startContainer;
      const el2 = node.nodeType === 3 ? node.parentElement : node;
      const computed = window.getComputedStyle(el2).fontSize;
      const px = computed ? parseInt(computed) : '';
      setFontSize(px ? String(px) : '');
    };
    el.addEventListener('keyup', updateSize);
    el.addEventListener('mouseup', updateSize);
    el.addEventListener('keydown', saveSelection);
    return () => {
      el.removeEventListener('keyup', updateSize);
      el.removeEventListener('mouseup', updateSize);
      el.removeEventListener('keydown', saveSelection);
    };
  }, [editorRef]);

  const exec = (cmd, value = null) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
  };

  // Apply an inline heading style to selected characters only (character-level, not block-level)
  // Uses absolute px sizes so values are constant regardless of parent nesting
  const applyInlineHeading = (sizePx, bold = true) => {
    const range = savedRangeRef.current || (() => {
      const sel = window.getSelection();
      return sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
    })();
    if (!range) return;
    const span = document.createElement('span');
    span.style.fontSize = sizePx;
    if (bold) span.style.fontWeight = 'bold';
    // No lineHeight override — avoids caret misplacement in browsers
    if (!range.collapsed) {
      try { range.surroundContents(span); } catch {
        const frag = range.extractContents();
        span.appendChild(frag);
        range.insertNode(span);
      }
      const newRange = document.createRange();
      newRange.setStartAfter(span);
      newRange.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(newRange);
    } else {
      // Insert a zero-width space inside the styled span so next typed chars inherit the style.
      span.appendChild(document.createTextNode('\u200B'));
      range.insertNode(span);
      // Place caret at offset 1 (after \u200B) inside the span's text node.
      // This ensures the browser renders the caret at the correct visual position
      // matching the span's font size, not the surrounding smaller text.
      const textNode = span.firstChild;
      const newRange = document.createRange();
      newRange.setStart(textNode, 1);
      newRange.setEnd(textNode, 1);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(newRange);
    }
    editorRef.current?.focus();
  };

  const applyFont = (value) => {
    setFont(value);
    const range = savedRangeRef.current || (() => {
      const sel = window.getSelection();
      return sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
    })();
    if (range) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      applyStyleToRange('fontFamily', value || 'inherit', range, editorRef);
    }
    editorRef.current?.focus();
  };

  const applySize = (value) => {
    setFontSize(value);
    if (value && Number(value) > 0) {
      // Track previous size to detect a decrease and scroll back to top
      const prevSize = parseInt(fontSize) || 0;
      const nextSize = Number(value);

      // Restore the saved range so we apply to the correct selection
      const range = savedRangeRef.current || (() => {
        const sel = window.getSelection();
        return sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
      })();
      if (range) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
      applyStyleToRange('fontSize', value + 'px', savedRangeRef.current, editorRef);

      // If font size was reduced, scroll the writing area back to the top
      if (prevSize > 0 && nextSize < prevSize) {
        const writingArea = editorRef.current?.closest('.overflow-y-auto');
        if (writingArea) writingArea.scrollTop = 0;
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-border bg-card/80 backdrop-blur-sm overflow-x-auto">

      {/* Font Family */}
      <select
        value={font}
        onChange={e => applyFont(e.target.value)}
        onMouseDown={e => e.stopPropagation()}
        title="Font Family"
        style={{ fontFamily: font || 'inherit' }}
        className="h-7 text-xs bg-muted border border-border rounded px-1.5 text-foreground focus:outline-none cursor-pointer max-w-[130px]"
      >
        {FONTS.map(f => (
          <option key={f.label} value={f.value} style={{ fontFamily: f.value || 'inherit' }}>{f.label}</option>
        ))}
      </select>

      {/* Font Size — shows current size at cursor, like Google Docs */}
      <input
        type="number"
        value={fontSize}
        min={6}
        max={400}
        placeholder="Size"
        onMouseDown={e => e.stopPropagation()}
        onChange={e => setFontSize(e.target.value)}
        onFocus={() => { suppressSyncRef.current = true; }}
        onBlur={e => {
          const v = e.target.value;
          if (v && Number(v) >= 6) applySize(v);
          // Keep suppressed briefly so focus returning to editor doesn't trigger updateSize and reset the value
          setTimeout(() => { suppressSyncRef.current = false; }, 200);
        }}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const v = e.target.value;
            if (v && Number(v) >= 6) applySize(v);
          }
        }}
        className="h-7 w-14 text-xs bg-muted border border-border rounded px-1.5 text-muted-foreground hover:text-foreground focus:outline-none cursor-pointer ml-1 text-center"
      />

      <Sep />

      {/* Headings — inline/character-level, absolute px so sizes never compound */}
      <ToolBtn onClick={() => applyInlineHeading('32px')} title="Heading 1"><Heading1 className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => applyInlineHeading('24px')} title="Heading 2"><Heading2 className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => applyInlineHeading('18px')} title="Heading 3"><Heading3 className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => applyInlineHeading('14px', false)} title="Normal text"><Type className="w-3.5 h-3.5" /></ToolBtn>

      <Sep />

      {/* Inline */}
      <ToolBtn onClick={() => exec('bold')} title="Bold"><Bold className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('italic')} title="Italic"><Italic className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('underline')} title="Underline"><Underline className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('strikeThrough')} title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></ToolBtn>

      <Sep />

      {/* Align */}
      <ToolBtn onClick={() => exec('justifyLeft')} title="Align Left"><AlignLeft className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('justifyCenter')} title="Center"><AlignCenter className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('justifyRight')} title="Align Right"><AlignRight className="w-3.5 h-3.5" /></ToolBtn>

      <Sep />

      {/* Lists */}
      <ToolBtn onClick={() => exec('insertUnorderedList')} title="Bullet List"><List className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('insertOrderedList')} title="Numbered List"><ListOrdered className="w-3.5 h-3.5" /></ToolBtn>
      <ToolBtn onClick={() => exec('formatBlock', 'blockquote')} title="Blockquote"><Quote className="w-3.5 h-3.5" /></ToolBtn>

      <Sep />

      <ToolBtn onClick={() => exec('insertHorizontalRule')} title="Divider"><Minus className="w-3.5 h-3.5" /></ToolBtn>

      <ToolBtn
        onClick={() => {
          const el = editorRef.current;
          if (!el) return;
          el.focus();
          document.execCommand('insertHTML', false,
            '<div style="page-break-after:always;border-top:2px dashed rgba(255,255,255,0.15);margin:24px 0;position:relative;" contenteditable="false"><span style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:currentColor;color:inherit;font-size:10px;padding:0 8px;opacity:0.4;pointer-events:none;">— page break —</span></div><br>'
          );
        }}
        title="Page Break (PDF)"
      >
        <FileText className="w-3.5 h-3.5" />
      </ToolBtn>

      <Sep />

      {/* Drop Cap */}
      <ToolBtn onClick={onDropCapToggle} title="Drop Cap" active={dropCap}>
        <CaseSensitive className="w-3.5 h-3.5" />
      </ToolBtn>
    </div>
  );
}