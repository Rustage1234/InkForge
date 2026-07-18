import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

const PRESETS = [
  {
    id: 'continent',
    label: 'Continent',
    emoji: '🌍',
    description: 'A large landmass with varied terrain',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#86a96b';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.38, h * 0.42, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d6a2d';
      ctx.beginPath();
      ctx.ellipse(w * 0.38, h * 0.42, w * 0.1, h * 0.12, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b7355';
      ctx.beginPath();
      ctx.ellipse(w * 0.6, h * 0.38, w * 0.08, h * 0.09, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4a843';
      ctx.beginPath();
      ctx.ellipse(w * 0.55, h * 0.6, w * 0.07, h * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'islands',
    label: 'Island Chain',
    emoji: '🏝️',
    description: 'Scattered islands across the sea',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(0, 0, w, h);
      const islands = [
        [0.2, 0.3, 0.09, 0.07], [0.4, 0.2, 0.06, 0.05],
        [0.6, 0.35, 0.1, 0.08], [0.75, 0.22, 0.05, 0.04],
        [0.35, 0.6, 0.08, 0.06], [0.55, 0.7, 0.12, 0.09],
        [0.8, 0.65, 0.06, 0.05], [0.15, 0.7, 0.07, 0.06],
      ];
      islands.forEach(([cx, cy, rx, ry]) => {
        ctx.fillStyle = '#86a96b';
        ctx.beginPath();
        ctx.ellipse(w * cx, h * cy, w * rx, h * ry, Math.random(), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d6a2d';
        ctx.beginPath();
        ctx.ellipse(w * cx, h * cy - h * ry * 0.2, w * rx * 0.4, h * ry * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    },
  },
  {
    id: 'archipelago',
    label: 'Archipelago',
    emoji: '🗺️',
    description: 'Dense island cluster with water channels',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 20; i++) {
        const cx = 0.1 + Math.random() * 0.8;
        const cy = 0.1 + Math.random() * 0.8;
        const rx = 0.02 + Math.random() * 0.08;
        const ry = rx * (0.6 + Math.random() * 0.8);
        ctx.fillStyle = i % 3 === 0 ? '#8b7355' : i % 3 === 1 ? '#2d6a2d' : '#86a96b';
        ctx.beginPath();
        ctx.ellipse(w * cx, h * cy, w * rx, h * ry, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'blank',
    label: 'Blank Ocean',
    emoji: '🌊',
    description: 'Start with an empty ocean canvas',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'pangea',
    label: 'Pangea',
    emoji: '🌐',
    description: 'One massive connected supercontinent',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#86a96b';
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h * 0.5);
      ctx.bezierCurveTo(w * 0.1, h * 0.2, w * 0.5, h * 0.05, w * 0.85, h * 0.2);
      ctx.bezierCurveTo(w * 0.95, h * 0.4, w * 0.9, h * 0.75, w * 0.7, h * 0.9);
      ctx.bezierCurveTo(w * 0.45, h * 0.98, w * 0.2, h * 0.85, w * 0.15, h * 0.5);
      ctx.fill();
      ctx.fillStyle = '#2d6a2d';
      ctx.beginPath();
      ctx.ellipse(w * 0.4, h * 0.4, w * 0.12, h * 0.14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b7355';
      ctx.beginPath();
      ctx.ellipse(w * 0.65, h * 0.5, w * 0.1, h * 0.12, -0.2, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'grid',
    label: 'Grid Map',
    emoji: '📐',
    description: 'Blank canvas with faint grid lines',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x <= w; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    },
  },
];

export default function PresetPicker({ onSelect, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-bold text-foreground text-lg">Choose a World Preset</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Select a starting template or import an existing map</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 p-6">
          {PRESETS.map(p => (
            <button
              key={p.id}
              onClick={() => onSelect(p)}
              className="group flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-sanctum-green/50 hover:bg-sanctum-green/5 transition-all text-left"
            >
              <div className="w-full h-24 rounded-lg border border-border overflow-hidden flex items-center justify-center bg-muted">
                <PresetThumb preset={p} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground group-hover:text-sanctum-green transition-colors">{p.emoji} {p.label}</p>
                <p className="text-xs text-muted-foreground leading-snug">{p.description}</p>
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function PresetThumb({ preset }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!ref.current) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    preset.draw(ctx, canvas.width, canvas.height);
  }, [preset]);
  return <canvas ref={ref} width={200} height={96} className="w-full h-full" />;
}

export { PRESETS };