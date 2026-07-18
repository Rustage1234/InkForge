import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, User, MapPin, BookOpen, Trash2 } from 'lucide-react';
import { StatBlockMini } from './StatBlock';
import { motion, AnimatePresence } from 'framer-motion';

const TYPE_CONFIG = {
  character: { icon: User, color: 'text-sanctum-purple', bg: 'bg-sanctum-purple/10', label: 'Character' },
  location:  { icon: MapPin, color: 'text-sanctum-blue',   bg: 'bg-sanctum-blue/10',   label: 'Location'  },
  lore:      { icon: BookOpen, color: 'text-sanctum-gold', bg: 'bg-sanctum-gold/10',   label: 'Lore'      },
};

export default function WorldEntryList({ entries, activeId, type, tabLabel, onSelect, onCreate, onDelete }) {
  const [search, setSearch] = useState('');
  const isCustom = !TYPE_CONFIG[type];
  const cfg = TYPE_CONFIG[type] || { icon: BookOpen, color: 'text-sanctum-green', bg: 'bg-sanctum-green/10', label: tabLabel || type };
  const Icon = cfg.icon;
  // For built-in types, add 's' for plurals; for custom tabs, use the label as-is (user named it already)
  const pluralLabel = isCustom ? cfg.label : `${cfg.label}s`;
  const singularLabel = cfg.label;

  const filtered = entries.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    (e.summary || '').toLowerCase().includes(search.toLowerCase()) ||
    (e.tags || []).some(t => t.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border space-y-2">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${cfg.color}`} />
          <span className="text-sm font-semibold text-foreground">{pluralLabel}</span>
          <span className="ml-auto text-xs text-muted-foreground">{entries.length}</span>
        </div>
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            className="pl-7 h-7 text-xs bg-muted border-border"
          />
        </div>
        <Button size="sm" onClick={onCreate} className={`w-full h-7 text-xs ${cfg.bg} ${cfg.color} hover:opacity-80 border-0`}>
          <Plus className="w-3.5 h-3.5 mr-1" /> New {cfg.label}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        <AnimatePresence initial={false}>
          {filtered.map(entry => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <button
                onClick={() => onSelect(entry.id)}
                className={`w-full text-left px-3 py-2.5 hover:bg-muted transition-colors group relative ${activeId === entry.id ? cfg.bg : ''}`}
              >
                <p className={`text-xs font-medium truncate ${activeId === entry.id ? cfg.color : 'text-foreground'}`}>{entry.name}</p>
                {entry.summary && <p className="text-[11px] text-muted-foreground truncate mt-0.5">{entry.summary}</p>}
                {(entry.tags || []).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {entry.tags.slice(0, 3).map(tag => (
                      <Badge key={tag} variant="outline" className="text-[10px] px-1 py-0 h-4 border-border text-muted-foreground">{tag}</Badge>
                    ))}
                  </div>
                )}
                {entry.type === 'character' && (entry.fields?.stats || []).length > 0 && (
                  <StatBlockMini stats={(entry.fields.stats || []).slice(0, 3)} />
                )}
                <button
                  onClick={e => { e.stopPropagation(); onDelete(entry.id); }}
                  className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-destructive transition-all"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8">No {pluralLabel.toLowerCase()} yet</p>
        )}
      </div>
    </div>
  );
}