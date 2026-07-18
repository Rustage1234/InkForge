import db from '@/api/base44Client';
import React, { useState, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Plus, FileText, Globe, Users, Zap, MessageSquare } from 'lucide-react';
import PostFeed from '@/components/community/PostFeed';
import MyPostsList from '@/components/community/MyPostsList';
import PostForm from '@/components/community/PostForm';
import PostDetail from '@/components/community/PostDetail';
import CirclesTab from '@/components/community/CirclesTab';
import CritiqueTab from '@/components/community/CritiqueTab';
import PromptTab from '@/components/community/PromptTab';

const TABS = [
  { key: 'discover', label: 'Discover', icon: Globe },
  { key: 'myposts', label: 'My Posts', icon: FileText },
  { key: 'following', label: 'Following', icon: Users },
  { key: 'circles', label: 'Circles', icon: Users },
  { key: 'critique', label: 'Critique', icon: MessageSquare },
  { key: 'prompts', label: 'Prompts', icon: Zap },
];

export default function Community() {
  const { user } = useAuth();
  const [tab, setTab] = useState('discover');
  const [showForm, setShowForm] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Discover feed: published posts by other writers
  const fetchDiscover = useCallback(async () => {
    const data = await db.entities.CommunityPost.filter({ status: 'published' }, '-created_date', 50);
    // Exclude own posts (Discover = "other writers")
    return data.filter((p) => p.created_by !== user?.email);
  }, [user?.email]);

  // Following feed: published posts from writers the user follows
  const fetchFollowing = useCallback(async () => {
    if (!user?.email) return [];
    // RLS: user can read their own follows (created_by === user.email)
    const follows = await db.entities.Follow.filter({ follower_email: user.email });
    const followeeEmails = follows.map((f) => f.followee_email);
    if (followeeEmails.length === 0) return [];
    const data = await db.entities.CommunityPost.filter({ status: 'published' }, '-created_date', 50);
    return data.filter((p) => followeeEmails.includes(p.created_by));
  }, [user?.email]);

  const handleOpen = (post) => setSelectedPost(post);
  const handleEdit = (post) => {
    setEditingPost(post);
    setShowForm(true);
  };
  const handleFormClose = () => {
    setShowForm(false);
    setEditingPost(null);
    setRefreshKey((k) => k + 1);
  };

  // Post detail view
  if (selectedPost) {
    return <PostDetail post={selectedPost} onBack={() => setSelectedPost(null)} />;
  }

  // Post form view (create or edit)
  if (showForm) {
    return <PostForm post={editingPost} onCancel={handleFormClose} onSaved={handleFormClose} />;
  }

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Community</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Share your writing and discover other writers</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => { setEditingPost(null); setShowForm(true); }}>
            <Plus className="w-4 h-4" /> New Post
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 border-b border-border">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === key
                ? 'border-sanctum-green text-sanctum-green'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'myposts' && (
        <MyPostsList
          onEdit={handleEdit}
          onOpen={handleOpen}
          onRefreshKey={refreshKey}
        />
      )}

      {tab === 'discover' && (
        <PostFeed
          fetchFn={fetchDiscover}
          onOpen={handleOpen}
          emptyMessage="No posts from other writers yet. Be the first to publish!"
        />
      )}

      {tab === 'following' && (
        <PostFeed
          fetchFn={fetchFollowing}
          onOpen={handleOpen}
          emptyMessage="You're not following anyone yet. Explore Discover to find writers to follow."
        />
      )}

      {tab === 'circles' && <CirclesTab onOpen={handleOpen} />}
      {tab === 'critique' && <CritiqueTab />}
      {tab === 'prompts' && <PromptTab />}
    </div>
  );
}