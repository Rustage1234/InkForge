import db from '@/api/base44Client';
import React from 'react';
import { useQuery } from '@tanstack/react-query';

import { Trophy, Zap, Target, Flame, Star } from 'lucide-react';
import { getLevelFromXP } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';

export default function Leaderboard() {
  const { data: myProfile, isLoading } = useQuery({
    queryKey: ['my-profile-leaderboard'],
    queryFn: async () => {
      const user = await db.auth.me();
      const profiles = await db.entities.UserProfile.filter({ created_by: user.email }, '-created_date', 1);
      return profiles[0] || null;
    },
  });

  const levelInfo = getLevelFromXP(myProfile?.xp || 0);

  const stats = [
    { label: 'Total Words', value: (myProfile?.total_words || 0).toLocaleString(), icon: Target, color: 'text-sanctum-green' },
    { label: 'XP', value: (myProfile?.xp || 0).toLocaleString(), icon: Zap, color: 'text-sanctum-purple' },
    { label: 'Sessions', value: myProfile?.total_sessions || 0, icon: Star, color: 'text-sanctum-blue' },
    { label: 'Streak', value: `🔥 ${myProfile?.streak || 0}`, icon: Flame, color: 'text-sanctum-red' },
  ];

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sanctum-gold/10 flex items-center justify-center">
          <Trophy className="w-5 h-5 text-sanctum-gold" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Stats</h1>
          <p className="text-xs text-muted-foreground">Your personal writing progress</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <Card className="bg-card border-border p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-sanctum-gold/10 flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">✍️</span>
            </div>
            <p className="text-xl font-bold text-foreground">{myProfile?.display_name || 'Writer'}</p>
            <p className="text-sm text-muted-foreground mt-1">Level {levelInfo.level}</p>
            <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-sanctum-purple rounded-full transition-all"
                style={{ width: `${levelInfo.xpNeeded > 0 ? (levelInfo.currentXP / levelInfo.xpNeeded) * 100 : 0}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">{levelInfo.currentXP} / {levelInfo.xpNeeded} XP to next level</p>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            {stats.map(s => (
              <Card key={s.label} className="bg-card border-border p-5 text-center">
                <s.icon className={`w-5 h-5 mx-auto mb-2 ${s.color}`} />
                <p className="text-2xl font-bold font-mono text-foreground">{s.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
              </Card>
            ))}
          </div>

          <Card className="bg-card border-border p-5">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Achievements ({(myProfile?.achievements || []).length})</p>
            {(myProfile?.achievements || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Complete writing sessions to earn achievements!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(myProfile?.achievements || []).map(id => (
                  <span key={id} className="text-xs bg-sanctum-gold/10 text-sanctum-gold border border-sanctum-gold/20 px-2.5 py-1 rounded-full">{id.replace(/_/g, ' ')}</span>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}