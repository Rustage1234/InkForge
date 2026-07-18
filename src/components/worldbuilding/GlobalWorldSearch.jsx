import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, User, MapPin, BookOpen } from 'lucide-react';

const TYPE_ICONS = {
  character: User,
  location: MapPin,
  lore: BookOpen,
};

export default function GlobalWorldSearch({ open, onClose, allEntries, customTabs, onNavigate }) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allEntries.filter(e => {
      return (
        e.name?.toLowerCase().includes(q) ||
        e.summary?.toLowerCase().includes(q) ||
        e.content?.toLowerCase().includes(q) ||
        (e.tags || []).some(t => t.toLowerCase().includes(q))
      );
    }).slice(0, 20);
  }, [query, allEntries]);

  const getTabLabel = (type) => {
    const custom = customTabs?.find(t => t.id === type);
    if (custom) return custom.label;
    const map = { character: 'Characters', location: 'Locations', lore: 'Lore' };
    return map[type] || type;
  };

  const getIcon = (type) => {
    return TYPE_ICONS[type] || BookOpen;
  };

  const handleSelect = (entry) => {
    onNavigate(entry);
    onClose();
    setQuery('');
  };

  return (
    <Dialog open={open} onOpenChange={() => { onClose(); setQuery(''); }}>
      <DialogContent className="bg-card border-border text-foreground max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            Search All World Entries
          </DialogTitle>
        </DialogHeader>
        <Input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by name, summary, tags..."
          className="bg-muted border-border"
          autoFocus
        />
        <div className="max-h-80 overflow-y-auto space-y-1 mt-1">
          {query.trim() && results.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No entries found.</p>
          )}
          {!query.trim() && (
            <p className="text-xs text-muted-foreground text-center py-6">Start typing to search across all entries.</p>
          )}
          {results.map(entry => {
            const Icon = getIcon(entry.type);
            return (
              <button
                key={entry.id}
                onClick={() => handleSelect(entry)}
                className="w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors"
              >
                <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground truncate">{entry.name}</span>
                    <Badge variant="secondary" className="text-xs flex-shrink-0">{getTabLabel(entry.type)}</Badge>
                  </div>
                  {entry.summary && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{entry.summary}</p>
                  )}
                  {(entry.tags || []).length > 0 && (
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {entry.tags.slice(0, 3).map(t => (
                        <span key={t} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}