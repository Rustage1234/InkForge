import React, { useState } from 'react';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const PRESET_STATS = [
  { label: 'Strength',      color: '#f87171', max: 10 },
  { label: 'Intelligence',  color: '#60a5fa', max: 10 },
  { label: 'Charisma',      color: '#c084fc', max: 10 },
  { label: 'Agility',       color: '#4ade80', max: 10 },
  { label: 'Wisdom',        color: '#facc15', max: 10 },
  { label: 'Faction Rep',   color: '#fb923c', max: 100 },
];

export function StatBlockEditor({ stats = [], onChange }) {
  const [newLabel, setNewLabel] = useState('');

  const update = (idx, patch) => {
    const next = stats.map((s, i) => i === idx ? { ...s, ...patch } : s);
    onChange(next);
  };

  const remove = (idx) => onChange(stats.filter((_, i) => i !== idx));

  const addPreset = (preset) => {
    if (stats.find(s => s.label === preset.label)) return;
    onChange([...stats, { label: preset.label, value: 5, max: preset.max, color: preset.color }]);
  };

  const addCustom = () => {
    const label = newLabel.trim();
    if (!label) return;
    onChange([...stats, { label, value: 5, max: 10, color: '#94a3b8' }]);
    setNewLabel('');
  };

  return (
    <div>
      {/* Preset chips */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {PRESET_STATS.map(p => {
          const exists = stats.find(s => s.label === p.label);
          return (
            <button
              key={p.label}
              onClick={() => addPreset(p)}
              disabled={!!exists}
              className="text-xs px-2 py-0.5 rounded-full border transition-opacity"
              style={{ borderColor: p.color + '66', color: p.color, background: p.color + '15', opacity: exists ? 0.35 : 1 }}
            >
              + {p.label}
            </button>
          );
        })}
      </div>

      {/* Stat rows */}
      <div className="space-y-2 mb-3">
        {stats.map((stat, idx) => (
          <div key={idx} className="flex items-center gap-2">
            {/* Color dot */}
            <input type="color" value={stat.color} onChange={e => update(idx, { color: e.target.value })}
              className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent flex-shrink-0" title="Stat color" />
            {/* Label */}
            <Input value={stat.label} onChange={e => update(idx, { label: e.target.value })}
              className="h-7 text-xs bg-muted border-muted w-28 flex-shrink-0" />
            {/* Bar */}
            <div className="flex-1 relative h-5 bg-muted rounded overflow-hidden">
              <div className="h-full rounded transition-all" style={{ width: `${(stat.value / stat.max) * 100}%`, background: stat.color }} />
            </div>
            {/* Value */}
            <input type="number" value={stat.value} min={0} max={stat.max}
              onChange={e => update(idx, { value: Math.min(stat.max, Math.max(0, Number(e.target.value))) })}
              className="w-10 h-7 text-xs text-center bg-muted border border-border rounded text-foreground" />
            <span className="text-xs text-muted-foreground w-8">/{stat.max}</span>
            <input type="number" value={stat.max} min={1}
              onChange={e => update(idx, { max: Math.max(1, Number(e.target.value)) })}
              className="w-10 h-7 text-xs text-center bg-muted border border-border rounded text-muted-foreground" title="Max value" />
            <button onClick={() => remove(idx)} className="text-muted-foreground hover:text-destructive">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Add custom */}
      <div className="flex gap-2">
        <Input value={newLabel} onChange={e => setNewLabel(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCustom())}
          placeholder="Custom stat name..." className="h-7 text-xs bg-muted border-muted flex-1" />
        <Button size="sm" variant="outline" onClick={addCustom} className="h-7 text-xs">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add
        </Button>
      </div>
    </div>
  );
}

// Mini read-only stat display for cards/graph
export function StatBlockMini({ stats = [] }) {
  if (!stats.length) return null;
  return (
    <div className="space-y-1 mt-2">
      {stats.map((stat, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground w-16 truncate flex-shrink-0">{stat.label}</span>
          <div className="flex-1 h-1.5 bg-muted rounded overflow-hidden">
            <div className="h-full rounded" style={{ width: `${(stat.value / stat.max) * 100}%`, background: stat.color }} />
          </div>
          <span className="text-[10px] font-mono" style={{ color: stat.color }}>{stat.value}</span>
        </div>
      ))}
    </div>
  );
}