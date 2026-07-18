import db from '@/api/base44Client';
import React, { useState, useCallback, useEffect } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { toast } from 'sonner';
import WorldEntryList from './WorldEntryList';
import WorldEntryEditor from './WorldEntryEditor';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

function UnsavedDialog({ open, saving, onSave, onDiscard, onCancel }) {
  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="bg-card border-border text-foreground max-w-sm">
        <DialogHeader>
          <DialogTitle>Unsaved Changes</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">You have unsaved changes. What would you like to do?</p>
        <DialogFooter className="flex gap-2 flex-col sm:flex-row">
          <Button variant="outline" onClick={onCancel} className="flex-1">Cancel</Button>
          <Button variant="ghost" onClick={onDiscard} className="flex-1 text-destructive hover:text-destructive">Discard</Button>
          <Button onClick={onSave} disabled={saving} className="flex-1 bg-sanctum-blue hover:bg-sanctum-blue/90 text-white">
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function WorldEntriesTab({ projectId, type, onDirtyChange, customTabFields, onUpdateCustomTabFields, tabLabel }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState(null);
  const [dirty, setDirty] = useState(false);

  const setDirtyBoth = (val) => { setDirty(val); onDirtyChange?.(val); };

  // Reset dirty when this tab unmounts (user switched to another tab)
  useEffect(() => {
    return () => { onDirtyChange?.(false); };
  }, []);

  // Reset dirty when no entry is selected
  useEffect(() => {
    if (activeId === null) setDirtyBoth(false);
  }, [activeId]);
  // pending action: { type: 'select', id } | { type: 'create' }
  const [pending, setPending] = useState(null);
  // hold the latest form from the editor so we can save it on demand
  const [pendingForm, setPendingForm] = useState(null);

  const qKey = ['worldEntries', type, projectId];

  const { data: entries = [] } = useQuery({
    queryKey: qKey,
    queryFn: () => {
      const filter = { type, created_by: user.email, project_id: projectId !== 'none' ? projectId : '' };
      return db.entities.WorldEntry.filter(filter, '-updated_date', 100);
    },
    enabled: !!user?.email,
  });

  // Auto-select the template entry (or first entry) when the tab first opens so the
  // pre-populated template immediately appears in the editor
  useEffect(() => {
    if (!activeId && entries.length > 0) {
      const template = entries.find(e => (e.tags || []).includes('template'));
      setActiveId(template ? template.id : entries[0].id);
    }
  }, [entries, activeId]);

  const activeEntry = entries.find(e => e.id === activeId) || null;

  const createMutation = useMutation({
    mutationFn: async () => {
      // Look for a template entry to copy seed/guiding content from
      const templateEntry = entries.find(e => (e.tags || []).includes('template'));
      const seedFields = templateEntry?.fields ? { ...templateEntry.fields } : {};
      return db.entities.WorldEntry.create({
        type,
        name: `New ${tabLabel || type}`,
        project_id: projectId !== 'none' ? projectId : '',
        tags: [],
        linked_ids: [],
        fields: seedFields,
      });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries(qKey);
      setActiveId(created.id);
      setDirtyBoth(false);
    },
  });

  const saveMutation = useMutation({
    mutationFn: (form) => db.entities.WorldEntry.update(activeId, form),
    onSuccess: () => {
      queryClient.invalidateQueries(qKey);
      queryClient.invalidateQueries(['worldEntries']);
      toast.success('Saved!');
      setDirtyBoth(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      // Get the entry to find its linked_ids
      const allEntries = await db.entities.WorldEntry.filter({ created_by: user.email }, '-created_date', 500);
      const target = allEntries.find(e => e.id === id);
      const linkedIds = target?.linked_ids || [];

      // Delete the entry itself + all its linked entries
      const idsToDelete = new Set([id, ...linkedIds]);
      await Promise.all([...idsToDelete].map(did => db.entities.WorldEntry.delete(did)));

      // Clean up linked_ids references in all remaining entries
      const remaining = allEntries.filter(e => !idsToDelete.has(e.id));
      const toUpdate = remaining.filter(e => (e.linked_ids || []).some(lid => idsToDelete.has(lid)));
      await Promise.all(toUpdate.map(e =>
        db.entities.WorldEntry.update(e.id, { linked_ids: (e.linked_ids || []).filter(lid => !idsToDelete.has(lid)) })
      ));
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries(['worldEntries']);
      if (activeId === id) { setActiveId(null); setDirtyBoth(false); }
    },
  });

  // All entries across all types for interlinking
  const { data: allEntries = [] } = useQuery({
    queryKey: ['worldEntries', 'all', projectId, user?.email],
    queryFn: () => {
      const filter = { created_by: user.email, project_id: projectId !== 'none' ? projectId : '' };
      return db.entities.WorldEntry.filter(filter, '-updated_date', 200);
    },
    enabled: !!user?.email,
  });

  // Guard: if dirty, queue the action; otherwise do it immediately
  const guardedSelect = useCallback((id) => {
    if (dirty && id !== activeId) {
      setPending({ type: 'select', id });
    } else {
      setActiveId(id);
    }
  }, [dirty, activeId]);

  const guardedCreate = useCallback(() => {
    if (dirty) {
      setPending({ type: 'create' });
    } else {
      createMutation.mutate();
    }
  }, [dirty, createMutation]);

  // Dialog handlers
  const handleSave = async () => {
    if (pendingForm) await saveMutation.mutateAsync(pendingForm);
    resolvePending();
  };

  const handleDiscard = () => {
    setDirtyBoth(false);
    resolvePending();
  };

  const resolvePending = () => {
    if (!pending) return;
    if (pending.type === 'select') {
      setActiveId(pending.id);
    } else if (pending.type === 'create') {
      createMutation.mutate();
    }
    setPending(null);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Entry list */}
      <div className="w-56 flex-shrink-0 border-r border-border bg-card/50 overflow-hidden flex flex-col">
        <WorldEntryList
          entries={entries}
          activeId={activeId}
          type={type}
          tabLabel={tabLabel}
          onSelect={guardedSelect}
          onCreate={guardedCreate}
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-hidden flex">
        <WorldEntryEditor
          entry={activeEntry}
          allEntries={allEntries}
          onSave={(form) => { setPendingForm(form); saveMutation.mutate(form); }}
          isSaving={saveMutation.isPending}
          onDirtyChange={setDirtyBoth}
          onFormChange={setPendingForm}
          customTabFields={customTabFields}
          onUpdateCustomTabFields={onUpdateCustomTabFields}
        />
      </div>

      <UnsavedDialog
        open={!!pending}
        saving={saveMutation.isPending}
        onSave={handleSave}
        onDiscard={handleDiscard}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}