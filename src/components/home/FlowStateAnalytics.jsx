import db from '@/api/base44Client';
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';

import { Card } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Zap, Clock, Calendar, TrendingUp, Brain, Sun, Trophy } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { motion } from 'framer-motion';

const HEAT_COLORS = {
  morning: '#FFB347',
  afternoon: '#FF6B6B', 
  evening: '#7B68EE',
  night: '#4ECDC4',
};

function getTimeOfDay(dateStr) {
  const hour = parseInt(dateStr?.split('T')[1]?.split(':')[0] || '12');
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

function getDayLabel(dateStr) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  try {
    return days[new Date(dateStr).getDay()];
  } catch {
    return '?';
  }
}

export default function FlowStateAnalytics() {
  const { user } = useAuth();

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['sessions-flow', user?.email],
    queryFn: () => db.entities.WritingSession.filter({ created_by: user.email }, '-created_date', 200),
    enabled: !!user?.email,
  });

  const analytics = useMemo(() => {
    if (!sessions.length) return null;

    const totalWords = sessions.reduce((s, sess) => s + (sess.words_written || 0), 0);
    const totalMinutes = sessions.reduce((s, sess) => s + (sess.duration_minutes || 0), 0);
    const totalSessions = sessions.length;
    const avgWpm = totalMinutes > 0 ? Math.round(totalWords / totalMinutes) : 0;
    const focusedCount = sessions.filter(s => s.focused).length;
    const focusRate = totalSessions > 0 ? Math.round((focusedCount / totalSessions) * 100) : 0;

    const bestSession = [...sessions].sort((a, b) => (b.words_written || 0) - (a.words_written || 0))[0];

    const todMap = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    sessions.forEach(s => {
      const tod = getTimeOfDay(s.created_date);
      todMap[tod] += s.words_written || 0;
    });
    const timeOfDayData = Object.entries(todMap)
      .filter(([, val]) => val > 0)
      .map(([key, val]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        words: val,
        fill: HEAT_COLORS[key],
      }));

    const dowMap = {};
    sessions.forEach(s => {
      const day = getDayLabel(s.created_date);
      if (!dowMap[day]) dowMap[day] = { words: 0, sessions: 0 };
      dowMap[day].words += s.words_written || 0;
      dowMap[day].sessions += 1;
    });
    const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dowData = dayOrder.map(d => ({
      day: d,
      words: dowMap[d]?.words || 0,
      sessions: dowMap[d]?.sessions || 0,
    }));

    const recent = [...sessions].sort((a, b) => new Date(a.created_date) - new Date(b.created_date)).slice(-30);
    const wpmTrend = recent.map((s, i) => ({
      name: `#${i + 1}`,
      wpm: s.wpm || 0,
      focused: s.focused ? 1 : 0,
    }));

    const bestTime = [...timeOfDayData].sort((a, b) => b.words - a.words)[0];

    const flowScore = Math.min(100, Math.round(
      (focusRate * 0.4) + (Math.min(avgWpm, 60) / 60 * 40) + (Math.min(totalSessions / 30, 1) * 20)
    ));

    return {
      totalWords, totalMinutes, totalSessions, avgWpm, focusRate,
      bestSession, timeOfDayData, dowData, wpmTrend, bestTime, flowScore,
      focusedCount,
    };
  }, [sessions]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="w-5 h-5 border-2 border-muted border-t-[#7B68EE] rounded-full animate-spin" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="border border-border rounded-xl p-8 bg-card text-center text-muted-foreground">
        <Brain className="w-8 h-8 mx-auto mb-2 opacity-30" />
        <p className="text-sm">Complete some writing sessions to unlock your flow analytics.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Section header */}
      <div className="flex items-center gap-2">
        <Brain className="w-5 h-5 text-[#7B68EE]" />
        <h2 className="text-sm font-semibold text-foreground">Flow State Analytics</h2>
        <span className="text-xs text-muted-foreground ml-1">Your creative rhythm decoded</span>
      </div>

      {/* Flow Score */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-card border-border p-5 text-center">
          <div className="text-xs text-muted-foreground mb-1">YOUR FLOW SCORE</div>
          <div className="text-4xl font-bold" style={{
            color: analytics.flowScore >= 70 ? 'hsl(142,60%,45%)' : analytics.flowScore >= 40 ? 'hsl(42,90%,55%)' : 'hsl(0,72%,55%)'
          }}>
            {analytics.flowScore}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {analytics.flowScore >= 70 ? 'You are in the zone. Keep channeling this energy.' :
             analytics.flowScore >= 40 ? 'Solid foundation. Your rhythm is steady.' :
             'Room to grow. Consistency builds flow.'}
          </div>
        </Card>
      </motion.div>

      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="border border-border rounded-xl p-4 bg-card">
          <div className="flex items-center gap-1.5 mb-1">
            <Zap className="w-3.5 h-3.5 text-[#50b882]" />
            <span className="text-xs text-muted-foreground">Avg WPM</span>
          </div>
          <span className="text-2xl font-bold text-foreground">{analytics.avgWpm}</span>
          <p className="text-xs text-muted-foreground mt-0.5">{analytics.totalSessions} sessions</p>
        </div>
        <div className="border border-border rounded-xl p-4 bg-card">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="w-3.5 h-3.5 text-[#4a9eca]" />
            <span className="text-xs text-muted-foreground">Total time</span>
          </div>
          <span className="text-2xl font-bold text-foreground">{analytics.totalMinutes.toLocaleString()}m</span>
        </div>
        <div className="border border-border rounded-xl p-4 bg-card">
          <div className="flex items-center gap-1.5 mb-1">
            <Brain className="w-3.5 h-3.5 text-[#7B68EE]" />
            <span className="text-xs text-muted-foreground">Focus rate</span>
          </div>
          <span className="text-2xl font-bold text-foreground">{analytics.focusRate}%</span>
        </div>
      </div>

      {/* Best Session */}
      {analytics.bestSession && (
        <Card className="bg-card border-border p-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#d4a843]" />
            <span className="text-sm font-semibold text-foreground">Best Session: </span>
            <span className="text-sm text-muted-foreground">
              {analytics.bestSession.words_written?.toLocaleString() || 0} words in {analytics.bestSession.duration_minutes || 0} min
              {analytics.bestSession.wpm ? ` (${analytics.bestSession.wpm} WPM)` : ''}
              {' — '}
              {analytics.bestSession.created_date ? format(parseISO(analytics.bestSession.created_date), 'MMM d, yyyy') : ''}
            </span>
          </div>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {/* Time of Day Distribution */}
        <Card className="bg-card border-border p-5">
          <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
            <Sun className="w-4 h-4 text-[#d4a843]" /> Best Time to Write
          </h3>
          {analytics.bestTime && (
            <p className="text-xs text-[#50b882] mb-3">
              You write most during the <strong>{analytics.bestTime.name}</strong> ({analytics.bestTime.words.toLocaleString()} words)
            </p>
          )}
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={analytics.timeOfDayData} dataKey="words" nameKey="name" cx="50%" cy="50%" outerRadius={70}>
                {analytics.timeOfDayData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* WPM Trend */}
        <Card className="bg-card border-border p-5">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#4a9eca]" /> WPM Trend (Last 30)
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={analytics.wpmTrend}>
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#888' }} />
              <YAxis tick={{ fontSize: 10, fill: '#888' }} />
              <Tooltip />
              <Line type="monotone" dataKey="wpm" stroke="hsl(210,80%,55%)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Day of Week */}
      <Card className="bg-card border-border p-5">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#50b882]" /> Words by Day of Week
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={analytics.dowData}>
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#888' }} />
            <YAxis tick={{ fontSize: 10, fill: '#888' }} />
            <Tooltip />
            <Bar dataKey="words" fill="hsl(142,60%,45%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}