import React, { useState } from 'react';
import { X, BookOpen, Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

const BG_OPTIONS = [
  { label: 'Dark', value: '#0d1117', text: '#e2e8f0' },
  { label: 'Parchment', value: '#f5f0e8', text: '#3d2b1f' },
  { label: 'Sepia', value: '#fdf6e3', text: '#5c4c3a' },
  { label: 'White', value: '#ffffff', text: '#1a1a1a' },
  { label: 'Night', value: '#1a1a2e', text: '#e0d7ff' },
];

export default function ReadingMode({ project, onClose }) {
  const [fontSize, setFontSize] = useState(18);
  const [bg, setBg] = useState(BG_OPTIONS[0]);

  const html = project.content || '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: bg.value, color: bg.text }}
    >
      {/* Minimal toolbar */}
      <div
        className="flex items-center justify-between px-6 py-3 border-b"
        style={{ borderColor: bg.text + '22', background: bg.value }}
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 opacity-60" />
          <span className="text-sm font-semibold opacity-80">{project.title}</span>
        </div>

        <div className="flex items-center gap-4">
          {/* Font size */}
          <div className="flex items-center gap-2">
            <button onClick={() => setFontSize(s => Math.max(12, s - 2))} className="opacity-60 hover:opacity-100 transition-opacity">
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono opacity-60 w-8 text-center">{fontSize}px</span>
            <button onClick={() => setFontSize(s => Math.min(32, s + 2))} className="opacity-60 hover:opacity-100 transition-opacity">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Background picker */}
          <div className="flex items-center gap-1.5">
            {BG_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setBg(opt)}
                title={opt.label}
                className="w-5 h-5 rounded-full border-2 transition-all"
                style={{
                  background: opt.value,
                  borderColor: bg.value === opt.value ? opt.text : 'transparent',
                  boxShadow: bg.value === opt.value ? `0 0 0 1px ${opt.text}44` : undefined,
                }}
              />
            ))}
          </div>

          <button onClick={onClose} className="opacity-60 hover:opacity-100 transition-opacity ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Reading content */}
      <div className="flex-1 overflow-y-auto">
        <div
          className="max-w-2xl mx-auto px-6 py-12 leading-relaxed"
          style={{ fontSize: fontSize + 'px', color: bg.text, fontFamily: 'Georgia, serif', lineHeight: 1.9 }}
        >
          {html ? (
            <div dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <p className="opacity-40 italic text-center mt-20">No content in this project yet.</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}