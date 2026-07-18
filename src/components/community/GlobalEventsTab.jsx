import db from '@/api/base44Client';
import React, { useState } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useSanctum } from '@/lib/SanctumContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Trophy, Plus, Flame, Star, ArrowLeft, Calendar, ExternalLink, Loader2, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { format, isAfter, isBefore, parseISO } from 'date-fns';
import { runModeration, logModeration } from '@/lib/contentModeration';

export default function GlobalEventsTab() {
  const { user } = useAuth();
  const { profile } = useSanctum();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [moderating, setModerating] = useState(false);
  const [modError, setModError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', event_type: 'word_sprint', start_date: format(new Date(), 'yyyy-MM-dd'), end_date: '', target_value: 50000 });

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['globalEvents'],
    queryFn: () => db.entities.GlobalEvent.filter({}, '-created_date', 50),
  });

  const createEvent = useMutation({
    mutationFn: (data) => db.entities.GlobalEvent.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['globalEvents'] });
      setShowCreate(false);
      setForm({ name: '', description: '', event_type: 'word_sprint', start_date: format(new Date(), 'yyyy-MM-dd'), end_date: '', target_value: 50000 });
      toast.success('Global event created!');
    },
  });

  if (selectedEvent) {
    return <EventDetail event={selectedEvent} onBack={() => setSelectedEvent(null)} profile={profile} />;
  }

  const today = new Date();
  const activeEvents = events.filter(e => e.is_active && (!e.end_date || isAfter(parseISO(e.end_date), today)));
  const pastEvents = events.filter(e => !e.is_active || (e.end_date && isBefore(parseISO(e.end_date), today)));

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Trophy className="w-5 h-5 text-sanctum-gold" /> Global Events
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Community-wide writing challenges with a shared leaderboard</p>
        </div>
        <Button size="sm" className="bg-sanctum-gold/80 hover:bg-sanctum-gold text-black font-semibold" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> Create Event
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" /></div>
      ) : activeEvents.length === 0 && pastEvents.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No events yet. Create the first global writing challenge!</p>
        </div>
      ) : (
        <>
          {activeEvents.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2"><Flame className="w-4 h-4 text-sanctum-red" /> Active Events</h3>
              <div className="space-y-3">
                {activeEvents.map((e, i) => <EventCard key={e.id} event={e} onClick={() => setSelectedEvent(e)} index={i} />)}
              </div>
            </div>
          )}
          {pastEvents.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Past Events</h3>
              <div className="space-y-3 opacity-70">
                {pastEvents.map((e, i) => <EventCard key={e.id} event={e} onClick={() => setSelectedEvent(e)} index={i} />)}
              </div>
            </div>
          )}
        </>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card border-border text-foreground">
          <DialogHeader><DialogTitle>Create a Global Writing Event</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Event Name</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-muted border-border" placeholder="NaNoWriMo Sprint..." />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Description</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="bg-muted border-border h-16" placeholder="Write 50,000 words together this month!" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Start Date</Label>
                <Input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} className="bg-muted border-border" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">End Date</Label>
                <Input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} className="bg-muted border-border" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Type</Label>
                <select value={form.event_type} onChange={e => setForm({ ...form, event_type: e.target.value })} className="w-full h-9 rounded-md bg-muted border border-border text-sm px-2 text-foreground">
                  <option value="word_sprint">Word Sprint (total words)</option>
                  <option value="streak">Streak Challenge (days)</option>
                  <option value="session_count">Session Count</option>
                </select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Community Target</Label>
                <Input type="number" value={form.target_value} onChange={e => setForm({ ...form, target_value: Number(e.target.value) })} className="bg-muted border-border font-mono" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            {modError && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{modError}</span>
              </div>
            )}
            <Button onClick={async () => {
              setModError('');
              setModerating(true);
              try {
                const result = await runModeration(form.name, form.description, '');
                await logModeration(user?.email, form.name, form.description, result, 'event');
                if (result.decision === 'block') {
                  setModError(`Content blocked: ${result.reason}`);
                  setModerating(false);
                  return;
                }
                createEvent.mutate({ ...form, creator_name: user?.full_name || user?.email?.split('@')[0], total_contributed: 0, is_active: true });
                setModerating(false);
              } catch (e) {
                setModError('Moderation check failed. Please try again.');
                setModerating(false);
              }
            }}
              disabled={!form.name.trim() || !form.end_date || createEvent.isPending || moderating} className="bg-sanctum-gold/80 hover:bg-sanctum-gold text-black font-semibold">
              {moderating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {moderating ? 'Reviewing...' : 'Create Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EventCard({ event, onClick, index }) {
  const progress = Math.min(((event.total_contributed || 0) / (event.target_value || 1)) * 100, 100);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
      <Card className="bg-card border-border p-4 hover:border-sanctum-gold/30 transition-colors cursor-pointer" onClick={onClick}>
        <div className="flex items-start justify-between mb-2">
          <div>
            <h4 className="text-sm font-semibold text-foreground">{event.name}</h4>
            {event.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{event.description}</p>}
          </div>
          <Badge className="text-[9px] border-0 bg-sanctum-gold/20 text-sanctum-gold flex-shrink-0">{(event.event_type || '').replace('_', ' ')}</Badge>
        </div>
        <div className="mb-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>{(event.total_contributed || 0).toLocaleString()} / {(event.target_value || 0).toLocaleString()}</span>
            <span>{Math.floor(progress)}%</span>
          </div>
          <Progress value={progress} className="h-1.5 bg-muted [&>div]:bg-sanctum-gold" />
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {event.end_date && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Ends {format(parseISO(event.end_date), 'MMM d')}</span>}
          <span>by {event.creator_name}</span>
        </div>
      </Card>
    </motion.div>
  );
}

