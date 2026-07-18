import db from '@/api/base44Client';
import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Pencil, ChevronDown, ChevronUp, Vault } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function IdeaVaultModal({ idea, open, onClose }) {
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [form, setForm] = useState({ title: '', content: '' });
  const [expandedId, setExpandedId] = useState(null);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['idea-vault', idea?.id],
    queryFn: () => db.entities.IdeaVault.filter({ idea_id: idea.id }, '-created_date'),
    enabled: !!idea?.id && open,
  });

  const createEntry = useMutation({
    mutationFn: (data) => db.entities.IdeaVault.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['idea-vault', idea.id] }); resetForm(); },
  });

  const updateEntry = useMutation({
    mutationFn: ({ id, data }) => db.entities.IdeaVault.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['idea-vault', idea.id] }); resetForm(); },
  });

  const deleteEntry = useMutation({
    mutationFn: (id) => db.entities.IdeaVault.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['idea-vault', idea.id] }),
  });

  const resetForm = () => {
    setForm({ title: '', content: '' });
    setAdding(false);
    setEditingEntry(null);
  };

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    if (editingEntry) {
      updateEntry.mutate({ id: editingEntry.id, data: form });
    } else {
      createEntry.mutate({ ...form, idea_id: idea.id });
    }
  };

  const openEdit = (entry) => {
    setEditingEntry(entry);
    setForm({ title: entry.title, content: entry.content || '' });
    setAdding(true);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); resetForm(); } }}>
      <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Vault className="w-4 h-4 text-sanctum-gold" />
            Idea Vault — {idea?.title}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <div className="w-5 h-5 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" />
            </div>
          ) : entries.length === 0 && !adding ? (
            <div className="text-center py-10 text-muted-foreground">
              <Vault className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="text-sm">No outlines yet. Add your first one!</p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {entries.map((entry) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="bg-muted/50 border border-border rounded-lg overflow-hidden"
                >
                  <div
                    className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                  >
                    <span className="font-medium text-sm text-foreground">{entry.title}</span>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-sanctum-gold" onClick={(e) => { e.stopPropagation(); openEdit(entry); }}>
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); deleteEntry.mutate(entry.id); }}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                      {expandedId === entry.id ? <ChevronUp className="w-3 h-3 text-muted-foreground" /> : <ChevronDown className="w-3 h-3 text-muted-foreground" />}
                    </div>
                  </div>
                  <AnimatePresence>
                    {expandedId === entry.id && entry.content && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-0">
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{entry.content}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {/* Add / Edit Form */}
          <AnimatePresence>
            {adding && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="bg-muted/40 border border-sanctum-gold/30 rounded-lg p-4 space-y-3"
              >
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Outline Title</Label>
                  <Input
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Act 1 Structure"
                    className="bg-muted border-border mt-1"
                    autoFocus
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Content</Label>
                  <Textarea
                    value={form.content}
                    onChange={e => setForm({ ...form, content: e.target.value })}
                    placeholder="Write your outline here..."
                    className="bg-muted border-border h-32 mt-1"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSubmit} disabled={!form.title.trim()} className="flex-1 bg-sanctum-gold hover:bg-sanctum-gold/90 text-black font-semibold text-sm">
                    {editingEntry ? 'Update' : 'Save'} Outline
                  </Button>
                  <Button onClick={resetForm} variant="outline" className="border-border text-sm">Cancel</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!adding && (
          <div className="pt-3 border-t border-border">
            <Button onClick={() => setAdding(true)} className="w-full bg-sanctum-gold/10 hover:bg-sanctum-gold/20 text-sanctum-gold border border-sanctum-gold/30 gap-2 text-sm">
              <Plus className="w-4 h-4" /> Add Outline
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}