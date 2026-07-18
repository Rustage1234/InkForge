import React from 'react';
import { EDITOR_THEMES } from '@/lib/editorThemes';
import { Palette } from 'lucide-react';

export default function ThemePicker({ activeTheme, onSelect }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <Palette className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
      {EDITOR_THEMES.map(theme => (
        <button
          key={theme.id}
          title={theme.name}
          onClick={() => onSelect(theme.id)}
          className={`w-5 h-5 rounded-full border-2 transition-all ${
            activeTheme === theme.id ? 'border-sanctum-green scale-110' : 'border-border hover:border-muted-foreground'
          }`}
          style={{
            background: theme.style.background || (theme.id === 'default' ? 'hsl(220 15% 6%)' : '#888'),
          }}
        />
      ))}
    </div>
  );
}