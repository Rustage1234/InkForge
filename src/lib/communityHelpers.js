
/**
 * Parse a created_date string into a proper Date object.
 * Base44 stores timestamps as UTC; if the string lacks an explicit
 * timezone indicator, append 'Z' so the browser treats it as UTC
 * instead of local time (which would skew "time ago" displays).
 */
export function parseCreatedDate(dateStr) {
  if (!dateStr) return null;
  const s = String(dateStr);
  // Already has timezone info (Z, +HH:MM, or -HH:MM at the end)
  if (/[Zz]$/.test(s) || /[+-]\d{2}:?\d{2}$/.test(s)) {
    return new Date(s);
  }
  return new Date(s + 'Z');
}

/**
 * Sort an array of entities by created_date, newest first.
 * Uses parseCreatedDate for correct UTC handling.
 * Returns a new array (does not mutate the input).
 */
export function sortByNewestFirst(items) {
  return [...items].sort((a, b) => {
    const da = parseCreatedDate(a.created_date)?.getTime() || 0;
    const db = parseCreatedDate(b.created_date)?.getTime() || 0;
    return db - da;
  });
}

export function countWords(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter((w) => w.length > 0).length;
}

export function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

export function getAuthorInfo(user, profile) {
  return {
    email: user?.email || '',
    name: profile?.display_name || user?.full_name || 'Writer',
    avatar: profile?.avatar_url || '',
  };
}

/**
 * Enrich posts with like/comment counts and whether the current user has liked each.
 * Uses $in batch queries for efficiency.
 */
export async function enrichPostsWithInteractions(posts, userEmail) {
  if (!posts || posts.length === 0) return [];
  const postIds = posts.map((p) => p.id);

  let likes = [];
  let comments = [];
  try {
    [likes, comments] = await Promise.all([
      db.entities.Like.filter({ post_id: { $in: postIds } }),
      db.entities.Comment.filter({ post_id: { $in: postIds } }, '-created_date'),
    ]);
  } catch (e) {
    // If $in isn't supported, fall back to no enrichment
    console.error('Enrichment failed:', e);
  }

  const likeCountMap = {};
  const likedByMeSet = new Set();
  likes.forEach((l) => {
    likeCountMap[l.post_id] = (likeCountMap[l.post_id] || 0) + 1;
    if (l.user_email === userEmail) likedByMeSet.add(l.post_id);
  });

  const commentCountMap = {};
  comments.forEach((c) => {
    commentCountMap[c.post_id] = (commentCountMap[c.post_id] || 0) + 1;
  });

  return posts.map((p) => ({
    ...p,
    _likeCount: likeCountMap[p.id] || 0,
    _commentCount: commentCountMap[p.id] || 0,
    _likedByMe: likedByMeSet.has(p.id),
  }));
}

// ─── Notification triggers ───
// All actor identity is derived from the authenticated session. recipient_email
// determines who can read the notification (enforced by RLS).

export async function notifyFollowersOfNewPost(post, author) {
  try {
    // RLS: author can read Follow records where followee_email === their email
    const follows = await db.entities.Follow.filter({ followee_email: author.email });
    if (!follows.length) return;

    const notifications = follows.map((f) => ({
      recipient_email: f.follower_email,
      actor_email: author.email,
      actor_name: author.name,
      actor_avatar: author.avatar,
      type: 'new_post',
      target_id: post.id,
      target_title: post.title,
    }));

    await db.entities.Notification.bulkCreate(notifications);
  } catch (e) {
    console.error('Failed to notify followers of new post:', e);
  }
}

export async function notifyPostOwnerOfComment(post, commenter) {
  // Skip self-notification
  if (post.created_by === commenter.email) return;
  try {
    await db.entities.Notification.create({
      recipient_email: post.created_by,
      actor_email: commenter.email,
      actor_name: commenter.name,
      actor_avatar: commenter.avatar,
      type: 'comment',
      target_id: post.id,
      target_title: post.title,
    });
  } catch (e) {
    console.error('Failed to notify post owner of comment:', e);
  }
}

export async function notifyCommentAuthorOfReply(parentComment, replier) {
  // Skip self-notification
  if (!parentComment || parentComment.author_email === replier.email) return;
  try {
    await db.entities.Notification.create({
      recipient_email: parentComment.author_email,
      actor_email: replier.email,
      actor_name: replier.name,
      actor_avatar: replier.avatar,
      type: 'reply',
      target_id: parentComment.post_id,
      target_title: parentComment.content.slice(0, 80),
    });
  } catch (e) {
    console.error('Failed to notify comment author of reply:', e);
  }
}

export async function notifyPostOwnerOfLike(post, liker) {
  // Skip self-notification
  if (post.created_by === liker.email) return;
  try {
    await db.entities.Notification.create({
      recipient_email: post.created_by,
      actor_email: liker.email,
      actor_name: liker.name,
      actor_avatar: liker.avatar,
      type: 'like',
      target_id: post.id,
      target_title: post.title,
    });
  } catch (e) {
    console.error('Failed to notify post owner of like:', e);
  }
}