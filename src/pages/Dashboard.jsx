import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { useTheme } from '@/lib/ThemeContext';

import { getLevelFromXP } from '@/lib/gameConfig';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { notificationStore } from '@/lib/notificationStore';
import { motion } from 'framer-motion';
import { Flame, Zap, Coins, Clock, FileText, Target, Save, Loader2, Trash2, Sun, Moon, Lock, LogOut, Pencil, Bell, BellOff, Sparkles } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DailyChallenges from '@/components/dashboard/DailyChallenges';
import FollowStats from '@/components/dashboard/FollowStats';
import AvatarUpload from '@/components/account/AvatarUpload';
import DeleteAccountDialog from '@/components/account/DeleteAccountDialog';
import ChangeEmailModal from '@/components/account/ChangeEmailModal';
import { getEmailPrefs, saveEmailPrefs, markEmailPromptSeen } from '@/lib/emailNotifications';
import { userStorage } from '@/lib/userStorage';
import EmailOptInModal from '@/components/notifications/EmailOptInModal';

function ToggleSwitch({ checked, onChange, activeColor = 'bg-primary' }) {
  return (
    <button
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full border-2 border-transparent shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${checked ? activeColor : 'bg-input'}`}
    >
      <span className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
    </button>
  );
}

export default function Dashboard() {
  const { profile, updateProfile } = useSanctum();
  const { isDark, toggleTheme } = useTheme();
  const levelInfo = profile ? getLevelFromXP(profile.xp || 0) : { level: 1, currentXP: 0, xpNeeded: 100 };
  const xpPercent = levelInfo.xpNeeded > 0 ? (levelInfo.currentXP / levelInfo.xpNeeded) * 100 : 0;

  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showEmailChange, setShowEmailChange] = useState(false);
  const [showAccountEmailChange, setShowAccountEmailChange] = useState(false);
  const [notifEmail, setNotifEmail] = useState('');
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showNotifOffConfirm, setShowNotifOffConfirm] = useState(false);
  const [notifsEnabled, setNotifsEnabled] = useState(() => getEmailPrefs()?.enabled ?? false);

  useEffect(() => {
    const prefs = getEmailPrefs();
    if (prefs?.notif_email) setNotifEmail(prefs.notif_email);
  }, []);

  const [form, setForm] = useState({
    display_name: '',
    bio: '',
    avatar_url: '',
    privacy: 'public',
  });

  useEffect(() => {
    db.auth.me().then(u => {
      setUser(u);
      const prefs = getEmailPrefs();
      if (!prefs?.notif_email && u?.email) {
        setNotifEmail(u.email);
      }
      if (u?.email) {
        const today = new Date().toDateString();
        const lastLoginNotif = userStorage.getItem('sanctum_login_notif_date');
        if (lastLoginNotif !== today) {
          userStorage.setItem('sanctum_login_notif_date', today);
          const time = new Date().toLocaleString();
          db.integrations.Core.SendEmail({
            to: u.email,
            subject: 'New Sign-in to The Sanctum',
            body: `Hello,\n\nA new sign-in to your Sanctum account was detected.\n\nTime: ${time}\n\nIf this was you, no action is needed. If you did not sign in, please secure your account immediately.\n\n— The Sanctum`,
          }).catch(() => {});
        }
      }
    });
  }, []);

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
        privacy: profile.privacy || 'public',
      });
    }
  }, [profile]);

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const handleSave = async () => {
    setSaving(true);
    await updateProfile(form);
    notificationStore.push('Profile saved successfully.', 'check');
    if (user?.email) {
      db.integrations.Core.SendEmail({
        to: user.email,
        subject: 'Your Sanctum Profile Was Updated',
        body: `Hello,\n\nYour Sanctum profile was just updated.\n\nTime: ${new Date().toLocaleString()}\n\nIf this was you, no action is needed. If you did not make this change, please review your account.\n\n— The Sanctum`,
      }).catch(() => {});
    }
    setSaving(false);
  };

  const handleNotifEmailSaved = (email) => {
    const oldEmail = notifEmail || user?.email || '';
    const prefs = getEmailPrefs() || {};
    saveEmailPrefs({ ...prefs, notif_email: email });
    setNotifEmail(email);
    notificationStore.push('Notification email updated.', 'check');
    if (oldEmail) {
      db.integrations.Core.SendEmail({
        to: oldEmail,
        subject: 'Your Sanctum Notification Email Was Changed',
        body: `Hello,\n\nThe notification email on your Sanctum account was changed to: ${email}\n\nTime: ${new Date().toLocaleString()}\n\nIf this was you, no action is needed. If you did not make this change, please review your account.\n\n— The Sanctum`,
      }).catch(() => {});
    }
    setShowEmailChange(false);
  };

  const handleAccountEmailSaved = (email) => {
    const oldEmail = user?.email || '';
    db.auth.updateMe({ email }).catch(() => {});
    setUser(u => ({ ...u, email }));
    notificationStore.push('Account email updated.', 'check');
    if (oldEmail) {
      db.integrations.Core.SendEmail({
        to: oldEmail,
        subject: 'Your Sanctum Account Email Was Changed',
        body: `Hello,\n\nThe account email on your Sanctum account was changed to: ${email}\n\nTime: ${new Date().toLocaleString()}\n\nIf this was you, no action is needed. If you did not make this change, please secure your account immediately.\n\n— The Sanctum`,
      }).catch(() => {});
    }
    setShowAccountEmailChange(false);
  };

  const stats = [
    { label: 'Total Words', value: profile?.total_words || 0, icon: FileText, color: 'text-sanctum-green', bg: 'bg-sanctum-green/10' },
    { label: 'Sessions', value: profile?.total_sessions || 0, icon: Target, color: 'text-sanctum-blue', bg: 'bg-sanctum-blue/10' },
    { label: 'Time (min)', value: profile?.total_time_minutes || 0, icon: Clock, color: 'text-sanctum-purple', bg: 'bg-sanctum-purple/10' },
    { label: 'Streak', value: profile?.streak || 0, icon: Flame, color: 'text-sanctum-red', bg: 'bg-sanctum-red/10' },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">👤 Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">Track your progress, manage your identity, and keep the momentum going.</p>
      </div>

      {/* Level & XP Card */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-card border-border p-6 mb-6 glow-purple relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sanctum-purple/5 rounded-full blur-2xl" />
          <div className="relative flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sanctum-purple/30 to-sanctum-purple/5 border border-sanctum-purple/20 flex items-center justify-center">
                <span className="text-3xl font-bold text-sanctum-purple font-mono">{levelInfo.level}</span>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Level</p>
                <p className="text-2xl font-bold text-foreground">{levelInfo.level}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{Math.max(0, Math.floor(levelInfo.xpNeeded - levelInfo.currentXP))} XP to next level</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Total XP</p>
              <p className="text-3xl font-bold text-sanctum-purple font-mono">{(profile?.xp || 0).toLocaleString()}</p>
            </div>
          </div>
          <div className="relative space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{levelInfo.currentXP} XP</span>
              <span>{levelInfo.xpNeeded} XP</span>
            </div>
            <Progress value={xpPercent} className="h-3 bg-muted [&>div]:bg-gradient-to-r [&>div]:from-sanctum-purple [&>div]:to-sanctum-blue" />
          </div>
        </Card>
      </motion.div>

      {/* Currency & Streak */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="bg-card border-border p-5 mb-6 glow-gold relative overflow-hidden">
          <div className="absolute top-0 left-0 w-32 h-32 bg-sanctum-gold/5 rounded-full blur-2xl" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-sanctum-gold/15 flex items-center justify-center">
                <Coins className="w-6 h-6 text-sanctum-gold" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Currency</p>
                <p className="text-2xl font-bold text-sanctum-gold font-mono">{profile?.currency || 0} ¤</p>
              </div>
            </div>
            <div className="w-px h-12 bg-border" />
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-sanctum-red/15 flex items-center justify-center">
                <Flame className="w-6 h-6 text-sanctum-red" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Streak</p>
                <p className="text-2xl font-bold text-sanctum-red font-mono">{profile?.streak || 0} 🔥</p>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
            <Card className="bg-card border-border p-4 text-center hover:border-sanctum-purple/30 transition-colors">
              <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center mx-auto mb-2`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <p className="text-2xl font-bold text-foreground font-mono">{stat.value.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Follow Stats — only visible to the user */}
      {user?.email && <FollowStats userEmail={user.email} />}

      {/* Daily Challenges */}
      <DailyChallenges />

      {/* Active Boosts */}
      {profile?.active_boosts?.length > 0 && (
        <div className="mt-6 mb-8">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Active Boosts</h3>
          <div className="flex flex-wrap gap-2">
            {profile.active_boosts.map((boost, i) => (
              <span key={i} className="bg-sanctum-purple/10 text-sanctum-purple text-xs px-3 py-1.5 rounded-full border border-sanctum-purple/20">
                {boost.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Profile Completeness Prompt */}
      {profile && (() => {
        const missing = [];
        if (!form.display_name) missing.push('display name');
        if (!form.bio) missing.push('bio');
        if (!form.avatar_url) missing.push('avatar');
        if (missing.length === 0) return null;
        return (
          <div className="mb-6 p-4 bg-sanctum-blue/10 border border-sanctum-blue/30 rounded-xl flex items-start gap-3">
            <span className="text-lg flex-shrink-0">✍️</span>
            <div>
              <p className="text-sm font-semibold text-foreground">Complete your profile</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Add your {missing.join(', ')} below to personalize your Sanctum identity.
              </p>
            </div>
          </div>
        );
      })()}

      {/* Divider */}
      <div className="border-t border-border my-8" />
      <div className="mb-6">
        <h2 className="text-xl font-bold text-foreground">Account & Profile</h2>
        <p className="text-sm text-muted-foreground mt-1">Personalize your Sanctum identity</p>
      </div>

      {/* Identity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-card border-border p-6 mb-6">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-5">Identity</h2>
          <div className="flex items-start gap-6 mb-6">
            <AvatarUpload currentUrl={form.avatar_url} onUpload={url => set('avatar_url', url)} />
            <div className="flex-1 space-y-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Display Name</label>
                <Input value={form.display_name} onChange={e => set('display_name', e.target.value)} placeholder={user?.full_name || 'Your name'} className="bg-background" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Account Email</label>
                <div className="flex gap-2 items-center">
                  <Input value={user?.email || ''} disabled className="bg-muted text-muted-foreground text-sm" />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowAccountEmailChange(true)}
                    className="flex-shrink-0 gap-1 text-xs"
                  >
                    <Pencil className="w-3 h-3" /> Change
                  </Button>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                  <Bell className="w-3 h-3" /> Notification Email
                </label>
                <div className="flex gap-2 items-center">
                  <Input value={notifEmail || user?.email || ''} disabled className="bg-muted text-muted-foreground text-sm" />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowEmailChange(true)}
                    className="flex-shrink-0 gap-1 text-xs"
                  >
                    <Pencil className="w-3 h-3" /> Change
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Email address where Sanctum notifications are sent</p>
              </div>
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Bio</label>
            <Textarea value={form.bio} onChange={e => set('bio', e.target.value)} placeholder="Tell the world about yourself as a writer..." className="bg-background resize-none h-24" />
          </div>
        </Card>
      </motion.div>

      {/* Privacy Settings */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
        <Card className="bg-card border-border p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-sanctum-purple" />
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Privacy</h2>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Profile Visibility</p>
              <p className="text-xs text-muted-foreground mt-0.5">Controls who can view your profile</p>
            </div>
            <Select value={form.privacy} onValueChange={v => set('privacy', v)}>
              <SelectTrigger className="w-40 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">🌍 Public</SelectItem>
                <SelectItem value="friends">👥 Friends Only</SelectItem>
                <SelectItem value="private">🔒 Private</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
            {form.privacy === 'public' && 'Everyone can see your profile.'}
            {form.privacy === 'friends' && 'Only mutual friends can see your profile.'}
            {form.privacy === 'private' && 'No one can see your profile.'}
          </p>
        </Card>
      </motion.div>

      {/* Save */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Button onClick={handleSave} disabled={saving} className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-black font-semibold mb-8">
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </motion.div>

      {/* Notifications */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
        <Card className="bg-card border-border p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            {notifsEnabled ? <Bell className="w-4 h-4 text-sanctum-green" /> : <BellOff className="w-4 h-4 text-muted-foreground" />}
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Email Notifications</h2>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{notifsEnabled ? 'Notifications enabled' : 'Notifications disabled'}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {notifsEnabled ? 'You\'ll receive reminders, streak alerts, and achievement emails.' : 'Turn on to receive writing reminders and streak alerts.'}
              </p>
            </div>
            <ToggleSwitch
              checked={notifsEnabled}
              onChange={() => notifsEnabled ? setShowNotifOffConfirm(true) : setShowNotifModal(true)}
              activeColor="bg-sanctum-green"
            />
          </div>
        </Card>
      </motion.div>

      {/* Appearance */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}>
        <Card className="bg-card border-border p-6 mb-6">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Appearance</h2>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {isDark ? <Moon className="w-4 h-4 text-sanctum-purple flex-shrink-0" /> : <Sun className="w-4 h-4 text-sanctum-gold flex-shrink-0" />}
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{isDark ? 'Dark Mode' : 'Light Mode'}</p>
                <p className="text-xs text-muted-foreground">{isDark ? 'The Sanctum in shadow' : 'The Sanctum in daylight'}</p>
              </div>
            </div>
            <ToggleSwitch
              checked={isDark}
              onChange={toggleTheme}
              activeColor="bg-sanctum-purple"
            />
          </div>
        </Card>
      </motion.div>

      {/* Logout */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }}>
        <Card className="bg-card border-border p-6 mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Session</h2>
          <p className="text-xs text-muted-foreground mb-4">Sign out of your Sanctum account.</p>
          <Button variant="outline" size="sm" onClick={() => db.auth.logout()} className="gap-2 border-muted-foreground/30 text-muted-foreground hover:text-foreground">
            <LogOut className="w-4 h-4" />
            Log Out
          </Button>
        </Card>
      </motion.div>

      {/* Danger Zone */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="bg-card border-destructive/30 p-6">
          <h2 className="text-sm font-semibold text-destructive uppercase tracking-wider mb-2">Danger Zone</h2>
          <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
            Permanently delete your account and all associated data — projects, sessions, ideas, world elements, achievements, and profile info. This cannot be undone.
          </p>
          <Button variant="destructive" size="sm" onClick={() => setShowDelete(true)} className="gap-2">
            <Trash2 className="w-4 h-4" />
            Delete My Account
          </Button>
        </Card>
      </motion.div>

      {/* Notifications opt-in modal */}
      {showNotifModal && (
        <EmailOptInModal
          userEmail={notifEmail || user?.email || ''}
          onSave={(prefs) => {
            saveEmailPrefs(prefs);
            markEmailPromptSeen();
            setNotifsEnabled(prefs.enabled);
            setShowNotifModal(false);
          }}
        />
      )}

      {/* Turn off notifications confirm */}
      {showNotifOffConfirm && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center flex-shrink-0">
                <BellOff className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Turn off notifications?</p>
                <p className="text-xs text-muted-foreground mt-0.5">You'll stop receiving streak alerts, challenge reminders, and achievement emails.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowNotifOffConfirm(false)}
                className="flex-1 px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const prefs = getEmailPrefs() || {};
                  saveEmailPrefs({ ...prefs, enabled: false, daily_challenges: false, streak_at_risk: false, achievements: false });
                  setNotifsEnabled(false);
                  setShowNotifOffConfirm(false);
                }}
                className="flex-1 px-4 py-2 rounded-lg bg-destructive text-white text-sm font-medium hover:bg-destructive/90 transition-colors"
              >
                Turn Off
              </button>
            </div>
          </div>
        </div>
      )}

      {showDelete && <DeleteAccountDialog onCancel={() => setShowDelete(false)} />}
      {showEmailChange && (
        <ChangeEmailModal
          currentEmail={notifEmail || user?.email || ''}
          title="Change Notification Email"
          onSave={handleNotifEmailSaved}
          onClose={() => setShowEmailChange(false)}
        />
      )}
      {showAccountEmailChange && (
        <ChangeEmailModal
          currentEmail={user?.email || ''}
          title="Change Account Email"
          onSave={handleAccountEmailSaved}
          onClose={() => setShowAccountEmailChange(false)}
        />
      )}
    </div>
  );
}