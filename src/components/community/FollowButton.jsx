import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { useSanctum } from '@/lib/SanctumContext';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { UserPlus, UserCheck, Loader2, Users, UserMinus, Search, X } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Follow / Unfollow toggle.
 * follower_email is ALWAYS derived from the authenticated session (useAuth),
 * never from client input. The Follow entity's create RLS enforces this.
 */
export default function FollowButton({ targetEmail, targetName, targetAvatar, size = 'sm' }) {
  const { user } = useAuth();
  const { profile } = useSanctum();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const checkFollow = useCallback(async () => {
    if (!user?.email || !targetEmail || targetEmail === user.email) {
      setLoading(false);
      return;
    }
    try {
      const existing = await db.entities.Follow.filter({
        follower_email: user.email,
        followee_email: targetEmail,
      });
      setIsFollowing(existing.length > 0);
    } catch (e) {
      console.error('Follow check failed:', e);
    } finally {
      setLoading(false);
    }
  }, [user?.email, targetEmail]);

  useEffect(() => {
    checkFollow();
  }, [checkFollow]);

  if (!user?.email || !targetEmail || targetEmail === user.email) return null;
  if (loading) return null;

  const handleToggle = async () => {
    setActionLoading(true);
    try {
      if (isFollowing) {
        const existing = await db.entities.Follow.filter({
          follower_email: user.email,
          followee_email: targetEmail,
        });
        if (existing[0]) await db.entities.Follow.delete(existing[0].id);
        setIsFollowing(false);
      } else {
        const followerName = profile?.display_name || user?.full_name || 'Writer';
        const followerAvatar = profile?.avatar_url || '';
        await db.entities.Follow.create({
          follower_email: user.email,
          follower_name: followerName,
          follower_avatar: followerAvatar,
          followee_email: targetEmail,
          followee_name: targetName,
          followee_avatar: targetAvatar,
        });
        try {
          await db.entities.Notification.create({
            recipient_email: targetEmail,
            actor_email: user.email,
            actor_name: followerName,
            actor_avatar: followerAvatar,
            type: 'follow',
            target_id: '',
            target_title: '',
          });
        } catch (e) {
          console.error('Follow notification failed:', e);
        }
        setIsFollowing(true);
      }
    } catch (e) {
      console.error('Follow toggle failed:', e);
    } finally {
      setActionLoading(false);
    }
  };

  const btnClass = size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-9 px-4 text-sm';

  return (
    <button
      onClick={(e) => { e.stopPropagation(); handleToggle(); }}
      disabled={actionLoading}
      className={`inline-flex items-center gap-1.5 rounded-md font-medium transition-colors ${btnClass} ${
        isFollowing
          ? 'bg-secondary text-secondary-foreground hover:bg-destructive hover:text-destructive-foreground'
          : 'bg-primary text-primary-foreground hover:bg-primary/90'
      }`}
    >
      {actionLoading ? (
        <Loader2 className="w-3 h-3 animate-spin" />
      ) : isFollowing ? (
        <UserCheck className="w-3 h-3" />
      ) : (
        <UserPlus className="w-3 h-3" />
      )}
      {isFollowing ? 'Following' : 'Follow'}
    </button>
  );
}