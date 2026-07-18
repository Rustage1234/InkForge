import db from '@/api/base44Client';
import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';

import { motion, AnimatePresence } from 'framer-motion';
import { Users, MapPin, ScrollText, Sparkles, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function LoreAwarePanel({ projectId, getText, onClose }) {
  const { user } = useAuth();
  const [detectedEntries, setDetectedEntries] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [lastScan, setLastScan] = useState(0);

  const { data: worldEntries = [] } = useQuery({
    queryKey: ['world-entries-lore', user?.email, projectId],
    queryFn: () => db.entities.WorldEntry.filter({ created_by: user.email }, '-created_date', 200),
    enabled: !!user?.email,
  });

  const entries = useMemo(() => {
    if (!projectId) return worldEntries;
    return worldEntries.filter(e => !e.project_id || e.project_id === projectId);
  }, [worldEntries, projectId]);

  // Scan text every 3 seconds for lore mentions
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      if (now - lastScan < 3000) return;
      setLastScan(now);

      const text = getText?.();
      if (!text || !entries.length) return;

      const found = [];
      const lowerText = text.toLowerCase();

      for (const entry of entries) {
        if (!entry.name || entry.name.length < 2) continue;
        const nameLower = entry.name.toLowerCase();
        // Check if the entry name appears in the text as a whole word
        const regex = new RegExp(`\\b${escapeRegex(nameLower)}\\b`, 'i');
        const matches = text.match(regex);
        if (matches) {
          found.push({
            ...entry,
            occurrences: matches.length,
          });
        }
      }

      // Sort by most occurrences
      found.sort((a, b) => b.occurrences - a.occurrences);
      setDetectedEntries(found.slice(0, 10));
    }, 3000);

    return () => clearInterval(interval);
  }, [getText, entries, lastScan]);

  const typeIcons = {
    character: Users,
    location: MapPin,
    lore: ScrollText,
  };

  const typeColors = {
    character: 'text-sanctum-blue',
    location: 'text-sanctum-green',
    lore: 'text-sanctum-purple',
  };

  const typeBorders = {
    character: 'border-l-sanctum-blue',
    location: 'border-l-sanctum-green',
    lore: 'border-l-sanctum-purple',
  };

  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 260, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      className="border-l border-border bg-card/80 overflow-hidden flex-shrink-0 flex flex-col"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-sanctum-purple" />
          <span className="text-xs font-semibold text-foreground">Lore Radar</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {detectedEntries.length === 0 ? (
          <div className="text-center py-8">
            <ScrollText className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
            <p className="text-xs text-muted-foreground">
              {entries.length === 0 
                ? 'Create world entries to unlock lore detection'
                : 'Type character names or locations to see them appear here'}
            </p>
          </div>
        ) : (
          detectedEntries.map(entry => {
            const Icon = typeIcons[entry.type] || ScrollText;
            const isExpanded = expandedId === entry.id;

            return (
              <div
                key={entry.id}
                className={`rounded-lg border border-border border-l-2 ${typeBorders[entry.type] || 'border-l-sanctum-purple'} bg-card/50 overflow-hidden`}
              >
                <button
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-muted/30 transition-colors"
                >
                  <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${typeColors[entry.type] || 'text-sanctum-purple'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-foreground truncate">{entry.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {entry.type} · {entry.occurrences} mention{entry.occurrences !== 1 ? 's' : ''}
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="w-3 h-3 text-muted-foreground" /> : <ChevronDown className="w-3 h-3 text-muted-foreground" />}
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3 pb-3 pt-1">
                        {entry.summary && (
                          <p className="text-xs text-muted-foreground mb-2">{entry.summary}</p>
                        )}
                        {entry.content && (
                          <div className="text-xs text-muted-foreground/80 line-clamp-5 prose prose-sm prose-invert max-w-none"
                            dangerouslySetInnerHTML={{ __html: entry.content.length > 300 ? entry.content.slice(0, 300) + '...' : entry.content }}
                          />
                        )}
                        {entry.fields && Object.keys(entry.fields).length > 0 && (
                          <div className="mt-2 space-y-1">
                            {Object.entries(entry.fields).filter(([_, v]) => v).map(([key, val]) => (
                              <div key={key} className="flex gap-2 text-xs">
                                <span className="text-muted-foreground capitalize">{key}:</span>
                                <span className="text-foreground">{String(val)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {entry.tags && entry.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {entry.tags.map(tag => (
                              <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {detectedEntries.length > 0 && (
        <div className="px-3 py-2 border-t border-border">
          <p className="text-[10px] text-muted-foreground text-center">
            Automatically detecting lore mentions as you type
          </p>
        </div>
      )}
    </motion.div>
  );
}