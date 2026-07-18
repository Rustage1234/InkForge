import React, { useState, useEffect, useMemo } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { DAILY_CHALLENGES, getLevelFromXP } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Clock, Target, Zap, CheckCircle2, Gift, Coins, RefreshCw, Star, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { toast } from 'sonner';
import GlobalEventsTab from '@/components/community/GlobalEventsTab';

const TYPE_ICONS = { words: Target, time: Clock, wpm: Zap, focus: Zap };

// Pick 3 challenges per day seeded by date
function getDailyChallengeSet(dateStr) {
  // Strong numeric seed from date (e.g. 20260325) — unique per day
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

function useCountdownToMidnight() {
  const [timeLeft, setTimeLeft] = useState('');
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setUTCHours(24, 0, 0, 0);
      const diff = midnight - now;
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, []);
  return timeLeft;
}

export default function Challenges() {
  const { profile, updateProfile, liveSessionStats, sessionConfig } = useSanctum();
  const countdown = useCountdownToMidnight();
  const [claiming, setClaiming] = useState(null);
  const [activeTab, setActiveTab] = useState('daily');

  const today = format(new Date(), 'yyyy-MM-dd');
  const todaysChallenges = useMemo(() => getDailyChallengeSet(today), [today]);

  // IDs claimed today (from profile, persisted)
  const completedTodayIds = useMemo(() =>
    (profile?.completed_challenges || [])
      .filter(c => c.date === today)
      .map(c => c.id),
    [profile?.completed_challenges, today]
  );

  // Prefer live stats if a session is currently active, fall back to last session stats from profile
  const isLive = !!liveSessionStats?.active;
  const lastSessionWords = isLive ? liveSessionStats.words : (profile?.last_session_words || 0);
  const lastSessionMinutes = isLive ? liveSessionStats.minutes : (profile?.last_session_minutes || 0);
  const lastSessionFocused = isLive ? liveSessionStats.focused : (profile?.last_session_focused ?? false);
  const lastSessionWpm = isLive ? (liveSessionStats.wpm || 0) : (profile?.last_session_wpm || 0);
  // hasSessionToday: only count sessions actually done today (not yesterday or prior)
  const hasSessionToday = isLive || profile?.last_session_date === today;
  const totalWords = (profile?.total_words || 0) + (isLive ? liveSessionStats.words : 0);
  // today's new words (for total_words type challenge progress bar)
  const todayWords = hasSessionToday ? totalWords : 0;

  const getChallengeProgress = (challenge) => {
    if (challenge.type === 'total_words') return { current: Math.min(todayWords, challenge.goal), max: challenge.goal };
    if (challenge.type === 'words') return { current: Math.min(lastSessionWords, challenge.goal), max: challenge.goal };
    if (challenge.type === 'time') return { current: Math.min(lastSessionMinutes, challenge.goal), max: challenge.goal };
    if (challenge.type === 'focus') return { current: hasSessionToday && lastSessionFocused ? 1 : 0, max: 1 };
    if (challenge.type === 'wpm') {
      return { current: lastSessionWpm, max: challenge.goal };
    }
    return { current: 0, max: challenge.goal };
  };

  const isMet = (challenge) => {
    // ALL challenge types require at least one session today
    if (!hasSessionToday) return false;
    if (challenge.type === 'total_words') return totalWords >= challenge.goal;
    if (challenge.type === 'wpm') return lastSessionWpm >= challenge.goal;
    const p = getChallengeProgress(challenge);
    return p.current >= p.max;
  };

  const canClaim = (challenge) => isMet(challenge) && !completedTodayIds.includes(challenge.id);

  const handleClaim = async (challenge) => {
    if (!canClaim(challenge) || claiming) return;
    setClaiming(challenge.id);

    const completedChallenges = [...(profile.completed_challenges || [])];
    // Prevent duplicate
    if (completedChallenges.some(c => c.id === challenge.id && c.date === today)) {
      setClaiming(null);
      return;
    }
    completedChallenges.push({ id: challenge.id, date: today });

    // Check double_daily boost
    const hasDoubleDaily = (profile.active_boosts || []).some(b => b.item_id === 'double_daily');
    const currencyReward = hasDoubleDaily ? challenge.reward * 2 : challenge.reward;
    const xpBonus = Math.floor(challenge.reward * 0.5);
    const newXP = (profile.xp || 0) + xpBonus;
    const levelInfo = getLevelFromXP(newXP);

    await updateProfile({
      currency: (profile.currency || 0) + currencyReward,
      xp: newXP,
      level: levelInfo.level,
      completed_challenges: completedChallenges,
    });

    toast.success(`+${currencyReward} ¤  +${xpBonus} XP claimed!${hasDoubleDaily ? ' (2× Double Daily!)' : ''}`);
    setClaiming(null);
  };

  // Only count completions that are in today's shown set
  const todayShownIds = todaysChallenges.map(c => c.id);
  const completedCount = completedTodayIds.filter(id => todayShownIds.includes(id)).length;
  const total = todaysChallenges.length;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-1">Challenges</h1>
          <p className="text-sm text-muted-foreground">Daily personal goals and community-wide writing events.</p>
        </div>
        {activeTab === 'daily' && (
          <div className="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3 flex-shrink-0">
            <RefreshCw className="w-4 h-4 text-sanctum-blue" />
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Resets in</p>
              <p className="font-mono font-bold text-sanctum-blue text-lg">{countdown}</p>
            </div>
          </div>
        )}
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 mb-6 bg-muted/50 p-1 rounded-lg w-fit">
        <button onClick={() => setActiveTab('daily')} className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'daily' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
          <Target className="w-3.5 h-3.5" /> Daily
        </button>
        <button onClick={() => setActiveTab('events')} className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'events' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
          <Trophy className="w-3.5 h-3.5" /> Global Events
        </button>
      </div>

      {activeTab === 'events' && <GlobalEventsTab />}
      {activeTab === 'daily' && (<>

      {/* Progress summary */}
      <div className="bg-card border border-border rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-foreground">Today's Progress</span>
          <span className="text-sm font-mono text-sanctum-green">{completedCount}/{total}</span>
        </div>
        <Progress
          value={(completedCount / total) * 100}
          className="h-2 bg-muted [&>div]:bg-sanctum-green"
        />
        {completedCount === total && total > 0 && (
          <p className="text-xs text-sanctum-green mt-2 text-center font-medium">🎉 All challenges completed today!</p>
        )}
      </div>

      {/* Challenge cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {todaysChallenges.map((challenge, i) => {
          const isDone = completedTodayIds.includes(challenge.id);
          const canClaimNow = canClaim(challenge);
          const progress = getChallengeProgress(challenge);
          const progressPct = Math.min((progress.current / progress.max) * 100, 100);
          const Icon = TYPE_ICONS[challenge.type] || Target;
          const xpReward = Math.floor(challenge.reward * 0.5);

          return (
            <motion.div
              key={challenge.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
            >
              <Card className={`p-4 border transition-all h-full flex flex-col ${
                isDone
                  ? 'border-sanctum-green/40 bg-sanctum-green/5'
                  : canClaimNow
                  ? 'border-sanctum-gold/40 bg-sanctum-gold/5 shadow-lg'
                  : 'border-border bg-card'
              }`}>
                {/* Icon + title */}
                <div className="flex items-start gap-3 mb-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isDone ? 'bg-sanctum-green/20' : canClaimNow ? 'bg-sanctum-gold/20' : 'bg-muted'
                  }`}>
                    {isDone
                      ? <CheckCircle2 className="w-4 h-4 text-sanctum-green" />
                      : canClaimNow
                      ? <Gift className="w-4 h-4 text-sanctum-gold" />
                      : <Icon className="w-4 h-4 text-muted-foreground" />}
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${isDone ? 'text-sanctum-green' : canClaimNow ? 'text-sanctum-gold' : 'text-foreground'}`}>
                      {challenge.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{challenge.description}</p>
                  </div>
                </div>

                {/* Progress bar — always visible */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>
                      {challenge.type === 'focus'
                        ? (isDone ? 'Achieved' : (hasSessionToday ? (lastSessionFocused ? 'Focused ✓' : 'Not focused') : 'No session yet'))
                        : challenge.type === 'wpm'
                        ? `${lastSessionWpm} / ${challenge.goal} wpm`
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
                <div className="mt-auto flex items-center justify-between gap-2">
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
                    <span className="text-xs text-sanctum-green font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                    </span>
                  ) : canClaimNow ? (
                    <Button
                      size="sm"
                      className="h-7 text-xs bg-sanctum-gold/20 text-sanctum-gold hover:bg-sanctum-gold/30 border border-sanctum-gold/30 px-3"
                      onClick={() => handleClaim(challenge)}
                      disabled={claiming === challenge.id}
                    >
                      {claiming === challenge.id ? '...' : 'Claim'}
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

      <p className="text-xs text-muted-foreground text-center mt-8">
        Head to the <a href="/Desk" className="text-sanctum-green underline underline-offset-2">Desk</a> to start a writing session and make progress.
      </p>
      </>)}
    </div>
  );
}