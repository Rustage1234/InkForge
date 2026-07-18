import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, EyeOff, Eye, FileText, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { parseCreatedDate, sortByNewestFirst } from '@/lib/communityHelpers';

export default function MyPostsList({ onEdit, onOpen, onRefreshKey }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      // RLS: created_by === user.email — only the user's own posts are returned
      const data = await db.entities.CommunityPost.filter(
        { created_by: user.email },
        '-created_date',
        50
      );
      setPosts(sortByNewestFirst(data));
    } catch (e) {
      console.error('My posts load failed:', e);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    load();
  }, [load, onRefreshKey]);

  const handleToggleStatus = async (post) => {
    const newStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      await db.entities.CommunityPost.update(post.id, { status: newStatus });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, status: newStatus } : p)));
    } catch (e) {
      console.error('Status toggle failed:', e);
    }
  };

  const handleDelete = async (post) => {
    if (!confirm(`Delete "${post.title}"? This also removes its comments and likes.`)) return;
    setDeleting(post.id);
    try {
      // Cascade: delete associated comments, likes, and notifications
      await Promise.all([
        db.entities.Comment.deleteMany({ post_id: post.id }),
        db.entities.Like.deleteMany({ post_id: post.id }),
      ]).catch(() => {});
      await db.entities.Notification.deleteMany({ target_id: post.id }).catch(() => {});
      await db.entities.CommunityPost.delete(post.id);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch (e) {
      console.error('Delete failed:', e);
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-center text-muted-foreground">
        <FileText className="w-8 h-8 mb-2 opacity-40" />
        <p className="text-sm">You haven't created any community posts yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <Card key={post.id} className="bg-card border-border p-4">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onOpen(post)}>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-foreground text-sm truncate">{post.title}</h3>
                <Badge
                  variant={post.status === 'published' ? 'default' : 'secondary'}
                  className={`text-[10px] h-5 ${
                    post.status === 'published'
                      ? 'bg-sanctum-green/20 text-sanctum-green'
                      : ''
                  }`}
                >
                  {post.status === 'published' ? 'Published' : 'Draft'}
                </Badge>
                {post.moderation_status === 'flagged' && (
                  <Badge variant="outline" className="text-[10px] h-5 text-sanctum-gold border-sanctum-gold/40">
                    Flagged
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {post.word_count || 0} words ·{' '}
                {parseCreatedDate(post.created_date)
                  ? formatDistanceToNow(parseCreatedDate(post.created_date), { addSuffix: true })
                  : ''}
              </p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(post)} title="Edit">
                <Pencil className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => handleToggleStatus(post)}
                title={post.status === 'published' ? 'Unpublish' : 'Publish'}
              >
                {post.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 hover:text-destructive"
                onClick={() => handleDelete(post)}
                disabled={deleting === post.id}
                title="Delete"
              >
                {deleting === post.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}