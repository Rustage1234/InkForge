import db from '@/api/base44Client';
import React, { useState, useMemo } from 'react';
import AutoVersionsPanel from '@/components/versions/AutoVersionsPanel';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { History, FileText, Copy, Trash2, FolderOpen, Clock, ChevronDown, Pencil, Check, X as XIcon, MoveRight, CheckSquare, Square, Eye } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useSanctum } from '@/lib/SanctumContext';

export default function Versions() {
  const { user } = useAuth();
  const { recalculateTotalWords } = useSanctum();
  const [pageTab, setPageTab] = useState('drafts');
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [filterProject, setFilterProject] = useState('all');
  const [sort, setSort] = useState('newest');
  const [expandedProjects, setExpandedProjects] = useState({});
  const [viewMode, setViewMode] = useState('project');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, title } | 'bulk'
  const [deleting, setDeleting] = useState(false);
  const queryClient = useQueryClient();

  const { data: drafts = [], isLoading } = useQuery({
    queryKey: ['drafts', user?.email],
    queryFn: () => db.entities.Draft.filter({ created_by: user.email }, '-created_date', 500),
    enabled: !!user?.email,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['all-projects', user?.email],
    queryFn: () => db.entities.Project.filter({}, '-created_date', 200),
    enabled: !!user?.email,
  });

  const handleDelete = (id, title) => {
    setConfirmDelete({ id, title });
  };

  // After deleting drafts, update affected projects' word count and content
  const syncProjectAfterDeletion = async (deletedIds, allDrafts) => {
    // Find which projects were affected
    const affectedProjectIds = [...new Set(
      allDrafts.filter(d => deletedIds.includes(d.id) && d.project_id).map(d => d.project_id)
    )];
    // Fetch fresh drafts from DB for each affected project to find the true latest remaining
    await Promise.all(affectedProjectIds.map(async (projectId) => {
      const projectDrafts = await db.entities.Draft.filter({ project_id: projectId }, '-created_date', 500);
      const latest = projectDrafts[0];
      await db.entities.Project.update(projectId, {
        current_words: latest ? (latest.word_count || 0) : 0,
        content: latest ? (latest.content || '') : '',
      });
    }));
    if (affectedProjectIds.length > 0) {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    if (confirmDelete === 'bulk') {
      const ids = [...selectedIds];
      const count = ids.length;
      const snapshot = queryClient.getQueryData(['drafts', user?.email]) || [];
      // Optimistic: remove from UI immediately
      queryClient.setQueryData(['drafts', user?.email], (old = []) => old.filter(d => !ids.includes(d.id)));
      setSelectedIds(new Set());
      setConfirmDelete(null);
      setDeleting(false);

      let undone = false;
      const timeoutId = setTimeout(async () => {
        if (!undone) {
          await Promise.all(ids.map(id => db.entities.Draft.delete(id)));
          queryClient.invalidateQueries({ queryKey: ['drafts'] });
          await syncProjectAfterDeletion(ids, snapshot);
          recalculateTotalWords().catch(() => {});
        }
      }, 10000);

      toast.success(`${count} draft${count !== 1 ? 's' : ''} deleted`, {
        duration: 10000,
        action: {
          label: 'Undo',
          onClick: () => {
            undone = true;
            clearTimeout(timeoutId);
            queryClient.invalidateQueries({ queryKey: ['drafts'] });
            toast.success('Deletion undone');
          },
        },
      });
    } else if (confirmDelete?.id) {
      const { id, title } = confirmDelete;
      const snapshot = queryClient.getQueryData(['drafts', user?.email]) || [];
      const deletedItem = snapshot.find(d => d.id === id);

      // Optimistic remove
      queryClient.setQueryData(['drafts', user?.email], (old = []) => old.filter(d => d.id !== id));
      if (selectedDraft?.id === id) setSelectedDraft(null);
      setConfirmDelete(null);
      setDeleting(false);

      let undone = false;
      const timeoutId = setTimeout(async () => {
        if (!undone) {
          await db.entities.Draft.delete(id);
          queryClient.invalidateQueries({ queryKey: ['drafts'] });
          await syncProjectAfterDeletion([id], snapshot);
          recalculateTotalWords().catch(() => {});
        }
      }, 10000);

      toast.success(`"${title}" deleted`, {
        duration: 10000,
        action: {
          label: 'Undo',
          onClick: () => {
            undone = true;
            clearTimeout(timeoutId);
            if (deletedItem) {
              queryClient.setQueryData(['drafts', user?.email], (old = []) => [deletedItem, ...old]);
            } else {
              queryClient.invalidateQueries({ queryKey: ['drafts'] });
            }
            toast.success('Deletion undone');
          },
        },
      });
    }
  };

  const handleBulkDelete = () => {
    setConfirmDelete('bulk');
  };

  const handleBulkMove = async (projectId) => {
    await Promise.all([...selectedIds].map(id => db.entities.Draft.update(id, { project_id: projectId || '' })));
    queryClient.invalidateQueries({ queryKey: ['drafts'] });
    setSelectedIds(new Set());
    setBulkMoveOpen(false);
    toast.success('Drafts moved!');
  };

  const handleMove = async (id, projectId) => {
    await db.entities.Draft.update(id, { project_id: projectId || '' });
    queryClient.invalidateQueries({ queryKey: ['drafts'] });
    toast.success('Draft moved!');
  };

  const handleRename = async (id, newTitle) => {
    await db.entities.Draft.update(id, { title: newTitle });
    queryClient.invalidateQueries({ queryKey: ['drafts'] });
    toast.success('Draft renamed');
  };

  const handleCopy = (content) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = content || '';
    navigator.clipboard.writeText(tmp.innerText || content || '');
    toast.success('Copied to clipboard');
  };

  const getProjectName = (projectId) => {
    if (!projectId) return 'Standalone';
    const p = projects.find(p => p.id === projectId);
    return p?.title || 'Unknown Project';
  };

  const toggleSelect = (id, e) => {
    e.stopPropagation();
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  // Group drafts by project
  const grouped = useMemo(() => {
    let filtered = filterProject === 'all' ? drafts : drafts.filter(d => (d.project_id || 'none') === filterProject);
    if (sort === 'newest') filtered = [...filtered].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    if (sort === 'oldest') filtered = [...filtered].sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    if (sort === 'words') filtered = [...filtered].sort((a, b) => (b.word_count || 0) - (a.word_count || 0));
    const groups = {};
    filtered.forEach(d => {
      const key = d.project_id || 'standalone';
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    });
    return groups;
  }, [drafts, filterProject, sort]);

  const projectIds = Object.keys(grouped);
  const toggleProject = (id) => setExpandedProjects(prev => ({ ...prev, [id]: !prev[id] }));

  const projectOptions = useMemo(() => {
    const ids = [...new Set(drafts.map(d => d.project_id || 'none'))];
    return ids.map(id => ({
      key: id === 'none' ? 'none' : id,
      label: id === 'none' ? 'Standalone' : getProjectName(id),
    }));
  }, [drafts, projects]);

  const flatDrafts = Object.values(grouped).flat();

  return (
    <div className="p-6 lg:p-10 max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <History className="w-6 h-6 text-sanctum-blue" /> Version History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {pageTab === 'drafts'
              ? `${drafts.length} saved draft${drafts.length !== 1 ? 's' : ''} across ${projectIds.length} project${projectIds.length !== 1 ? 's' : ''}`
              : 'Local autosaves and cloud bundles'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('project')}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${viewMode === 'project' ? 'bg-sanctum-blue/20 text-sanctum-blue border-sanctum-blue/30' : 'bg-muted text-muted-foreground border-transparent'}`}
          >
            <FolderOpen className="w-3.5 h-3.5 inline mr-1" /> By Project
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${viewMode === 'list' ? 'bg-sanctum-blue/20 text-sanctum-blue border-sanctum-blue/30' : 'bg-muted text-muted-foreground border-transparent'}`}
          >
            <Clock className="w-3.5 h-3.5 inline mr-1" /> Timeline
          </button>
        </div>
      </div>

      {/* Page Tabs */}
      <div className="flex gap-1 mb-6 bg-muted/50 p-1 rounded-lg w-fit">
        <button
          onClick={() => setPageTab('drafts')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            pageTab === 'drafts' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Saved Drafts
        </button>
        <button
          onClick={() => setPageTab('autosaves')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            pageTab === 'autosaves' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Auto-Versions
        </button>
      </div>

      {/* Auto-Versions Panel */}
      {pageTab === 'autosaves' && (
        <AutoVersionsPanel />
      )}

      {pageTab === 'drafts' && <>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6 items-center">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterProject('all')}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${filterProject === 'all' ? 'bg-sanctum-green/20 text-sanctum-green border-sanctum-green/30' : 'bg-muted text-muted-foreground border-transparent hover:text-foreground'}`}
          >
            ✦ All
          </button>
          {projectOptions.map(p => (
            <button
              key={p.key}
              onClick={() => setFilterProject(p.key)}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${filterProject === p.key ? 'bg-sanctum-green/20 text-sanctum-green border-sanctum-green/30' : 'bg-muted text-muted-foreground border-transparent hover:text-foreground'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 ml-auto items-center">
          <span className="text-xs text-muted-foreground">Sort:</span>
          {[
            { key: 'newest', label: 'Newest' },
            { key: 'oldest', label: 'Oldest' },
            { key: 'words', label: 'Word Count' },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => setSort(s.key)}
              className={`px-2.5 py-1 text-xs rounded-lg border transition-colors ${sort === s.key ? 'bg-sanctum-blue/20 text-sanctum-blue border-sanctum-blue/30' : 'bg-muted text-muted-foreground border-transparent hover:text-foreground'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Select All + Bulk Action Bar */}
      {flatDrafts.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={() => {
              if (selectedIds.size === flatDrafts.length) {
                setSelectedIds(new Set());
              } else {
                setSelectedIds(new Set(flatDrafts.map(d => d.id)));
              }
            }}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {selectedIds.size === flatDrafts.length && flatDrafts.length > 0
              ? <CheckSquare className="w-4 h-4 text-sanctum-blue" />
              : <Square className="w-4 h-4" />}
            {selectedIds.size === flatDrafts.length && flatDrafts.length > 0 ? 'Deselect All' : 'Select All'}
          </button>
        </div>
      )}

      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-3 mb-4 px-4 py-2.5 bg-sanctum-blue/10 border border-sanctum-blue/30 rounded-xl"
          >
            <span className="text-sm text-sanctum-blue font-medium">{selectedIds.size} selected</span>
            <div className="flex gap-2 ml-auto">
              <Button
                size="sm"
                variant="outline"
                className="border-sanctum-blue/40 text-sanctum-blue hover:bg-sanctum-blue/10 h-7 text-xs"
                onClick={() => setBulkMoveOpen(true)}
              >
                <MoveRight className="w-3 h-3 mr-1" /> Move
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/10 h-7 text-xs"
                onClick={handleBulkDelete}
              >
                <Trash2 className="w-3 h-3 mr-1" /> Delete
              </Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground" onClick={clearSelection}>
                <XIcon className="w-3 h-3 mr-1" /> Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-muted border-t-sanctum-blue rounded-full animate-spin" />
        </div>
      ) : flatDrafts.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <History className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>No saved versions yet.</p>
          <p className="text-xs mt-1 opacity-60">Save a draft during a writing session to see it here.</p>
        </div>
      ) : viewMode === 'project' ? (
        <div className="space-y-4">
          {projectIds.map(projectId => {
            const projectDrafts = grouped[projectId];
            const name = projectId === 'standalone' ? '📄 Standalone Drafts' : `📁 ${getProjectName(projectId)}`;
            const isOpen = expandedProjects[projectId] !== false;
            return (
              <div key={projectId} className="border border-border rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleProject(projectId)}
                  className="w-full flex items-center justify-between px-5 py-3.5 bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-foreground text-sm">{name}</span>
                    <Badge variant="outline" className="text-[10px] border-border text-muted-foreground px-1.5">
                      {projectDrafts.length} draft{projectDrafts.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="divide-y divide-border">
                        {projectDrafts.map(draft => (
                          <DraftRow
                            key={draft.id}
                            draft={draft}
                            projects={projects}
                            selected={selectedIds.has(draft.id)}
                            onSelect={(e) => toggleSelect(draft.id, e)}
                            onOpen={() => setSelectedDraft(draft)}
                            onRename={(title) => handleRename(draft.id, title)}
                            onMove={(pid) => handleMove(draft.id, pid)}
                            onDelete={() => handleDelete(draft.id, draft.title)}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {flatDrafts.map((draft, i) => (
            <motion.div key={draft.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}>
              <Card className="bg-card border-border overflow-hidden">
                <DraftRow
                  draft={draft}
                  projects={projects}
                  showProject
                  projectName={getProjectName(draft.project_id)}
                  selected={selectedIds.has(draft.id)}
                  onSelect={(e) => toggleSelect(draft.id, e)}
                  onOpen={() => setSelectedDraft(draft)}
                  onRename={(title) => handleRename(draft.id, title)}
                  onMove={(pid) => handleMove(draft.id, pid)}
                  onDelete={() => handleDelete(draft.id, draft.title)}
                />
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      </> /* end drafts tab */}

      <ConfirmDialog
        open={!!confirmDelete}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={confirmDelete === 'bulk' ? `Delete ${selectedIds.size} Drafts` : 'Delete Draft'}
        description={confirmDelete === 'bulk'
          ? `Are you sure you want to permanently delete ${selectedIds.size} selected draft${selectedIds.size !== 1 ? 's' : ''}?`
          : `Are you sure you want to delete "${confirmDelete?.title}"? This cannot be undone.`}
      />

      {/* View draft content dialog */}
      <Dialog open={!!selectedDraft} onOpenChange={(o) => { if (!o) setSelectedDraft(null); }}>
        <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-sanctum-green" />
              {selectedDraft?.title}
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              {selectedDraft?.created_date && format(new Date(selectedDraft.created_date), 'MMMM d, yyyy h:mm a')}
              {' · '}{selectedDraft?.word_count || 0} words
            </p>
          </DialogHeader>
          <div
            className="overflow-y-auto flex-1 bg-muted/40 rounded-lg p-5 prose prose-invert prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: selectedDraft?.content || '<p>Empty</p>' }}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="border-border text-muted-foreground" onClick={() => setSelectedDraft(null)}>
              Close
            </Button>
            <Button className="bg-sanctum-green hover:bg-sanctum-green/90 text-white" onClick={() => handleCopy(selectedDraft?.content)}>
              <Copy className="w-4 h-4 mr-2" /> Copy Text
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Move Dialog */}
      <Dialog open={bulkMoveOpen} onOpenChange={setBulkMoveOpen}>
        <DialogContent className="bg-card border-border text-foreground max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <MoveRight className="w-4 h-4 text-sanctum-blue" /> Move {selectedIds.size} Draft{selectedIds.size !== 1 ? 's' : ''} to Project
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground mb-3">Select a destination project:</p>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            <button
              onClick={() => handleBulkMove('')}
              className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors hover:bg-muted text-muted-foreground"
            >
              📄 Standalone (no project)
            </button>
            {projects.map(p => (
              <button
                key={p.id}
                onClick={() => handleBulkMove(p.id)}
                className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors hover:bg-muted text-foreground"
              >
                📁 {p.title}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DraftRow({ draft, onOpen, onRename, onMove, onDelete, onSelect, selected, showProject, projectName, projects = [] }) {
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(draft.title);
  const [showMoveDialog, setShowMoveDialog] = useState(false);

  const handleConfirm = (e) => {
    e.stopPropagation();
    if (renameValue.trim()) onRename(renameValue.trim());
    setRenaming(false);
  };

  return (
    <div
      className={`flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors cursor-pointer group ${selected ? 'bg-sanctum-blue/5' : ''}`}
      onClick={!renaming ? onOpen : undefined}
    >
      {/* Checkbox */}
      <button
        className="mr-3 flex-shrink-0 text-muted-foreground hover:text-sanctum-blue transition-colors"
        onClick={onSelect}
        title="Select"
      >
        {selected
          ? <CheckSquare className="w-4 h-4 text-sanctum-blue" />
          : <Square className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
        }
      </button>

      <div className="flex items-center gap-3 min-w-0 flex-1">
        <FileText className="w-4 h-4 text-sanctum-blue flex-shrink-0" />
        <div className="min-w-0">
          {renaming ? (
            <input
              autoFocus
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleConfirm(e); if (e.key === 'Escape') { e.stopPropagation(); setRenaming(false); } }}
              onClick={e => e.stopPropagation()}
              className="font-medium text-sm bg-muted border border-border rounded px-2 py-0.5 text-foreground focus:outline-none focus:border-sanctum-purple w-full"
            />
          ) : (
            <p className="font-medium text-foreground text-sm truncate">{draft.title}</p>
          )}
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <p className="text-xs text-muted-foreground">
              {format(new Date(draft.created_date), 'MMM d, yyyy h:mm a')}
            </p>
            <span className="text-xs text-muted-foreground">·</span>
            <span className="text-xs text-sanctum-green">{draft.word_count || 0} words</span>
            {showProject && projectName && (
              <>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">{projectName}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2" onClick={e => e.stopPropagation()}>
        {renaming ? (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-sanctum-green" onClick={handleConfirm}>
            <Check className="w-3 h-3" />
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-sanctum-green" title="View content" onClick={(e) => { e.stopPropagation(); onOpen(); }}>
              <Eye className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-sanctum-gold" onClick={(e) => { e.stopPropagation(); setRenaming(true); }}>
              <Pencil className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-sanctum-blue" title="Move to project" onClick={(e) => { e.stopPropagation(); setShowMoveDialog(true); }}>
              <MoveRight className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" title="Delete draft" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </>
        )}
      </div>

      {/* Move to project dialog */}
      <Dialog open={showMoveDialog} onOpenChange={setShowMoveDialog}>
        <DialogContent className="bg-card border-border text-foreground max-w-sm" onClick={e => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <MoveRight className="w-4 h-4 text-sanctum-blue" /> Move to Project
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground mb-3">Select a project to move this draft into:</p>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            <button
              onClick={() => { onMove(''); setShowMoveDialog(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors hover:bg-muted ${
                !draft.project_id ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground'
              }`}
            >
              📄 Standalone (no project)
            </button>
            {projects.map(p => (
              <button
                key={p.id}
                onClick={() => { onMove(p.id); setShowMoveDialog(false); }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors hover:bg-muted ${
                  draft.project_id === p.id ? 'bg-sanctum-blue/10 text-sanctum-blue font-medium' : 'text-foreground'
                }`}
              >
                📁 {p.title}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}