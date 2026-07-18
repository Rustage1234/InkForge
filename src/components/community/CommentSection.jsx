import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useSanctum } from '@/lib/SanctumContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { User, Send, Loader2, CornerDownRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getAuthorInfo, notifyPostOwnerOfComment, notifyCommentAuthorOfReply, parseCreatedDate, sortByNewestFirst } from '@/lib/communityHelpers';

export default function CommentSection({ post }) {
  const { user } = useAuth();
  const { profile } = useSanctum();
  const [comments, setComments] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState(null); // comment id being replied to
  const [replyInput, setReplyInput] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!post?.id) return;
    setLoading(true);
    try {
      const data = await db.entities.Comment.filter({ post_id: post.id }, '-created_date', 100);
      setComments(sortByNewestFirst(data));
    } catch (e) {
      console.error('Comment load failed:', e);
    } finally {
      setLoading(false);
    }
  }, [post?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    if (!input.trim() || !user?.email) return;
    setSubmitting(true);
    try {
      const author = getAuthorInfo(user, profile);
      const comment = await db.entities.Comment.create({
        post_id: post.id,
        author_email: author.email,
        author_name: author.name,
        author_avatar: author.avatar,
        content: input.trim(),
      });
      setComments((prev) => [comment, ...prev]);
      setInput('');
      await notifyPostOwnerOfComment(post, author);
    } catch (e) {
      console.error('Comment submit failed:', e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (parent) => {
    if (!replyInput.trim() || !user?.email) return;
    setReplySubmitting(true);
    try {
      const author = getAuthorInfo(user, profile);
      const comment = await db.entities.Comment.create({
        post_id: post.id,
        author_email: author.email,
        author_name: author.name,
        author_avatar: author.avatar,
        content: replyInput.trim(),
        parent_comment_id: parent.id,
      });
      setComments((prev) => [...prev, comment]);
      setReplyInput('');
      setReplyTo(null);
      // Notify the parent comment author (skip self), and the post owner if different
      await notifyCommentAuthorOfReply(parent, author);
      if (post.created_by !== author.email && post.created_by !== parent.author_email) {
        await notifyPostOwnerOfComment(post, author);
      }
    } catch (e) {
      console.error('Reply submit failed:', e);
    } finally {
      setReplySubmitting(false);
    }
  };

  // Build threaded tree: top-level comments with nested replies
  const topLevel = comments.filter((c) => !c.parent_comment_id);
  const repliesByParent = {};
  comments.forEach((c) => {
    if (c.parent_comment_id) {
      if (!repliesByParent[c.parent_comment_id]) repliesByParent[c.parent_comment_id] = [];
      repliesByParent[c.parent_comment_id].push(c);
    }
  });
  // Replies sorted oldest-first for natural conversation flow
  Object.keys(repliesByParent).forEach((pid) => {
    repliesByParent[pid].sort((a, b) => {
      const da = parseCreatedDate(a.created_date)?.getTime() || 0;
      const db = parseCreatedDate(b.created_date)?.getTime() || 0;
      return da - db;
    });
  });

  const renderAvatar = (c, size = 'sm') => {
    const dim = size === 'sm' ? 'w-7 h-7' : 'w-6 h-6';
    const icon = size === 'sm' ? 'w-3.5 h-3.5' : 'w-3 h-3';
    return (
      <div className={`${dim} rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0`}>
        {c.author_avatar ? (
          <img src={c.author_avatar} alt="" className="w-full h-full object-cover" />
        ) : (
          <User className={`${icon} text-muted-foreground`} />
        )}
      </div>
    );
  };

  const renderTimeAgo = (c) =>
    parseCreatedDate(c.created_date) ? formatDistanceToNow(parseCreatedDate(c.created_date), { addSuffix: true }) : '';

  const renderReply = (c, depth = 0) => {
    const isReplyTarget = replyTo === c.id;
    return (
      <div key={c.id} className="flex gap-2">
        {renderAvatar(c, 'xs')}
        <div className="flex-1 min-w-0">
          <div className="bg-muted/40 rounded-lg p-2.5">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-medium text-foreground">{c.author_name}</span>
              <span className="text-[10px] text-muted-foreground">{renderTimeAgo(c)}</span>
            </div>
            <p className="text-xs text-foreground whitespace-pre-wrap">{c.content}</p>
          </div>
          <button
            onClick={() => {
              setReplyTo(isReplyTarget ? null : c.id);
              setReplyInput('');
            }}
            className="text-[11px] text-muted-foreground hover:text-sanctum-green mt-1 ml-1 transition-colors"
          >
            Reply
          </button>
          {isReplyTarget && (
            <div className="flex gap-2 mt-2">
              <Textarea
                value={replyInput}
                onChange={(e) => setReplyInput(e.target.value)}
                placeholder={`Reply to ${c.author_name}…`}
                className="bg-muted min-h-[48px] resize-none text-xs"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleReplySubmit(c);
                  }
                  if (e.key === 'Escape') {
                    setReplyTo(null);
                    setReplyInput('');
                  }
                }}
              />
              <div className="flex flex-col gap-1">
                <Button
                  onClick={() => handleReplySubmit(c)}
                  disabled={replySubmitting || !replyInput.trim()}
                  size="icon"
                  className="flex-shrink-0 h-8 w-8"
                >
                  {replySubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </Button>
                <Button
                  onClick={() => { setReplyTo(null); setReplyInput(''); }}
                  size="icon"
                  variant="ghost"
                  className="flex-shrink-0 h-8 w-8 text-muted-foreground"
                >
                  ✕
                </Button>
              </div>
            </div>
          )}
          {/* Nested replies (one more level) */}
          {repliesByParent[c.id]?.map((r) => renderReply(r, depth + 1))}
        </div>
      </div>
    );
  };

  const replyCount = comments.length - topLevel.length;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-foreground">
        Comments ({comments.length})
        {replyCount > 0 && (
          <span className="text-xs text-muted-foreground font-normal ml-1.5">
            · {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
          </span>
        )}
      </h3>

      {/* New top-level comment */}
      <div className="flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Write a comment…"
          className="bg-muted min-h-[60px] resize-none text-sm"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              handleSubmit();
            }
          }}
        />
        <Button onClick={handleSubmit} disabled={submitting || !input.trim()} size="icon" className="flex-shrink-0">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
        </div>
      ) : topLevel.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {topLevel.map((c) => {
            const childReplies = repliesByParent[c.id] || [];
            const isReplyTarget = replyTo === c.id;
            return (
              <div key={c.id} className="flex gap-2">
                {renderAvatar(c, 'sm')}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="bg-muted/40 rounded-lg p-2.5">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-medium text-foreground">{c.author_name}</span>
                      <span className="text-[10px] text-muted-foreground">{renderTimeAgo(c)}</span>
                    </div>
                    <p className="text-xs text-foreground whitespace-pre-wrap">{c.content}</p>
                  </div>
                  <button
                    onClick={() => {
                      setReplyTo(isReplyTarget ? null : c.id);
                      setReplyInput('');
                    }}
                    className="text-[11px] text-muted-foreground hover:text-sanctum-green ml-1 transition-colors"
                  >
                    Reply{childReplies.length > 0 && ` (${childReplies.length})`}
                  </button>

                  {isReplyTarget && (
                    <div className="flex gap-2">
                      <Textarea
                        value={replyInput}
                        onChange={(e) => setReplyInput(e.target.value)}
                        placeholder={`Reply to ${c.author_name}…`}
                        className="bg-muted min-h-[48px] resize-none text-xs"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                            e.preventDefault();
                            handleReplySubmit(c);
                          }
                          if (e.key === 'Escape') {
                            setReplyTo(null);
                            setReplyInput('');
                          }
                        }}
                      />
                      <div className="flex flex-col gap-1">
                        <Button
                          onClick={() => handleReplySubmit(c)}
                          disabled={replySubmitting || !replyInput.trim()}
                          size="icon"
                          className="flex-shrink-0 h-8 w-8"
                        >
                          {replySubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        </Button>
                        <Button
                          onClick={() => { setReplyTo(null); setReplyInput(''); }}
                          size="icon"
                          variant="ghost"
                          className="flex-shrink-0 h-8 w-8 text-muted-foreground"
                        >
                          ✕
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Nested replies */}
                  {childReplies.length > 0 && (
                    <div className="space-y-2.5 pl-2 border-l border-border/60 ml-1">
                      {childReplies.map((r) => (
                        <div key={r.id} className="flex gap-2 pl-1">
                          <CornerDownRight className="w-3 h-3 text-muted-foreground/50 mt-2 flex-shrink-0" />
                          {renderAvatar(r, 'xs')}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="bg-muted/30 rounded-lg p-2">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-xs font-medium text-foreground">{r.author_name}</span>
                                <span className="text-[10px] text-muted-foreground">{renderTimeAgo(r)}</span>
                              </div>
                              <p className="text-xs text-foreground whitespace-pre-wrap">{r.content}</p>
                            </div>
                            <button
                              onClick={() => {
                                setReplyTo(replyTo === r.id ? null : r.id);
                                setReplyInput('');
                              }}
                              className="text-[11px] text-muted-foreground hover:text-sanctum-green ml-1 transition-colors"
                            >
                              Reply
                            </button>
                            {replyTo === r.id && (
                              <div className="flex gap-2 mt-1">
                                <Textarea
                                  value={replyInput}
                                  onChange={(e) => setReplyInput(e.target.value)}
                                  placeholder={`Reply to ${r.author_name}…`}
                                  className="bg-muted min-h-[44px] resize-none text-xs"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                                      e.preventDefault();
                                      handleReplySubmit(r);
                                    }
                                    if (e.key === 'Escape') {
                                      setReplyTo(null);
                                      setReplyInput('');
                                    }
                                  }}
                                />
                                <div className="flex flex-col gap-1">
                                  <Button
                                    onClick={() => handleReplySubmit(r)}
                                    disabled={replySubmitting || !replyInput.trim()}
                                    size="icon"
                                    className="flex-shrink-0 h-8 w-8"
                                  >
                                    {replySubmitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                                  </Button>
                                  <Button
                                    onClick={() => { setReplyTo(null); setReplyInput(''); }}
                                    size="icon"
                                    variant="ghost"
                                    className="flex-shrink-0 h-8 w-8 text-muted-foreground"
                                  >
                                    ✕
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}