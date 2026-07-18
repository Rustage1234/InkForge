import db from '@/api/base44Client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Bell, X, CheckCircle2, Heart, MessageCircle, UserPlus, FileText, User, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { notificationStore } from '@/lib/notificationStore';

import { useAuth } from '@/lib/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { parseCreatedDate, sortByNewestFirst } from '@/lib/communityHelpers';

const COMMUNITY_ICONS = {
  new_post: FileText,
  comment: MessageCircle,
  like: Heart,
  follow: UserPlus,
  world_join_request: Globe,
};

const COMMUNITY_TEXT = {
  new_post: 'published a new post',
  comment: 'commented on your post',
  like: 'liked your post',
  follow: 'started following you',
  world_join_request: 'requested to join your world',
};

export default function NotificationBell() {
  const { user } = useAuth();

  // System notifications (in-memory store)
  const [systemNotices, setSystemNotices] = useState([]);

  // Community notifications (DB)
  const [communityNotices, setCommunityNotices] = useState([]);
  const [unreadCommunity, setUnreadCommunity] = useState(0);

  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState({ bottom: 0, left: 0 });
  const [activeTab, setActiveTab] = useState('all');
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  // Subscribe to system notifications
  useEffect(() => {
    return notificationStore.subscribe(setSystemNotices);
  }, []);

  // Load community notifications
  const loadCommunity = useCallback(async () => {
    if (!user?.email) return;
    try {
      const data = await db.entities.Notification.filter({}, '-created_date', 30);
      const sorted = sortByNewestFirst(data);
      setCommunityNotices(sorted);
      setUnreadCommunity(sorted.filter((n) => !n.read).length);
    } catch (e) {
      // silently fail
    }
  }, [user?.email]);

  useEffect(() => {
    loadCommunity();
    const interval = setInterval(loadCommunity, 30000);
    return () => clearInterval(interval);
  }, [loadCommunity]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target) &&
        panelRef.current && !panelRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleToggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPanelPos({ bottom: window.innerHeight - rect.top + 8, left: rect.left });
    }
    if (!open && unreadCommunity > 0 && user?.email) {
      // Mark community notifications as read
      db.entities.Notification.updateMany(
        { recipient_email: user.email, read: false },
        { $set: { read: true } }
      )
        .then(() => setUnreadCommunity(0))
        .catch(() => {});
    }
    setOpen((o) => !o);
  };

  const totalUnread = systemNotices.length + unreadCommunity;

  // Build filtered lists for tabs
  const allItems = [
    ...systemNotices.map((n) => ({ ...n, _type: 'system' })),
    ...communityNotices.map((n) => ({ ...n, _type: 'community' })),
  ];

  const displayedItems = activeTab === 'system'
    ? systemNotices.map((n) => ({ ...n, _type: 'system' }))
    : activeTab === 'community'
    ? communityNotices.map((n) => ({ ...n, _type: 'community' }))
    : allItems;

  return (
    <>
      <button
        ref={btnRef}
        onClick={handleToggle}
        className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {totalUnread > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-sanctum-red rounded-full" />
        )}
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              style={{ position: 'fixed', bottom: panelPos.bottom, left: panelPos.left, zIndex: 99999 }}
              className="w-80 bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-3 border-b border-border flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">Notifications</p>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-border text-xs">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'system', label: 'System' },
                  { key: 'community', label: 'Community' },
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`flex-1 py-2 font-medium transition-colors ${
                      activeTab === key
                        ? 'text-sanctum-green border-b-2 border-sanctum-green -mb-px bg-sanctum-green/5'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {label}
                    {key === 'system' && systemNotices.length > 0 && (
                      <span className="ml-1 inline-flex items-center justify-center w-4 h-4 text-[9px] font-bold bg-sanctum-red text-white rounded-full">
                        {systemNotices.length}
                      </span>
                    )}
                    {key === 'community' && unreadCommunity > 0 && (
                      <span className="ml-1 inline-flex items-center justify-center w-4 h-4 text-[9px] font-bold bg-sanctum-red text-white rounded-full">
                        {unreadCommunity > 9 ? '9+' : unreadCommunity}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Items */}
              {displayedItems.length === 0 ? (
                <div className="p-6 text-center">
                  <Bell className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No notifications</p>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  <AnimatePresence initial={false}>
                    {displayedItems.map((item) => {
                      if (item._type === 'system') {
                        return (
                          <motion.div
                            key={`sys-${item.id}`}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-3 py-2.5 border-b border-border flex items-center gap-2 bg-sanctum-green/5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-sanctum-green flex-shrink-0" />
                              <p className="text-xs text-foreground flex-1">{item.msg}</p>
                              <button
                                onClick={() => notificationStore.dismiss(item.id)}
                                className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      }

                      // Community notification
                      const Icon = COMMUNITY_ICONS[item.type] || Bell;
                      return (
                        <motion.div
                          key={`comm-${item.id}`}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div
                            className={`flex items-start gap-2 px-3 py-2.5 border-b border-border/50 ${
                              !item.read ? 'bg-sanctum-green/5' : ''
                            }`}
                          >
                            <div className="w-7 h-7 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                              {item.actor_avatar ? (
                                <img src={item.actor_avatar} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <User className="w-3.5 h-3.5 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-foreground">
                                <span className="font-medium">{item.actor_name}</span>{' '}
                                <span className="text-muted-foreground">
                                  {COMMUNITY_TEXT[item.type] || 'interacted'}
                                </span>
                              </p>
                              {item.target_title && (
                                <p className="text-xs text-muted-foreground truncate mt-0.5">"{item.target_title}"</p>
                              )}
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {parseCreatedDate(item.created_date)
                                  ? formatDistanceToNow(parseCreatedDate(item.created_date), { addSuffix: true })
                                  : ''}
                              </p>
                            </div>
                            <Icon className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-1" />
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}