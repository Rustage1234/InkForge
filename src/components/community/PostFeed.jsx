import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { enrichPostsWithInteractions, sortByNewestFirst } from '@/lib/communityHelpers';
import PostCard from './PostCard';
import { Loader2, Inbox } from 'lucide-react';

const PAGE_SIZE = 10;

export default function PostFeed({ fetchFn, onOpen, emptyMessage }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchFn();
      const enriched = await enrichPostsWithInteractions(data, user?.email);
      // Re-sort newest-first after client-side filtering/enrichment to guarantee
      // the most recent posts always appear at the top regardless of API behavior.
      setPosts(sortByNewestFirst(enriched));
    } catch (e) {
      console.error('Feed load failed:', e);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, user?.email]);

  useEffect(() => {
    load();
  }, [load]);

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
        <Inbox className="w-8 h-8 mb-2 opacity-40" />
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  const visible = posts.slice(0, visibleCount);

  return (
    <div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((post) => (
          <PostCard key={post.id} post={post} onOpen={onOpen} />
        ))}
      </div>
      {visibleCount < posts.length && (
        <div className="flex justify-center mt-6">
          <button
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="text-sm text-sanctum-green hover:text-sanctum-green/80 font-medium"
          >
            Load More
          </button>
        </div>
      )}
    </div>
  );
}