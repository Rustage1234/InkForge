// XP required per level: level * 100 + (level-1) * 50
export function xpForLevel(level) {
  return level * 100 + (level - 1) * 50;
}

export function getLevelFromXP(totalXP) {
  let level = 1;
  let xpNeeded = xpForLevel(level);
  let xpAccumulated = 0;
  while (xpAccumulated + xpNeeded <= totalXP) {
    xpAccumulated += xpNeeded;
    level++;
    xpNeeded = xpForLevel(level);
  }
  return { level, currentXP: totalXP - xpAccumulated, xpNeeded };
}

export function calculateSessionRewards(wordsWritten, durationMinutes, focused, streak, activeBoosts, wpm = 0) {
  // Base XP
  let xp = wordsWritten * 0.5 + durationMinutes * 2;
  let currency = Math.floor(wordsWritten * 0.1 + durationMinutes * 0.5);

  const breakdown = {
    baseWordXP: Math.floor(wordsWritten * 0.5),
    baseTimeXP: Math.floor(durationMinutes * 2),
    focusBonus: 0,
    streakMultiplier: 1,
    xpBoostMultiplier: 1,
    currencyBoostMultiplier: 1,
    wordMultiplier: 1,
  };

  // Focus bonus
  if (focused) {
    breakdown.focusBonus = Math.floor(xp * 0.25);
    xp += breakdown.focusBonus;
    currency += Math.floor(currency * 0.15);
  }

  // Streak multiplier
  const streakMult = 1 + Math.min(streak, 10) * 0.1;
  breakdown.streakMultiplier = streakMult;
  xp = Math.floor(xp * streakMult);
  currency = Math.floor(currency * streakMult);

  // Active boosts
  for (const boost of activeBoosts || []) {
    if (boost.item_id === 'xp_boost_1_5') {
      breakdown.xpBoostMultiplier = Math.max(breakdown.xpBoostMultiplier, 1.5);
    }
    if (boost.item_id === 'xp_boost_2') {
      breakdown.xpBoostMultiplier = Math.max(breakdown.xpBoostMultiplier, 2);
    }
    if (boost.item_id === 'xp_boost_3') {
      breakdown.xpBoostMultiplier = Math.max(breakdown.xpBoostMultiplier, 3);
    }
    if (boost.item_id === 'xp_overdrive') {
      breakdown.xpBoostMultiplier = Math.max(breakdown.xpBoostMultiplier, 4);
    }
    if (boost.item_id === 'currency_boost') {
      breakdown.currencyBoostMultiplier = Math.max(breakdown.currencyBoostMultiplier, 1.5);
    }
    if (boost.item_id === 'word_multiplier') {
      breakdown.wordMultiplier = 2;
      xp = Math.floor(xp * 1.3);
    }
    if (boost.item_id === 'focus_shield_pro') {
      xp = Math.floor(xp * 1.1); // +10% XP bonus
    }
    if (boost.item_id === 'obsidian_shield') {
      xp = Math.floor(xp * 1.05); // slight bonus
    }
    if (boost.item_id === 'sanctuary_mode') {
      breakdown.xpBoostMultiplier = Math.max(breakdown.xpBoostMultiplier, 1.5);
      breakdown.currencyBoostMultiplier = Math.max(breakdown.currencyBoostMultiplier, 1.5);
    }
    if (boost.item_id === 'lore_bundle') {
      breakdown.xpBoostMultiplier = Math.max(breakdown.xpBoostMultiplier, 1.5);
      breakdown.currencyBoostMultiplier = Math.max(breakdown.currencyBoostMultiplier, 1.5);
    }
    if (boost.item_id === 'double_daily') {
      breakdown.currencyBoostMultiplier = Math.max(breakdown.currencyBoostMultiplier, 2);
    }
    if (boost.item_id === 'speed_boost' && wpm >= 100) {
      const speedBonusMult = 1 + Math.floor(wpm / 100) * 0.2;
      xp = Math.floor(xp * speedBonusMult);
    }
  }

  xp = Math.floor(xp * breakdown.xpBoostMultiplier);
  currency = Math.floor(currency * breakdown.currencyBoostMultiplier);

  return { xp: Math.floor(xp), currency: Math.max(currency, 1), breakdown };
}

