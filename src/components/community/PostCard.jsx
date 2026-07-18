import React from 'react';
import { Heart, MessageCircle, Clock, User } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { parseCreatedDate } from '@/lib/communityHelpers';

export default function PostCard({ post, onOpen, showFollow = true }) {
  const parsed = parseCreatedDate(post.created_date);
  const timeAgo = parsed
    ? formatDistanceToNow(parsed, { addSuffix: true })
    : '';

  return (
    <Card
      className="bg-card border-border overflow-hidden hover:border-sanctum-green/30 transition-colors cursor-pointer"
      onClick={() => onOpen(post)}
    >
      {post.cover_image_url && (
        <div className="h-32 w-full overflow-hidden bg-muted">
          <img src={post.cover_image_url} alt={post.title} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
            {post.author_avatar ? (
              <img src={post.author_avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-3 h-3 text-muted-foreground" />
            )}
          </div>
          <span className="text-xs text-muted-foreground truncate">{post.author_name}</span>
          <span className="text-xs text-muted-foreground ml-auto flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {timeAgo}
          </span>
        </div>
        <h3 className="font-semibold text-foreground text-sm mb-1 line-clamp-2">{post.title}</h3>
        {post.excerpt && (
          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{post.excerpt}</p>
        )}
        {post.genre_tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {post.genre_tags.slice(0, 4).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] h-5">
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Heart className={`w-3 h-3 ${post._likedByMe ? 'fill-sanctum-red text-sanctum-red' : ''}`} />
            {post._likeCount || 0}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle className="w-3 h-3" />
            {post._commentCount || 0}
          </span>
          <span className="ml-auto font-mono">{post.word_count || 0}w</span>
        </div>
      </div>
    </Card>
  );
}