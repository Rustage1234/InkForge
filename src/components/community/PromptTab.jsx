import db from '@/api/base44Client';
import React, { useState } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Zap, Plus, MessageSquare, ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { runModeration, logModeration } from '@/lib/contentModeration';

export default function PromptTab() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [category, setCategory] = useState('general');
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [response, setResponse] = useState('');
  const [moderating, setModerating] = useState(false);
  const [modError, setModError] = useState('');

  const today = format(new Date(), 'yyyy-MM-dd');

  const { data: prompts = [], isLoading } = useQuery({
    queryKey: ['communityPrompts'],
    queryFn: () => db.entities.CommunityPrompt.filter({}, '-created_date', 50),
  });

  const createPrompt = useMutation({
    mutationFn: async (data) => {
      // Moderate before creating
      const result = await runModeration(data.prompt_text, '', '');
      await logModeration(user?.email, data.prompt_text, '', result, 'prompt');
      if (result.decision === 'block') {
        throw new Error(result.reason);
      }
      return db.entities.CommunityPrompt.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['communityPrompts'] });
      setShowCreate(false);
      setPromptText('');
      toast.success('Prompt submitted!');
    },
    onError: (e) => {
      toast.error(e.message || 'Failed to submit prompt');
    },
  });

  const submitResponse = useMutation({
    mutationFn: async ({ prompt, content }) => {
      // Moderate the response before posting
      const title = `Response to: "${prompt.prompt_text.slice(0, 50)}..."`;
      const result = await runModeration(title, content.slice(0, 200), content);
      await logModeration(user?.email, title, content, result, 'prompt_response');
      if (result.decision === 'block') {
        throw new Error(result.reason);
      }
      const moderationStatus = result.decision === 'flag' ? 'flagged' : 'approved';
      // Post as a community post tagged with this prompt
      const post = await db.entities.CommunityPost.create({
        title,
        content,
        excerpt: content.slice(0, 200),
        genre_tags: [`prompt:${prompt.id}`],
        status: 'published',
        moderation_status: moderationStatus,
        author_name: user?.full_name || user?.email?.split('@')[0],
        word_count: content.trim().split(/\s+/).filter(Boolean).length,
      });
      // Increment response count
      await db.entities.CommunityPrompt.update(prompt.id, { response_count: (prompt.response_count || 0) + 1 });
      return post;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['communityPrompts'] });
      setSelectedPrompt(null);
      setResponse('');
      toast.success('Response posted to community!');
    },
    onError: (e) => {
      toast.error(e.message || 'Failed to post response');
    },
  });

  if (selectedPrompt) {
    return (
      <div>
        <Button variant="ghost" size="sm" onClick={() => setSelectedPrompt(null)} className="mb-4 text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Prompts
        </Button>
        <Card className="bg-sanctum-gold/5 border-sanctum-gold/30 p-5 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-sanctum-gold" />
            <span className="text-xs font-semibold text-sanctum-gold uppercase">Writing Prompt</span>
          </div>
          <p className="text-base font-medium text-foreground leading-relaxed">{selectedPrompt.prompt_text}</p>
          <p className="text-xs text-muted-foreground mt-2">by {selectedPrompt.author_name} · {selectedPrompt.response_count || 0} responses</p>
        </Card>
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground uppercase">Your Response</Label>
          <Textarea
            value={response}
            onChange={e => setResponse(e.target.value)}
            className="bg-muted border-border h-48 text-sm"
            placeholder="Write your response to this prompt... It will be posted as a community piece."
          />
          <p className="text-[10px] text-muted-foreground">{response.trim().split(/\s+/).filter(Boolean).length} words · will be published to community</p>
        </div>
        <Button
          className="w-full mt-3 bg-sanctum-gold/80 hover:bg-sanctum-gold text-black font-semibold"
          disabled={!response.trim() || submitResponse.isPending}
          onClick={() => submitResponse.mutate({ prompt: selectedPrompt, content: response })}
        >
          {submitResponse.isPending ? 'Posting...' : 'Post Response'}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Zap className="w-5 h-5 text-sanctum-gold" /> Community Prompts
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Daily writing prompts — read, respond, and inspire others</p>
        </div>
        <Button size="sm" className="bg-sanctum-gold/80 hover:bg-sanctum-gold text-black font-semibold" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> Submit Prompt
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" /></div>
      ) : prompts.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Zap className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No prompts yet. Submit the first one!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {prompts.map((p, i) => {
            const isToday = p.date_string === today;
            return (
              <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card
                  className={`bg-card border-border p-4 hover:border-sanctum-gold/30 transition-colors cursor-pointer ${isToday ? 'border-sanctum-gold/30 bg-sanctum-gold/5' : ''}`}
                  onClick={() => setSelectedPrompt(p)}
                >
                  <div className="flex items-start gap-3">
                    <Zap className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isToday ? 'text-sanctum-gold' : 'text-muted-foreground'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {isToday && <Badge className="text-[9px] h-4 bg-sanctum-gold/20 text-sanctum-gold border-0">Today</Badge>}
                        {p.category && p.category !== 'general' && <Badge variant="secondary" className="text-[9px] h-4">{p.category}</Badge>}
                      </div>
                      <p className="text-sm font-medium text-foreground">{p.prompt_text}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span>by {p.author_name || 'Anonymous'}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" /> {p.response_count || 0} responses</span>
                      </div>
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
          <DialogHeader><DialogTitle>Submit a Writing Prompt</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Prompt</Label>
              <Textarea
                value={promptText}
                onChange={e => setPromptText(e.target.value)}
                className="bg-muted border-border h-24"
                placeholder="A lighthouse keeper discovers a message in a bottle that describes the exact moment of their death..."
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Category</Label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full h-9 rounded-md bg-muted border border-border text-sm px-2 text-foreground">
                {['general', 'fantasy', 'sci-fi', 'romance', 'horror', 'mystery', 'literary', 'flash-fiction'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={() => createPrompt.mutate({ prompt_text: promptText, category, date_string: today, author_name: user?.full_name || user?.email?.split('@')[0], response_count: 0 })}
              disabled={!promptText.trim() || createPrompt.isPending} className="bg-sanctum-gold/80 hover:bg-sanctum-gold text-black font-semibold">
              {createPrompt.isPending ? 'Submitting...' : 'Submit Prompt'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}