import db from '@/api/base44Client';
import React, { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Bell, User, Heart, MessageCircle, UserPlus, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { parseCreatedDate, sortByNewestFirst } from '@/lib/communityHelpers';

const TYPE_ICONS = {
  new_post: FileText,
  comment: MessageCircle,
  like: Heart,
  follow: UserPlus,
};

const TYPE_TEXT = {
  new_post: 'published a new post',
  comment: 'commented on your post',
  like: 'liked your post',
  follow: 'started following you',
};

export default function CommunityNotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user?.email) return;
    try {
      // RLS: recipient_email === user.email — only the user's own notifications
      const data = await db.entities.Notification.filter({}, '-created_date', 30);
      setNotifications(sortByNewestFirst(data));
      setUnreadCount(data.filter((n) => !n.read).length);
    } catch (e) {
      console.error('Notification load failed:', e);
    }
  }, [user?.email]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  const handleOpen = (isOpen) => {
    setOpen(isOpen);
    if (isOpen && unreadCount > 0) {
      // Mark all as read
      db.entities.Notification.updateMany(
        { recipient_email: user.email, read: false },
        { $set: { read: true } }
      )
        .then(() => setUnreadCount(0))
        .catch((e) => console.error('Mark read failed:', e));
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-1.5 rounded-lg hover:bg-muted transition-colors" title="Community notifications">
          <Bell className="w-4 h-4 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[9px] font-bold text-white bg-sanctum-red rounded-full">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="px-3 py-2 border-b border-border">
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider">Notifications</span>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">No notifications yet.</div>
          ) : (
            notifications.map((n) => {
              const Icon = TYPE_ICONS[n.type] || Bell;
              return (
                <div
                  key={n.id}
                  className={`flex items-start gap-2 p-3 border-b border-border/50 ${
                    !n.read ? 'bg-sanctum-green/5' : ''
                  }`}
                >
                  <div className="w-7 h-7 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                    {n.actor_avatar ? (
                      <img src={n.actor_avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground">
                      <span className="font-medium">{n.actor_name}</span>{' '}
                      <span className="text-muted-foreground">{TYPE_TEXT[n.type] || 'interacted'}</span>
                    </p>
                    {n.target_title && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">"{n.target_title}"</p>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {parseCreatedDate(n.created_date) ? formatDistanceToNow(parseCreatedDate(n.created_date), { addSuffix: true }) : ''}
                    </p>
                  </div>
                  <Icon className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-1" />
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}