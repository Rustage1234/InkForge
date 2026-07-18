import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Sword, Save, Trash2, Plus, ChevronDown, ChevronUp } from 'lucide-react';

const DIFFICULTIES = [
  { id: 'trivial',    label: 'Trivial',    color: '#86a96b' },
  { id: 'easy',       label: 'Easy',       color: '#3b82f6' },
  { id: 'medium',     label: 'Medium',     color: '#f59e0b' },
  { id: 'hard',       label: 'Hard',       color: '#ef4444' },
  { id: 'legendary',  label: 'Legendary',  color: '#a855f7' },
];

const BEHAVIORS = ['Passive', 'Neutral', 'Aggressive', 'Territorial', 'Pack Hunter', 'Ambush'];
const RARITIES = ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary'];

export default function MonsterPanel({ zone, monsterTypes, onSaveZone, onDeleteZone, onSaveMonsterType, onDeleteMonsterType, onClose }) {
  const [tab, setTab] = useState('zone'); // 'zone' | 'bestiary'
  const [zoneForm, setZoneForm] = useState({
    name: zone?.name || 'Danger Zone',
    color: zone?.color || '#ef444466',
    monster_ids: zone?.monster_ids || [],
    spawn_rate: zone?.spawn_rate || 'medium',
    rarity: zone?.rarity || 'Uncommon',
  });
  const [newMonster, setNewMonster] = useState({ name: '', description: '', difficulty: 'medium', behavior: 'Aggressive', rarity: 'Common' });
  const [expandedMonster, setExpandedMonster] = useState(null);

  const handleSaveZone = () => {
    onSaveZone({ ...zone, ...zoneForm });
  };

  const handleAddMonster = () => {
    if (!newMonster.name.trim()) return;
    onSaveMonsterType({ ...newMonster, id: `m_${Date.now()}` });
    setNewMonster({ name: '', description: '', difficulty: 'medium', behavior: 'Aggressive', rarity: 'Common' });
  };

  const toggleMonsterInZone = (mId) => {
    setZoneForm(f => ({
      ...f,
      monster_ids: f.monster_ids.includes(mId)
        ? f.monster_ids.filter(id => id !== mId)
        : [...f.monster_ids, mId],
    }));
  };

  return (
    <div className="absolute right-4 top-4 z-30 w-80 bg-card border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Sword className="w-4 h-4 text-sanctum-red" />
          <span className="font-semibold text-sm text-foreground">Monster Zones</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {['zone', 'bestiary'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-medium transition-colors capitalize ${tab === t ? 'text-sanctum-red border-b-2 border-sanctum-red' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {t === 'zone' ? 'Zone Settings' : 'Bestiary'}
          </button>
        ))}
      </div>

      <div className="p-4 overflow-y-auto max-h-[70vh] space-y-3">
        {tab === 'zone' && (
          <>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Zone Name</label>
              <Input value={zoneForm.name} onChange={e => setZoneForm(f => ({ ...f, name: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Zone Color (overlay)</label>
              <div className="flex items-center gap-2">
                <input type="color" value={zoneForm.color.slice(0,7)} onChange={e => setZoneForm(f => ({ ...f, color: e.target.value + '66' }))} className="w-8 h-8 rounded border border-border cursor-pointer" />
                <span className="text-xs text-muted-foreground">{zoneForm.color}</span>
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Spawn Rate</label>
              <div className="flex gap-1.5 flex-wrap">
                {['rare', 'low', 'medium', 'high', 'swarm'].map(r => (
                  <button key={r} onClick={() => setZoneForm(f => ({ ...f, spawn_rate: r }))} className={`px-2 py-1 rounded text-xs capitalize transition-colors ${zoneForm.spawn_rate === r ? 'bg-sanctum-red/20 text-sanctum-red border border-sanctum-red/40' : 'bg-muted text-muted-foreground hover:text-foreground'}`}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Rarity</label>
              <div className="flex gap-1.5 flex-wrap">
                {RARITIES.map(r => (
                  <button key={r} onClick={() => setZoneForm(f => ({ ...f, rarity: r }))} className={`px-2 py-1 rounded text-xs transition-colors ${zoneForm.rarity === r ? 'bg-sanctum-purple/20 text-sanctum-purple border border-sanctum-purple/40' : 'bg-muted text-muted-foreground hover:text-foreground'}`}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-2 block">Assign Monsters ({zoneForm.monster_ids.length} selected)</label>
              {monsterTypes.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">Add monsters in the Bestiary tab first.</p>
              ) : (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {monsterTypes.map(m => {
                    const diff = DIFFICULTIES.find(d => d.id === m.difficulty);
                    return (
                      <button key={m.id} onClick={() => toggleMonsterInZone(m.id)} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors text-left ${zoneForm.monster_ids.includes(m.id) ? 'bg-sanctum-red/10 border border-sanctum-red/30' : 'bg-muted hover:bg-secondary'}`}>
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: diff?.color || '#888' }} />
                        <span className="flex-1 text-foreground">{m.name}</span>
                        <span className="text-muted-foreground capitalize">{m.difficulty}</span>
                        {zoneForm.monster_ids.includes(m.id) && <span className="text-sanctum-green">✓</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="flex gap-2 pt-1">
              <Button size="sm" onClick={handleSaveZone} className="flex-1 bg-sanctum-red/80 hover:bg-sanctum-red text-white h-8 text-xs">
                <Save className="w-3.5 h-3.5 mr-1" /> Save Zone
              </Button>
              {zone?.id && (
                <Button size="sm" variant="destructive" onClick={() => onDeleteZone(zone.id)} className="h-8 px-2 text-xs">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </>
        )}

        {tab === 'bestiary' && (
          <>
            {/* Existing monsters */}
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {monsterTypes.length === 0 && <p className="text-xs text-muted-foreground italic text-center py-4">No monsters defined yet.</p>}
              {monsterTypes.map(m => {
                const diff = DIFFICULTIES.find(d => d.id === m.difficulty);
                const expanded = expandedMonster === m.id;
                return (
                  <div key={m.id} className="border border-border rounded-lg overflow-hidden">
                    <button onClick={() => setExpandedMonster(expanded ? null : m.id)} className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-secondary transition-colors">
                      <div className="w-2 h-2 rounded-full" style={{ background: diff?.color || '#888' }} />
                      <span className="flex-1 text-left font-medium text-foreground">{m.name}</span>
                      <span className="text-muted-foreground capitalize">{m.difficulty}</span>
                      {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                    {expanded && (
                      <div className="px-3 pb-3 text-xs text-muted-foreground space-y-1 border-t border-border pt-2">
                        <p>{m.description || 'No description.'}</p>
                        <p><span className="text-foreground">Behavior:</span> {m.behavior}</p>
                        <p><span className="text-foreground">Rarity:</span> {m.rarity}</p>
                        <button onClick={() => onDeleteMonsterType(m.id)} className="text-destructive hover:underline mt-1 flex items-center gap-1">
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add new monster */}
            <div className="border-t border-border pt-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Add Monster</p>
              <Input value={newMonster.name} onChange={e => setNewMonster(m => ({ ...m, name: e.target.value }))} placeholder="Monster name" className="h-8 text-sm" />
              <textarea value={newMonster.description} onChange={e => setNewMonster(m => ({ ...m, description: e.target.value }))} placeholder="Description" rows={2} className="w-full text-sm bg-background border border-input rounded-md px-3 py-1.5 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring" />
              <div className="flex gap-2">
                <div className="flex-1">
                  <p className="text-[10px] text-muted-foreground mb-1">Difficulty</p>
                  <div className="flex gap-1 flex-wrap">
                    {DIFFICULTIES.map(d => (
                      <button key={d.id} onClick={() => setNewMonster(m => ({ ...m, difficulty: d.id }))} className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${newMonster.difficulty === d.id ? 'text-white' : 'bg-muted text-muted-foreground'}`} style={newMonster.difficulty === d.id ? { background: d.color } : {}}>
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground mb-1">Behavior</p>
                <div className="flex gap-1 flex-wrap">
                  {BEHAVIORS.map(b => (
                    <button key={b} onClick={() => setNewMonster(m => ({ ...m, behavior: b }))} className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${newMonster.behavior === b ? 'bg-sanctum-red/20 text-sanctum-red' : 'bg-muted text-muted-foreground'}`}>
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <Button size="sm" onClick={handleAddMonster} disabled={!newMonster.name.trim()} className="w-full bg-sanctum-red/80 hover:bg-sanctum-red text-white h-8 text-xs">
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Monster
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}