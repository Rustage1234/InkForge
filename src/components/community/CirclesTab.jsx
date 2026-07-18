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
import { Users, Plus, LogIn, Check, Clock, ArrowLeft, Hash } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import PostFeed from './PostFeed';

const CATEGORIES = ['General', 'Sci-Fi', 'Fantasy', 'Romance', 'Thriller', 'Horror', 'Mystery', 'Poetry', 'Non-Fiction', 'Critique & Feedback', 'Daily Flash Fiction', 'Worldbuilding'];
const EMOJIS = ['✍️', '🚀', '⚔️', '🔍', '💕', '👻', '📜', '🌌', '🔮', '📚', '🎭', '✨'];

export default function CirclesTab({ onOpen }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedCircle, setSelectedCircle] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', category: 'General', rules: '', icon_emoji: '✍️' });

  const { data: circles = [], isLoading } = useQuery({
    queryKey: ['writingCircles'],
    queryFn: () => db.entities.WritingCircle.filter({}, '-created_date', 100),
  });

  const { data: myMemberships = [] } = useQuery({
    queryKey: ['myCircleMemberships', user?.email],
    queryFn: () => db.entities.CircleMembership.filter({ member_email: user.email }),
    enabled: !!user?.email,
  });

  const { data: allMemberships = [] } = useQuery({
    queryKey: ['allCircleMemberships'],
    queryFn: () => db.entities.CircleMembership.filter({ status: 'member' }, '-created_date', 500),
  });

  const memberCountMap = {};
  allMemberships.forEach(m => {
    memberCountMap[m.circle_id] = (memberCountMap[m.circle_id] || 0) + 1;
  });

  const createCircle = useMutation({
    mutationFn: async (data) => {
      const circle = await db.entities.WritingCircle.create(data);
      await db.entities.CircleMembership.create({
        circle_id: circle.id,
        member_email: user.email,
        member_name: user.full_name || user.email.split('@')[0],
        status: 'member',
      });
      await db.entities.WritingCircle.update(circle.id, { member_count: 1 });
      return circle;
    },
    onSuccess: (circle) => {
      queryClient.invalidateQueries({ queryKey: ['writingCircles'] });
      queryClient.invalidateQueries({ queryKey: ['myCircleMemberships', user?.email] });
      queryClient.invalidateQueries({ queryKey: ['allCircleMemberships'] });
      setShowCreate(false);
      setForm({ name: '', description: '', category: 'General', rules: '', icon_emoji: '✍️' });
      toast.success('Writing Circle created!');
      setSelectedCircle(circle);
    },
  });

  const handleCreate = () => {
    if (!form.name.trim()) return;
    createCircle.mutate({
      ...form,
      owner_name: user?.full_name || user?.email?.split('@')[0],
      is_open: true,
      member_count: 0,
    });
  };

  if (selectedCircle) {
    return <CircleDetail circle={selectedCircle} onBack={() => setSelectedCircle(null)} myMemberships={myMemberships} onOpen={onOpen} />;
  }

  const myCircleIds = new Set(myMemberships.filter(m => m.status === 'member').map(m => m.circle_id));

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-sanctum-purple" /> Writing Circles
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Focused groups for critique, challenges, and niche communities</p>
        </div>
        <Button size="sm" className="bg-sanctum-purple hover:bg-sanctum-purple/90 text-white" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> Create Circle
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-purple rounded-full animate-spin" /></div>
      ) : circles.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No circles yet. Create the first one!</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {circles.map((c, i) => {
            const isMember = myCircleIds.has(c.id);
            const isOwner = c.created_by === user?.email;
            return (
              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="bg-card border-border p-4 hover:border-sanctum-purple/30 transition-colors cursor-pointer h-full flex flex-col" onClick={() => setSelectedCircle(c)}>
                  <div className="flex items-start gap-2 mb-2">
                    <span className="text-2xl">{c.icon_emoji || '✍️'}</span>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground text-sm line-clamp-1">{c.name}</h3>
                      <Badge variant="secondary" className="text-[9px] h-4 mt-0.5">{c.category}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 flex-1 mb-2">{c.description || 'No description'}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {memberCountMap[c.id] || 0}</span>
                    {isMember && <Badge className="text-[9px] h-4 bg-sanctum-green/20 text-sanctum-green border-0 ml-auto">Joined</Badge>}
                    {isOwner && !isMember && <Badge className="text-[9px] h-4 bg-sanctum-purple/20 text-sanctum-purple border-0 ml-auto">Owner</Badge>}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card border-border text-foreground">
          <DialogHeader><DialogTitle>Create a Writing Circle</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Circle Name</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-muted border-border" placeholder="Sci-Fi Enthusiasts..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Category</Label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full h-9 rounded-md bg-muted border border-border text-sm px-2 text-foreground">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Icon</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {EMOJIS.map(e => (
                    <button key={e} onClick={() => setForm({ ...form, icon_emoji: e })} className={`w-7 h-7 rounded text-sm ${form.icon_emoji === e ? 'bg-sanctum-purple/20 ring-1 ring-sanctum-purple' : 'hover:bg-muted'}`}>{e}</button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Description</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="bg-muted border-border h-16" placeholder="What's this circle about?" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Rules (optional)</Label>
              <Textarea value={form.rules} onChange={e => setForm({ ...form, rules: e.target.value })} className="bg-muted border-border h-16" placeholder="Post at least once a week, be constructive..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.name.trim() || createCircle.isPending} className="bg-sanctum-purple hover:bg-sanctum-purple/90 text-white">
              {createCircle.isPending ? 'Creating...' : 'Create Circle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CircleDetail({ circle, onBack, onOpen }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isOwner = circle.created_by === user?.email;

  const { data: memberships = [] } = useQuery({
    queryKey: ['circleMemberships', circle.id],
    queryFn: () => db.entities.CircleMembership.filter({ circle_id: circle.id }),
  });

  const myMembership = memberships.find(m => m.member_email === user?.email);
  const isMember = myMembership?.status === 'member';
  const isPending = myMembership?.status === 'pending';
  const canSee = isOwner || isMember;

  const joinCircle = useMutation({
    mutationFn: () => db.entities.CircleMembership.create({
      circle_id: circle.id,
      member_email: user.email,
      member_name: user.full_name || user.email.split('@')[0],
      status: circle.is_open ? 'member' : 'pending',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circleMemberships', circle.id] });
      queryClient.invalidateQueries({ queryKey: ['allCircleMemberships'] });
      if (circle.is_open) {
        db.entities.WritingCircle.update(circle.id, { member_count: (circle.member_count || 0) + 1 });
        toast.success('Joined the circle!');
      } else {
        toast.success('Join request sent!');
      }
    },
  });

  const approveMember = useMutation({
    mutationFn: (id) => db.entities.CircleMembership.update(id, { status: 'member' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circleMemberships', circle.id] });
      queryClient.invalidateQueries({ queryKey: ['allCircleMemberships'] });
      db.entities.WritingCircle.update(circle.id, { member_count: (circle.member_count || 0) + 1 });
      toast.success('Member approved!');
    },
  });

  const pendingMembers = memberships.filter(m => m.status === 'pending');
  const activeMembers = memberships.filter(m => m.status === 'member');

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-4 text-muted-foreground">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Circles
      </Button>

      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          <span className="text-3xl">{circle.icon_emoji || '✍️'}</span>
          <div>
            <h2 className="text-xl font-bold text-foreground">{circle.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-[10px]">{circle.category}</Badge>
              <span className="text-xs text-muted-foreground"><Users className="w-3 h-3 inline mr-0.5" /> {activeMembers.length || circle.member_count || 0} members</span>
            </div>
          </div>
        </div>
        {!isOwner && !isMember && !isPending && (
          <Button size="sm" className="bg-sanctum-purple hover:bg-sanctum-purple/90 text-white" onClick={() => joinCircle.mutate()} disabled={joinCircle.isPending}>
            <LogIn className="w-4 h-4 mr-1" /> {circle.is_open ? 'Join' : 'Request to Join'}
          </Button>
        )}
        {isPending && <Badge className="bg-sanctum-gold/20 text-sanctum-gold border-0"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>}
        {isMember && !isOwner && <Badge className="bg-sanctum-green/20 text-sanctum-green border-0"><Check className="w-3 h-3 mr-1" /> Member</Badge>}
      </div>

      {circle.description && <p className="text-sm text-muted-foreground mb-3">{circle.description}</p>}

      {circle.rules && (
        <Card className="bg-muted/30 border-border p-3 mb-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Circle Rules</p>
          <p className="text-xs text-foreground/80 whitespace-pre-wrap">{circle.rules}</p>
        </Card>
      )}

      {isOwner && pendingMembers.length > 0 && (
        <Card className="bg-sanctum-gold/5 border-sanctum-gold/30 p-3 mb-4">
          <p className="text-xs font-semibold text-sanctum-gold mb-2">Pending Requests ({pendingMembers.length})</p>
          {pendingMembers.map(m => (
            <div key={m.id} className="flex items-center justify-between py-0.5">
              <span className="text-xs text-foreground">{m.member_name}</span>
              <Button size="sm" className="h-6 text-[10px] bg-sanctum-green/20 text-sanctum-green hover:bg-sanctum-green/30" onClick={() => approveMember.mutate(m.id)}>Approve</Button>
            </div>
          ))}
        </Card>
      )}

      {activeMembers.length > 0 && (
        <div className="flex items-center gap-2 mb-4">
          <div className="flex -space-x-1.5">
            <div className="w-6 h-6 rounded-full bg-sanctum-purple/20 border border-card flex items-center justify-center text-[9px] font-bold text-sanctum-purple">{circle.owner_name?.[0]?.toUpperCase()}</div>
            {activeMembers.slice(0, 10).map(m => (
              <div key={m.id} className="w-6 h-6 rounded-full bg-muted border border-card flex items-center justify-center text-[9px] font-bold text-muted-foreground" title={m.member_name}>{m.member_name?.[0]?.toUpperCase()}</div>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">{activeMembers.length} members</span>
        </div>
      )}

      <div className="mb-2">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5 mb-3">
          <Hash className="w-4 h-4 text-sanctum-purple" /> Circle Posts
        </h3>
        {canSee ? (
          <PostFeed
            fetchFn={async () => {
              const data = await db.entities.CommunityPost.filter({ tagged_circle_ids: circle.id }, '-created_date', 50);
              return data.filter(p => p.status === 'published');
            }}
            onOpen={onOpen}
            emptyMessage="No posts tagged this circle yet. Share a post and tag this circle to feature it here."
          />
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            <Hash className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">Join the circle to see posts.</p>
          </div>
        )}
      </div>
    </div>
  );
}