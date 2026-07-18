import React, { useState, useMemo } from 'react';
import { Calendar, Check, Flame } from 'lucide-react';
import { format } from 'date-fns';

export default function NextSessionScheduler({ windowHours = 3, missedCount = 0, onConfirm }) {
  const [selectedIdx, setSelectedIdx] = useState(null);

  const { proposed, slots, dayLabel } = useMemo(() => {
    const now = new Date();
    const proposed = new Date(now);
    proposed.setDate(proposed.getDate() + 1);
    // Round to nearest 30 min
    proposed.setMinutes(Math.round(proposed.getMinutes() / 30) * 30, 0, 0);

    const minTime = new Date(proposed);
    minTime.setHours(minTime.getHours() - windowHours);
    const maxTime = new Date(proposed);
    maxTime.setHours(maxTime.getHours() + windowHours);

    const slots = [];
    const current = new Date(minTime);
    while (current <= maxTime) {
      slots.push(new Date(current));
      current.setMinutes(current.getMinutes() + 30);
    }

    return { proposed, slots, dayLabel: format(proposed, 'EEEE, MMM d') };
  }, [windowHours]);

  const formatTime = (date) => format(date, 'h:mm a');
  const isProposed = (slot) => slot.getTime() === proposed.getTime();

  const handleSelect = (slot, idx) => {
    setSelectedIdx(idx);
    onConfirm(slot.toISOString());
  };

  return (
    <div className="bg-sanctum-red/5 border border-sanctum-red/30 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-sanctum-red" />
        <h3 className="text-sm font-semibold text-sanctum-red uppercase tracking-wider">Schedule Next Session</h3>
      </div>

      <div className="text-xs text-muted-foreground space-y-1">
        <p>
          System-suggested: <span className="font-semibold text-foreground">{dayLabel} at {formatTime(proposed)}</span>
        </p>
        <p>Select a slot within ±{windowHours}h — no deferrals, no skipping.</p>
      </div>

      {missedCount > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-sanctum-red bg-sanctum-red/10 rounded px-2 py-1.5">
          <Flame className="w-3 h-3 flex-shrink-0" />
          <span>{missedCount} missed scheduled session{missedCount !== 1 ? 's' : ''} — window tightened to ±{windowHours}h</span>
        </div>
      )}

      <div className="max-h-40 overflow-y-auto rounded-lg border border-border bg-muted/50">
        {slots.map((slot, i) => {
          const selected = selectedIdx === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleSelect(slot, i)}
              className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors border-b border-border/50 last:border-0
                ${selected ? 'bg-sanctum-red/20 text-foreground font-semibold' : 'hover:bg-muted text-muted-foreground'}
              `}
            >
              <span>{formatTime(slot)}</span>
              {isProposed(slot) && <span className="text-[10px] text-sanctum-red font-medium uppercase tracking-wider">Suggested</span>}
              {selected && !isProposed(slot) && <Check className="w-3 h-3 text-sanctum-red" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}