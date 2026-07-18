import db from '@/api/base44Client';
import React, { useState } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Globe, Plus, Users, LogIn, Check, Clock, ArrowLeft, MapPin, BookOpen, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { getAuthorInfo, parseCreatedDate } from '@/lib/communityHelpers';

const GENRES = ['Fantasy', 'Sci-Fi', 'Romance', 'Thriller', 'Horror', 'Mystery', 'Literary', 'Historical'];

export default function PublicWorldsTab() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedWorld, setSelectedWorld] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', genre: '', cover_image_url: '', tags: [] });
  const [tagInput, setTagInput] = useState('');

  const { data: worlds = [], isLoading } = useQuery({
    queryKey: ['publicWorlds'],
    queryFn: () => db.entities.PublicWorld.filter({}, '-created_date', 100),
  });

  const { data: allWorldMemberships = [] } = useQuery({
    queryKey: ['allWorldMemberships'],
    queryFn: () => db.entities.WorldMembership.filter({ status: 'member' }, '-created_date', 500),
  });

  const worldMemberCountMap = {};
  allWorldMemberships.forEach(m => {
    worldMemberCountMap[m.world_id] = (worldMemberCountMap[m.world_id] || 0) + 1;
  });

  const createWorld = useMutation({
    mutationFn: async (data) => {
      const world = await db.entities.PublicWorld.create(data);
      // Auto-add creator as a member so they don't need to request to join
      await db.entities.WorldMembership.create({
        world_id: world.id,
        member_email: user.email,
        member_name: user?.full_name || user.email.split('@')[0],
        status: 'member',
      });
      await db.entities.PublicWorld.update(world.id, { member_count: 1 });
      return world;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publicWorlds'] });
      queryClient.invalidateQueries({ queryKey: ['allWorldMemberships'] });
      setShowCreate(false);
      setForm({ title: '', description: '', genre: '', cover_image_url: '', tags: [] });
      toast.success('Public world created!');
    },
  });

  const handleCreate = () => {
    if (!form.title.trim()) return;
    const author = getAuthorInfo(user, null);
    createWorld.mutate({
      ...form,
      owner_name: author.name,
      owner_avatar: '',
      member_count: 0,
      entry_count: 0,
    });
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm({ ...form, tags: [...form.tags, t] });
      setTagInput('');
    }
  };

  if (selectedWorld) {
    return <WorldDetail world={selectedWorld} onBack={() => setSelectedWorld(null)} />;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Globe className="w-5 h-5 text-sanctum-blue" /> Public Worlds
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Collaborative world-building — join and contribute to shared worlds</p>
        </div>
        <Button size="sm" className="bg-sanctum-blue hover:bg-sanctum-blue/90 text-white" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> Publish World
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-muted border-t-sanctum-blue rounded-full animate-spin" />
        </div>
      ) : worlds.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Globe className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No public worlds yet. Be the first to share your world!</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {worlds.map((w, i) => {
            const isOwner = w.created_by === user?.email;
            return (
              <motion.div key={w.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="bg-card border-border overflow-hidden hover:border-sanctum-blue/30 transition-colors cursor-pointer" onClick={() => setSelectedWorld(w)}>
                  {w.cover_image_url && (
                    <div className="h-28 w-full overflow-hidden bg-muted">
                      <img src={w.cover_image_url} alt={w.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className="font-semibold text-foreground text-sm line-clamp-1">{w.title}</h3>
                      {isOwner && <Badge className="text-[9px] h-4 bg-sanctum-green/20 text-sanctum-green border-0">Owner</Badge>}
                    </div>
                    {w.genre && <Badge variant="secondary" className="text-[9px] h-4 mb-2">{w.genre}</Badge>}
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{w.description || 'No description'}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {worldMemberCountMap[w.id] || 0}</span>
                      <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> {w.entry_count || 0}</span>
                      <span className="flex items-center gap-1 ml-auto"><User className="w-3 h-3" /> {w.owner_name}</span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card border-border text-foreground">
          <DialogHeader><DialogTitle>Publish a Public World</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs text-muted-foreground uppercase">World Name</Label>
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="bg-muted border-border" placeholder="The Shattered Isles..." />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Description</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="bg-muted border-border h-20" placeholder="What makes this world unique?" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Cover Image URL (optional)</Label>
              <Input value={form.cover_image_url} onChange={e => setForm({ ...form, cover_image_url: e.target.value })} className="bg-muted border-border" placeholder="https://..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Genre</Label>
                <Input value={form.genre} onChange={e => setForm({ ...form, genre: e.target.value })} className="bg-muted border-border" placeholder="Fantasy..." />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Add Tag</Label>
                <div className="flex gap-1">
                  <Input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} className="bg-muted border-border" placeholder="magic..." />
                  <Button size="sm" variant="outline" onClick={addTag}>Add</Button>
                </div>
              </div>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {form.tags.map(t => (
                  <Badge key={t} variant="secondary" className="text-[10px] cursor-pointer" onClick={() => setForm({ ...form, tags: form.tags.filter(x => x !== t) })}>{t} ×</Badge>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.title.trim() || createWorld.isPending} className="bg-sanctum-blue hover:bg-sanctum-blue/90 text-white">
              {createWorld.isPending ? 'Publishing...' : 'Publish World'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WorldDetail({ world, onBack }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [entryForm, setEntryForm] = useState({ name: '', type: 'character', summary: '', fields: {} });
  const [customTypes, setCustomTypes] = useState([]);
  const [showCustomType, setShowCustomType] = useState(false);
  const [customTypeName, setCustomTypeName] = useState('');

  const isOwner = world.created_by === user?.email;

  const { data: memberships = [] } = useQuery({
    queryKey: ['worldMemberships', world.id],
    queryFn: () => db.entities.WorldMembership.filter({ world_id: world.id }),
  });

  const myMembership = memberships.find(m => m.member_email === user?.email);
  const isMember = myMembership?.status === 'member';
  const isPending = myMembership?.status === 'pending';
  const canContribute = isOwner || isMember;

  const { data: entries = [], isLoading: loadingEntries } = useQuery({
    queryKey: ['worldEntries', 'public', world.id],
    queryFn: () => db.entities.WorldEntry.filter({ project_id: world.id }, '-created_date', 200),
  });

  const joinWorld = useMutation({
    mutationFn: async () => {
      if (myMembership) {
        return await db.entities.WorldMembership.update(myMembership.id, { status: 'member' });
      }
      return await db.entities.WorldMembership.create({
        world_id: world.id,
        member_email: user.email,
        member_name: user.full_name || user.email.split('@')[0],
        status: 'member',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['worldMemberships', world.id] });
      queryClient.invalidateQueries({ queryKey: ['allWorldMemberships'] });
      db.entities.PublicWorld.update(world.id, { member_count: (world.member_count || 0) + 1 }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['publicWorlds'] });
      });
      toast.success('You are now a member!');
    },
  });

  const approveMember = useMutation({
    mutationFn: (membershipId) => db.entities.WorldMembership.update(membershipId, { status: 'member' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['worldMemberships', world.id] });
      queryClient.invalidateQueries({ queryKey: ['allWorldMemberships'] });
      const newCount = (world.member_count || 0) + 1;
      db.entities.PublicWorld.update(world.id, { member_count: newCount }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['publicWorlds'] });
      });
      toast.success('Member approved!');
    },
  });

  const createEntry = useMutation({
    mutationFn: (data) => db.entities.WorldEntry.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['worldEntries', 'public', world.id] });
      const newCount = (world.entry_count || 0) + 1;
      db.entities.PublicWorld.update(world.id, { entry_count: newCount }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['publicWorlds'] });
      });
      setShowEntryForm(false);
      setEntryForm({ name: '', type: 'character', summary: '', fields: {} });
      toast.success('Entry added to the world!');
    },
  });

  const handleAddEntry = () => {
    if (!entryForm.name.trim()) return;
    createEntry.mutate({
      project_id: world.id,
      type: entryForm.type,
      name: entryForm.name,
      summary: entryForm.summary,
      fields: {},
      tags: ['public-world'],
    });
  };

  const pendingMembers = memberships.filter(m => m.status === 'pending');
  const activeMembers = memberships.filter(m => m.status === 'member');

  const BASE_ENTRY_TYPES = [
    { id: 'character', label: 'Character', icon: User },
    { id: 'location', label: 'Location', icon: MapPin },
    { id: 'lore', label: 'Lore', icon: BookOpen },
  ];
  const ALL_ENTRY_TYPES = [...BASE_ENTRY_TYPES, ...customTypes.map(t => ({ id: t.id, label: t.label, icon: BookOpen }))];

  const addCustomType = () => {
    const name = customTypeName.trim();
    if (!name) { setShowCustomType(false); return; }
    const id = name.toLowerCase().replace(/\s+/g, '_');
    if (!ALL_ENTRY_TYPES.some(t => t.id === id)) {
      setCustomTypes(prev => [...prev, { id, label: name }]);
      setEntryForm(prev => ({ ...prev, type: id }));
    }
    setCustomTypeName('');
    setShowCustomType(false);
  };

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-4 text-muted-foreground">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Worlds
      </Button>

      {world.cover_image_url && (
        <div className="h-40 w-full overflow-hidden rounded-xl bg-muted mb-4">
          <img src={world.cover_image_url} alt={world.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">{world.title}</h2>
          <div className="flex items-center gap-2 mt-1">
            {world.genre && <Badge variant="secondary" className="text-[10px]">{world.genre}</Badge>}
            <span className="text-xs text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> {world.owner_name}</span>
          </div>
        </div>
        {!isOwner && !isMember && (
          <Button size="sm" variant="outline" className="border-sanctum-blue/30 text-sanctum-blue hover:bg-sanctum-blue/10" onClick={() => joinWorld.mutate()} disabled={joinWorld.isPending}>
            <LogIn className="w-4 h-4 mr-1" /> Join
          </Button>
        )}
        {isMember && !isOwner && <Badge className="bg-sanctum-green/20 text-sanctum-green border-0"><Check className="w-3 h-3 mr-1" /> Member</Badge>}
      </div>

      {world.description && <p className="text-sm text-muted-foreground mb-4">{world.description}</p>}

      {/* Pending requests (owner only) */}
      {isOwner && pendingMembers.length > 0 && (
        <Card className="bg-sanctum-gold/5 border-sanctum-gold/30 p-3 mb-4">
          <p className="text-xs font-semibold text-sanctum-gold mb-2">Pending Join Requests ({pendingMembers.length})</p>
          <div className="space-y-1">
            {pendingMembers.map(m => (
              <div key={m.id} className="flex items-center justify-between">
                <span className="text-xs text-foreground">{m.member_name}</span>
                <Button size="sm" className="h-6 text-[10px] bg-sanctum-green/20 text-sanctum-green hover:bg-sanctum-green/30" onClick={() => approveMember.mutate(m.id)}>
                  Approve
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Members */}
      {activeMembers.length > 0 && (
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-3.5 h-3.5 text-muted-foreground" />
          <div className="flex -space-x-1.5">
            <div className="w-6 h-6 rounded-full bg-sanctum-blue/20 border border-card flex items-center justify-center text-[9px] font-bold text-sanctum-blue">{world.owner_name?.[0]?.toUpperCase()}</div>
            {activeMembers.slice(0, 8).map(m => (
              <div key={m.id} className="w-6 h-6 rounded-full bg-muted border border-card flex items-center justify-center text-[9px] font-bold text-muted-foreground" title={m.member_name}>
                {m.member_name?.[0]?.toUpperCase()}
              </div>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">{activeMembers.length} members</span>
        </div>
      )}

      {/* Entries */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-foreground">World Entries ({entries.length})</h3>
        {canContribute && (
          <Button size="sm" variant="outline" className="h-7 text-xs border-sanctum-blue/30 text-sanctum-blue hover:bg-sanctum-blue/10" onClick={() => setShowEntryForm(!showEntryForm)}>
            <Plus className="w-3 h-3 mr-1" /> Add Entry
          </Button>
        )}
      </div>

      {showEntryForm && (
        <Card className="bg-muted/40 border-border p-4 mb-3 space-y-2">
          <div className="flex flex-wrap gap-2 items-center">
            {ALL_ENTRY_TYPES.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.id} onClick={() => setEntryForm({ ...entryForm, type: t.id })}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs ${entryForm.type === t.id ? 'bg-sanctum-blue/20 text-sanctum-blue' : 'text-muted-foreground hover:bg-muted'}`}>
                  <Icon className="w-3 h-3" /> {t.label}
                </button>
              );
            })}
            {showCustomType ? (
              <div className="flex items-center gap-1">
                <input
                  autoFocus
                  value={customTypeName}
                  onChange={e => setCustomTypeName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomType(); } if (e.key === 'Escape') { setShowCustomType(false); setCustomTypeName(''); } }}
                  placeholder="Custom type name…"
                  className="h-7 w-36 rounded-md bg-card border border-border px-2 text-xs text-foreground"
                />
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={addCustomType}>Add</Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setShowCustomType(false); setCustomTypeName(''); }}>Cancel</Button>
              </div>
            ) : (
              <button onClick={() => setShowCustomType(true)} title="Add custom entry type"
                className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-sanctum-blue hover:bg-sanctum-blue/10">
                <Plus className="w-3 h-3" />
              </button>
            )}
          </div>
          <Input value={entryForm.name} onChange={e => setEntryForm({ ...entryForm, name: e.target.value })} className="bg-card border-border h-8 text-sm" placeholder="Entry name..." />
          <Textarea value={entryForm.summary} onChange={e => setEntryForm({ ...entryForm, summary: e.target.value })} className="bg-card border-border h-20 text-sm" placeholder="Describe this entry..." />
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowEntryForm(false)}>Cancel</Button>
            <Button size="sm" className="bg-sanctum-blue hover:bg-sanctum-blue/90 text-white" onClick={handleAddEntry} disabled={!entryForm.name.trim() || createEntry.isPending}>
              {createEntry.isPending ? 'Adding...' : 'Add Entry'}
            </Button>
          </div>
        </Card>
      )}

      {loadingEntries ? (
        <div className="flex justify-center py-8"><div className="w-5 h-5 border-2 border-muted border-t-sanctum-blue rounded-full animate-spin" /></div>
      ) : entries.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="text-xs">No entries yet. {canContribute ? 'Add the first one!' : 'Join to contribute.'}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map(e => {
            const entryOwner = e.created_by === user?.email;
            return (
              <Card key={e.id} className="bg-card border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge variant="secondary" className="text-[9px] h-4 capitalize">{e.type}</Badge>
                      <h4 className="text-sm font-medium text-foreground truncate">{e.name}</h4>
                    </div>
                    {e.summary && <p className="text-xs text-muted-foreground line-clamp-2">{e.summary}</p>}
                    <p className="text-[10px] text-muted-foreground mt-1">by {e.created_by === world.created_by ? world.owner_name : e.created_by?.split('@')[0]}</p>
                  </div>
                  {entryOwner && !entryOwner && null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {!canContribute && (
        <p className="text-xs text-center text-muted-foreground mt-4">You need to be a member to add entries. Request to join above.</p>
      )}
    </div>
  );
}