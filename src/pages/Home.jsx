import db from '@/api/base44Client';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSanctum } from '@/lib/SanctumContext';

import { getLevelFromXP, DAILY_CHALLENGES } from '@/lib/gameConfig';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Flame, Plus, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import FlowStateAnalytics from '@/components/home/FlowStateAnalytics';

const SPINE_COLORS = [
  'bg-[#534AB7]', 'bg-[#4a9eca]', 'bg-[#e05a5a]', 'bg-[#50b882]', 'bg-[#d4a843]',
];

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

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const { profile } = useSanctum();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [ideas, setIdeas] = useState([]);

  const levelInfo = profile ? getLevelFromXP(profile.xp || 0) : { level: 1, currentXP: 0, xpNeeded: 100 };
  const xpPercent = levelInfo.xpNeeded > 0 ? (levelInfo.currentXP / levelInfo.xpNeeded) * 100 : 0;

  const today = format(new Date(), 'yyyy-MM-dd');
  const todaysChallenges = useMemo(() => getDailyChallengeSet(today), [today]);
  const completedTodayIds = useMemo(() =>
    (profile?.completed_challenges || []).filter(c => c.date === today).map(c => c.id),
    [profile?.completed_challenges, today]
  );

  useEffect(() => {
    db.auth.me().then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.email) return;
    db.entities.Project.filter({ created_by: user.email, status: 'active' }, '-updated_date', 10)
      .then(setProjects).catch(() => {});
    db.entities.Idea.filter({ created_by: user.email }, '-created_date', 8)
      .then(setIdeas).catch(() => {});
  }, [user?.email]);

  const activeProject = projects[0] || null;
  const activeProjectPercent = activeProject
    ? Math.min(Math.round(((activeProject.current_words || 0) / (activeProject.word_goal || 1)) * 100), 100)
    : 0;

  const displayName = profile?.display_name || user?.full_name?.split(' ')[0] || 'Writer';

  // This week's words (approximate — last session if today)
  const thisWeekWords = profile?.last_session_date === today ? (profile?.last_session_words || 0) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">

        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-semibold text-foreground">
            {getGreeting()}, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            {profile?.streak
              ? `Day ${profile.streak} streak — keep the flame alive`
              : 'Start writing to build your streak'}
          </p>
        </motion.div>

        {/* Stats row */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <div className="grid grid-cols-3 gap-4">
            {/* Streak */}
            <div className="border border-border rounded-xl p-5 bg-card">
              <p className="text-xs text-muted-foreground mb-2">Streak</p>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold text-foreground">{profile?.streak || 0}</span>
                <Flame className="w-5 h-5 text-orange-400 mb-1" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">Best: {Math.max(profile?.streak || 0, 0)} days</p>
            </div>

            {/* Level */}
            <div className="border border-border rounded-xl p-5 bg-card">
              <p className="text-xs text-muted-foreground mb-2">Level</p>
              <span className="text-3xl font-bold text-foreground">{levelInfo.level}</span>
              <div className="mt-3">
                <Progress value={xpPercent} className="h-1.5 bg-muted [&>div]:bg-[#534AB7]" />
                <p className="text-xs text-muted-foreground mt-1.5">
                  {levelInfo.currentXP} / {levelInfo.xpNeeded} XP
                </p>
              </div>
            </div>

            {/* Total words */}
            <div className="border border-border rounded-xl p-5 bg-card">
              <p className="text-xs text-muted-foreground mb-2">Total words</p>
              <span className="text-3xl font-bold text-foreground">{(profile?.total_words || 0).toLocaleString()}</span>
              <p className="text-xs text-muted-foreground mt-2">
                {thisWeekWords > 0 ? `+${thisWeekWords.toLocaleString()} today` : 'No session today yet'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Active project CTA */}
        {activeProject && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="border border-border rounded-xl p-5 bg-card flex items-center justify-between gap-6">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-base font-semibold text-foreground truncate">{activeProject.title}</h2>
                  {activeProject.genre && (
                    <span className="text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5 flex-shrink-0">{activeProject.genre}</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  {activeProject.current_words?.toLocaleString() || 0} / {activeProject.word_goal?.toLocaleString() || '—'} words
                </p>
                <div className="flex items-center gap-3">
                  <Progress value={activeProjectPercent} className="flex-1 h-1.5 bg-muted [&>div]:bg-[#534AB7]" />
                  <span className="text-xs text-muted-foreground flex-shrink-0 font-mono">{activeProjectPercent}%</span>
                </div>
              </div>
              <Button
                onClick={() => navigate('/Desk', { state: { projectId: activeProject.id } })}
                className="flex-shrink-0 bg-[#534AB7] hover:bg-[#4540a0] text-white gap-2"
              >
                Begin session <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Bookshelf */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Your projects</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {projects.map((p, i) => {
              const pct = Math.min(Math.round(((p.current_words || 0) / (p.word_goal || 1)) * 100), 100);
              return (
                <Link key={p.id} to="/Projects" className="flex-shrink-0 w-36 border border-border rounded-xl bg-card overflow-hidden hover:border-[#534AB7]/50 transition-colors">
                  <div className={`h-1.5 w-full ${SPINE_COLORS[i % SPINE_COLORS.length]}`} />
                  <div className="p-3">
                    <p className="text-sm font-medium text-foreground truncate leading-tight">{p.title}</p>
                    {p.genre && <p className="text-xs text-muted-foreground mt-0.5 truncate">{p.genre}</p>}
                    <div className="mt-3">
                      <Progress value={pct} className="h-1 bg-muted [&>div]:bg-[#534AB7]/60" />
                      <p className="text-xs text-muted-foreground mt-1 font-mono">{pct}%</p>
                    </div>
                  </div>
                </Link>
              );
            })}
            {/* New project card */}
            <Link to="/Projects" className="flex-shrink-0 w-36 border border-dashed border-border rounded-xl bg-card hover:border-[#534AB7]/50 transition-colors flex flex-col items-center justify-center gap-2 p-3 min-h-[110px]">
              <Plus className="w-5 h-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground text-center">New project</p>
            </Link>
          </div>
        </motion.div>

        {/* Bottom two-col */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Today's quests */}
            <div className="border border-border rounded-xl p-5 bg-card">
              <h3 className="text-sm font-semibold text-foreground mb-4">Today's quests</h3>
              <div className="space-y-3">
                {todaysChallenges.map((ch) => {
                  const done = completedTodayIds.includes(ch.id);
                  return (
                    <div key={ch.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {done
                          ? <CheckCircle2 className="w-4 h-4 text-[#534AB7] flex-shrink-0" />
                          : <div className="w-4 h-4 rounded-full border border-border flex-shrink-0" />
                        }
                        <span className={`text-sm truncate ${done ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                          {ch.name}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0 font-mono">+{Math.floor(ch.reward * 0.5)} XP</span>
                    </div>
                  );
                })}
              </div>
              <Link to="/Challenges" className="text-xs text-[#534AB7] hover:underline mt-4 block">
                View all challenges →
              </Link>
            </div>

            {/* Recent ideas */}
            <div className="border border-border rounded-xl p-5 bg-card">
              <h3 className="text-sm font-semibold text-foreground mb-4">Recent ideas</h3>
              <div className="flex flex-wrap gap-2">
                {ideas.length === 0 && (
                  <p className="text-xs text-muted-foreground">No ideas captured yet.</p>
                )}
                {ideas.map((idea) => (
                  <span key={idea.id} className="text-xs border border-border rounded-full px-3 py-1 text-muted-foreground bg-muted/40">
                    {idea.title}
                  </span>
                ))}
              </div>
              <Link to="/Engine" className="text-xs text-[#534AB7] hover:underline mt-4 block">
                + Capture new idea
              </Link>
            </div>

          </div>
        </motion.div>

        {/* Flow State Analytics */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <FlowStateAnalytics />
        </motion.div>

      </div>
    </div>
  );
}