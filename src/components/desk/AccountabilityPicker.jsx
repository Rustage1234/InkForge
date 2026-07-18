import React from 'react';
import { motion } from 'framer-motion';
import { Feather, Gauge, Shield } from 'lucide-react';

const LEVELS = [
  {
    id: 'gentle',
    icon: Feather,
    label: 'Gentle',
    tagline: 'Motivation over pressure. Presence, not penalties.',
    color: 'sanctum-blue',
    bullets: [
      'One nudge per session — only after extended inactivity',
      'Motivational micro-copy instead of check-in prompts',
      'Session stats only — words, time, streak',
      'Skip prompts anytime',
      'No session lock. No streak loss.',
      'Encouraging, reflective tone — never performance-framed',
    ],
  },
  {
    id: 'standard',
    icon: Gauge,
    label: 'Standard',
    tagline: 'Balanced accountability. Default mode.',
    color: 'sanctum-green',
    bullets: [
      'Timed sessions with visible countdown',
      'Auto check-in after short inactivity',
      'Gentle warning before early exit',
      'Streak tracking — missed session breaks streak',
      'Daily goal reminders',
      'End-of-session summary',
    ],
  },
  {
    id: 'strict',
    icon: Shield,
    label: 'Strict',
    tagline: 'Intensity and craft. Structured accountability.',
    color: 'sanctum-red',
    bullets: [
      'Locked timer once session starts',
      'Inactivity triggers forced check-in',
      'Session pauses until writing resumes',
      'Missed sessions reset streak immediately',
      'Requires daily goal commitment',
      'Streak is the core stat — milestones & momentum tracked',
      'Full intensity report: WPM, active/idle ratio, longest stretch',
      'Mandatory next-session scheduling before dismiss',
    ],
  },
];

const COLOR_MAP = {
  'sanctum-blue':   { border: 'border-blue-500/60',  bg: 'bg-blue-500/10',  text: 'text-blue-400',  dot: 'bg-blue-400'  },
  'sanctum-green':  { border: 'border-green-500/60', bg: 'bg-green-500/10', text: 'text-green-400', dot: 'bg-green-400' },
  'sanctum-red':    { border: 'border-red-500/60',   bg: 'bg-red-500/10',   text: 'text-red-400',   dot: 'bg-red-400'   },
};

export default function AccountabilityPicker({ value, onChange }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs uppercase tracking-wider mb-3 font-medium">
        Accountability Level
      </p>
      <div className="grid grid-cols-3 gap-2">
        {LEVELS.map(level => {
          const Icon = level.icon;
          const c = COLOR_MAP[level.color];
          const selected = value === level.id;
          return (
            <motion.button
              key={level.id}
              type="button"
              onClick={() => onChange(level.id)}
              whileTap={{ scale: 0.97 }}
              className={`
                relative text-left rounded-xl border p-3 transition-all duration-200 cursor-pointer
                ${selected ? `${c.border} ${c.bg}` : 'border-border bg-muted/40 hover:border-border/80'}
              `}
            >
              {selected && (
                <span className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${c.dot}`} />
              )}
              <Icon className={`w-4 h-4 mb-1.5 ${selected ? c.text : 'text-muted-foreground'}`} />
              <p className={`text-xs font-semibold ${selected ? c.text : 'text-foreground'}`}>{level.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{level.tagline}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Expanded bullets for selected level */}
      {LEVELS.map(level => {
        if (level.id !== value) return null;
        const c = COLOR_MAP[level.color];
        return (
          <motion.div
            key={level.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`mt-2 rounded-lg border ${c.border} ${c.bg} px-3 py-2.5 overflow-hidden`}
          >
            <ul className="space-y-1">
              {level.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                  <span className={`mt-1 w-1 h-1 rounded-full flex-shrink-0 ${c.dot}`} />
                  {b}
                </li>
              ))}
            </ul>
          </motion.div>
        );
      })}
    </div>
  );
}