export const SHOP_ITEMS = [
  // ─── XP ───
  { id: 'xp_boost_1_5', name: 'XP Boost 1.5×', description: 'Earn 1.5× XP for your next session', price: 200, rarity: 'epic', emoji: '✨', type: 'boost', category: 'xp' },
  { id: 'xp_boost_2', name: 'XP Boost 2×', description: 'Earn double XP for your next session', price: 500, rarity: 'legendary', emoji: '💫', type: 'boost', category: 'xp' },
  { id: 'xp_boost_3', name: 'XP Surge 3×', description: 'Insane 3× XP for your next session — use wisely', price: 1200, rarity: 'legendary', emoji: '⚡', type: 'boost', category: 'xp' },
  { id: 'xp_overdrive', name: 'XP Overdrive 4×', description: 'Insane 4× XP for your next session. Focus breaks still hurt — use at your own risk.', price: 2500, rarity: 'legendary', emoji: '💥', type: 'boost', category: 'xp' },
  { id: 'word_multiplier', name: 'Word Multiplier', description: 'Double word count contribution to XP', price: 400, rarity: 'legendary', emoji: '📝', type: 'boost', category: 'xp' },
  { id: 'streak_saver', name: 'Streak Saver', description: 'Preserve your streak if you miss a day (1 use)', price: 300, rarity: 'epic', emoji: '🔥', type: 'consumable', category: 'xp' },
  { id: 'xp_coin', name: 'XP Coin', description: 'Instantly grants 100 bonus XP', price: 80, rarity: 'common', emoji: '🪙', type: 'consumable', category: 'xp' },
  { id: 'xp_coin_stack', name: 'XP Stack', description: 'Instantly grants 500 bonus XP — a hefty stack for the dedicated writer.', price: 350, rarity: 'epic', emoji: '🎰', type: 'consumable', category: 'xp' },
  { id: 'coin_pouch', name: 'Coin Pouch', description: 'Instantly receive 500 bonus currency to spend in the shop.', price: 300, rarity: 'epic', emoji: '💼', type: 'consumable', category: 'xp' },

  // ─── TIME ───
  { id: 'time_boost', name: 'Time Boost +5m', description: 'Add 5 minutes to your next session', price: 50, rarity: 'common', emoji: '⏱️', type: 'consumable', category: 'time' },
  { id: 'time_boost_10', name: 'Time Boost +10m', description: 'Add 10 minutes to your next session', price: 90, rarity: 'common', emoji: '⏰', type: 'consumable', category: 'time' },
  { id: 'time_boost_30', name: 'Time Warp +30m', description: 'Add a whopping 30 minutes to your next session', price: 200, rarity: 'epic', emoji: '🕰️', type: 'consumable', category: 'time' },
  { id: 'time_boost_60', name: 'Time Warp +60m', description: 'Add a massive 60 minutes to your next session — great for marathon nights.', price: 380, rarity: 'legendary', emoji: '🌀', type: 'consumable', category: 'time' },
  { id: 'currency_boost', name: 'Currency Boost', description: 'Earn 1.5× currency for your next session', price: 300, rarity: 'epic', emoji: '💰', type: 'boost', category: 'time' },
  { id: 'double_daily', name: 'Double Daily', description: 'Earn 2× currency rewards from all daily challenges today.', price: 400, rarity: 'epic', emoji: '📅', type: 'boost', category: 'time' },
  { id: 'overtime_pass', name: 'Overtime Pass', description: 'No XP penalty when time runs out this session', price: 180, rarity: 'epic', emoji: '📆', type: 'boost', category: 'time' },
  { id: 'speed_boost', name: 'Speed Boost', description: '+20% bonus XP for every 100 WPM you sustain', price: 350, rarity: 'legendary', emoji: '🚀', type: 'boost', category: 'time' },

  // ─── FOCUS ───
  { id: 'focus_shield', name: 'Focus Shield', description: 'Ignore all tab-switch penalties for 1 session', price: 150, rarity: 'epic', emoji: '🛡️', type: 'boost', category: 'focus' },
  { id: 'focus_shield_pro', name: 'Iron Focus Shield', description: 'Complete immunity to all distractions + 10% XP bonus', price: 600, rarity: 'legendary', emoji: '🔰', type: 'boost', category: 'focus' },
  { id: 'obsidian_shield', name: 'Obsidian Shield', description: 'Full distraction immunity for 2 full sessions — the ultimate protection.', price: 1100, rarity: 'legendary', emoji: '🖤', type: 'boost', category: 'focus' },
  { id: 'calm_scroll', name: 'Calm Scroll', description: 'Halves all penalty severity for 1 session', price: 120, rarity: 'common', emoji: '📜', type: 'boost', category: 'focus' },
  { id: 'dark_ritual', name: 'Dark Ritual', description: 'Sacrifice 50 currency to immediately clear all active penalties', price: 50, rarity: 'common', emoji: '🕯️', type: 'consumable', category: 'focus' },
  { id: 'sanctuary_mode', name: 'Sanctuary Mode', description: 'Auto-activates Focus Shield + Currency Boost for 1 session', price: 800, rarity: 'legendary', emoji: '🏰', type: 'boost', category: 'focus' },
  { id: 'lore_bundle', name: 'Lore Bundle', description: 'Activates XP Boost 1.5× AND Currency Boost simultaneously for 1 session.', price: 650, rarity: 'legendary', emoji: '📦', type: 'boost', category: 'focus' },
  { id: 'ink_of_clarity', name: 'Ink of Clarity', description: 'Remove 1 tab-switch penalty already incurred mid-session', price: 70, rarity: 'common', emoji: '🖋️', type: 'consumable', category: 'focus' },
  { id: 'writers_block_cure', name: "Writer's Block Cure", description: 'Silences idle prompts and auto-generates a scene suggestion to get you unstuck instantly.', price: 100, rarity: 'common', emoji: '🧪', type: 'consumable', category: 'focus' },

  // ─── PREMIUM ───
  { id: 'ai_assist', name: 'AI Writing Assistant', description: 'Unlocks the full AI Writing Panel inside the editor — quick actions, custom prompts, tone shifts, scene suggestions, and more. Also auto-generates continuation sentences after 5 minutes of inactivity. 5 uses per purchase, with a 30-minute cooldown between uses.', price: 9999, rarity: 'legendary', emoji: '🤖', type: 'consumable', category: 'focus' },
];

