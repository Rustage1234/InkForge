import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';

import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Users, UserCheck, Search, X, Loader2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function FollowStats({ userEmail }) {
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('followers');
  const [search, setSearch] = useState('');

  const load = async () => {
    if (!userEmail) return;
    setLoading(true);
    try {
      const [folls, fwing] = await Promise.all([
        db.entities.Follow.filter({ followee_email: userEmail }, '-created_date', 500),
        db.entities.Follow.filter({ follower_email: userEmail }, '-created_date', 500),
      ]);
      setFollowers(folls);
      setFollowing(fwing);
    } catch (e) {
      console.error('Failed to load follow stats:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [userEmail]);

  const openModal = (tab) => {
    setModalTab(tab);
    setSearch('');
    setModalOpen(true);
  };

  const list = modalTab === 'followers' ? followers : following;
  const filtered = list.filter(item => {
    const name = modalTab === 'followers'
      ? (item.follower_name || item.follower_email || '')
      : (item.followee_name || item.followee_email || '');
    const email = modalTab === 'followers'
      ? (item.follower_email || '')
      : (item.followee_email || '');
    const q = search.toLowerCase();
    return !q || name.toLowerCase().includes(q) || email.toLowerCase().includes(q);
  });

  return (
    <>
      <Card className="bg-card border-border p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-sanctum-blue" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Network</h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => openModal('followers')}
              className="flex flex-col items-center justify-center p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors border border-border hover:border-sanctum-blue/30"
            >
              <Users className="w-5 h-5 text-sanctum-blue mb-1.5" />
              <p className="text-2xl font-bold text-foreground font-mono">{followers.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Followers</p>
            </button>
            <button
              onClick={() => openModal('following')}
              className="flex flex-col items-center justify-center p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors border border-border hover:border-sanctum-green/30"
            >
              <UserCheck className="w-5 h-5 text-sanctum-green mb-1.5" />
              <p className="text-2xl font-bold text-foreground font-mono">{following.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Following</p>
            </button>
          </div>
        )}
      </Card>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div className="flex gap-1 bg-muted rounded-lg p-1">
                  <button
                    onClick={() => { setModalTab('followers'); setSearch(''); }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      modalTab === 'followers' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Followers ({followers.length})
                  </button>
                  <button
                    onClick={() => { setModalTab('following'); setSearch(''); }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      modalTab === 'following' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Following ({following.length})
                  </button>
                </div>
                <button onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search */}
              <div className="p-4 border-b border-border">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Search ${modalTab}...`}
                    className="bg-muted pl-9"
                  />
                </div>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto p-2">
                {filtered.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-12">
                    {search ? 'No matches found.' : `No ${modalTab} yet.`}
                  </p>
                ) : (
                  <div className="space-y-1">
                    {filtered.map(item => {
                      const name = modalTab === 'followers'
                        ? (item.follower_name || item.follower_email?.split('@')[0] || 'Writer')
                        : (item.followee_name || item.followee_email?.split('@')[0] || 'Writer');
                      const email = modalTab === 'followers' ? item.follower_email : item.followee_email;
                      const avatar = modalTab === 'followers' ? item.follower_avatar : item.followee_avatar;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {avatar
                              ? <img src={avatar} alt="" className="w-full h-full object-cover" />
                              : <User className="w-4 h-4 text-muted-foreground" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground truncate">{name}</p>
                            <p className="text-xs text-muted-foreground truncate">{email}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}