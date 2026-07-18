import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { getLevelFromXP, ACHIEVEMENTS } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ArrowLeft, User, Flame, Zap, Target, Clock, Trophy, Globe, Twitter, MapPin, Instagram, Linkedin, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import FollowStats from '@/components/dashboard/FollowStats';

export default function WriterProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [userEmail, setUserEmail] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const user = await db.auth.me();
      setUserEmail(user.email);
      const profiles = await db.entities.UserProfile.filter({ created_by: user.email }, '-created_date', 1);
      const myProfile = profiles[0] || null;
      setProfile(myProfile);
      const mySessions = await db.entities.WritingSession.list('-created_date', 50);
      setSessions(mySessions);
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" />
    </div>
  );

  if (!profile) return (
    <div className="p-10 text-center text-muted-foreground">
      <p className="text-lg font-semibold text-foreground mb-2">Your profile is empty</p>
      <p className="text-sm mb-2">Complete your first writing session to start building your profile.</p>
      <p className="text-xs mb-4 opacity-60">XP, streak, achievements and stats will appear here after you write.</p>
      <Button variant="ghost" onClick={() => navigate(-1)} className="mt-2">Go back</Button>
    </div>
  );

  const levelInfo = getLevelFromXP(profile.xp || 0);
  const xpPercent = levelInfo.xpNeeded > 0 ? (levelInfo.currentXP / levelInfo.xpNeeded) * 100 : 0;

  const resolvedAchievements = (profile.achievements || []).map(id => {
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    return ach ? { id, name: ach.name, icon: ach.icon, tier: ach.tier } : null;
  }).filter(Boolean);

  const activityData = sessions.slice(0, 10).reverse().map((s, i) => ({
    label: `#${i + 1}`,
    words: s.words_written || 0,
    wpm: s.wpm || 0,
    minutes: s.duration_minutes || 0,
  }));

  // Pad to at least 2 points so recharts renders
  const wordTrendRaw = sessions.slice(0, 20).reverse().map((s, i) => ({
    label: `${i + 1}`,
    words: s.words_written || 0,
  }));
  const wordTrend = wordTrendRaw.length === 1
    ? [{ label: '0', words: 0 }, ...wordTrendRaw]
    : wordTrendRaw;

  const activityDataPadded = activityData.length === 1
    ? [{ label: '#0', wpm: 0 }, ...activityData]
    : activityData;

  const stats = [
    { label: 'Total Words', value: (profile.total_words || 0).toLocaleString(), icon: Target, color: 'text-sanctum-green' },
    { label: 'Total XP', value: (profile.xp || 0).toLocaleString(), icon: Zap, color: 'text-sanctum-purple' },
    { label: 'Sessions', value: profile.total_sessions || 0, icon: Trophy, color: 'text-sanctum-blue' },
    { label: 'Total Time', value: `${profile.total_time_minutes || 0}m`, icon: Clock, color: 'text-sanctum-gold' },
    { label: 'Streak', value: `🔥 ${profile.streak || 0}`, icon: Flame, color: 'text-sanctum-red' },
    { label: 'Level', value: levelInfo.level, icon: Zap, color: 'text-sanctum-purple' },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-4xl">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6 text-muted-foreground hover:text-foreground gap-2">
        <ArrowLeft className="w-4 h-4" /> Back
      </Button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-card border-border p-6 mb-6">
          <div className="flex items-start gap-6">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                : <User className="w-10 h-10 text-muted-foreground" />}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-foreground">{profile.display_name || 'Writer'}</h1>
              {profile.bio && <p className="text-sm text-muted-foreground mt-1">{profile.bio}</p>}
              <div className="flex flex-wrap gap-3 mt-3 text-xs text-muted-foreground">
                {profile.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{profile.location}</span>}
                {profile.website && <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-sanctum-green transition-colors"><Globe className="w-3 h-3" />{profile.website}</a>}
                {profile.twitter && <span className="flex items-center gap-1"><Twitter className="w-3 h-3" />@{profile.twitter.replace('@','')}</span>}
                {profile.instagram && (
                  <a href={`https://instagram.com/${profile.instagram.replace('@','')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-sanctum-green transition-colors">
                    <Instagram className="w-3 h-3" />@{profile.instagram.replace('@','')}
                    {profile.instagram_verified && <CheckCircle2 className="w-3 h-3 text-sanctum-green" />}
                  </a>
                )}
                {profile.linkedin && (
                  <a href={profile.linkedin.startsWith('http') ? profile.linkedin : `https://linkedin.com/in/${profile.linkedin}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-sanctum-green transition-colors">
                    <Linkedin className="w-3 h-3" />LinkedIn
                    {profile.linkedin_verified && <CheckCircle2 className="w-3 h-3 text-sanctum-green" />}
                  </a>
                )}
              </div>
              {profile.genres?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {profile.genres.map(g => (
                    <span key={g} className="text-xs bg-sanctum-purple/10 text-sanctum-purple px-2 py-0.5 rounded-full border border-sanctum-purple/20">{g}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="mt-5">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Level {levelInfo.level}</span>
              <span>{levelInfo.currentXP} / {levelInfo.xpNeeded} XP</span>
            </div>
            <Progress value={xpPercent} className="h-2 bg-muted [&>div]:bg-sanctum-purple" />
          </div>
        </Card>
      </motion.div>

      {userEmail && <FollowStats userEmail={userEmail} />}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="bg-card border-border p-4 text-center">
              <s.icon className={`w-5 h-5 mx-auto mb-2 ${s.color}`} />
              <p className="text-xl font-bold text-foreground font-mono">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="bg-card border-border p-5 mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Words per Session (trend)</h3>
          {wordTrend.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Complete your first session to see your word trend.</p>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={wordTrend}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'hsl(220 10% 50%)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(220 10% 50%)' }} />
                <Tooltip contentStyle={{ background: 'hsl(220 15% 9%)', border: '1px solid hsl(220 15% 16%)', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="words" stroke="hsl(142 60% 45%)" fill="hsla(142, 60%, 45%, 0.1)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Card className="bg-card border-border p-5 mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">WPM by Session</h3>
          {activityDataPadded.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No session data yet. Start writing to track your WPM.</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={activityDataPadded}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'hsl(220 10% 50%)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(220 10% 50%)' }} />
                <Tooltip contentStyle={{ background: 'hsl(220 15% 9%)', border: '1px solid hsl(220 15% 16%)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="wpm" fill="hsl(270 60% 55%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </motion.div>

      {resolvedAchievements.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="bg-card border-border p-5">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Achievements ({resolvedAchievements.length})</h3>
            <div className="flex flex-wrap gap-2">
              {resolvedAchievements.map(a => (
                <span key={a.id} title={a.tier} className="flex items-center gap-1 text-xs bg-sanctum-gold/10 text-sanctum-gold border border-sanctum-gold/20 px-2.5 py-1 rounded-full">
                  {a.icon} {a.name}
                </span>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}