import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { FileText, Globe, Zap, ShieldAlert, Users } from 'lucide-react';

export default function AdminOverview() {
  const [stats, setStats] = useState({ posts: 0, events: 0, prompts: 0, flagged: 0, users: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [posts, events, prompts, logs, users] = await Promise.all([
          db.entities.CommunityPost.filter({}, '-created_date', 500),
          db.entities.GlobalEvent.filter({}, '-created_date', 500),
          db.entities.CommunityPrompt.filter({}, '-created_date', 500),
          db.entities.ModerationLog.filter({ decision: 'block' }, '-created_date', 500),
          db.entities.User.list(),
        ]);
        setStats({
          posts: posts.length,
          events: events.length,
          prompts: prompts.length,
          flagged: posts.filter(p => p.moderation_status === 'flagged').length + logs.length,
          users: users.length,
        });
      } catch (e) {
        console.error('Admin stats failed:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cards = [
    { label: 'Community Posts', value: stats.posts, icon: FileText, color: 'text-sanctum-green' },
    { label: 'Global Events', value: stats.events, icon: Globe, color: 'text-sanctum-gold' },
    { label: 'Daily Prompts', value: stats.prompts, icon: Zap, color: 'text-sanctum-purple' },
    { label: 'Flagged / Blocked', value: stats.flagged, icon: ShieldAlert, color: 'text-sanctum-red' },
    { label: 'Users', value: stats.users, icon: Users, color: 'text-sanctum-blue' },
  ];

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" /></div>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map(({ label, value, icon: Icon, color }) => (
        <Card key={label} className="bg-card border-border p-5 flex flex-col items-center text-center">
          <Icon className={`w-7 h-7 mb-2 ${color}`} />
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground mt-1">{label}</p>
        </Card>
      ))}
    </div>
  );
}