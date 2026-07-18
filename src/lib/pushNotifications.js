import { userStorage } from './userStorage';

const PREFS_KEY = 'sanctum_email_prefs';

function getPrefs() {
  try {
    const raw = userStorage.getItem(PREFS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Request permission to show browser/device notifications. Returns true if granted. */
export async function requestPushPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function isPushSupported() {
  return 'Notification' in window;
}

export function isPushGranted() {
  return 'Notification' in window && Notification.permission === 'granted';
}

function pushNotify(title, body, icon = '/favicon.ico') {
  if (!isPushGranted()) return;
  try {
    const n = new Notification(title, { body, icon, badge: '/favicon.ico' });
    // Auto-close after 6s
    setTimeout(() => n.close(), 6000);
  } catch (e) {
    console.warn('Push notification failed:', e);
  }
}

export function pushDailyChallengeReminder(challengeNames) {
  const prefs = getPrefs();
  if (!prefs?.daily_challenges) return;
  const preview = challengeNames.slice(0, 2).join(', ');
  pushNotify(
    '📅 Daily Challenges Await — The Sanctum',
    `Today's challenges: ${preview}${challengeNames.length > 2 ? ` +${challengeNames.length - 2} more` : ''}. Complete them before midnight!`
  );
}

export function pushStreakRiskAlert(streakDays) {
  const prefs = getPrefs();
  if (!prefs?.streak_at_risk) return;
  pushNotify(
    `🔥 ${streakDays}-Day Streak at Risk!`,
    "You haven't written today yet. Head to the Desk before midnight to keep your streak alive."
  );
}

export function pushAchievementUnlocked(achievementName, achievementDescription) {
  const prefs = getPrefs();
  if (!prefs?.achievements) return;
  pushNotify(
    `🏆 Achievement Unlocked: ${achievementName}`,
    achievementDescription
  );
}