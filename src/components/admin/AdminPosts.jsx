import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Trash2, Flag, CheckCircle2, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await db.entities.CommunityPost.filter({}, '-created_date', 500);
      setPosts(data);
    } catch (e) {
      console.error('Failed to load posts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (post) => {
    if (!confirm(`Delete post "${post.title}"?`)) return;
    try {
      await db.entities.CommunityPost.delete(post.id);
      toast.success('Post deleted');
      load();
    } catch (e) {
      toast.error('Failed to delete post');
    }
  };

  const handleModeration = async (post, status) => {
    try {
      await db.entities.CommunityPost.update(post.id, { moderation_status: status });
      toast.success(`Post ${status === 'approved' ? 'approved' : 'flagged'}`);
      load();
    } catch (e) {
      toast.error('Failed to update post');
    }
  };

  const filtered = posts.filter(p =>
    !search || p.title?.toLowerCase().includes(search.toLowerCase()) || p.created_by?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" /></div>;
  }

  return (
    <div>
      <div className="relative mb-4">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title or author..." className="bg-muted pl-9" />
      </div>

      {filtered.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground py-12">No posts found.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(post => (
            <Card key={post.id} className="bg-card border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h4 className="text-sm font-semibold text-foreground truncate">{post.title}</h4>
                    <Badge className={`text-[9px] border-0 ${post.status === 'published' ? 'bg-sanctum-green/20 text-sanctum-green' : 'bg-muted text-muted-foreground'}`}>
                      {post.status}
                    </Badge>
                    <Badge className={`text-[9px] border-0 ${post.moderation_status === 'flagged' ? 'bg-sanctum-red/20 text-sanctum-red' : 'bg-sanctum-green/20 text-sanctum-green'}`}>
                      {post.moderation_status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">by {post.author_name || post.created_by} · {post.word_count || 0} words</p>
                  {post.excerpt && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{post.excerpt}</p>}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {post.moderation_status === 'flagged' ? (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-sanctum-green" onClick={() => handleModeration(post, 'approved')} title="Approve">
                      <CheckCircle2 className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-sanctum-gold" onClick={() => handleModeration(post, 'flagged')} title="Flag">
                      <Flag className="w-4 h-4" />
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleDelete(post)} title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}