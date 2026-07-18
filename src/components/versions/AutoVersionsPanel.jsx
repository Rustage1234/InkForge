import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { getLocalVersions, saveLocalVersion, deleteLocalVersion, clearAllLocalVersions } from '@/lib/localVersions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History, HardDrive, Cloud, ChevronDown, RotateCcw, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { toast } from 'sonner';

function getSnippet(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const text = (tmp.innerText || tmp.textContent || '').trim();
  return text.slice(0, 120) + (text.length > 120 ? '...' : '');
}

function LocalVersionRow({ version, onRestore, onDelete }) {
  return (
    <div className="px-4 py-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors group">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-[10px] px-1.5 border-sanctum-green/40 text-sanctum-green bg-sanctum-green/5">Local</Badge>
            <span className="text-xs font-medium text-foreground truncate">{version.label}</span>
          </div>
          <p className="text-xs text-muted-foreground">{new Date(version.savedAt).toLocaleString()}</p>
          <p className="text-xs text-muted-foreground font-mono">{version.wordCount || 0} words</p>
          {version.html && (
            <p className="text-xs text-muted-foreground/60 italic mt-1 line-clamp-2">{getSnippet(version.html)}</p>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <Button size="sm" variant="ghost" className="h-7 text-xs text-sanctum-green hover:bg-sanctum-green/10" onClick={() => onRestore(version)}>
            <RotateCcw className="w-3 h-3 mr-1" /> Restore
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(version.id)}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function GlobalBundleRow({ bundle, onRestore, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-border rounded-xl overflow-hidden mb-3 group">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-3 bg-card hover:bg-muted/40 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Cloud className="w-3.5 h-3.5 text-sanctum-blue shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] px-1.5 border-sanctum-blue/40 text-sanctum-blue bg-sanctum-blue/5">Bundle</Badge>
              <span className="text-xs text-muted-foreground">{bundle.word_count_range}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {bundle.synced_at ? format(new Date(bundle.synced_at), 'MMM d, yyyy h:mm a') : 'Unknown date'}
              {' · '}
              <span>{bundle.versions?.length || 0} versions</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 ml-2">
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(bundle.id); }}
            className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
            title="Delete bundle"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            {(bundle.versions || []).map(v => (
              <div key={v.id} className="px-4 py-3 border-t border-border hover:bg-muted/20 group transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground truncate">{v.label}</p>
                    <p className="text-xs text-muted-foreground">{new Date(v.savedAt).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground font-mono">{v.wordCount || 0} words</p>
                    {v.html && (
                      <p className="text-xs text-muted-foreground/60 italic mt-1 line-clamp-2">{getSnippet(v.html)}</p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs text-sanctum-purple hover:bg-sanctum-purple/10 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    onClick={() => onRestore(v)}
                  >
                    <RotateCcw className="w-3 h-3 mr-1" /> Restore
                  </Button>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AutoVersionsPanel({ filterProjectId = null }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [localVersions, setLocalVersions] = useState([]);
  const [localLoading, setLocalLoading] = useState(true);
  const [restorePreview, setRestorePreview] = useState(null);
  const [nextSyncIn, setNextSyncIn] = useState(600); // seconds until next sync

  useEffect(() => {
    // Align countdown with app-level sync interval (10 min)
    // We approximate by starting from when this component mounts
    setNextSyncIn(600);
    const t = setInterval(() => {
      setNextSyncIn(s => {
        if (s <= 1) return 600;
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const { data: projects = [] } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => db.entities.Project.filter({ created_by: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const { data: bundles = [], isLoading: bundlesLoading } = useQuery({
    queryKey: ['version-bundles', user?.email],
    queryFn: () => db.entities.VersionBundle.filter({ created_by: user.email }, '-synced_at'),
    enabled: !!user?.email,
    refetchInterval: 30000,
  });

  const loadLocal = useCallback(async () => {
    setLocalLoading(true);
    if (filterProjectId) {
      const versions = await getLocalVersions(filterProjectId);
      setLocalVersions(versions);
    } else {
      const projectIds = ['default', ...(projects.map(p => p.id))];
      const all = await Promise.all(projectIds.map(pid => getLocalVersions(pid)));
      const flat = all.flat().sort((a, b) => b.savedAt.localeCompare(a.savedAt)).slice(0, 50);
      setLocalVersions(flat);
    }
    setLocalLoading(false);
  }, [filterProjectId, projects]);

  useEffect(() => {
    loadLocal();
    const t = setInterval(loadLocal, 15000);
    return () => clearInterval(t);
  }, [loadLocal]);

  const filteredBundles = filterProjectId
    ? bundles.filter(b => b.project_id === filterProjectId)
    : bundles;

  const handleDeleteLocal = async (id) => {
    await deleteLocalVersion(id);
    setLocalVersions(prev => prev.filter(v => v.id !== id));
  };

  const handleClearAllLocal = async () => {
    if (filterProjectId) {
      await clearAllLocalVersions(filterProjectId);
    } else {
      const projectIds = ['default', ...(projects.map(p => p.id))];
      await Promise.all(projectIds.map(pid => clearAllLocalVersions(pid)));
    }
    setLocalVersions([]);
    toast.success('All local autosaves cleared');
  };

  const handleDeleteBundle = async (id) => {
    await db.entities.VersionBundle.delete(id);
    queryClient.invalidateQueries({ queryKey: ['version-bundles'] });
    toast.success('Bundle deleted');
  };

  const handleClearAllBundles = async () => {
    await Promise.all(filteredBundles.map(b => db.entities.VersionBundle.delete(b.id)));
    queryClient.invalidateQueries({ queryKey: ['version-bundles'] });
    toast.success('All bundles deleted');
  };

  const handleConfirmRestore = async () => {
    if (!restorePreview || !user) return;
    await saveLocalVersion(
      restorePreview.project_id || filterProjectId || 'default',
      '',
      0,
      user.email,
      'Pre-restore checkpoint'
    ).catch(() => {});
    const tmp = document.createElement('div');
    tmp.innerHTML = restorePreview.html || '';
    await navigator.clipboard.writeText(tmp.innerText || '').catch(() => {});
    // Also restore as a manual draft so it appears in Saved Drafts
    try {
      await db.entities.Draft.create({
        title: `Restored: ${restorePreview.label || 'Auto version'}`,
        content: restorePreview.html || '',
        project_id: restorePreview.project_id || filterProjectId || '',
        word_count: restorePreview.wordCount || 0,
      });
      queryClient.invalidateQueries({ queryKey: ['drafts'] });
      toast.success('Restored as a saved draft and copied to clipboard.', { duration: 5000 });
    } catch {
      toast.success('Version content copied to clipboard. Open the project and paste to restore.', { duration: 5000 });
    }
    setRestorePreview(null);
  };

  return (
    <div>
      {/* Local Versions */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <HardDrive className="w-4 h-4 text-sanctum-green" />
          <h2 className="text-sm font-semibold text-foreground">Local Autosaves</h2>
          <Badge variant="outline" className="text-[10px] border-sanctum-green/30 text-sanctum-green ml-auto">
            {localVersions.length} saved
          </Badge>
          {localVersions.length > 0 && (
            <button onClick={handleClearAllLocal} className="text-xs text-muted-foreground hover:text-destructive transition-colors">Clear all</button>
          )}
        </div>
        <p className="text-xs text-muted-foreground mb-4">Saved every 2 to 3 seconds of inactivity. Stored on this device only.</p>
        {localLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-5 h-5 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" />
          </div>
        ) : localVersions.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
            <HardDrive className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No local autosaves yet.</p>
            <p className="text-xs mt-1 opacity-60">Start a writing session to begin auto-saving.</p>
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden">
            {localVersions.slice(0, 30).map(v => (
              <LocalVersionRow key={v.id} version={v} onRestore={setRestorePreview} onDelete={handleDeleteLocal} />
            ))}
            {localVersions.length > 30 && (
              <p className="text-xs text-muted-foreground text-center py-3">
                + {localVersions.length - 30} older versions stored locally
              </p>
            )}
          </div>
        )}
      </div>

      {/* Global Bundles */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Cloud className="w-4 h-4 text-sanctum-blue" />
          <h2 className="text-sm font-semibold text-foreground">Global Version Bundles</h2>
          <Badge variant="outline" className="text-[10px] border-sanctum-blue/30 text-sanctum-blue ml-auto">
            {filteredBundles.length} bundles
          </Badge>
          {filteredBundles.length > 0 && (
            <button onClick={handleClearAllBundles} className="text-xs text-muted-foreground hover:text-destructive transition-colors">Clear all</button>
          )}
        </div>
        <div className="flex items-center gap-2 mb-4">
          <p className="text-xs text-muted-foreground">Synced on app load and every 10 minutes. Each bundle contains your latest autosaves.</p>
          <span className="text-xs font-mono text-sanctum-blue shrink-0 bg-sanctum-blue/10 px-2 py-0.5 rounded-full border border-sanctum-blue/20">
            next in {Math.floor(nextSyncIn / 60)}:{String(nextSyncIn % 60).padStart(2, '0')}
          </span>
        </div>
        {bundlesLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-5 h-5 border-2 border-muted border-t-sanctum-blue rounded-full animate-spin" />
          </div>
        ) : filteredBundles.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
            <Cloud className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No cloud bundles yet.</p>
            <p className="text-xs mt-1 opacity-60">Bundles sync automatically on app load and every 10 minutes.</p>
          </div>
        ) : (
          <div>
            {filteredBundles.map(bundle => (
              <GlobalBundleRow
                key={bundle.id}
                bundle={bundle}
                onRestore={setRestorePreview}
                onDelete={handleDeleteBundle}
              />
            ))}
          </div>
        )}
      </div>

      {/* Restore preview dialog */}
      <Dialog open={!!restorePreview} onOpenChange={(o) => { if (!o) setRestorePreview(null); }}>
        <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-sanctum-green" />
              Restore: {restorePreview?.label}
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              {restorePreview?.savedAt && format(new Date(restorePreview.savedAt), 'MMMM d, yyyy h:mm a')}
              {' · '}{restorePreview?.wordCount || 0} words
            </p>
          </DialogHeader>
          <div
            className="overflow-y-auto flex-1 bg-muted/40 rounded-lg p-5 prose prose-invert prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: restorePreview?.html || '<p>Empty</p>' }}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="border-border text-muted-foreground" onClick={() => setRestorePreview(null)}>
              Cancel
            </Button>
            <Button className="bg-sanctum-green hover:bg-sanctum-green/90 text-white" onClick={handleConfirmRestore}>
              <RotateCcw className="w-4 h-4 mr-2" /> Copy to Clipboard
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}