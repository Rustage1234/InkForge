import React from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { ACHIEVEMENTS, ACHIEVEMENT_TIERS } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Trophy, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

const TIER_COLORS = {
  Beginner:     { border: 'border-sanctum-blue/30',   bg: 'bg-sanctum-blue/5',   text: 'text-sanctum-blue',   badge: 'bg-sanctum-blue/10 text-sanctum-blue' },
  Intermediate: { border: 'border-sanctum-green/30',  bg: 'bg-sanctum-green/5',  text: 'text-sanctum-green',  badge: 'bg-sanctum-green/10 text-sanctum-green' },
  Advanced:     { border: 'border-sanctum-purple/30', bg: 'bg-sanctum-purple/5', text: 'text-sanctum-purple', badge: 'bg-sanctum-purple/10 text-sanctum-purple' },
  Expert:       { border: 'border-sanctum-gold/30',   bg: 'bg-sanctum-gold/5',   text: 'text-sanctum-gold',   badge: 'bg-sanctum-gold/10 text-sanctum-gold' },
  Legend:       { border: 'border-sanctum-red/30',    bg: 'bg-sanctum-red/5',    text: 'text-sanctum-red',    badge: 'bg-sanctum-red/10 text-sanctum-red' },
};

export default function Achievements() {
  const { profile } = useSanctum();
  const earned = profile?.achievements || [];
  const total = ACHIEVEMENTS.length;
  const earnedCount = ACHIEVEMENTS.filter(a => earned.includes(a.id)).length;

  return (
    <div className="p-6 lg:p-10 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <Trophy className="w-6 h-6 text-sanctum-gold" /> Achievements
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {earnedCount} / {total} unlocked
        </p>
        {/* Overall progress bar */}
        <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden w-full max-w-sm">
          <div
            className="h-full bg-sanctum-gold transition-all duration-500"
            style={{ width: `${(earnedCount / total) * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-10">
        {ACHIEVEMENT_TIERS.map(tier => {
          const tierAchs = ACHIEVEMENTS.filter(a => a.tier === tier);
          const tierEarned = tierAchs.filter(a => earned.includes(a.id)).length;
          const colors = TIER_COLORS[tier];

          return (
            <div key={tier}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className={`text-sm font-bold uppercase tracking-widest ${colors.text}`}>{tier}</h2>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colors.badge}`}>
                  {tierEarned}/{tierAchs.length}
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {tierAchs.map((ach, i) => {
                  const unlocked = earned.includes(ach.id);
                  return (
                    <motion.div
                      key={ach.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Card className={`p-4 border transition-colors ${
                        unlocked
                          ? `${colors.bg} ${colors.border}`
                          : 'bg-card border-border opacity-40'
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${
                            unlocked ? colors.bg : 'bg-muted'
                          }`}>
                            {unlocked ? ach.icon : <Lock className="w-4 h-4 text-muted-foreground" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`font-semibold text-sm ${unlocked ? colors.text : 'text-muted-foreground'}`}>
                              {ach.name}
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{ach.description}</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-xs text-sanctum-purple font-mono">+{ach.xpReward} XP</span>
                              <span className="text-xs text-sanctum-gold font-mono">+{ach.currencyReward} ¤</span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}