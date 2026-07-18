import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ShieldAlert, ShieldCheck, Clock, Zap, TrendingUp } from 'lucide-react';

export default function FocusAnalytics({ focusBreaks, wpmHistory, totalSeconds, activeSeconds }) {
  const focusPercent = totalSeconds > 0 ? Math.round((activeSeconds / totalSeconds) * 100) : 100;
  const avgWpm = wpmHistory.length > 0
    ? Math.round(wpmHistory.reduce((a, b) => a + b.wpm, 0) / wpmHistory.length)
    : 0;
  const peakWpm = wpmHistory.length > 0 ? Math.max(...wpmHistory.map(d => d.wpm)) : 0;

  return (
    <div className="space-y-4">
      {/* Focus score */}
      <div className={`flex items-center gap-3 p-3 rounded-lg ${focusPercent >= 90 ? 'bg-sanctum-green/10 border border-sanctum-green/20' : focusPercent >= 70 ? 'bg-sanctum-gold/10 border border-sanctum-gold/20' : 'bg-sanctum-red/10 border border-sanctum-red/20'}`}>
        {focusPercent >= 90 ? <ShieldCheck className="w-5 h-5 text-sanctum-green" /> : <ShieldAlert className="w-5 h-5 text-sanctum-red" />}
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Focus Score: {focusPercent}%</p>
          <p className="text-xs text-muted-foreground">
            {focusBreaks.length === 0 ? 'Perfect focus — no breaks detected' : `${focusBreaks.length} break${focusBreaks.length !== 1 ? 's' : ''} detected`}
          </p>
        </div>
        <span className="font-mono font-bold text-lg" style={{ color: focusPercent >= 90 ? 'hsl(142 60% 45%)' : focusPercent >= 70 ? 'hsl(42 90% 55%)' : 'hsl(0 72% 55%)' }}>
          {focusPercent}%
        </span>
      </div>

      {/* WPM chart */}
      {wpmHistory.length > 2 && (
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Writing Speed Over Time
          </p>
          <div className="h-28 bg-muted/30 rounded-lg p-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={wpmHistory} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142 60% 45%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(142 60% 45%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: 'hsl(220 10% 50%)' }} />
                <YAxis tick={{ fontSize: 9, fill: 'hsl(220 10% 50%)' }} />
                <Tooltip
                  contentStyle={{ background: 'hsl(220 15% 9%)', border: '1px solid hsl(220 15% 16%)', borderRadius: 8, fontSize: 11 }}
                  labelStyle={{ color: 'hsl(220 10% 70%)' }}
                />
                <Area type="monotone" dataKey="wpm" stroke="hsl(142 60% 45%)" fill="url(#wpmGrad)" strokeWidth={1.5} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
            <span>Avg: <span className="text-sanctum-green font-mono">{avgWpm} WPM</span></span>
            <span>Peak: <span className="text-sanctum-gold font-mono">{peakWpm} WPM</span></span>
          </div>
        </div>
      )}

      {/* Focus break log */}
      {focusBreaks.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Focus Break Log
          </p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {focusBreaks.map((b, i) => (
              <div key={i} className="flex items-center justify-between bg-muted/40 rounded px-3 py-1.5 text-xs">
                <span className="text-muted-foreground">#{i + 1} {b.type === 'tab_switch' ? 'Tab switch' : 'Window blur'}</span>
                <span className="font-mono text-sanctum-red">{b.duration > 0 ? `${b.duration}s` : '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active vs lost time */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-muted/40 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Active Writing</p>
          <p className="font-mono font-bold text-sanctum-green">{Math.floor(activeSeconds / 60)}m {activeSeconds % 60}s</p>
        </div>
        <div className="bg-muted/40 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Lost to Breaks</p>
          <p className="font-mono font-bold text-sanctum-red">{Math.floor((totalSeconds - activeSeconds) / 60)}m {(totalSeconds - activeSeconds) % 60}s</p>
        </div>
      </div>
    </div>
  );
}