function EventDetail({ event, onBack, profile }) {
  const { user } = useAuth();
  const { data: contributions = [] } = useQuery({
    queryKey: ['eventContributions', event.id],
    queryFn: () => db.entities.GlobalEventContribution.filter({ event_id: event.id }, '-updated_date', 200),
  });

  const myContrib = contributions.find(c => c.created_by === user?.email);

  // Sort leaderboard
  const leaderboard = [...contributions].sort((a, b) => (b.words_added || 0) - (a.words_added || 0));
  const progress = Math.min(((event.total_contributed || 0) / (event.target_value || 1)) * 100, 100);

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-4 text-muted-foreground">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Events
      </Button>

      <div className="mb-4">
        <h2 className="text-xl font-bold text-foreground mb-1">{event.name}</h2>
        {event.description && <p className="text-sm text-muted-foreground mb-3">{event.description}</p>}
        <Card className="bg-sanctum-gold/5 border-sanctum-gold/30 p-4 mb-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span className="font-semibold text-sanctum-gold">Community Progress</span>
            <span>{(event.total_contributed || 0).toLocaleString()} / {(event.target_value || 0).toLocaleString()} words</span>
          </div>
          <Progress value={progress} className="h-3 bg-muted [&>div]:bg-sanctum-gold" />
          <p className="text-xs text-center text-muted-foreground mt-2">{Math.floor(progress)}% of community goal reached</p>
        </Card>

        {/* How to contribute */}
        {event.is_active && (
          <Card className="bg-sanctum-gold/5 border-sanctum-gold/30 p-4 mb-4">
            <h3 className="text-sm font-semibold text-sanctum-gold mb-1 flex items-center gap-2">
              <Trophy className="w-4 h-4" /> How to Contribute
            </h3>
            {myContrib && (
              <p className="text-xs text-sanctum-green mb-2 font-medium">
                ✓ You've contributed {(myContrib.words_added || 0).toLocaleString()} words across {myContrib.sessions_count || 0} session{myContrib.sessions_count !== 1 ? 's' : ''}.
              </p>
            )}
            <p className="text-xs text-muted-foreground mb-3">
              Start a writing session in <span className="text-sanctum-gold font-semibold">"{event.name}"</span> mode from the Desk. Your words are automatically counted toward this event when the session ends.
            </p>
            <Link to="/Desk">
              <Button size="sm" className="bg-sanctum-gold/80 hover:bg-sanctum-gold text-black font-semibold">
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Go to Desk & Start Session
              </Button>
            </Link>
          </Card>
        )}
      </div>

      {/* Leaderboard */}
      <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2"><Trophy className="w-4 h-4 text-sanctum-gold" /> Leaderboard</h3>
      {leaderboard.length === 0 ? (
        <p className="text-xs text-center text-muted-foreground py-6">No contributions yet. Be the first!</p>
      ) : (
        <div className="space-y-2">
          {leaderboard.map((c, i) => {
            const isMe = c.created_by === user?.email;
            const medals = ['🥇', '🥈', '🥉'];
            return (
              <Card key={c.id} className={`bg-card border-border p-3 flex items-center gap-3 ${isMe ? 'border-sanctum-gold/40 bg-sanctum-gold/5' : ''}`}>
                <span className="text-sm w-6 text-center">{medals[i] || `${i + 1}.`}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{c.contributor_name} {isMe && '(you)'}</p>
                  <p className="text-xs text-muted-foreground">{c.sessions_count || 0} session{c.sessions_count !== 1 ? 's' : ''}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-sanctum-gold" />
                  <span className="text-sm font-bold font-mono text-sanctum-gold">{(c.words_added || 0).toLocaleString()}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}