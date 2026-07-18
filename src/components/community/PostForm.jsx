import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useSanctum } from '@/lib/SanctumContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Save, Send, Loader2, AlertTriangle, FileText, Users } from 'lucide-react';
import { runModeration, logModeration } from '@/lib/contentModeration';
import { countWords, stripHtml, getAuthorInfo, notifyFollowersOfNewPost } from '@/lib/communityHelpers';

const GENRE_OPTIONS = [
  'Fantasy', 'Sci-Fi', 'Romance', 'Thriller', 'Mystery', 'Horror',
  'Literary Fiction', 'Historical', 'Non-Fiction', 'YA', "Children's", 'Poetry',
];

export default function PostForm({ post, onCancel, onSaved }) {
  const { user } = useAuth();
  const { profile } = useSanctum();
  const [drafts, setDrafts] = useState([]);
  const [form, setForm] = useState({
    title: post?.title || '',
    excerpt: post?.excerpt || '',
    content: post?.content || '',
    cover_image_url: post?.cover_image_url || '',
    genre_tags: post?.genre_tags || [],
    tagged_circle_ids: post?.tagged_circle_ids || [],
    source_draft_id: post?.source_draft_id || '',
  });
  const [saving, setSaving] = useState(false);
  const [moderating, setModerating] = useState(false);
  const [error, setError] = useState('');
  const [moderationWarning, setModerationWarning] = useState('');
  const [myCircles, setMyCircles] = useState([]);

  // Fetch the user's own drafts for the selector.
  // DATA ISOLATION: Draft entity RLS enforces read = created_by === user.email.
  // No user_id is sent from the client — identity is derived from the auth session.
  const loadDrafts = useCallback(async () => {
    if (!user?.email) return;
    try {
      const data = await db.entities.Draft.list('-updated_date', 50);
      setDrafts(data);
    } catch (e) {
      console.error('Draft load failed:', e);
    }
  }, [user?.email]);

  // Fetch the writing circles the current user is a member of (for tagging)
  const loadMyCircles = useCallback(async () => {
    if (!user?.email) return;
    try {
      const memberships = await db.entities.CircleMembership.filter({ member_email: user.email });
      const activeCircleIds = memberships.filter(m => m.status === 'member').map(m => m.circle_id);
      if (activeCircleIds.length === 0) return;
      const circles = await db.entities.WritingCircle.filter({}, '-created_date', 100);
      setMyCircles(circles.filter(c => activeCircleIds.includes(c.id)));
    } catch (e) {
      console.error('Circle load failed:', e);
    }
  }, [user?.email]);

  useEffect(() => {
    loadDrafts();
    loadMyCircles();
  }, [loadDrafts, loadMyCircles]);

  const handleDraftSelect = (draftId) => {
    if (!draftId) return;
    const draft = drafts.find((d) => d.id === draftId);
    if (!draft) return;
    // Option A: SNAPSHOT — copy draft content into the post. Future edits to the
    // draft do NOT affect the published post. source_draft_id is stored for reference only.
    setForm((prev) => ({
      ...prev,
      title: draft.title || prev.title,
      content: stripHtml(draft.content) || prev.content,
      source_draft_id: draft.id,
    }));
  };

  const toggleGenre = (genre) => {
    setForm((prev) => ({
      ...prev,
      genre_tags: prev.genre_tags.includes(genre)
        ? prev.genre_tags.filter((g) => g !== genre)
        : [...prev.genre_tags, genre],
    }));
  };

  const toggleCircle = (circleId) => {
    setForm((prev) => ({
      ...prev,
      tagged_circle_ids: prev.tagged_circle_ids.includes(circleId)
        ? prev.tagged_circle_ids.filter((c) => c !== circleId)
        : [...prev.tagged_circle_ids, circleId],
    }));
  };

  const buildPostData = (status, moderationStatus = 'approved') => {
    const author = getAuthorInfo(user, profile);
    return {
      title: form.title.trim(),
      excerpt: form.excerpt.trim(),
      content: form.content.trim(),
      genre_tags: form.genre_tags,
      tagged_circle_ids: form.tagged_circle_ids,
      cover_image_url: form.cover_image_url.trim(),
      status,
      moderation_status: moderationStatus,
      source_draft_id: form.source_draft_id,
      author_name: author.name,
      author_avatar: author.avatar,
      word_count: countWords(form.content),
    };
  };

  const handleSaveDraft = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      setError('Title and content are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = buildPostData('draft');
      if (post?.id) {
        await db.entities.CommunityPost.update(post.id, data);
      } else {
        await db.entities.CommunityPost.create(data);
      }
      onSaved();
    } catch (e) {
      setError('Failed to save draft. Please try again.');
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      setError('Title and content are required.');
      return;
    }
    setModerating(true);
    setError('');
    setModerationWarning('');

    try {
      // Moderation pipeline: instant client-side check + LLM deep analysis
      const result = await runModeration(form.title, form.excerpt, form.content);
      await logModeration(user.email, form.title, form.content, result, 'post');

      if (result.decision === 'block') {
        setError(
          `Content blocked: ${result.reason}` +
          (result.categories?.length ? ` (Categories: ${result.categories.join(', ')})` : '')
        );
        setModerating(false);
        return;
      }

      const moderationStatus = result.decision === 'flag' ? 'flagged' : 'approved';
      if (result.decision === 'flag') {
        setModerationWarning(
          `Your post has been flagged for review: ${result.reason}. It will still be published, but a moderator may review it.`
        );
      }

      const data = buildPostData('published', moderationStatus);
      let savedPost;
      if (post?.id) {
        savedPost = await db.entities.CommunityPost.update(post.id, data);
        savedPost = { ...data, id: post.id };
      } else {
        savedPost = await db.entities.CommunityPost.create(data);
      }

      // Trigger notification: notify all followers of the new published post
      if (savedPost) {
        const author = getAuthorInfo(user, profile);
        await notifyFollowersOfNewPost(savedPost, author);
      }

      setModerating(false);
      // Small delay so the user can see the warning if flagged
      if (result.decision === 'flag') {
        setTimeout(() => onSaved(), 2000);
      } else {
        onSaved();
      }
    } catch (e) {
      setError('Failed to publish. Please try again.');
      console.error(e);
      setModerating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 lg:p-6">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-xl font-bold text-foreground">
          {post ? 'Edit Post' : 'New Community Post'}
        </h1>
      </div>

      {/* Draft selector — queries only the authenticated user's drafts (RLS enforced) */}
      {!post && drafts.length > 0 && (
        <div className="mb-4">
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
            Pre-fill from your draft (snapshot — original draft stays separate)
          </label>
          <Select onValueChange={handleDraftSelect}>
            <SelectTrigger className="bg-card">
              <SelectValue placeholder="Select a draft to pre-fill…" />
            </SelectTrigger>
            <SelectContent>
              {drafts.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.title} {d.word_count ? `(${d.word_count}w)` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <Card className="bg-card border-border p-5 space-y-4">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Title</label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Give your post a title…"
            className="bg-muted"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Excerpt / Summary</label>
          <Textarea
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            placeholder="A short summary shown in the feed…"
            className="bg-muted min-h-[60px] resize-none"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Content</label>
          <Textarea
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Write your post…"
            className="bg-muted min-h-[300px] resize-y"
          />
          <p className="text-xs text-muted-foreground mt-1 font-mono">{countWords(form.content)} words</p>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Cover Image URL (optional)</label>
          <Input
            value={form.cover_image_url}
            onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
            placeholder="https://…"
            className="bg-muted"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Genre / Tags</label>
          <div className="flex flex-wrap gap-1.5">
            {GENRE_OPTIONS.map((g) => (
              <button key={g} onClick={() => toggleGenre(g)} type="button">
                <Badge
                  variant={form.genre_tags.includes(g) ? 'default' : 'outline'}
                  className={`cursor-pointer text-xs h-6 px-2 ${
                    form.genre_tags.includes(g) ? 'bg-sanctum-green/20 text-sanctum-green' : ''
                  }`}
                >
                  {g}
                </Badge>
              </button>
            ))}
          </div>
        </div>

        {myCircles.length > 0 && (
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block flex items-center gap-1.5">
              <Users className="w-3 h-3" /> Tag Writing Circles
            </label>
            <div className="flex flex-wrap gap-1.5">
              {myCircles.map((c) => (
                <button key={c.id} onClick={() => toggleCircle(c.id)} type="button">
                  <Badge
                    variant={form.tagged_circle_ids.includes(c.id) ? 'default' : 'outline'}
                    className={`cursor-pointer text-xs h-6 px-2 ${
                      form.tagged_circle_ids.includes(c.id) ? 'bg-sanctum-purple/20 text-sanctum-purple' : ''
                    }`}
                  >
                    {c.icon_emoji || '✍️'} {c.name}
                  </Badge>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Tag circles you're a member of to share this post with them.</p>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {moderationWarning && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-sanctum-gold/10 text-sanctum-gold text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{moderationWarning}</span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <Button variant="outline" onClick={handleSaveDraft} disabled={saving || moderating}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Draft
          </Button>
          <Button onClick={handlePublish} disabled={saving || moderating}>
            {moderating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {moderating ? 'Reviewing…' : 'Publish'}
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={saving || moderating}>
            Cancel
          </Button>
        </div>
      </Card>

      <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
        <FileText className="w-3 h-3" />
        Draft selection creates a snapshot copy — your original draft is never modified.
      </p>
    </div>
  );
}