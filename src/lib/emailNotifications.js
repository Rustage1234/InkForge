import db from '@/api/base44Client';

import { userStorage } from './userStorage';

const PREFS_KEY = 'sanctum_email_prefs';

export function getEmailPrefs() {
  try {
    const raw = userStorage.getItem(PREFS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveEmailPrefs(prefs) {
  userStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function hasSeenEmailPrompt() {
  return userStorage.getItem('sanctum_email_prompt_seen') === '1';
}

export function markEmailPromptSeen() {
  userStorage.setItem('sanctum_email_prompt_seen', '1');
}

async function sendEmail(to, subject, body) {
  try {
    await db.integrations.Core.SendEmail({ to, subject, body });
  } catch (e) {
    console.warn('Email send failed:', e);
  }
}

function getTargetEmail(userEmail) {
  const prefs = getEmailPrefs();
  return prefs?.notif_email || userEmail;
}

export async function sendDailyChallengeReminder(userEmail, challengeNames) {
  const prefs = getEmailPrefs();
  if (!prefs?.enabled || !prefs?.daily_challenges) return;

  const challengeList = challengeNames.map(n => `  • ${n}`).join('\n');
  await sendEmail(
    getTargetEmail(userEmail),
    '📅 Your Daily Challenges Are Waiting — The Sanctum',
    `Hey Writer,\n\nToday's challenges are live and ready for you:\n\n${challengeList}\n\nComplete them before midnight to earn currency and XP.\n\n🖊️ Head to The Sanctum and start writing!\n\n— The Sanctum`
  );
}

export async function sendStreakRiskAlert(userEmail, streakDays) {
  const prefs = getEmailPrefs();
  if (!prefs?.enabled || !prefs?.streak_at_risk) return;

  await sendEmail(
    getTargetEmail(userEmail),
    `🔥 Your ${streakDays}-Day Streak Is at Risk — The Sanctum`,
    `Hey Writer,\n\nYou haven't written today yet — and your ${streakDays}-day streak is on the line!\n\nMidnight is approaching. Even a short session counts. Head back to The Sanctum and keep the fire alive.\n\n🖊️ Write something now: https://thesanctum.app/Desk\n\n— The Sanctum`
  );
}

export async function sendAchievementUnlocked(userEmail, achievementName, achievementDescription) {
  const prefs = getEmailPrefs();
  if (!prefs?.enabled || !prefs?.achievements) return;

  await sendEmail(
    getTargetEmail(userEmail),
    `🏆 Achievement Unlocked: ${achievementName} — The Sanctum`,
    `Hey Writer,\n\nYou just unlocked a new achievement:\n\n🏅 ${achievementName}\n"${achievementDescription}"\n\nYour dedication is paying off. Keep writing!\n\n— The Sanctum`
  );
}