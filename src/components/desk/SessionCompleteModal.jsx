import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { Trophy, Zap, Flame, Target, Clock, ShieldCheck, Loader2, Plus, TrendingUp, Activity, Gauge } from 'lucide-react';
import { ACHIEVEMENTS } from '@/lib/gameConfig';
import FocusAnalytics from './FocusAnalytics';
import ShareCard from './ShareCard';
import NextSessionScheduler from './NextSessionScheduler';

const GENTLE_COPY = [
  'Nice pace today.',
  'The words are finding their rhythm.',
  'Every sentence is a step forward.',
  "You showed up — that's the work.",
  'The story will wait for you.',
  'Quiet progress is still progress.',
];

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 365];

function getNextMilestone(streak) {
  for (const m of STREAK_MILESTONES) {
    if (streak < m) return m;
  }
  return null;
}

function formatDuration(seconds) {
  if (seconds <= 0) return '0m 0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export default function SessionCompleteModal({ onClose, onAddTime, results, sessionData: rawSessionData, windowHours = 3, missedCount = 0, onConfirmSchedule }) {
  const isLoading = !results;
  const { rewards, focused, newAchievements, newlyCompleted, streak } = results || {};
  const sessionData = rawSessionData;
  const accountability = sessionData?.accountability || 'standard';
  const isGentle = accountability === 'gentle';
  const isStrict = accountability === 'strict';
  const sessionStreak = streak || 0;

  const focusBreaks = sessionData?.focusBreaks || [];
  const wpmHistory = sessionData?.wpmHistory || [];
  const totalSeconds = sessionData?.totalSeconds || sessionData?.durationMinutes * 60 || 0;
  const activeSeconds = sessionData?.activeSeconds || totalSeconds;

  const [scheduledSlot, setScheduledSlot] = useState(null);
  const schedulingComplete = !isStrict || !!scheduledSlot;
  const canClose = schedulingComplete;

  const [gentleCopy] = useState(() => GENTLE_COPY[Math.floor(Math.random() * GENTLE_COPY.length)]);

  // Strict mode intensity metrics
  const idleSeconds = Math.max(0, totalSeconds - activeSeconds);
  const activeRatio = totalSeconds > 0 ? Math.round((activeSeconds / totalSeconds) * 100) : 0;

  let longestStretch = 0;
  let currentStretch = 0;
  for (const entry of wpmHistory) {
    if (entry.wpm > 0) {
      currentStretch += 30;
      longestStretch = Math.max(longestStretch, currentStretch);
    } else {
      currentStretch = 0;
    }
  }

  const goalCompletionRate = sessionData?.wordGoal > 0
    ? Math.min(100, Math.round((sessionData?.wordsWritten / sessionData.wordGoal) * 100))
    : 0;
  const consistencyScore = Math.max(0, Math.min(100, 100 - focusBreaks.length * 15));

  const nextMilestone = getNextMilestone(sessionStreak);
  const milestoneProgress = nextMilestone ? Math.round((sessionStreak / nextMilestone) * 100) : 100;

  // ── Gentle mode: minimal stats only + motivational micro-copy ──
  if (!isLoading && isGentle) {
    return (
      <Dialog open={true} onOpenChange={(open) => { if (!open) onClose(); }}>
        <DialogContent className="bg-card border-border text-foreground max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold">
              {sessionData?.goalMet ? 'Session complete' : 'Session ended'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-5">
            <p className="text-center text-sm text-muted-foreground italic">{gentleCopy}</p>
            <div className="grid grid-cols-3 gap-3">
              <StatBox icon={<Target className="w-4 h-4 text-sanctum-green" />} label="Words" value={sessionData?.wordsWritten || 0} />
              <StatBox icon={<Clock className="w-4 h-4 text-sanctum-blue" />} label="Minutes" value={sessionData?.durationMinutes || 0} />
              <StatBox icon={<Flame className="w-4 h-4 text-sanctum-gold" />} label="Streak" value={sessionStreak} />
            </div>
            <Button onClick={onClose} className="w-full bg-sanctum-blue hover:bg-sanctum-blue/90 text-white">
              Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // ── Standard & Strict modes ──
  return (
    <Dialog open={true} onOpenChange={(open) => { if (!open && canClose) onClose(); }}>
      <DialogContent className="bg-card border-border text-foreground max-w-md" hideClose={isStrict}>
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">
            {sessionData?.goalMet ? '🎉 Session Complete!' : '⏰ Session Ended'}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-sanctum-purple" />
            <p className="text-sm text-muted-foreground">Calculating rewards...</p>
          </div>
        ) : null}

        <div className={`space-y-6 py-4 max-h-[75vh] overflow-y-auto pr-1 ${isLoading ? 'hidden' : ''}`}>
          {/* Strict: Prominent streak counter */}
          {isStrict && (
            <div className="bg-sanctum-red/10 border border-sanctum-red/30 rounded-xl p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Flame className="w-5 h-5 text-sanctum-red" />
                <span className="text-xs font-semibold text-sanctum-red uppercase tracking-wider">Streak</span>
              </div>
              <p className="text-4xl font-bold font-mono text-foreground">{sessionStreak}</p>
              <p className="text-xs text-muted-foreground mt-1">day{sessionStreak !== 1 ? 's' : ''} consecutive</p>
              {nextMilestone && (
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span>Next milestone: {nextMilestone} days</span>
                    <span>{milestoneProgress}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-sanctum-red transition-all" style={{ width: `${milestoneProgress}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <StatBox icon={<Target className="w-4 h-4 text-sanctum-green" />} label="Words" value={sessionData?.wordsWritten || 0} />
            <StatBox icon={<Clock className="w-4 h-4 text-sanctum-blue" />} label="Minutes" value={sessionData?.durationMinutes || 0} />
            <StatBox icon={<Zap className="w-4 h-4 text-sanctum-gold" />} label="WPM" value={sessionData?.wpm || 0} />
          </div>

          {/* Focus */}
          <div className={`flex items-center justify-center gap-2 py-2 rounded-lg ${focused ? 'bg-sanctum-green/10 text-sanctum-green' : 'bg-sanctum-red/10 text-sanctum-red'}`}>
            <ShieldCheck className="w-4 h-4" />
            <span className="text-sm font-medium">{focused ? 'Perfect Focus — No Distractions!' : 'Focus Lost — Penalty Applied'}</span>
          </div>

          {/* Strict: Writing intensity metrics */}
          {isStrict && (
            <div className="bg-muted rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-sanctum-red" /> Writing Intensity
              </h3>
              <IntensityRow icon={<Gauge className="w-3.5 h-3.5" />} label="Pace (WPM)" value={sessionData?.wpm || 0} />
              <IntensityRow icon={<TrendingUp className="w-3.5 h-3.5" />} label="Active / Idle Ratio" value={`${activeRatio}% active`} sub={`${formatDuration(activeSeconds)} active · ${formatDuration(idleSeconds)} idle`} />
              <IntensityRow icon={<Clock className="w-3.5 h-3.5" />} label="Longest Uninterrupted Stretch" value={formatDuration(longestStretch)} />
            </div>
          )}

          {/* Strict: Quality signals */}
          {isStrict && (
            <div className="bg-muted rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Target className="w-4 h-4 text-sanctum-red" /> Quality Signals
              </h3>
              <IntensityRow icon={<ShieldCheck className="w-3.5 h-3.5" />} label="Session Consistency" value={`${consistencyScore}%`} sub={`${focusBreaks.length} focus break${focusBreaks.length !== 1 ? 's' : ''}`} />
              <IntensityRow icon={<Target className="w-3.5 h-3.5" />} label="Goal Completion Rate" value={`${goalCompletionRate}%`} sub={`${sessionData?.wordsWritten || 0} / ${sessionData?.wordGoal || 0} words`} />
            </div>
          )}

          {/* Rewards */}
          {rewards && (
          <div className="bg-muted rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Rewards</h3>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sanctum-purple">✨</span>
                <span className="text-sm text-foreground">XP Earned</span>
              </div>
              <span className="font-mono font-bold text-sanctum-purple">+{rewards.xp}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sanctum-gold">💰</span>
                <span className="text-sm text-foreground">Currency</span>
              </div>
              <span className="font-mono font-bold text-sanctum-gold">+{rewards.currency} ¤</span>
            </div>

            {rewards.breakdown?.focusBonus > 0 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Focus Bonus</span>
                <span>+{rewards.breakdown.focusBonus} XP</span>
              </div>
            )}
            {rewards.breakdown?.streakMultiplier > 1 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Streak ×{rewards.breakdown.streakMultiplier.toFixed(1)}</span>
                <span>Applied</span>
              </div>
            )}
          </div>
          )}

          {/* Daily Challenges */}
          {newlyCompleted?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-sanctum-blue uppercase tracking-wider">📅 Daily Challenges Completed!</h3>
              {newlyCompleted.map(ch => (
                <motion.div
                  key={ch.id}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center justify-between bg-sanctum-blue/10 border border-sanctum-blue/20 rounded-lg p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-sanctum-blue">{ch.name}</p>
                    <p className="text-xs text-muted-foreground">{ch.description}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sanctum-gold text-sm">+{ch.actualReward ?? ch.reward} ¤</span>
                    <p className="text-xs text-sanctum-purple">+{Math.floor(ch.reward * 0.5)} XP</p>
                  </div>
                </motion.div>
              ))}
              <p className="text-xs text-center text-sanctum-gold font-mono">
                Total bonus: +{newlyCompleted.reduce((s, ch) => s + (ch.actualReward ?? ch.reward), 0)} ¤
                {' '}+{newlyCompleted.reduce((s, ch) => s + Math.floor(ch.reward * 0.5), 0)} XP
              </p>
            </div>
          )}

          {/* New Achievements */}
          {newAchievements?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-sanctum-gold uppercase tracking-wider">New Achievements!</h3>
              {newAchievements.map(id => {
                const ach = ACHIEVEMENTS.find(a => a.id === id);
                return ach ? (
                  <motion.div
                    key={id}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-3 bg-sanctum-gold/10 border border-sanctum-gold/20 rounded-lg p-3"
                  >
                    <span className="text-xl">{ach.icon}</span>
                    <div>
                      <p className="text-sm font-semibold text-sanctum-gold">{ach.name}</p>
                      <p className="text-xs text-muted-foreground">{ach.description}</p>
                    </div>
                  </motion.div>
                ) : null;
              })}
            </div>
          )}

          {/* Focus Analytics — Standard only (Strict has custom intensity/quality sections) */}
          {!isStrict && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">📊 Session Analytics</h3>
              <FocusAnalytics
                focusBreaks={focusBreaks}
                wpmHistory={wpmHistory}
                totalSeconds={totalSeconds}
                activeSeconds={activeSeconds}
              />
            </div>
          )}

          {/* Share Card — Standard only */}
          {!isStrict && <ShareCard sessionData={sessionData} />}

          {/* Strict: Mandatory next-session scheduling with constrained slots */}
          {isStrict && (
            <NextSessionScheduler
              windowHours={windowHours}
              missedCount={missedCount}
              onConfirm={setScheduledSlot}
            />
          )}

          <div className="flex gap-2">
            {onAddTime && !isStrict && (
              <Button
                variant="outline"
                onClick={() => onAddTime(15)}
                className="flex-1 border-sanctum-blue/40 text-sanctum-blue hover:bg-sanctum-blue/10 gap-1"
              >
                <Plus className="w-4 h-4" /> +15 min
              </Button>
            )}
            <Button
              onClick={() => {
                if (isStrict && scheduledSlot && onConfirmSchedule) onConfirmSchedule(scheduledSlot);
                onClose();
              }}
              disabled={!canClose}
              className={`flex-1 ${isStrict ? 'bg-sanctum-red hover:bg-sanctum-red/90' : 'bg-sanctum-green hover:bg-sanctum-green/90'} text-white`}
            >
              {isStrict && !canClose ? 'Select a slot to continue' : 'Continue'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StatBox({ icon, label, value }) {
  return (
    <div className="bg-muted rounded-lg p-3 text-center">
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-lg font-bold font-mono text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function IntensityRow({ icon, label, value, sub }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-sm text-foreground">{label}</span>
      </div>
      <div className="text-right">
        <span className="font-mono font-bold text-foreground text-sm">{value}</span>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}