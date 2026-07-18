import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { MessageSquare, Plus, Coins, ArrowLeft, Star, CheckCircle2, Clock, Edit3 } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

export default function CritiqueTab() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedExchange, setSelectedExchange] = useState(null);
  const [showSubmit, setShowSubmit] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [content, setContent] = useState('');
  const [credits, setCredits] = useState(1);

  // My critique credit balance
  const { data: myCredit } = useQuery({
    queryKey: ['critiqueCredit', user?.email],
    queryFn: async () => {
      const all = await db.entities.CritiqueCredit.filter({ created_by: user.email });
      return all[0] || null;
    },
    enabled: !!user?.email,
  });

  const balance = myCredit?.balance ?? 1; // new users get 1 free credit

  const { data: exchanges = [], isLoading } = useQuery({
    queryKey: ['critiqueExchanges'],
    queryFn: () => db.entities.CritiqueExchange.filter({}, '-created_date', 100),
  });

  const { data: allReviews = [] } = useQuery({
    queryKey: ['allCritiqueReviews'],
    queryFn: () => db.entities.CritiqueReview.filter({}, '-created_date', 200),
  });

  const reviewedExchangeIds = new Set(allReviews.map(r => r.exchange_id));

  const createExchange = useMutation({
    mutationFn: async (data) => {
      // Create exchange first, then deduct credit (prevents credit loss on failure)
      const exchange = await db.entities.CritiqueExchange.create(data);
      if (myCredit) {
        await db.entities.CritiqueCredit.update(myCredit.id, { balance: balance - data.credits_offered });
      } else {
        await db.entities.CritiqueCredit.create({ balance: 1 - data.credits_offered });
      }
      return exchange;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['critiqueExchanges'] });
      queryClient.invalidateQueries({ queryKey: ['critiqueCredit', user.email] });
      setShowSubmit(false);
      setPostTitle('');
      setContent('');
      setCredits(1);
      toast.success('Critique request submitted!');
    },
  });

  const handleSubmit = () => {
    if (!postTitle.trim() || !content.trim()) return;
    if (balance < credits) { toast.error('Not enough critique credits.'); return; }
    createExchange.mutate({
      requester_name: user?.full_name || user?.email?.split('@')[0],
      requester_email: user?.email,
      requester_avatar: '',
      post_title: postTitle,
      content_snapshot: content,
      excerpt: content.slice(0, 200),
      word_count: content.trim().split(/\s+/).length,
      credits_offered: credits,
      status: 'open',
    });
  };

  if (selectedExchange) {
    return <ExchangeDetail exchange={selectedExchange} onBack={() => setSelectedExchange(null)} myCredit={myCredit} balance={balance} />;
  }

  const openExchanges = exchanges.filter(e => e.status === 'open' && e.requester_email !== user?.email && e.created_by !== user?.email && !reviewedExchangeIds.has(e.id));
  const myExchanges = exchanges.filter(e => e.requester_email === user?.email || e.created_by === user?.email);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-sanctum-red" /> Critique Exchange
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Give feedback to earn credits. Spend credits to get critiques on your work.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-muted px-3 py-1.5 rounded-lg">
            <Coins className="w-3.5 h-3.5 text-sanctum-gold" />
            <span className="text-sm font-bold text-sanctum-gold">{balance}</span>
            <span className="text-xs text-muted-foreground">credits</span>
          </div>
          <Button size="sm" className="bg-sanctum-red/80 hover:bg-sanctum-red text-white" onClick={() => setShowSubmit(true)}>
            <Plus className="w-4 h-4" /> Request Critique
          </Button>
        </div>
      </div>

      {/* Open requests from others */}
      <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
        Open Requests <Badge className="bg-sanctum-green/20 text-sanctum-green border-0 text-[10px]">Earn credits by reviewing</Badge>
      </h3>
      {isLoading ? (
        <div className="flex justify-center py-8"><div className="w-5 h-5 border-2 border-muted border-t-sanctum-red rounded-full animate-spin" /></div>
      ) : openExchanges.length === 0 ? (
        <Card className="bg-card border-border p-6 text-center text-muted-foreground text-sm mb-6">No open requests yet. Submit your work and others will critique it!</Card>
      ) : (
        <div className="space-y-2 mb-6">
          {openExchanges.map((e, i) => (
            <motion.div key={e.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="bg-card border-border p-4 hover:border-sanctum-red/30 transition-colors cursor-pointer" onClick={() => setSelectedExchange(e)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-foreground mb-0.5">{e.post_title}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-2">{e.excerpt}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <span>{e.word_count} words</span>
                      <span>· by {e.requester_name}</span>
                      {e.created_date && <span>· {formatDistanceToNow(new Date(e.created_date), { addSuffix: true })}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <div className="flex items-center gap-1 bg-sanctum-gold/10 px-2 py-1 rounded">
                      <Coins className="w-3 h-3 text-sanctum-gold" />
                      <span className="text-xs font-bold text-sanctum-gold">+{e.credits_offered}</span>
                    </div>
                    <Badge className="bg-sanctum-green/20 text-sanctum-green border-0 text-[9px]">Open</Badge>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* My submitted requests */}
      {myExchanges.length > 0 && (
        <>
          <h3 className="text-sm font-semibold text-foreground mb-2">My Requests</h3>
          <div className="space-y-2">
            {myExchanges.map(e => (
              <Card key={e.id} className="bg-card border-border p-3 cursor-pointer hover:border-sanctum-red/20" onClick={() => setSelectedExchange(e)}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">{e.post_title}</p>
                  <Badge className={`text-[9px] border-0 ${reviewedExchangeIds.has(e.id) ? 'bg-sanctum-green/20 text-sanctum-green' : 'bg-muted text-muted-foreground'}`}>
                    {reviewedExchangeIds.has(e.id) ? <><CheckCircle2 className="w-2.5 h-2.5 inline mr-0.5" />Reviewed</> : <><Clock className="w-2.5 h-2.5 inline mr-0.5" />Waiting</>}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Submit dialog */}
      <Dialog open={showSubmit} onOpenChange={setShowSubmit}>
        <DialogContent className="bg-card border-border text-foreground max-w-lg">
          <DialogHeader><DialogTitle>Submit Work for Critique</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">You have <span className="text-sanctum-gold font-bold">{balance} credits</span>. Offering more credits attracts more reviewers.</p>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Title / Working Title</Label>
              <input value={postTitle} onChange={e => setPostTitle(e.target.value)} className="w-full h-9 rounded-md bg-muted border border-border px-3 text-sm text-foreground" placeholder="Chapter 1: The Beginning..." />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Paste Your Writing (up to ~2000 words)</Label>
              <Textarea value={content} onChange={e => setContent(e.target.value)} className="bg-muted border-border h-40 text-sm" placeholder="Paste the excerpt you'd like critiqued..." />
              <p className="text-[10px] text-muted-foreground mt-1">{content.trim().split(/\s+/).filter(Boolean).length} words</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Credits to Offer</Label>
              <div className="flex gap-2 mt-1">
                {[1, 2, 3].map(n => (
                  <button key={n} onClick={() => setCredits(n)} className={`flex-1 py-1.5 rounded-lg border text-sm font-bold ${credits === n ? 'border-sanctum-gold bg-sanctum-gold/10 text-sanctum-gold' : 'border-border text-muted-foreground'}`}>{n} ¢</button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSubmit(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!postTitle.trim() || !content.trim() || balance < credits || createExchange.isPending} className="bg-sanctum-red/80 hover:bg-sanctum-red text-white">
              {createExchange.isPending ? 'Submitting...' : `Submit (costs ${credits} credit${credits > 1 ? 's' : ''})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ExchangeDetail({ exchange, onBack, myCredit, balance }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isOwner = exchange.requester_email === user?.email || exchange.created_by === user?.email;
  const [reviewContent, setReviewContent] = useState('');
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(exchange.post_title);
  const [editContent, setEditContent] = useState(exchange.content_snapshot);

  const { data: reviews = [] } = useQuery({
    queryKey: ['critiqueReviews', exchange.id],
    queryFn: () => db.entities.CritiqueReview.filter({ exchange_id: exchange.id }),
  });

  const myReview = reviews.find(r => r.created_by === user?.email);
  const alreadyReviewed = !!myReview;

  // Pre-fill form when existing review loads (for editing)
  useEffect(() => {
    if (myReview) {
      setReviewContent(myReview.content || '');
      setStrengths(myReview.strengths || '');
      setImprovements(myReview.improvements || '');
    }
  }, [myReview?.id]);

  const submitReview = useMutation({
    mutationFn: async () => {
      if (myReview) {
        // Edit existing review — no credits, no status change
        await db.entities.CritiqueReview.update(myReview.id, {
          content: reviewContent,
          strengths,
          improvements,
        });
        return myReview;
      }
      // Create new review — first time only
      const review = await db.entities.CritiqueReview.create({
        exchange_id: exchange.id,
        reviewer_name: user?.full_name || user?.email?.split('@')[0],
        reviewer_avatar: '',
        content: reviewContent,
        strengths,
        improvements,
        rating: 5,
      });
      // Award credits to reviewer (only on first create)
      if (myCredit) {
        await db.entities.CritiqueCredit.update(myCredit.id, { balance: balance + exchange.credits_offered });
      } else {
        await db.entities.CritiqueCredit.create({ balance: 1 + exchange.credits_offered });
      }
      return review;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['critiqueReviews', exchange.id] });
      queryClient.invalidateQueries({ queryKey: ['critiqueExchanges'] });
      queryClient.invalidateQueries({ queryKey: ['critiqueCredit', user.email] });
      queryClient.invalidateQueries({ queryKey: ['allCritiqueReviews'] });
      toast.success(myReview ? 'Review updated!' : `Review submitted! +${exchange.credits_offered} credits earned.`);
    },
  });

  const saveEdit = useMutation({
    mutationFn: async () => {
      await db.entities.CritiqueExchange.update(exchange.id, {
        post_title: editTitle,
        content_snapshot: editContent,
        excerpt: editContent.slice(0, 200),
        word_count: editContent.trim().split(/\s+/).length,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['critiqueExchanges'] });
      setIsEditing(false);
      toast.success('Critique post updated!');
    },
  });

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-4 text-muted-foreground">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back
      </Button>

      <div className="mb-4">
        <div className="flex items-start justify-between mb-1 gap-2">
          {isEditing ? (
            <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="flex-1 h-9 rounded-md bg-muted border border-border px-3 text-sm text-foreground" />
          ) : (
            <h2 className="text-lg font-bold text-foreground">{exchange.post_title}</h2>
          )}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isOwner && !isEditing && reviews.length === 0 && (
              <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
                <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit
              </Button>
            )}
            {isOwner && isEditing && (
              <>
                <Button size="sm" variant="outline" onClick={() => { setIsEditing(false); setEditTitle(exchange.post_title); setEditContent(exchange.content_snapshot); }}>Cancel</Button>
                <Button size="sm" className="bg-sanctum-red/80 hover:bg-sanctum-red text-white" onClick={() => saveEdit.mutate()} disabled={!editTitle.trim() || !editContent.trim() || saveEdit.isPending}>
                  {saveEdit.isPending ? 'Saving...' : 'Save'}
                </Button>
              </>
            )}
            {!isEditing && (
              <Badge className={`text-[9px] border-0 ${reviews.length > 0 ? 'bg-sanctum-green/20 text-sanctum-green' : 'bg-muted text-muted-foreground'}`}>{reviews.length > 0 ? 'Reviewed' : exchange.status}</Badge>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mb-3">by {exchange.requester_name} · {exchange.word_count} words · offers {exchange.credits_offered} credit{exchange.credits_offered > 1 ? 's' : ''}</p>
        {isEditing ? (
          <Textarea value={editContent} onChange={e => setEditContent(e.target.value)} className="bg-muted border-border h-40 text-sm mb-4" />
        ) : (
          <Card className="bg-muted/40 border-border p-4 mb-4">
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{exchange.content_snapshot}</p>
          </Card>
        )}
      </div>

      {/* Existing reviews */}
      {reviews.length > 0 && (
        <div className="mb-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Reviews ({reviews.length})</h3>
          {reviews.map(r => (
            <Card key={r.id} className="bg-card border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full bg-sanctum-red/20 flex items-center justify-center text-[10px] font-bold text-sanctum-red">{r.reviewer_name?.[0]?.toUpperCase()}</div>
                <span className="text-xs font-semibold text-foreground">{r.reviewer_name}</span>
                <div className="flex ml-auto">{[...Array(r.rating || 5)].map((_, i) => <Star key={i} className="w-3 h-3 text-sanctum-gold fill-sanctum-gold" />)}</div>
              </div>
              {r.strengths && <p className="text-xs text-sanctum-green mb-1">💪 <strong>Strengths:</strong> {r.strengths}</p>}
              {r.improvements && <p className="text-xs text-sanctum-red mb-1">🔧 <strong>Improvements:</strong> {r.improvements}</p>}
              <p className="text-xs text-foreground/80 mt-2 leading-relaxed">{r.content}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Write or edit a review — one review per user per exchange */}
      {!isOwner && (reviews.length === 0 || myReview) && (
        <Card className="bg-muted/30 border-border p-4 space-y-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            {myReview ? <Edit3 className="w-3.5 h-3.5 text-sanctum-blue" /> : null}
            {myReview ? 'Edit Your Review' : `Write a Review — earn ${exchange.credits_offered} credit${exchange.credits_offered > 1 ? 's' : ''}`}
          </h3>
          <div>
            <Label className="text-xs text-muted-foreground">What works well?</Label>
            <Textarea value={strengths} onChange={e => setStrengths(e.target.value)} className="bg-card border-border h-16 text-sm" placeholder="The opening hook is strong..." />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">What could be improved?</Label>
            <Textarea value={improvements} onChange={e => setImprovements(e.target.value)} className="bg-card border-border h-16 text-sm" placeholder="The pacing slows in paragraph 3..." />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Overall feedback</Label>
            <Textarea value={reviewContent} onChange={e => setReviewContent(e.target.value)} className="bg-card border-border h-24 text-sm" placeholder="Your detailed critique..." />
          </div>
          <Button size="sm" className="w-full bg-sanctum-red/80 hover:bg-sanctum-red text-white" onClick={() => submitReview.mutate()} disabled={!reviewContent.trim() || submitReview.isPending}>
            {submitReview.isPending ? 'Saving...' : myReview ? 'Update Review' : 'Submit Review'}
          </Button>
          {myReview && (
            <p className="text-[10px] text-muted-foreground text-center">You can edit your review at any time. Credits are only awarded once.</p>
          )}
        </Card>
      )}
      {!isOwner && !myReview && reviews.length > 0 && <p className="text-xs text-center text-muted-foreground mt-4">This piece has already received a critique.</p>}
    </div>
  );
}