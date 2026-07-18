import db from '@/api/base44Client';
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

import { getLevelFromXP, calculateSessionRewards, ACHIEVEMENTS, DAILY_CHALLENGES } from './gameConfig';
import { sendAchievementUnlocked } from './emailNotifications';
import { pushAchievementUnlocked, pushStreakRiskAlert, pushDailyChallengeReminder } from './pushNotifications';
import { userStorage } from './userStorage';
import { getStreakNotification, getStreakBreakNotification } from './streakNotifications';

import { format, subDays } from 'date-fns';

// Mirror of getDailyChallengeSet from Challenges.jsx — pick 3 per day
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

const SanctumContext = createContext(null);

export function useSanctum() {
  return useContext(SanctumContext);
}

export function SanctumProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const profileRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [pendingBoosts, setPendingBoosts] = useState(() => {
    try { return JSON.parse(userStorage.getItem('sanctum_pending_boosts') || '[]'); } catch { return []; }
  });
  const [session, setSession] = useState(null); // active writing session state
  const [lockdownActive, setLockdownActive] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [focusMode, setFocusMode] = useState(false);

  // Persistent session editor state (survives navigation)
  const [sessionConfig, setSessionConfig] = useState(null);
  const [extraTime, setExtraTime] = useState(0);
  const [editorKey, setEditorKey] = useState(0);
  const [showComplete, setShowComplete] = useState(false);
  const [showFailure, setShowFailure] = useState(false);
  const [sessionResults, setSessionResults] = useState(null);
  const [pendingSessionData, setPendingSessionData] = useState(null);
  const [liveSessionStats, setLiveSessionStats] = useState(null); // updated during active session
  const [midSessionExtraSeconds, setMidSessionExtraSeconds] = useState(0); // signals mid-session time boost
  const [streakNotification, setStreakNotification] = useState(null); // { emoji, title, body, type }

  // Load or create profile + send streak-at-risk email if needed
  useEffect(() => {
    loadProfile().then(async (prof) => {
      if (!prof) return;
      const today = format(new Date(), 'yyyy-MM-dd');
      // Only send once per day
      const lastStreakAlert = userStorage.getItem('sanctum_streak_alert_date');
      if (prof.streak > 0 && prof.last_session_date !== today && lastStreakAlert !== today) {
        const now = new Date();
        const hoursLeft = 24 - now.getHours();
        // Send if it's afternoon/evening (after 5pm) and streak is at risk
        if (hoursLeft <= 7) {
          try {
            const { sendStreakRiskAlert } = await import('./emailNotifications');
            const u = await db.auth.me();
            if (u?.email) {
              pushStreakRiskAlert(prof.streak);
              sendStreakRiskAlert(u.email, prof.streak);
              userStorage.setItem('sanctum_streak_alert_date', today);
            }
          } catch {}
        }
      }

      // Daily challenge reminder — once per day on first app load
      const lastChallengeAlert = userStorage.getItem('sanctum_challenge_alert_date');
      if (lastChallengeAlert !== today) {
        try {
          const { sendDailyChallengeReminder } = await import('./emailNotifications');
          const { getDailyChallengeSet } = await import('./SanctumContext').catch(() => null) || {};
          // Use inline helper since getDailyChallengeSet is local
          const seed = parseInt(today.replace(/-/g, ''), 10);
          const indices = [];
          let s = seed;
          const pool = [...DAILY_CHALLENGES];
          while (indices.length < Math.min(3, pool.length)) {
            s = (s * 1664525 + 1013904223) & 0x7fffffff;
            const idx = s % pool.length;
            if (!indices.includes(idx)) indices.push(idx);
          }
          const challenges = indices.map(i => pool[i]);
          const u = await db.auth.me();
          if (u?.email) {
            pushDailyChallengeReminder(challenges.map(c => c.name));
            sendDailyChallengeReminder(u.email, challenges.map(c => c.name));
            userStorage.setItem('sanctum_challenge_alert_date', today);
          }
        } catch {}
      }
    }).catch(() => {});
  }, []);

  const loadProfile = async () => {
    const user = await db.auth.me();
    const profiles = await db.entities.UserProfile.filter({ created_by: user.email }, '-created_date', 1);
    let prof;
    if (profiles.length > 0) {
      prof = profiles[0];
      setProfile(prof);

      // Detect streak break on app open (missed day since last session)
      if (prof.streak > 1 && prof.last_session_date) {
        const today = format(new Date(), 'yyyy-MM-dd');
        const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
        const missedDay = prof.last_session_date !== today && prof.last_session_date !== yesterday;
        // Only show break notification once per day
        const lastBreakAlert = userStorage.getItem('sanctum_streak_break_notif_date');
        if (missedDay && lastBreakAlert !== today) {
          const breakNotif = getStreakBreakNotification(1, prof.streak);
          if (breakNotif) {
            setStreakNotification({ ...breakNotif, type: 'break' });
            userStorage.setItem('sanctum_streak_break_notif_date', today);
          }
        }
      }

      // Strict mode: check for missed scheduled sessions
      if (prof.next_scheduled_session) {
        const scheduled = new Date(prof.next_scheduled_session);
        const scheduledDate = format(scheduled, 'yyyy-MM-dd');
        const today = format(new Date(), 'yyyy-MM-dd');
        // Only penalize if the scheduled day has fully passed
        if (today > scheduledDate) {
          const lastDate = prof.last_session_date;
          if (lastDate && lastDate >= scheduledDate) {
            // Fulfilled — wrote on or after the scheduled day
            await db.entities.UserProfile.update(prof.id, { next_scheduled_session: '' });
            prof = { ...prof, next_scheduled_session: '' };
          } else {
            // Missed — reset streak, increment misses, auto-tighten window
            const oldStreak = prof.streak || 0;
            const missedCount = (prof.missed_scheduled_sessions || 0) + 1;
            const newWindow = Math.max(1, 3 - Math.floor(missedCount / 2));
            await db.entities.UserProfile.update(prof.id, {
              streak: 0,
              missed_scheduled_sessions: missedCount,
              strict_window_hours: newWindow,
              next_scheduled_session: '',
            });
            prof = { ...prof, streak: 0, missed_scheduled_sessions: missedCount, strict_window_hours: newWindow, next_scheduled_session: '' };
            const breakNotif = getStreakBreakNotification(1, oldStreak);
            if (breakNotif) {
              setStreakNotification({ ...breakNotif, type: 'break' });
            }
          }
          setProfile(prof);
          profileRef.current = prof;
        }
      }
    } else {
      prof = await db.entities.UserProfile.create({
        level: 1, xp: 0, currency: 0, streak: 0,
        total_words: 0, total_sessions: 0, total_time_minutes: 0,
        achievements: [], inventory: [], active_boosts: [],
        tutorial_completed: false,
      });
      setProfile(prof);
    }
    setLoading(false);
    return prof;
  };

  // Keep ref in sync whenever profile state changes
  useEffect(() => { profileRef.current = profile; }, [profile]);

  // Background achievement poll — runs every 60s regardless of session state
  // Checks entity-based achievements (ideas, world entries) + profile-based ones
  useEffect(() => {
    if (!profile) return;

    const poll = async () => {
      const currentProfile = profileRef.current;
      if (!currentProfile) return;

      // Fetch external entity counts needed for achievements
      let ideasCount = 0;
      try {
        const user = await db.auth.me();
        const ideas = await db.entities.Idea.filter({ created_by: user.email });
        ideasCount = ideas.length;
      } catch {}

      const { earned, newAchievements } = checkAchievements(currentProfile, null, { ideasCount });
      if (newAchievements.length === 0) return;

      // Grant rewards and save
      let achXP = 0, achCurrency = 0;
      for (const id of newAchievements) {
        const ach = ACHIEVEMENTS.find(a => a.id === id);
        if (ach) {
          achXP += ach.xpReward || 0;
          achCurrency += ach.currencyReward || 0;
          pushAchievementUnlocked(ach.name, ach.description);
          db.auth.me().then(u => {
            if (u?.email) sendAchievementUnlocked(u.email, ach.name, ach.description);
          }).catch(() => {});
        }
      }
      const newXP = (currentProfile.xp || 0) + achXP;
      const levelInfo = getLevelFromXP(newXP);
      await db.entities.UserProfile.update(currentProfile.id, {
        achievements: earned,
        xp: newXP,
        level: levelInfo.level,
        currency: (currentProfile.currency || 0) + achCurrency,
      });
      // Refresh local profile
      const updated = { ...currentProfile, achievements: earned, xp: newXP, level: levelInfo.level, currency: (currentProfile.currency || 0) + achCurrency };
      setProfile(updated);
      profileRef.current = updated;
    };

    poll(); // run immediately on profile load
    const interval = setInterval(poll, 60000);
    return () => clearInterval(interval);
  }, [profile?.id]); // only re-register when profile id changes (i.e. on load)

  const updateProfile = useCallback(async (data) => {
    if (!profile) return;
    const updated = await db.entities.UserProfile.update(profile.id, data);
    setProfile(updated);
    profileRef.current = updated;
    return updated;
  }, [profile]);

  // Recalculate total_words from actual drafts:
  // = sum of latest draft word count per project + sum of all standalone (project-less) draft word counts
  const recalculateTotalWords = useCallback(async () => {
    const currentProfile = profileRef.current;
    if (!currentProfile) return;
    const user = await db.auth.me();
    const allDrafts = await db.entities.Draft.filter({ created_by: user.email }, '-created_date', 500);

    // Group by project_id
    const byProject = {};
    const standalone = [];
    for (const d of allDrafts) {
      if (d.project_id) {
        if (!byProject[d.project_id]) byProject[d.project_id] = [];
        byProject[d.project_id].push(d);
      } else {
        standalone.push(d);
      }
    }

    // Latest draft per project (already sorted by created_date desc from filter)
    let total = 0;
    for (const pid of Object.keys(byProject)) {
      const sorted = byProject[pid].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      total += sorted[0]?.word_count || 0;
    }
    // Sum all standalone drafts (each is a discrete piece)
    for (const d of standalone) {
      total += d.word_count || 0;
    }

    await db.entities.UserProfile.update(currentProfile.id, { total_words: total });
    const updated = { ...currentProfile, total_words: total };
    setProfile(updated);
    profileRef.current = updated;
    return total;
  }, []);

  // Lockdown tracking is now handled by useFocusLock in WritingEditor
  // SanctumContext just exposes setters so the editor can drive state

  // Check and update streak — use date-fns subDays for timezone-safe "yesterday"
  const checkStreak = useCallback(() => {
    if (!profile) return profile?.streak || 0;
    const today = format(new Date(), 'yyyy-MM-dd');
    const lastDate = profile.last_session_date;
    if (!lastDate) return 1;

    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    if (lastDate === today) return profile.streak;
    if (lastDate === yesterday) return profile.streak + 1;
    return 1; // streak broken
  }, [profile]);

  // Check achievements — accepts optional external data (ideasCount, worldEntriesCount)
  const checkAchievements = useCallback((updatedProfile, sessionData, externalData = {}) => {
    const earned = [...(updatedProfile.achievements || [])];
    const newAchievements = [];

    const sd = sessionData || {};
    const focused = sd.focused ?? (updatedProfile.last_session_focused ?? false);
    const sessionWords = sd.wordsWritten || updatedProfile.last_session_words || 0;
    const sessionMinutes = sd.durationMinutes || updatedProfile.last_session_minutes || 0;
    const sessionWpm = sd.wpm || 0;
    const headingCount = sd.headingCount || 0;
    const focusBreaks = sd.focusBreaks || [];
    const consecutivePerfect = sd.consecutivePerfectSessions || updatedProfile.consecutive_perfect_sessions || 0;
    const ideasCount = externalData.ideasCount ?? 0;

    const lowerTiersComplete = ['Beginner', 'Intermediate', 'Advanced'].every(tier => {
      const tierAchs = ACHIEVEMENTS.filter(a => a.tier === tier);
      return tierAchs.every(a => earned.includes(a.id));
    });

    const checks = [
      // Beginner
      { id: 'first_words', condition: sessionWords >= 100 || (updatedProfile.last_session_words || 0) >= 100 },
      { id: 'first_session', condition: updatedProfile.total_sessions >= 1 },
      { id: 'streak_3', condition: updatedProfile.streak >= 3 },
      { id: 'explorer', condition: ideasCount >= 1 },
      { id: 'focused_mind', condition: sessionMinutes >= 10 && focusBreaks.length === 0 },
      // Intermediate
      { id: 'streak_7', condition: updatedProfile.streak >= 7 },
      { id: 'session_1k', condition: sessionWords >= 1000 || (updatedProfile.last_session_words || 0) >= 1000 },
      { id: 'deep_focus', condition: sessionMinutes >= 30 && focusBreaks.length === 0 },
      { id: 'chapter_builder', condition: headingCount >= 3 || (updatedProfile.total_headings || 0) >= 3 },
      { id: 'comeback', condition: sd.usedAIAssist === true },
      // Advanced
      { id: 'words_10000', condition: updatedProfile.total_words >= 10000 },
      { id: 'no_distraction', condition: focused && focusBreaks.length === 0 && sessionMinutes > 0 },
      { id: 'speed_writer', condition: sessionWpm >= 40 && sessionMinutes >= 10 },
      { id: 'marathon', condition: sessionMinutes >= 120 || (updatedProfile.last_session_minutes || 0) >= 120 },
      { id: 'structured_mind', condition: headingCount >= 10 || (updatedProfile.total_headings || 0) >= 10 },
      // Expert
      { id: 'words_50000', condition: updatedProfile.total_words >= 50000 },
      { id: 'streak_30', condition: updatedProfile.streak >= 30 },
      { id: 'no_limits', condition: consecutivePerfect >= 5 },
      { id: 'master_planner', condition: (updatedProfile.total_headings || 0) >= 20 },
      // Legend
      { id: 'words_100000', condition: updatedProfile.total_words >= 100000 },
      { id: 'streak_60', condition: updatedProfile.streak >= 60 },
      { id: 'perfect_session', condition: focused && focusBreaks.length === 0 && sessionWpm >= 30 && sessionMinutes >= 30 },
      { id: 'completionist', condition: lowerTiersComplete },
    ];

    for (const check of checks) {
      if (check.condition && !earned.includes(check.id)) {
        earned.push(check.id);
        newAchievements.push(check.id);
      }
    }

    return { earned, newAchievements };
  }, []);

  // Complete session and calculate rewards
  const completeSession = useCallback(async (sessionData) => {
    if (!profile) return null;

    // ── Server-side sanity checks ──────────────────────────────────────────────
    // Cap wordsWritten to a physiologically impossible ceiling (150 WPM × duration)
    // This prevents console-injected inflated values from being saved.
    const MAX_HUMAN_WPM = 150;
    const maxPossibleWords = MAX_HUMAN_WPM * Math.max(1, sessionData.durationMinutes);
    const sanitizedWords = Math.min(
      Math.max(0, Math.floor(sessionData.wordsWritten || 0)),
      maxPossibleWords
    );
    // Enforce 100-word minimum for rewards — sessions below this earn nothing
    const rewardEligibleWords = sanitizedWords >= 100 ? sanitizedWords : 0;

    // Cap WPM to human maximum
    const sanitizedWpm = Math.min(sessionData.wpm || 0, MAX_HUMAN_WPM);

    // Rebuild sanitized session data
    const safeSessionData = {
      ...sessionData,
      wordsWritten: sanitizedWords,
      wpm: sanitizedWpm,
    };
    // ──────────────────────────────────────────────────────────────────────────

    const focused = tabSwitchCount === 0;
    const oldStreak = profile.streak || 0;
    const newStreak = checkStreak();
    // Use ref to get the freshest active_boosts (avoids stale closure)
    const activeBoosts = (profileRef.current?.active_boosts) || profile.active_boosts || [];

    // Fire streak notification (break or milestone)
    const streakNotif = getStreakNotification(newStreak, oldStreak);
    if (streakNotif) setStreakNotification(streakNotif);

    const rewards = calculateSessionRewards(
      rewardEligibleWords,
      safeSessionData.durationMinutes,
      focused,
      newStreak,
      activeBoosts,
      sanitizedWpm
    );

    // Check no_distraction achievement
    const newTotalXP = profile.xp + rewards.xp;
    const levelInfo = getLevelFromXP(newTotalXP);

    const updatedData = {
      xp: newTotalXP,
      level: levelInfo.level,
      currency: profile.currency + rewards.currency,
      streak: newStreak,
      last_session_date: format(new Date(), 'yyyy-MM-dd'),
      total_words: profile.total_words + sanitizedWords,
      total_sessions: profile.total_sessions + 1,
      total_time_minutes: profile.total_time_minutes + safeSessionData.durationMinutes,
      active_boosts: [], // Clear boosts after session
    };

    // Count headings in session text
    const headingCount = (safeSessionData.text || '').split('\n').filter(l => /^#+\s/.test(l) || /<h[1-6]/i.test(l)).length;
    const enrichedSessionData = { ...safeSessionData, focused, headingCount };

    // Fetch idea count for explorer achievement
    let ideasCount = 0;
    try {
      const u = await db.auth.me();
      const ideas = await db.entities.Idea.filter({ created_by: u.email });
      ideasCount = ideas.length;
    } catch {}

    const { earned, newAchievements } = checkAchievements({ ...profile, ...updatedData }, enrichedSessionData, { ideasCount });
    updatedData.achievements = earned;

    // Add achievement rewards + send email notifications
    let achXP = 0, achCurrency = 0;
    for (const id of newAchievements) {
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (ach) {
        achXP += ach.xpReward || 0;
        achCurrency += ach.currencyReward || 0;
        // Fire-and-forget achievement email + push
        pushAchievementUnlocked(ach.name, ach.description);
        db.auth.me().then(u => {
          if (u?.email) sendAchievementUnlocked(u.email, ach.name, ach.description);
        }).catch(() => {});
      }
    }
    if (achXP > 0 || achCurrency > 0) {
      const newTotalXPWithAch = updatedData.xp + achXP;
      const lvlWithAch = getLevelFromXP(newTotalXPWithAch);
      updatedData.xp = newTotalXPWithAch;
      updatedData.level = lvlWithAch.level;
      updatedData.currency = updatedData.currency + achCurrency;
    }

    // Track total headings for master_planner
    updatedData.total_headings = (profile.total_headings || 0) + headingCount;

    // Track consecutive perfect sessions for no_limits
    const isPerfect = focused && (sessionData.focusBreaks || []).length === 0;
    updatedData.consecutive_perfect_sessions = isPerfect
      ? (profile.consecutive_perfect_sessions || 0) + 1
      : 0;

    // Check daily challenges auto-complete (from session data)
    const today = format(new Date(), 'yyyy-MM-dd');
    const completedChallenges = [...(profile.completed_challenges || [])];
    const completedTodayIds = completedChallenges.filter(c => c.date === today).map(c => c.id);
    let challengeBonus = 0;
    const newlyCompleted = [];

    // Check if double_daily boost is active — doubles challenge currency rewards
    const hasDoubleDaily = (profileRef.current?.active_boosts || profile.active_boosts || []).some(b => b.item_id === 'double_daily');
    const newTotalWords = updatedData.total_words; // use already-updated total

    const todaysChallenges = getDailyChallengeSet(today);
    for (const challenge of todaysChallenges) {
      if (completedTodayIds.includes(challenge.id)) continue;
      let met = false;
      if (challenge.type === 'words' && sanitizedWords >= challenge.goal) met = true;
      if (challenge.type === 'time' && safeSessionData.durationMinutes >= challenge.goal) met = true;
      if (challenge.type === 'focus' && focused) met = true;
      if (challenge.type === 'wpm' && sanitizedWpm >= challenge.goal) met = true;
      if (challenge.type === 'total_words' && newTotalWords >= challenge.goal) met = true;
      if (met) {
        completedChallenges.push({ id: challenge.id, date: today });
        const reward = hasDoubleDaily ? challenge.reward * 2 : challenge.reward;
        const xpBonus = Math.floor(challenge.reward * 0.5); // XP bonus for challenge
        challengeBonus += reward;
        updatedData.xp = (updatedData.xp || 0) + xpBonus;
        const lvl = getLevelFromXP(updatedData.xp);
        updatedData.level = lvl.level;
        newlyCompleted.push({ ...challenge, actualReward: reward });
      }
    }
    // Always save completed_challenges if any were newly completed
    if (newlyCompleted.length > 0) {
      updatedData.currency = (updatedData.currency || 0) + challengeBonus;
      updatedData.completed_challenges = completedChallenges;
    }

    // Store last session stats for challenge progress display
    updatedData.last_session_words = sanitizedWords;
    updatedData.last_session_minutes = safeSessionData.durationMinutes;
    updatedData.last_session_focused = focused;
    updatedData.last_session_wpm = sanitizedWpm;

    // Single final save with all combined updates
    await updateProfile(updatedData);

    // Save session record
    await db.entities.WritingSession.create({
      project_id: safeSessionData.projectId || '',
      words_written: sanitizedWords,
      duration_minutes: safeSessionData.durationMinutes,
      wpm: sanitizedWpm,
      xp_earned: rewards.xp,
      currency_earned: rewards.currency,
      goal_met: safeSessionData.goalMet,
      focused,
      word_goal: safeSessionData.wordGoal,
      session_duration_goal: safeSessionData.sessionDurationGoal,
    });

    // Update project word count
    if (safeSessionData.projectId) {
      try {
        const user = await db.auth.me();
        const projects = await db.entities.Project.filter({ id: safeSessionData.projectId, created_by: user.email });
        if (projects.length > 0) {
          const proj = projects[0];
          await db.entities.Project.update(proj.id, {
            current_words: Math.max(proj.current_words || 0, sessionData.wordsWritten),
          });
        }
      } catch {}
    }

    // Auto-log words to global event leaderboard if this session was in event mode
    if (safeSessionData.globalEventId && sanitizedWords > 0) {
      try {
        const user = await db.auth.me();
        const contribs = await db.entities.GlobalEventContribution.filter({ event_id: safeSessionData.globalEventId, created_by: user.email });
        const existing = contribs[0];
        if (existing) {
          await db.entities.GlobalEventContribution.update(existing.id, {
            words_added: (existing.words_added || 0) + sanitizedWords,
            sessions_count: (existing.sessions_count || 0) + 1,
          });
        } else {
          await db.entities.GlobalEventContribution.create({
            event_id: safeSessionData.globalEventId,
            contributor_name: user.full_name || user.email?.split('@')[0],
            contributor_avatar: '',
            words_added: sanitizedWords,
            sessions_count: 1,
          });
        }
        // Update event total
        const events = await db.entities.GlobalEvent.filter({ id: safeSessionData.globalEventId });
        if (events[0]) {
          await db.entities.GlobalEvent.update(events[0].id, {
            total_contributed: (events[0].total_contributed || 0) + sanitizedWords,
          });
        }
      } catch {}
    }

    setTabSwitchCount(0);
    setSession(null);
    setMidSessionExtraSeconds(0);

    // Recalculate total_words from actual draft content (async, non-blocking)
    recalculateTotalWords().catch(() => {});

    return { rewards, focused, newAchievements, levelInfo, newlyCompleted, challengeBonus, streak: newStreak };
  }, [profile, tabSwitchCount, checkStreak, checkAchievements, updateProfile, recalculateTotalWords]);

  // Purchase item
  const purchaseItem = useCallback(async (item) => {
    if (!profile || profile.currency < item.price) return false;
    const inventory = [...(profile.inventory || [])];
    const existing = inventory.find(i => i.item_id === item.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      inventory.push({ item_id: item.id, name: item.name, quantity: 1 });
    }
    await updateProfile({ currency: profile.currency - item.price, inventory });
    return true;
  }, [profile, updateProfile]);

  // Use boost item — deduct from inventory and queue in localStorage for next session
  const useItem = useCallback(async (itemId) => {
    if (!profile) return false;
    const inventory = [...(profile.inventory || [])];
    const item = inventory.find(i => i.item_id === itemId);
    if (!item || item.quantity <= 0) return false;

    item.quantity -= 1;
    const filteredInventory = inventory.filter(i => i.quantity > 0);
    await updateProfile({ inventory: filteredInventory });

    // Schedule for next session via localStorage
    const existing = JSON.parse(userStorage.getItem('sanctum_pending_boosts') || '[]');
    const updated = [...existing, { item_id: itemId, name: item.name, queued_at: new Date().toISOString() }];
    userStorage.setItem('sanctum_pending_boosts', JSON.stringify(updated));
    setPendingBoosts(updated);
    return true;
  }, [profile, updateProfile]);

  // Called at session start — moves pending boosts into active_boosts on the profile
  const activatePendingBoosts = useCallback(async () => {
    const pending = JSON.parse(userStorage.getItem('sanctum_pending_boosts') || '[]');
    if (pending.length === 0) return;
    const currentProfile = profileRef.current;
    if (!currentProfile) return;
    const activeBoosts = [
      ...(currentProfile.active_boosts || []),
      ...pending.map(p => ({ item_id: p.item_id, name: p.name, expires_at: new Date(Date.now() + 3600000).toISOString() })),
    ];
    await updateProfile({ active_boosts: activeBoosts });
    userStorage.removeItem('sanctum_pending_boosts');
    setPendingBoosts([]);
  }, [updateProfile]);

  // Use consumable item (instant or queued effect)
  // Returns { success, message } describing what happened
  const useConsumable = useCallback(async (itemId) => {
    if (!profile) return { success: false, message: 'No profile' };
    const inventory = [...(profile.inventory || [])];
    const item = inventory.find(i => i.item_id === itemId);
    if (!item || item.quantity <= 0) return { success: false, message: 'Item not found' };

    // Permanent items: never consume quantity
    if (itemId === 'ai_assist') {
      return { success: true, message: 'AI Writing Assistant is permanently unlocked for all sessions!' };
    }

    item.quantity -= 1;
    const filteredInventory = inventory.filter(i => i.quantity > 0);
    const updates = { inventory: filteredInventory };

    // Instant XP rewards
    if (itemId === 'xp_coin') {
      const newXP = (profile.xp || 0) + 100;
      const levelInfo = getLevelFromXP(newXP);
      updates.xp = newXP;
      updates.level = levelInfo.level;
      await updateProfile(updates);
      return { success: true, message: '+100 XP instantly added!' };
    }

    if (itemId === 'xp_coin_stack') {
      const newXP = (profile.xp || 0) + 500;
      const levelInfo = getLevelFromXP(newXP);
      updates.xp = newXP;
      updates.level = levelInfo.level;
      await updateProfile(updates);
      return { success: true, message: '+500 XP instantly added!' };
    }

    // Instant currency reward
    if (itemId === 'coin_pouch') {
      updates.currency = (profile.currency || 0) + 500;
      await updateProfile(updates);
      return { success: true, message: '+500 currency instantly added!' };
    }

    // Streak saver — preserve streak for 1 missed day by not resetting it
    if (itemId === 'streak_saver') {
      // Mark that streak is protected so it won't reset on next session
      const existing = JSON.parse(userStorage.getItem('sanctum_pending_boosts') || '[]');
      const updated = [...existing, { item_id: 'streak_saver', name: 'Streak Saver', queued_at: new Date().toISOString() }];
      userStorage.setItem('sanctum_pending_boosts', JSON.stringify(updated));
      setPendingBoosts(updated);
      await updateProfile(updates);
      return { success: true, message: 'Streak Saver activated — your streak is protected for 1 missed day!' };
    }

    // Time boosts — if session active apply immediately, otherwise queue for next session
    if (['time_boost', 'time_boost_10', 'time_boost_30', 'time_boost_60'].includes(itemId)) {
      const minuteMap = { time_boost: 5, time_boost_10: 10, time_boost_30: 30, time_boost_60: 60 };
      const mins = minuteMap[itemId];
      await updateProfile(updates);
      // If a session is currently active, signal the editor to add time immediately
      if (sessionConfig) {
        setMidSessionExtraSeconds(s => s + mins * 60);
        return { success: true, message: `+${mins} minutes added to your current session!` };
      }
      const existing = JSON.parse(userStorage.getItem('sanctum_pending_boosts') || '[]');
      const updated = [...existing, { item_id: itemId, name: item.name, queued_at: new Date().toISOString() }];
      userStorage.setItem('sanctum_pending_boosts', JSON.stringify(updated));
      setPendingBoosts(updated);
      return { success: true, message: `+${mins} minutes will be added to your next session!` };
    }

    if (itemId === 'writers_block_cure') {
      await updateProfile(updates);
      return { success: true, message: "Writer's Block Cure used — AI scene suggestion will appear shortly!" };
    }

    if (itemId === 'dark_ritual') {
      if ((profile.currency || 0) < 50) {
        return { success: false, message: 'Not enough currency (need 50).' };
      }
      updates.currency = (profile.currency || 0) - 50;
      await updateProfile(updates);
      setTabSwitchCount(0);
      return { success: true, message: 'Dark Ritual complete — 50 currency sacrificed, penalties cleared!' };
    }

    if (itemId === 'ink_of_clarity') {
      const activeBoosts = [...(profile.active_boosts || [])];
      activeBoosts.push({ item_id: 'ink_of_clarity', name: 'Ink of Clarity', expires_at: new Date(Date.now() + 3600000).toISOString() });
      updates.active_boosts = activeBoosts;
      await updateProfile(updates);
      return { success: true, message: 'Ink of Clarity queued — removes 1 tab-switch penalty next session!' };
    }

    // Fallback: just consume the item
    await updateProfile(updates);
    return { success: true, message: `${item.name} used!` };
  }, [profile, updateProfile, setTabSwitchCount, setPendingBoosts]);

  // Apply a focus penalty: lose 25% of current coin balance
  const applyFocusPenalty = useCallback(async () => {
    if (!profile) return 0;
    const currentCurrency = profile.currency || 0;
    if (currentCurrency <= 0) return 0;
    const penalty = Math.floor(currentCurrency * 0.25);
    const newCurrency = currentCurrency - penalty;
    await updateProfile({ currency: newCurrency });
    return penalty;
  }, [profile, updateProfile]);

  const sessionActive = !!session?.active;

  const value = {
    profile, loading, updateProfile, loadProfile, recalculateTotalWords,
    session, setSession, sessionActive,
    liveSessionStats, setLiveSessionStats,
    lockdownActive, setLockdownActive, tabSwitchCount, setTabSwitchCount,
    completeSession, purchaseItem, useItem, useConsumable, activatePendingBoosts,
    pendingBoosts,
    checkStreak,
    applyFocusPenalty,
    focusMode, setFocusMode,
    // Persistent editor state
    sessionConfig, setSessionConfig,
    extraTime, setExtraTime,
    editorKey, setEditorKey,
    showComplete, setShowComplete,
    showFailure, setShowFailure,
    sessionResults, setSessionResults,
    pendingSessionData, setPendingSessionData,
    midSessionExtraSeconds, setMidSessionExtraSeconds,
    streakNotification, setStreakNotification,
  };

  return <SanctumContext.Provider value={value}>{children}</SanctumContext.Provider>;
}