export const ACHIEVEMENT_TIERS = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Legend'];

export const ACHIEVEMENTS = [
  // ── Beginner ──
  { id: 'first_words', name: 'First Words', description: 'Write 100 words in a single session', icon: '✍️', tier: 'Beginner', xpReward: 50, currencyReward: 25 },
  { id: 'first_session', name: 'Getting Started', description: 'Complete your first writing session', icon: '🖊️', tier: 'Beginner', xpReward: 50, currencyReward: 25 },
  { id: 'streak_3', name: 'Daily Spark', description: 'Write for 3 consecutive days', icon: '🌟', tier: 'Beginner', xpReward: 75, currencyReward: 40 },
  { id: 'explorer', name: 'Explorer', description: 'Create your first idea', icon: '🗺️', tier: 'Beginner', xpReward: 50, currencyReward: 20 },
  { id: 'focused_mind', name: 'Focused Mind', description: 'Write for 10 minutes without switching tabs', icon: '🧘', tier: 'Beginner', xpReward: 75, currencyReward: 30 },

  // ── Intermediate ──
  { id: 'streak_7', name: 'Consistent Writer', description: 'Write for 7 consecutive days', icon: '📆', tier: 'Intermediate', xpReward: 150, currencyReward: 75 },
  { id: 'session_1k', name: '1K Milestone', description: 'Write 1,000 words in a single session', icon: '📖', tier: 'Intermediate', xpReward: 200, currencyReward: 100 },
  { id: 'deep_focus', name: 'Deep Focus', description: 'Write for 30 minutes with no focus breaks', icon: '🎯', tier: 'Intermediate', xpReward: 175, currencyReward: 90 },
  { id: 'chapter_builder', name: 'Chapter Builder', description: 'Use 3 or more headings in a single session', icon: '📑', tier: 'Intermediate', xpReward: 150, currencyReward: 75 },
  { id: 'comeback', name: 'Comeback', description: 'Insert an AI suggestion within 2 minutes of it appearing', icon: '🤖', tier: 'Intermediate', xpReward: 125, currencyReward: 60 },

  // ── Advanced ──
  { id: 'words_10000', name: '10K Milestone', description: 'Write 10,000 total words across all sessions', icon: '📚', tier: 'Advanced', xpReward: 400, currencyReward: 200 },
  { id: 'no_distraction', name: 'Unbreakable', description: 'Complete a session with zero focus breaks', icon: '🛡️', tier: 'Advanced', xpReward: 300, currencyReward: 150 },
  { id: 'speed_writer', name: 'Speed Writer', description: 'Reach 40 WPM for at least 10 minutes', icon: '⚡', tier: 'Advanced', xpReward: 350, currencyReward: 175 },
  { id: 'marathon', name: 'Marathon', description: 'Write continuously for 2 hours', icon: '🏃', tier: 'Advanced', xpReward: 500, currencyReward: 250 },
  { id: 'structured_mind', name: 'Structured Mind', description: 'Use 10 or more headings in a single session', icon: '🗂️', tier: 'Advanced', xpReward: 350, currencyReward: 175 },

  // ── Expert ──
  { id: 'words_50000', name: '50K Milestone', description: 'Write 50,000 total words', icon: '🏅', tier: 'Expert', xpReward: 1000, currencyReward: 500 },
  { id: 'streak_30', name: 'Iron Discipline', description: 'Write every day for 30 consecutive days', icon: '🔩', tier: 'Expert', xpReward: 800, currencyReward: 400 },
  { id: 'no_limits', name: 'No Limits', description: 'Complete 5 sessions in a row with zero distractions', icon: '🚫', tier: 'Expert', xpReward: 750, currencyReward: 375 },
  { id: 'master_planner', name: 'Master Planner', description: 'Reach 20 headings across sessions', icon: '🧠', tier: 'Expert', xpReward: 700, currencyReward: 350 },

  // ── Legend ──
  { id: 'words_100000', name: '100K Milestone', description: 'Write 100,000 total words', icon: '🏆', tier: 'Legend', xpReward: 2500, currencyReward: 1000 },
  { id: 'streak_60', name: 'Relentless', description: 'Write for 60 consecutive days', icon: '🌋', tier: 'Legend', xpReward: 2000, currencyReward: 800 },
  { id: 'perfect_session', name: 'Perfect Session', description: 'Complete a session with zero pauses, zero tab switches, and 30+ WPM sustained', icon: '💎', tier: 'Legend', xpReward: 1500, currencyReward: 750 },
  { id: 'completionist', name: 'Completionist', description: 'Unlock all achievements in Beginner, Intermediate, and Advanced tiers', icon: '👑', tier: 'Legend', xpReward: 3000, currencyReward: 1500 },
];

