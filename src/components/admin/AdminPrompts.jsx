import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Zap, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminPrompts() {
  const [prompts, setPrompts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await db.entities.CommunityPrompt.filter({}, '-created_date', 500);
      setPrompts(data);
    } catch (e) {
      console.error('Failed to load prompts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (prompt) => {
    if (!confirm('Remove this prompt? It will be marked as removed.')) return;
    try {
      await db.entities.CommunityPrompt.update(prompt.id, { prompt_text: '[Removed by moderator]', response_count: 0 });
      toast.success('Prompt removed');
      load();
    } catch (e) {
      toast.error('Failed to remove prompt');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" /></div>;
  }

  if (prompts.length === 0) {
    return <p className="text-center text-sm text-muted-foreground py-12">No community prompts found.</p>;
  }

  return (
    <div className="space-y-3">
      {prompts.map(prompt => (
        <Card key={prompt.id} className="bg-card border-border p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-sanctum-gold flex-shrink-0" />
                <p className="text-sm font-medium text-foreground">{prompt.prompt_text}</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {prompt.category && prompt.category !== 'general' && (
                  <Badge variant="secondary" className="text-[9px] h-4">{prompt.category}</Badge>
                )}
                {prompt.date_string && <Badge variant="outline" className="text-[9px] h-4">{prompt.date_string}</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mt-1">by {prompt.author_name || prompt.created_by} · {prompt.response_count || 0} responses</p>
            </div>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive flex-shrink-0" onClick={() => handleDelete(prompt)} title="Remove">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}