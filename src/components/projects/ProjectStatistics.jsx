import db from '@/api/base44Client';
import React, { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen, Clock, Zap, Target, ChevronDown, ChevronUp,
  BarChart2, TrendingUp, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

function StatPill({ icon: Icon, label, value, color = 'text-muted-foreground' }) {
  return (
    <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2">
      <Icon className={`w-3.5 h-3.5 ${color} flex-shrink-0`} />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-xs font-mono font-semibold ${color} ml-auto`}>{value}</span>
    </div>
  );
}

function ProjectStatRow({ project, sessions }) {
  const [expanded, setExpanded] = useState(false);
  const projectSessions = sessions.filter(s => s.project_id === project.id);
  const totalWords = projectSessions.reduce((sum, s) => sum + (s.words_written || 0), 0);
  const totalMinutes = projectSessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
  const avgWpm = projectSessions.length > 0
    ? Math.round(projectSessions.reduce((sum, s) => sum + (s.wpm || 0), 0) / projectSessions.length)
    : 0;
  const progress = project.word_goal > 0 ? Math.min((project.current_words || 0) / project.word_goal * 100, 100) : 0;
  const recentSessions = [...projectSessions].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).slice(0, 5);

  return (
    <Card className="bg-card border-border overflow-hidden">
      {/* Header row */}
      <div
        className="p-4 cursor-pointer hover:bg-muted/20 transition-colors"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sanctum-green/10 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-sanctum-green" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm">{project.title}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                {project.genre && (
                  <span className="text-[11px] text-sanctum-purple bg-sanctum-purple/10 px-1.5 py-0.5 rounded-full">{project.genre}</span>
                )}
                <span className="text-[11px] text-muted-foreground">{projectSessions.length} session{projectSessions.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-mono font-bold text-foreground">
                {(project.current_words || 0).toLocaleString()}
                <span className="text-muted-foreground font-normal"> / {(project.word_goal || 0).toLocaleString()}</span>
              </p>
              <p className="text-[11px] text-sanctum-green">{Math.round(progress)}% complete</p>
            </div>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </div>

        {/* Progress bar */}
        <Progress value={progress} className="h-2 bg-muted [&>div]:bg-sanctum-green" />
        <div className="flex justify-between mt-1">
          <span className="text-[11px] text-muted-foreground">{(project.current_words || 0).toLocaleString()} words written</span>
          <span className="text-[11px] text-muted-foreground">{Math.max(0, (project.word_goal || 0) - (project.current_words || 0)).toLocaleString()} to go</span>
        </div>
      </div>

      {/* Expanded stats + sessions */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 border-t border-border pt-3 space-y-3">
              {/* Quick stats */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <StatPill icon={Target} label="Session words" value={totalWords.toLocaleString()} color="text-sanctum-green" />
                <StatPill icon={Clock} label="Total time" value={`${totalMinutes}m`} color="text-sanctum-blue" />
                <StatPill icon={Zap} label="Avg WPM" value={avgWpm} color="text-sanctum-gold" />
              </div>

              {/* Recent sessions */}
              {recentSessions.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-3">No sessions yet for this project.</p>
              ) : (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Recent Sessions</p>
                  <div className="space-y-1.5">
                    {recentSessions.map((s) => (
                      <div key={s.id} className="flex items-center gap-3 bg-muted/30 rounded-lg px-3 py-2">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-xs text-muted-foreground w-24 flex-shrink-0">
                          {s.created_date ? format(new Date(s.created_date), 'MMM d, yyyy') : '—'}
                        </span>
                        <span className="text-xs font-mono text-foreground">{(s.words_written || 0).toLocaleString()} words</span>
                        <span className="text-xs text-muted-foreground ml-auto">{s.duration_minutes}m · {s.wpm} WPM</span>
                        {s.goal_met && (
                          <span className="text-[10px] bg-sanctum-green/10 text-sanctum-green px-1.5 py-0.5 rounded-full">Goal ✓</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export default function ProjectStatistics() {
  const { user } = useAuth();
  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => db.entities.Project.filter({ created_by: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const { data: sessions = [], isLoading: loadingSessions } = useQuery({
    queryKey: ['writing-sessions', user?.email],
    queryFn: () => db.entities.WritingSession.filter({ created_by: user.email }, '-created_date', 200),
    enabled: !!user?.email,
  });

  const loading = loadingProjects || loadingSessions;

  // Aggregate totals
  const totalWords = projects.reduce((sum, p) => sum + (p.current_words || 0), 0);
  const totalGoalWords = projects.reduce((sum, p) => sum + (p.word_goal || 0), 0);
  const totalSessions = sessions.length;
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
  const overallProgress = totalGoalWords > 0 ? Math.min((totalWords / totalGoalWords) * 100, 100) : 0;

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="bg-card border-border p-4 text-center">
          <p className="text-2xl font-bold font-mono text-sanctum-green">{totalWords.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">Total Words</p>
        </Card>
        <Card className="bg-card border-border p-4 text-center">
          <p className="text-2xl font-bold font-mono text-sanctum-purple">{projects.length}</p>
          <p className="text-xs text-muted-foreground mt-1">Projects</p>
        </Card>
        <Card className="bg-card border-border p-4 text-center">
          <p className="text-2xl font-bold font-mono text-sanctum-blue">{totalSessions}</p>
          <p className="text-xs text-muted-foreground mt-1">Sessions</p>
        </Card>
        <Card className="bg-card border-border p-4 text-center">
          <p className="text-2xl font-bold font-mono text-sanctum-gold">{Math.round(totalMinutes / 60)}h</p>
          <p className="text-xs text-muted-foreground mt-1">Time Written</p>
        </Card>
      </div>

      {/* Overall progress */}
      <Card className="bg-card border-border p-4">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-sanctum-green" />
          <span className="text-sm font-semibold text-foreground">Overall Progress</span>
          <span className="ml-auto text-xs font-mono text-muted-foreground">{totalWords.toLocaleString()} / {totalGoalWords.toLocaleString()} words</span>
        </div>
        <Progress value={overallProgress} className="h-3 bg-muted [&>div]:bg-sanctum-green" />
        <p className="text-xs text-muted-foreground mt-1.5">{Math.round(overallProgress)}% of all project goals combined</p>
      </Card>

      {/* Per-project breakdown */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <BarChart2 className="w-4 h-4 text-muted-foreground" />
          <p className="text-sm font-semibold text-foreground">Project Breakdown</p>
          <span className="text-xs text-muted-foreground">— click a project to expand</span>
        </div>
        {projects.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10">No projects yet.</p>
        ) : (
          <div className="space-y-3">
            {projects.map((p) => (
              <ProjectStatRow key={p.id} project={p} sessions={sessions} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}