import React from 'react';
import { motion } from 'framer-motion';
import {
  MousePointer2, Pencil, Eraser, MapPin, Sword, Layers,
  ZoomIn, ZoomOut, Grid3X3, Undo2, Redo2, Download, Upload,
  Trash2, Mountain, Trees, Droplets, Sun, Waves
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const TERRAIN_COLORS = [
  { id: 'water',    label: 'Water',     color: '#3b82f6', icon: Waves },
  { id: 'deep',     label: 'Deep Sea',  color: '#1e3a5f', icon: Droplets },
  { id: 'land',     label: 'Land',      color: '#86a96b', icon: Sun },
  { id: 'forest',   label: 'Forest',    color: '#2d6a2d', icon: Trees },
  { id: 'mountain', label: 'Mountain',  color: '#8b7355', icon: Mountain },
  { id: 'desert',   label: 'Desert',    color: '#d4a843', icon: Sun },
  { id: 'snow',     label: 'Snow',      color: '#e8f4f8', icon: Mountain },
  { id: 'swamp',    label: 'Swamp',     color: '#4a5c3a', icon: Trees },
  { id: 'custom',   label: 'Custom',    color: null,      icon: Pencil },
];

const BRUSH_SIZES = [4, 10, 20, 40, 70];

export default function MapToolbar({
  tool, setTool, terrainColor, setTerrainColor,
  brushSize, setBrushSize, customColor, setCustomColor,
  showGrid, setShowGrid, onUndo, onRedo, onExport, onImport,
  onZoomIn, onZoomOut, canUndo, canRedo, layers, toggleLayer,
  showLayers, setShowLayers, activeLayer, setActiveLayer
}) {
  const tools = [
    { id: 'select',   label: 'Select',   icon: MousePointer2 },
    { id: 'paint',    label: 'Paint',    icon: Pencil },
    { id: 'erase',    label: 'Erase',    icon: Eraser },
    { id: 'location', label: 'Location', icon: MapPin },
    { id: 'monster',  label: 'Monster Zone', icon: Sword },
  ];

  const layerList = [
    { id: 'terrain',   label: 'Terrain',    color: '#86a96b' },
    { id: 'political', label: 'Political',  color: '#a855f7' },
    { id: 'locations', label: 'Locations',  color: '#f59e0b' },
    { id: 'monsters',  label: 'Monsters',   color: '#ef4444' },
  ];

  return (
    <div className="w-56 flex-shrink-0 bg-card border-r border-border flex flex-col gap-0 overflow-y-auto">
      {/* Tools */}
      <div className="p-3 border-b border-border">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tools</p>
        <div className="grid grid-cols-2 gap-1.5">
          {tools.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTool(id)}
              title={label}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tool === id
                  ? 'bg-sanctum-green/20 text-sanctum-green border border-sanctum-green/30'
                  : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
          </div>
          </div>

      {/* Terrain Colors */}
      {(tool === 'paint') && (
        <div className="p-3 border-b border-border">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Terrain</p>
          <div className="grid grid-cols-3 gap-1.5">
            {TERRAIN_COLORS.map(t => (
              <button
                key={t.id}
                onClick={() => { if (t.id !== 'custom') setTerrainColor(t.color); }}
                title={t.label}
                className={`flex flex-col items-center gap-1 p-1.5 rounded-lg text-[10px] transition-all ${
                  (t.id !== 'custom' && terrainColor === t.color) || (t.id === 'custom' && terrainColor === customColor)
                    ? 'ring-2 ring-sanctum-green bg-sanctum-green/10'
                    : 'hover:bg-secondary'
                }`}
              >
                {t.id === 'custom' ? (
                  <input
                    type="color"
                    value={customColor}
                    onChange={e => { setCustomColor(e.target.value); setTerrainColor(e.target.value); }}
                    className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    title="Custom color"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-md border border-border" style={{ background: t.color }} />
                )}
                <span className="text-muted-foreground leading-none">{t.label}</span>
              </button>
            ))}
          </div>
          {/* Brush Size */}
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-3 mb-2">Brush Size</p>
          <div className="flex gap-1.5 flex-wrap">
            {BRUSH_SIZES.map(s => (
              <button
                key={s}
                onClick={() => setBrushSize(s)}
                title={`${s}px`}
                className={`rounded-full border flex items-center justify-center transition-all ${brushSize === s ? 'border-sanctum-green bg-sanctum-green/10' : 'border-border hover:border-muted-foreground'}`}
                style={{ width: 28, height: 28 }}
              >
                <div className="rounded-full bg-foreground/60" style={{ width: Math.min(s * 0.4 + 3, 18), height: Math.min(s * 0.4 + 3, 18) }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Layers */}
      <div className="p-3 border-b border-border">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Layers</p>
        <div className="space-y-1">
          {layerList.map(l => (
            <div key={l.id} className="flex items-center gap-2">
              <button
                onClick={() => toggleLayer(l.id)}
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors flex-shrink-0 ${
                  layers[l.id] ? 'border-transparent' : 'border-border bg-transparent'
                }`}
                style={layers[l.id] ? { background: l.color } : {}}
              >
                {layers[l.id] && <span className="text-white text-[9px]">✓</span>}
              </button>
              <button
                onClick={() => setActiveLayer(l.id)}
                className={`flex-1 text-left text-xs py-1 px-2 rounded transition-colors ${
                  activeLayer === l.id ? 'bg-secondary text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {l.label}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="p-3 space-y-1.5">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Actions</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={onUndo} disabled={!canUndo} title="Undo" className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button onClick={onRedo} disabled={!canRedo} title="Redo" className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
            <Redo2 className="w-3.5 h-3.5" /> Redo
          </button>
          <button onClick={onZoomIn} title="Zoom In" className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ZoomIn className="w-3.5 h-3.5" /> Zoom+
          </button>
          <button onClick={onZoomOut} title="Zoom Out" className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ZoomOut className="w-3.5 h-3.5" /> Zoom-
          </button>
          <button onClick={() => setShowGrid(g => !g)} title="Toggle Grid" className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-colors ${showGrid ? 'bg-sanctum-blue/20 text-sanctum-blue' : 'bg-muted text-muted-foreground hover:text-foreground'}`}>
            <Grid3X3 className="w-3.5 h-3.5" /> Grid
          </button>
          <button onClick={onExport} title="Export" className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>
    </div>
  );
}