/**
 * Dynamic Streak Notification System
 * Handles milestone messaging and streak break detection.
 */

// Special milestone overrides — these take priority over tier messages
const SPECIAL_MILESTONES = {
  7:   { emoji: '🔥', title: 'One Week Strong!',         body: (n) => `Your ${n}-day streak proves you\'re building a real habit. Keep showing up.` },
  14:  { emoji: '✌️', title: 'Two Weeks Straight!',      body: (n) => `${n} days in a row. Two weeks of showing up every single day. That\'s discipline.` },
  30:  { emoji: '🌕', title: 'One Month Streak!',        body: (n) => `${n} days. One full month of writing every day. You\'ve made this a lifestyle.` },
  50:  { emoji: '⚡', title: '50-Day Streak!',            body: (n) => `${n} days of consecutive writing. Fifty. You\'re in the top tier of dedication.` },
  75:  { emoji: '🏅', title: '75-Day Streak!',            body: (n) => `${n} days without missing a beat. Three-quarters of a century of daily writing.` },
  100: { emoji: '💯', title: '100-Day Streak!',           body: (n) => `${n} DAYS. Triple digits. You\'ve achieved something extraordinary. Most writers never get here.` },
  150: { emoji: '🔱', title: '150-Day Streak!',           body: (n) => `${n} days of writing every single day. Half a year is in sight. You\'re unstoppable.` },
  200: { emoji: '🚀', title: '200-Day Streak!',           body: (n) => `${n} days. Two hundred consecutive days of writing. This is elite-level consistency.` },
  250: { emoji: '🌟', title: '250-Day Streak!',           body: (n) => `${n} days. You\'re nearly at a full year. The writing world respects what you\'ve built.` },
  300: { emoji: '👑', title: '300-Day Streak!',           body: (n) => `${n} days. Three hundred. You are among the rarest of writers. Legendary.` },
  365: { emoji: '🏆', title: 'One Full Year!',            body: (n) => `${n} DAYS — a complete year of writing every single day. You are a legend. This is extraordinary.` },
  500: { emoji: '🌌', title: '500-Day Streak!',           body: (n) => `${n} days. Five hundred. Beyond elite. You\'ve built a writing practice that defines who you are.` },
  730: { emoji: '✨', title: 'Two Full Years!',           body: (n) => `${n} days — two full years without missing a single day. This is world-class dedication.` },
  1000:{ emoji: '🌠', title: '1000-Day Streak!',         body: (n) => `${n} DAYS. One thousand. You have reached the pinnacle. You are a writing legend.` },
};

// Tier-based generic milestone messages (used when no special override)
function getTierMessage(streak) {
  if (streak >= 365) {
    return {
      emoji: '🌌',
      title: `${streak}-Day Streak`,
      body: `${streak} days of daily writing. You\'re a legend-tier writer — most people never even come close to this.`,
    };
  }
  if (streak >= 100) {
    return {
      emoji: '👑',
      title: `${streak}-Day Streak`,
      body: `${streak} consecutive days. Elite consistency. You\'ve built something that most writers only dream about.`,
    };
  }
  if (streak >= 30) {
    return {
      emoji: '🏅',
      title: `${streak}-Day Streak`,
      body: `${streak} days of writing every day. Monthly dedication is rare — you\'re proving you have what it takes.`,
    };
  }
  if (streak >= 7) {
    return {
      emoji: '🔥',
      title: `${streak}-Day Streak`,
      body: `${streak} days in a row. Weekly consistency is the foundation of every great writer.`,
    };
  }
  // Tier 1: 1–6 days
  return {
    emoji: '✦',
    title: `${streak}-Day Streak`,
    body: `${streak} ${streak === 1 ? 'day' : 'days'} in a row. Every great streak starts right here. Keep going!`,
  };
}

/**
 * Returns a streak milestone notification object if the current streak hits a notifiable point.
 * A milestone is triggered when streak > 0 and streak > previousStreak (i.e. just incremented).
 *
 * @param {number} currentStreak  - The new streak value after the session
 * @param {number} previousStreak - The streak value before the session
 * @returns {{ emoji, title, body } | null}
 */
export function getStreakMilestoneNotification(currentStreak, previousStreak) {
  if (!currentStreak || currentStreak <= 0) return null;
  // Only notify on streak increase (new day written)
  if (currentStreak <= previousStreak) return null;

  // Check for special milestone override
  if (SPECIAL_MILESTONES[currentStreak]) {
    const m = SPECIAL_MILESTONES[currentStreak];
    return { emoji: m.emoji, title: m.title, body: m.body(currentStreak) };
  }

  // Trigger on every day at tier 1-2, every 5 days at tier 3, every 10 at tier 4+
  const shouldNotify = (() => {
    if (currentStreak <= 14) return true;           // every day for first 2 weeks
    if (currentStreak <= 30) return currentStreak % 5 === 0;   // every 5 days up to 30
    if (currentStreak <= 100) return currentStreak % 10 === 0; // every 10 days up to 100
    return currentStreak % 25 === 0;                // every 25 days beyond 100
  })();

  if (!shouldNotify) return null;
  return getTierMessage(currentStreak);
}

// --- Streak Break Messages ---

export function getStreakBreakMessage(lostStreak) {
  if (lostStreak >= 365) {
    return `Your ${lostStreak}-day streak has ended. You built something extraordinary — over a year of daily writing. That dedication lives in every word you\'ve written. Start again today.`;
  }
  if (lostStreak >= 100) {
    return `Your ${lostStreak}-day streak has been broken. That was serious, elite-level dedication. The work you put in was real. Rebuild it — you know you can.`;
  }
  if (lostStreak >= 30) {
    return `You lost a ${lostStreak}-day streak. Months of consistency — that\'s not nothing. Take a breath, and start again today.`;
  }
  if (lostStreak >= 7) {
    return `Your ${lostStreak}-day streak has ended. You were building real momentum. It\'s not gone — you can rebuild it starting right now.`;
  }
  return `Your ${lostStreak}-day streak has ended. Start again today — the next one will be even better.`;
}

/**
 * Returns a streak break notification object if a streak was lost.
 * Detect break: previousStreak > 1 and currentStreak <= 1 and session is first today.
 *
 * @param {number} currentStreak   - The new streak value (1 = reset)
 * @param {number} previousStreak  - The old streak value before reset
 * @returns {{ emoji, title, body } | null}
 */
export function getStreakBreakNotification(currentStreak, previousStreak) {
  // A break means: had a streak > 1, and it was NOT preserved (reset to 1)
  if (!previousStreak || previousStreak <= 1) return null;
  if (currentStreak > 1) return null; // streak continued or increased — no break

  return {
    emoji: '💔',
    title: 'Streak Broken',
    body: getStreakBreakMessage(previousStreak),
  };
}

/**
 * Master function: given old and new streak values, returns the right notification or null.
 * Priority: break > milestone
 *
 * @param {number} newStreak
 * @param {number} oldStreak
 * @returns {{ emoji, title, body, type: 'break'|'milestone' } | null}
 */
export function getStreakNotification(newStreak, oldStreak) {
  const breakNotif = getStreakBreakNotification(newStreak, oldStreak);
  if (breakNotif) return { ...breakNotif, type: 'break' };

  const milestoneNotif = getStreakMilestoneNotification(newStreak, oldStreak);
  if (milestoneNotif) return { ...milestoneNotif, type: 'milestone' };

  return null;
}