import React, { useMemo } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { DAILY_CHALLENGES, getLevelFromXP } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Coins, CheckCircle2, Target, Clock, Zap, Gift, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { toast } from 'sonner';

const TYPE_ICONS = { words: Target, time: Clock, wpm: Zap, focus: Zap };

function getDailyChallengeSet(dateStr) {
  const seed = parseInt(dateStr.replace(/-/g, ''), 10);
  const indices = [];
  let s = seed;
  const pool = [...DAILY_CHALLENGES];
  while (indices.length < Math.min(3, pool.length)) {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    const idx = s % pool.length;
    if (!indices.includes(idx)) indices.push(idx);
  }
  return indices.map(i => pool[i]);
}

export default function DailyChallenges() {
  const { profile, updateProfile, liveSessionStats } = useSanctum();
  const today = format(new Date(), 'yyyy-MM-dd');
  const todaysChallenges = useMemo(() => getDailyChallengeSet(today), [today]);

  const completedTodayIds = useMemo(() =>
    (profile?.completed_challenges || []).filter(c => c.date === today).map(c => c.id),
    [profile?.completed_challenges, today]
  );

  const isLive = !!liveSessionStats?.active;
  const lastSessionWords = isLive ? liveSessionStats.words : (profile?.last_session_words || 0);
  const lastSessionMinutes = isLive ? liveSessionStats.minutes : (profile?.last_session_minutes || 0);
  const lastSessionFocused = isLive ? liveSessionStats.focused : (profile?.last_session_focused ?? false);
  const lastSessionWpm = isLive ? liveSessionStats.wpm : (profile?.last_session_wpm || 0);
  const hasSessionToday = isLive || profile?.last_session_date === today;
  const totalWords = (profile?.total_words || 0) + (isLive ? liveSessionStats.words : 0);

  const getChallengeProgress = (challenge) => {
    if (challenge.type === 'total_words') return { current: Math.min(totalWords, challenge.goal), max: challenge.goal };
    if (challenge.type === 'words') return { current: Math.min(lastSessionWords, challenge.goal), max: challenge.goal };
    if (challenge.type === 'time') return { current: Math.min(lastSessionMinutes, challenge.goal), max: challenge.goal };
    if (challenge.type === 'focus') return { current: hasSessionToday && lastSessionFocused ? 1 : 0, max: 1 };
    if (challenge.type === 'wpm') {
      const wpm = isLive ? (liveSessionStats?.wpm || 0) : (profile?.last_session_wpm || 0);
      return { current: wpm, max: challenge.goal };
    }
    return { current: 0, max: challenge.goal };
  };

  const isMet = (challenge) => {
    if (challenge.type === 'total_words') return totalWords >= challenge.goal;
    if (challenge.type === 'wpm') {
      if (!hasSessionToday) return false;
      const wpm = isLive ? (liveSessionStats?.wpm || 0) : (profile?.last_session_wpm || 0);
      return wpm >= challenge.goal;
    }
    if (!hasSessionToday) return false;
    const p = getChallengeProgress(challenge);
    return p.current >= p.max;
  };

  const canClaim = (challenge) => isMet(challenge) && !completedTodayIds.includes(challenge.id);

  const handleClaim = async (challenge) => {
    if (!canClaim(challenge) || !profile) return;
    const completedChallenges = [...(profile.completed_challenges || [])];
    if (completedChallenges.some(c => c.id === challenge.id && c.date === today)) return;
    completedChallenges.push({ id: challenge.id, date: today });
    const xpBonus = Math.floor(challenge.reward * 0.5);
    const newXP = (profile.xp || 0) + xpBonus;
    const levelInfo = getLevelFromXP(newXP);
    await updateProfile({
      currency: (profile.currency || 0) + challenge.reward,
      xp: newXP,
      level: levelInfo.level,
      completed_challenges: completedChallenges,
    });
    toast.success(`+${challenge.reward} ¤  +${xpBonus} XP claimed!`);
  };

  const completedCount = completedTodayIds.filter(id => todaysChallenges.some(c => c.id === id)).length;

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <span className="text-lg">📅</span> Daily Challenges
        </h2>
        <span className="text-xs text-muted-foreground">{completedCount}/{todaysChallenges.length} done today</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {todaysChallenges.map((challenge, i) => {
          const isDone = completedTodayIds.includes(challenge.id);
          const canClaimNow = canClaim(challenge);
          const progress = getChallengeProgress(challenge);
          const progressPct = Math.min((progress.current / progress.max) * 100, 100);
          const Icon = TYPE_ICONS[challenge.type] || Target;
          const xpReward = Math.floor(challenge.reward * 0.5);

          return (
            <motion.div key={challenge.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={`p-4 border transition-all flex flex-col gap-3 ${
                isDone ? 'border-sanctum-green/40 bg-sanctum-green/5'
                : canClaimNow ? 'border-sanctum-gold/40 bg-sanctum-gold/5'
                : 'border-border bg-card'
              }`}>
                {/* Icon + title */}
                <div className="flex items-start gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isDone ? 'bg-sanctum-green/20' : canClaimNow ? 'bg-sanctum-gold/20' : 'bg-muted'}`}>
                    {isDone ? <CheckCircle2 className="w-4 h-4 text-sanctum-green" />
                      : canClaimNow ? <Gift className="w-4 h-4 text-sanctum-gold" />
                      : <Icon className="w-4 h-4 text-muted-foreground" />}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${isDone ? 'text-sanctum-green' : canClaimNow ? 'text-sanctum-gold' : 'text-foreground'}`}>{challenge.name}</p>
                    <p className="text-xs text-muted-foreground">{challenge.description}</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>
                      {challenge.type === 'focus'
                        ? (isDone ? 'Achieved' : (hasSessionToday ? (lastSessionFocused ? 'Focused ✓' : 'Not focused') : 'No session yet'))
                        : challenge.type === 'wpm'
                        ? `${isLive ? (liveSessionStats?.wpm || 0) : (profile?.last_session_wpm || 0)} / ${challenge.goal} wpm`
                        : `${progress.current} / ${progress.max} ${challenge.type === 'time' ? 'min' : 'words'}`}
                    </span>
                    <span>{Math.floor(progressPct)}%</span>
                  </div>
                  <Progress
                    value={progressPct}
                    className={`h-1.5 bg-muted ${isDone ? '[&>div]:bg-sanctum-green' : canClaimNow ? '[&>div]:bg-sanctum-gold' : '[&>div]:bg-sanctum-blue'}`}
                  />
                </div>

                {/* Rewards + action */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-sanctum-gold" />
                      <span className="text-xs font-mono font-bold text-sanctum-gold">+{challenge.reward} ¤</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-sanctum-purple" />
                      <span className="text-xs font-mono text-sanctum-purple">+{xpReward} XP</span>
                    </div>
                  </div>
                  {isDone ? (
                    <span className="text-xs text-sanctum-green font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Claimed
                    </span>
                  ) : canClaimNow ? (
                    <Button
                      size="sm"
                      className="h-6 text-xs bg-sanctum-gold/20 text-sanctum-gold hover:bg-sanctum-gold/30 border border-sanctum-gold/30 px-2"
                      onClick={() => handleClaim(challenge)}
                    >
                      Claim
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {hasSessionToday ? 'Keep going' : 'Start a session'}
                    </span>
                  )}
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}