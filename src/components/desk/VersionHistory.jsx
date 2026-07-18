import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { getVersions, deleteVersion, saveVersionList } from '@/lib/autosave';
import { getLocalVersions, saveLocalVersion, deleteLocalVersion, clearAllLocalVersions } from '@/lib/localVersions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  History, Trash2, RotateCcw, X, Cloud, HardDrive,
  ChevronDown, Check, Pencil
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function getSnippet(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return (tmp.innerText || '').trim().slice(0, 80) + '…';
}

export default function VersionHistory({ projectId, onRestore, onClose }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('local');

  // Local (IndexedDB)
  const [localVersions, setLocalVersions] = useState([]);
  const [localLoading, setLocalLoading] = useState(true);

  // Global bundles (DB)
  const [bundles, setBundles] = useState([]);
  const [bundlesLoading, setBundlesLoading] = useState(false);
  const [expandedBundle, setExpandedBundle] = useState(null);

  // Legacy localStorage versions
  const [legacyVersions, setLegacyVersions] = useState(() => getVersions(projectId));
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [nextSyncIn, setNextSyncIn] = useState(600);

  useEffect(() => {
    setNextSyncIn(600);
    const t = setInterval(() => setNextSyncIn(s => s <= 1 ? 600 : s - 1), 1000);
    return () => clearInterval(t);
  }, []);

  const loadLocal = useCallback(async () => {
    setLocalLoading(true);
    const versions = await getLocalVersions(projectId || 'default');
    setLocalVersions(versions);
    setLocalLoading(false);
  }, [projectId]);

  const loadBundles = useCallback(async () => {
    if (!user?.email) return;
    setBundlesLoading(true);
    const results = await db.entities.VersionBundle.filter(
      { created_by: user.email, project_id: projectId || '' },
      '-synced_at',
      20
    ).catch(() => []);
    setBundles(results);
    setBundlesLoading(false);
  }, [projectId, user?.email]);

  useEffect(() => {
    loadLocal();
    loadBundles();
    const t = setInterval(() => { loadLocal(); setLegacyVersions(getVersions(projectId)); }, 5000);
    return () => clearInterval(t);
  }, [loadLocal, loadBundles, projectId]);

  const handleRestoreLocal = (version) => {
    // Save current as checkpoint before restoring
    const el = document.querySelector('[contenteditable]');
    if (el) {
      const currentHtml = el.innerHTML;
      const currentWords = (el.innerText || '').trim().split(/\s+/).length;
      saveLocalVersion(projectId, currentHtml, currentWords, user?.email || '', 'Pre-restore').catch(() => {});
    }
    onRestore(version.html, version.wordCount);
    onClose();
  };

  const handleRestoreLegacy = (version) => {
    onRestore(version.html, version.wordCount);
    onClose();
  };

  const handleRestoreFromBundle = (version) => {
    saveLocalVersion(projectId, version.html || '', version.wordCount || 0, user?.email || '', 'Pre-restore checkpoint').catch(() => {});
    onRestore(version.html, version.wordCount);
    onClose();
  };

  const handleDeleteLegacy = (id) => {
    deleteVersion(projectId, id);
    setLegacyVersions(getVersions(projectId));
  };

  const handleDeleteLocal = async (id) => {
    await deleteLocalVersion(id);
    setLocalVersions(prev => prev.filter(v => v.id !== id));
  };

  const handleClearAllLocal = async () => {
    await clearAllLocalVersions(projectId);
    setLocalVersions([]);
  };

  const handleClearAllLegacy = () => {
    saveVersionList(projectId, []);
    setLegacyVersions([]);
  };

  const handleConfirmRename = (id) => {
    const updated = legacyVersions.map(v => v.id === id ? { ...v, label: renameValue || v.label } : v);
    saveVersionList(projectId, updated);
    setLegacyVersions(updated);
    setRenamingId(null);
  };

  const allLocalCount = localVersions.length + legacyVersions.length;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="absolute right-0 top-0 h-full w-80 bg-card border-l border-border z-20 flex flex-col shadow-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-sanctum-purple" />
          <span className="text-sm font-semibold text-foreground">Version History</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border shrink-0">
        <button
          onClick={() => setActiveTab('local')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
            activeTab === 'local'
              ? 'text-sanctum-green border-b-2 border-sanctum-green bg-sanctum-green/5'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <HardDrive className="w-3.5 h-3.5" />
          Local
          {allLocalCount > 0 && (
            <Badge variant="outline" className="text-[9px] px-1 border-sanctum-green/30 text-sanctum-green">{allLocalCount}</Badge>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('global'); loadBundles(); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
            activeTab === 'global'
              ? 'text-sanctum-blue border-b-2 border-sanctum-blue bg-sanctum-blue/5'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Cloud className="w-3.5 h-3.5" />
          Cloud
          {bundles.length > 0 && (
            <Badge variant="outline" className="text-[9px] px-1 border-sanctum-blue/30 text-sanctum-blue">{bundles.length}</Badge>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'local' && (
          <div>
            {/* IndexedDB versions */}
            {localLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-5 h-5 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" />
              </div>
            ) : localVersions.length === 0 && legacyVersions.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground px-4">
                <HardDrive className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs">No local saves yet.</p>
                <p className="text-xs opacity-60 mt-1">Autosaves every 2–3s of inactivity.</p>
              </div>
            ) : (
              <>
                {localVersions.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between px-3 pt-3 pb-1">
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
                        Recent Autosaves ({localVersions.length})
                      </p>
                      <button onClick={handleClearAllLocal} className="text-[10px] text-muted-foreground hover:text-destructive transition-colors">Clear all</button>
                    </div>
                    {localVersions.map(v => (
                      <div key={v.id} className="px-3 py-2.5 border-b border-border/50 hover:bg-muted/30 group transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <Badge variant="outline" className="text-[9px] px-1 border-sanctum-green/30 text-sanctum-green shrink-0">Local</Badge>
                              <span className="text-xs font-medium text-foreground truncate">{v.label}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground">{new Date(v.savedAt).toLocaleString()}</p>
                            <p className="text-[10px] text-muted-foreground font-mono">{v.wordCount || 0}w</p>
                            {v.html && <p className="text-[10px] text-muted-foreground/50 italic mt-0.5 line-clamp-1">{getSnippet(v.html)}</p>}
                          </div>
                          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <button
                              onClick={() => handleRestoreLocal(v)}
                              className="text-sanctum-green hover:bg-sanctum-green/10 p-1 rounded"
                              title="Restore this version"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleDeleteLocal(v.id)}
                              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 p-1 rounded"
                              title="Delete this autosave"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Legacy localStorage versions */}
                {legacyVersions.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between px-3 pt-3 pb-1">
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
                        Snapshot History ({legacyVersions.length})
                      </p>
                      <button onClick={handleClearAllLegacy} className="text-[10px] text-muted-foreground hover:text-destructive transition-colors">Clear all</button>
                    </div>
                    {legacyVersions.map(v => (
                      <div key={v.id} className="px-3 py-2.5 border-b border-border/50 hover:bg-muted/30 group transition-colors">
                        <div className="flex items-start gap-2">
                          <div className="flex-1 min-w-0">
                            {renamingId === v.id ? (
                              <input
                                autoFocus
                                value={renameValue}
                                onChange={e => setRenameValue(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleConfirmRename(v.id); if (e.key === 'Escape') setRenamingId(null); }}
                                className="w-full text-xs bg-muted border border-border rounded px-1.5 py-0.5 text-foreground focus:outline-none focus:border-sanctum-purple mb-1"
                              />
                            ) : (
                              <p className="text-xs font-medium text-foreground truncate">{v.label}</p>
                            )}
                            <p className="text-[10px] text-muted-foreground">{new Date(v.savedAt).toLocaleString()}</p>
                            <p className="text-[10px] font-mono text-muted-foreground">{v.wordCount || 0}w</p>
                          </div>
                          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            {renamingId === v.id ? (
                              <button onClick={() => handleConfirmRename(v.id)} className="p-1 text-sanctum-green hover:bg-sanctum-green/10 rounded">
                                <Check className="w-3 h-3" />
                              </button>
                            ) : (
                              <>
                                <button onClick={() => { setRenamingId(v.id); setRenameValue(v.label); }} className="p-1 text-muted-foreground hover:text-sanctum-gold hover:bg-sanctum-gold/10 rounded">
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button onClick={() => handleRestoreLegacy(v)} className="p-1 text-sanctum-green hover:bg-sanctum-green/10 rounded">
                                  <RotateCcw className="w-3 h-3" />
                                </button>
                                <button onClick={() => handleDeleteLegacy(v.id)} className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'global' && (
          <div className="p-3">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] text-muted-foreground">Syncs on app load &amp; every 10 min.</p>
              <span className="text-[10px] font-mono text-sanctum-blue bg-sanctum-blue/10 px-2 py-0.5 rounded-full border border-sanctum-blue/20">
                next {Math.floor(nextSyncIn / 60)}:{String(nextSyncIn % 60).padStart(2, '0')}
              </span>
            </div>
            {bundlesLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-5 h-5 border-2 border-muted border-t-sanctum-blue rounded-full animate-spin" />
              </div>
            ) : bundles.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Cloud className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs">No cloud bundles yet.</p>
                <p className="text-xs opacity-60 mt-1">Syncs on app load and every 10 minutes.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {bundles.map(bundle => (
                  <div key={bundle.id} className="border border-border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setExpandedBundle(expandedBundle === bundle.id ? null : bundle.id)}
                      className="w-full flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/40 transition-colors text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Cloud className="w-3.5 h-3.5 text-sanctum-blue shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground">{bundle.word_count_range}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {bundle.synced_at ? new Date(bundle.synced_at).toLocaleString() : '—'}
                            {' · '}{bundle.versions?.length || 0} versions
                          </p>
                        </div>
                      </div>
                      <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground shrink-0 ml-2 transition-transform ${expandedBundle === bundle.id ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence>
                      {expandedBundle === bundle.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          {(bundle.versions || []).map(v => (
                            <div key={v.id} className="px-3 py-2 border-t border-border/50 hover:bg-muted/20 group transition-colors">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-foreground truncate">{v.label}</p>
                                  <p className="text-[10px] text-muted-foreground">{new Date(v.savedAt).toLocaleString()}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground">{v.wordCount || 0}w</p>
                                </div>
                                <button
                                  onClick={() => handleRestoreFromBundle(v)}
                                  className="p-1 text-sanctum-purple hover:bg-sanctum-purple/10 rounded opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                  title="Restore this version"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}