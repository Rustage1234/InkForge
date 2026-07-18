import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useSanctum } from '@/lib/SanctumContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Heart, User, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getAuthorInfo, notifyPostOwnerOfLike, parseCreatedDate } from '@/lib/communityHelpers';
import FollowButton from './FollowButton';
import CommentSection from './CommentSection';

export default function PostDetail({ post, onBack }) {
  const { user } = useAuth();
  const { profile } = useSanctum();
  const [likeCount, setLikeCount] = useState(0);
  const [likedByMe, setLikedByMe] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);

  const loadLikes = useCallback(async () => {
    if (!post?.id) return;
    try {
      const likes = await db.entities.Like.filter({ post_id: post.id });
      setLikeCount(likes.length);
      setLikedByMe(likes.some((l) => l.user_email === user?.email));
    } catch (e) {
      console.error('Like load failed:', e);
    }
  }, [post?.id, user?.email]);

  useEffect(() => {
    loadLikes();
  }, [loadLikes]);

  const handleToggleLike = async () => {
    if (!user?.email || likeLoading) return;
    setLikeLoading(true);
    const author = getAuthorInfo(user, profile);
    try {
      if (likedByMe) {
        const existing = await db.entities.Like.filter({
          post_id: post.id,
          user_email: user.email,
        });
        if (existing[0]) await db.entities.Like.delete(existing[0].id);
        setLikedByMe(false);
        setLikeCount((c) => Math.max(0, c - 1));
      } else {
        await db.entities.Like.create({
          post_id: post.id,
          user_email: user.email,
          user_name: author.name,
        });
        setLikedByMe(true);
        setLikeCount((c) => c + 1);
        // Trigger notification: notify post owner (skip if self-liking)
        await notifyPostOwnerOfLike(post, author);
      }
    } catch (e) {
      console.error('Like toggle failed:', e);
    } finally {
      setLikeLoading(false);
    }
  };

  const isOwner = user?.email === post?.created_by;
  const parsedDate = parseCreatedDate(post?.created_date);
  const timeAgo = parsedDate
    ? formatDistanceToNow(parsedDate, { addSuffix: true })
    : '';

  return (
    <div className="max-w-3xl mx-auto p-4 lg:p-6">
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-4">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back
      </Button>

      {post?.cover_image_url && (
        <div className="h-48 w-full overflow-hidden rounded-xl bg-muted mb-4">
          <img src={post.cover_image_url} alt={post.title} className="w-full h-full object-cover" />
        </div>
      )}

      <Card className="bg-card border-border p-6 mb-4">
        {/* Author row */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
            {post.author_avatar ? (
              <img src={post.author_avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
          <span className="text-sm text-foreground font-medium">{post.author_name}</span>
          {!isOwner && (
            <FollowButton
              targetEmail={post.created_by}
              targetName={post.author_name}
              targetAvatar={post.author_avatar}
            />
          )}
          <span className="text-xs text-muted-foreground ml-auto">{timeAgo}</span>
        </div>

        <h1 className="text-xl font-bold text-foreground mb-2">{post.title}</h1>

        {post.genre_tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.genre_tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] h-5">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {post.excerpt && (
          <p className="text-sm text-muted-foreground italic mb-4 border-l-2 border-sanctum-green/30 pl-3">
            {post.excerpt}
          </p>
        )}

        <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{post.content}</div>

        {post.moderation_status === 'flagged' && (
          <div className="mt-4 text-xs text-sanctum-gold/70 italic">
            This post has been flagged for moderator review.
          </div>
        )}

        {/* Like button */}
        <div className="flex items-center gap-2 mt-5 pt-4 border-t border-border">
          <Button
            variant={likedByMe ? 'default' : 'outline'}
            size="sm"
            onClick={handleToggleLike}
            disabled={likeLoading}
            className={likedByMe ? 'bg-sanctum-red/80 hover:bg-sanctum-red/70' : ''}
          >
            {likeLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Heart className={`w-4 h-4 ${likedByMe ? 'fill-current' : ''}`} />
            )}
            {likeCount}
          </Button>
          <span className="text-xs text-muted-foreground ml-auto font-mono">{post.word_count || 0} words</span>
        </div>
      </Card>

      <Card className="bg-card border-border p-5">
        <CommentSection post={post} />
      </Card>
    </div>
  );
}