// Generates 3 daily challenges seeded by date (same for all users on the same day)
export const DAILY_CHALLENGES = [
  // ─── Word Count Challenges ───
  { id: 'dc_w100',  name: 'Warm Up',          description: 'Write 100+ words in a session',   type: 'words', goal: 100,  reward: 60  },
  { id: 'dc_w150',  name: 'Getting Going',     description: 'Write 150+ words in a session',   type: 'words', goal: 150,  reward: 75  },
  { id: 'dc_w200',  name: 'Word Sprint',        description: 'Write 200+ words in a session',   type: 'words', goal: 200,  reward: 100 },
  { id: 'dc_w250',  name: 'Quarter K',          description: 'Write 250+ words in a session',   type: 'words', goal: 250,  reward: 110 },
  { id: 'dc_w300',  name: 'Page Turner',        description: 'Write 300+ words in a session',   type: 'words', goal: 300,  reward: 120 },
  { id: 'dc_w400',  name: 'Scene Writer',       description: 'Write 400+ words in a session',   type: 'words', goal: 400,  reward: 130 },
  { id: 'dc_w500',  name: 'Half-Thousand',      description: 'Write 500+ words in a session',   type: 'words', goal: 500,  reward: 150 },
  { id: 'dc_w600',  name: 'Solid Session',      description: 'Write 600+ words in a session',   type: 'words', goal: 600,  reward: 165 },
  { id: 'dc_w750',  name: 'Three Quarters K',   description: 'Write 750+ words in a session',   type: 'words', goal: 750,  reward: 175 },
  { id: 'dc_w800',  name: 'Chapter Fragment',   description: 'Write 800+ words in a session',   type: 'words', goal: 800,  reward: 185 },
  { id: 'dc_w1000', name: 'The Thousand',       description: 'Write 1,000+ words in a session', type: 'words', goal: 1000, reward: 200 },
  { id: 'dc_w1200', name: 'Deep Draft',         description: 'Write 1,200+ words in a session', type: 'words', goal: 1200, reward: 220 },
  { id: 'dc_w1500', name: 'Scene Complete',     description: 'Write 1,500+ words in a session', type: 'words', goal: 1500, reward: 250 },
  { id: 'dc_w2000', name: 'Power Writer',       description: 'Write 2,000+ words in a session', type: 'words', goal: 2000, reward: 300 },
  { id: 'dc_w2500', name: 'Marathon Session',   description: 'Write 2,500+ words in a session', type: 'words', goal: 2500, reward: 350 },
  { id: 'dc_w3000', name: 'Chapter Done',       description: 'Write 3,000+ words in a session', type: 'words', goal: 3000, reward: 400 },
  { id: 'dc_w4000', name: 'Wordsmith',          description: 'Write 4,000+ words in a session', type: 'words', goal: 4000, reward: 500 },
  { id: 'dc_w5000', name: 'NaNoWriMo Day',      description: 'Write 5,000+ words in a session', type: 'words', goal: 5000, reward: 650 },
  // Cumulative / total words
  { id: 'dc_tw500',   name: 'Budding Writer',   description: 'Reach 500 total words written',    type: 'total_words', goal: 500,   reward: 80  },
  { id: 'dc_tw1k',    name: 'First Thousand',   description: 'Reach 1,000 total words written',  type: 'total_words', goal: 1000,  reward: 100 },
  { id: 'dc_tw2k',    name: 'Growing Library',  description: 'Reach 2,000 total words written',  type: 'total_words', goal: 2000,  reward: 120 },
  { id: 'dc_tw5k',    name: 'Five K Club',      description: 'Reach 5,000 total words written',  type: 'total_words', goal: 5000,  reward: 160 },
  { id: 'dc_tw10k',   name: 'Ten K Author',     description: 'Reach 10,000 total words written', type: 'total_words', goal: 10000, reward: 220 },
  { id: 'dc_tw25k',   name: 'Quarter Novel',    description: 'Reach 25,000 total words written', type: 'total_words', goal: 25000, reward: 350 },
  { id: 'dc_tw50k',   name: 'Half Novel',       description: 'Reach 50,000 total words written', type: 'total_words', goal: 50000, reward: 500 },
  // ─── Time Challenges ───
  { id: 'dc_t5',   name: 'Just Five',           description: 'Write for at least 5 minutes',  type: 'time', goal: 5,   reward: 50  },
  { id: 'dc_t10',  name: 'Ten Minute Drill',    description: 'Write for at least 10 minutes', type: 'time', goal: 10,  reward: 75  },
  { id: 'dc_t15',  name: 'Focused Quarter',     description: 'Write for at least 15 minutes', type: 'time', goal: 15,  reward: 100 },
  { id: 'dc_t20',  name: 'Twenty Strong',       description: 'Write for at least 20 minutes', type: 'time', goal: 20,  reward: 115 },
  { id: 'dc_t25',  name: 'Almost Half Hour',    description: 'Write for at least 25 minutes', type: 'time', goal: 25,  reward: 130 },
  { id: 'dc_t30',  name: 'Half Hour Hero',      description: 'Write for at least 30 minutes', type: 'time', goal: 30,  reward: 150 },
  { id: 'dc_t40',  name: 'Forty Fighter',       description: 'Write for at least 40 minutes', type: 'time', goal: 40,  reward: 170 },
  { id: 'dc_t45',  name: 'Solid Sit-Down',      description: 'Write for at least 45 minutes', type: 'time', goal: 45,  reward: 185 },
  { id: 'dc_t60',  name: 'The Long Haul',       description: 'Write for at least 60 minutes', type: 'time', goal: 60,  reward: 200 },
  { id: 'dc_t75',  name: 'Seventy-Five',        description: 'Write for at least 75 minutes', type: 'time', goal: 75,  reward: 220 },
  { id: 'dc_t90',  name: 'Session Grind',       description: 'Write for at least 90 minutes', type: 'time', goal: 90,  reward: 250 },
  { id: 'dc_t120', name: 'Two Hour Titan',      description: 'Write for at least 2 hours',    type: 'time', goal: 120, reward: 300 },

  // ─── Focus / No-Distraction Challenges ───
  { id: 'dc_focus_1',   name: 'Undistracted',        description: 'Complete a session with no tab switches',                 type: 'focus', goal: 1, reward: 175 },
  { id: 'dc_focus_2',   name: 'Tunnel Vision',        description: 'Complete a focused session with zero breaks',             type: 'focus', goal: 1, reward: 180 },
  { id: 'dc_focus_3',   name: 'Iron Mind',            description: 'Stay fully focused for an entire session',               type: 'focus', goal: 1, reward: 185 },
  { id: 'dc_focus_4',   name: 'Laser Lock',           description: 'No distractions detected during your session',           type: 'focus', goal: 1, reward: 190 },
  { id: 'dc_focus_5',   name: 'Zenith State',         description: 'Achieve complete focus — no interruptions whatsoever',   type: 'focus', goal: 1, reward: 200 },
  // ─── Combo / Mixed Challenges ───
  { id: 'dc_combo_1',  name: 'Quick & Clean',     description: 'Write 200+ words in under 15 min with no distractions',   type: 'words', goal: 200,  reward: 180 },
  { id: 'dc_combo_2',  name: 'Sprint King',       description: 'Write 500 words at 30+ WPM',                              type: 'words', goal: 500,  reward: 220 },
  { id: 'dc_combo_3',  name: 'The Purge',         description: 'Write 1,000 words without pausing once',                  type: 'words', goal: 1000, reward: 280 },
  { id: 'dc_combo_4',  name: 'Night Owl',         description: 'Write a 30-minute session and stay focused',              type: 'time',  goal: 30,   reward: 200 },
  { id: 'dc_combo_5',  name: 'Morning Page',      description: 'Write at least 300 words in a focused session',           type: 'words', goal: 300,  reward: 160 },
  { id: 'dc_combo_6',  name: 'Pomodoro Pro',      description: 'Complete a 25-minute focused session',                    type: 'time',  goal: 25,   reward: 170 },
  { id: 'dc_combo_7',  name: 'The Descent',       description: 'Write 750+ words in one sitting',                         type: 'words', goal: 750,  reward: 210 },
  { id: 'dc_combo_8',  name: 'Flow State',        description: 'Write for 20 minutes without a single pause',             type: 'time',  goal: 20,   reward: 160 },
  { id: 'dc_combo_9',  name: 'Two Birds',         description: 'Write 500+ words in a 30-minute session',                 type: 'words', goal: 500,  reward: 230 },
  { id: 'dc_combo_10', name: 'Velocity Check',    description: 'Write 400+ words at 25+ WPM',                             type: 'words', goal: 400,  reward: 200 },
  { id: 'dc_combo_11', name: 'The Streak Keeper', description: 'Complete any session today to keep your streak alive',    type: 'words', goal: 50,   reward: 80  },
  { id: 'dc_combo_12', name: 'Consistency',       description: 'Complete a session every day this week',                  type: 'words', goal: 100,  reward: 120 },
  { id: 'dc_combo_13', name: 'Deep Work',         description: 'Write for 45 minutes with no distractions',              type: 'time',  goal: 45,   reward: 240 },
  { id: 'dc_combo_14', name: 'Micro Session',     description: 'Complete a 5-minute session — every word counts',         type: 'time',  goal: 5,    reward: 60  },
  { id: 'dc_combo_15', name: 'Blitz Writer',      description: 'Write 300 words in 10 minutes',                           type: 'words', goal: 300,  reward: 190 },
  { id: 'dc_combo_16', name: 'The Grind',         description: 'Write for 60 minutes straight without losing focus',      type: 'time',  goal: 60,   reward: 270 },
  { id: 'dc_combo_17', name: 'Scene Crafter',     description: 'Write 600 words in a focused session',                    type: 'words', goal: 600,  reward: 210 },
  { id: 'dc_combo_18', name: 'Just Do It',        description: 'Start and finish any session today',                      type: 'words', goal: 10,   reward: 50  },
  { id: 'dc_combo_19', name: 'The Pusher',        description: 'Write 100 words more than your daily average',            type: 'words', goal: 100,  reward: 130 },
  { id: 'dc_combo_20', name: 'Chapter Closer',    description: 'Write 1,500 words in one session',                        type: 'words', goal: 1500, reward: 280 },
  { id: 'dc_combo_21', name: 'Session Veteran',   description: 'Write for 90 minutes total today',                        type: 'time',  goal: 90,   reward: 300 },
  { id: 'dc_combo_22', name: 'Word Sniper',       description: 'Write exactly 500 words (±10)',                           type: 'words', goal: 490,  reward: 200 },
  { id: 'dc_combo_23', name: 'The Librarian',     description: 'Write 2,000 words today',                                 type: 'words', goal: 2000, reward: 350 },
  { id: 'dc_combo_24', name: 'Speed Demon',       description: 'Write 1,000 words at 50+ WPM',                            type: 'words', goal: 1000, reward: 400 },
  { id: 'dc_combo_25', name: 'The Minimalist',    description: 'Write for just 5 minutes — make them count',             type: 'time',  goal: 5,    reward: 55  },
  { id: 'dc_combo_26', name: 'Ink Flood',         description: 'Write 3,000+ words in one session',                       type: 'words', goal: 3000, reward: 450 },
  { id: 'dc_combo_27', name: 'Hourly Rate',       description: 'Write at least 500 words per hour over a 60-min session', type: 'words', goal: 500,  reward: 230 },
  { id: 'dc_combo_28', name: 'Focus Warrior',     description: 'Write 400 words with no tab switches',                    type: 'words', goal: 400,  reward: 220 },
  { id: 'dc_combo_29', name: 'The Opener',        description: 'Start a new project and write 100+ words',               type: 'words', goal: 100,  reward: 120 },
  { id: 'dc_combo_30', name: 'The Finisher',      description: 'Write until your word goal is met',                       type: 'words', goal: 200,  reward: 150 },
];

export const RARITY_COLORS = {
  common: { bg: 'bg-secondary', border: 'border-muted-foreground/30', text: 'text-muted-foreground' },
  epic: { bg: 'bg-accent/10', border: 'border-sanctum-purple/40', text: 'text-sanctum-purple' },
  legendary: { bg: 'bg-sanctum-gold/10', border: 'border-sanctum-gold/40', text: 'text-sanctum-gold' },
};