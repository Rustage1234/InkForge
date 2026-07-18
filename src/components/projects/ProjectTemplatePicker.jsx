import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';

export const PROJECT_TEMPLATES = [
  {
    id: 'epic-fantasy',
    emoji: '🗡️',
    label: 'Epic Fantasy',
    tabs: ['Magic System', 'Factions & Politics', 'Bestiary', 'Pantheon & Religion', 'Geography & Maps', 'Ancient History & Lore', 'Languages & Scripts', 'Economics & Trade'],
  },
  {
    id: 'sci-fi',
    emoji: '🚀',
    label: 'Science Fiction',
    tabs: ['Technology & Ships', 'Alien Species', 'Galactic Politics', 'Planetary Systems', 'Timeline & History', 'Scientific Rules & Laws', 'Corporations & Factions', 'Terminology Glossary'],
  },
  {
    id: 'thriller',
    emoji: '🔪',
    label: 'Thriller / Crime',
    tabs: ['Suspect Board', 'Crime Timeline', 'Evidence Log', 'Locations & Safe Houses', 'Key Organizations', 'Investigator Notes', 'Plot Holes to Resolve', 'Red Herrings'],
  },
  {
    id: 'romance',
    emoji: '💘',
    label: 'Romance',
    tabs: ['Relationship Timeline', 'Character Chemistry Notes', 'Backstory & Trauma', 'Setting & Atmosphere', 'Conflict Tracker', 'Romantic Beats & Milestones'],
  },
  {
    id: 'horror',
    emoji: '👻',
    label: 'Horror',
    tabs: ['Fear Mechanics', 'Monster / Entity Rules', 'Location Lore & History', 'Psychological Themes', 'Victim Profiles', 'Atmosphere & Tone Notes', 'Rules of Survival'],
  },
  {
    id: 'historical',
    emoji: '⚔️',
    label: 'Historical Fiction',
    tabs: ['Real Historical Events & Dates', 'Research Sources', 'Period-Accurate Language', 'Social Hierarchy', 'Real vs Fictional Characters', 'Map of the Era', 'Cultural Norms'],
  },
  {
    id: 'contemporary',
    emoji: '🌆',
    label: 'Contemporary / Literary',
    tabs: ['Character Psychology', 'Relationship Web', 'Real-World Research', 'Themes & Motifs', 'Timeline', 'Locations & Significance', 'Social Commentary Notes'],
  },
  {
    id: 'screenplay',
    emoji: '🎭',
    label: 'Screenplay / Script',
    tabs: ['Three-Act Structure', 'Scene Breakdown', 'Character Arcs', 'Dialogue Notes', 'Location List', 'Production Notes', 'Tone & Visual Style'],
  },
  {
    id: 'adventure',
    emoji: '🗺️',
    label: 'Adventure',
    tabs: ['Quest Log', 'Key NPCs', 'Factions & Allegiances', 'World Dangers', 'Treasure & MacGuffins', 'Travel Routes', 'Rules of the World'],
  },
  {
    id: 'mystery',
    emoji: '🧠',
    label: 'Mystery',
    tabs: ['Clue Tracker', 'Red Herrings', "Detective's Notes", 'Crime Scene Details', 'Suspect Profiles', 'Reveal Timeline', 'Plot Logic Check'],
  },
  {
    id: 'memoir',
    emoji: '📖',
    label: 'Memoir / Non-Fiction',
    tabs: ['Chapter Outline', 'Key People', 'Real Events & Dates', 'Research & Sources', 'Emotional Beats', 'Themes', 'Fact-Check Log'],
  },
  {
    id: 'middle-grade',
    emoji: '🧚',
    label: 'Middle Grade / Children\'s',
    tabs: ['Character Friendships', 'Magical Rules', 'The Problem & The Stakes', 'Lessons & Themes', 'World Quirks', 'Age-Appropriate Tone Notes'],
  },
];

export default function ProjectTemplatePicker({ selected, onSelect }) {
  const [customInput, setCustomInput] = useState('');
  const [customTabs, setCustomTabs] = useState([]); // accumulated custom tab names
  const [showCustomInput, setShowCustomInput] = useState(false);

  const handleCustomAdd = () => {
    const name = customInput.trim();
    if (!name) return;
    const next = customTabs.includes(name) ? customTabs : [...customTabs, name];
    setCustomTabs(next);
    setCustomInput('');
    // notify parent: custom template selected
    onSelect({ id: 'custom', emoji: '✏️', label: 'Custom', tabs: next });
  };

  const handleTemplateClick = (t) => {
    onSelect(t);
    setShowCustomInput(false);
    setCustomTabs([]);
  };

  const handleCustomClick = () => {
    setShowCustomInput(true);
    // If switching back to custom, keep accumulated tabs
    if (customTabs.length > 0) {
      onSelect({ id: 'custom', emoji: '✏️', label: 'Custom', tabs: customTabs });
    } else {
      onSelect(null);
    }
  };

  const removeCustomTab = (tab) => {
    const next = customTabs.filter(t => t !== tab);
    setCustomTabs(next);
    onSelect(next.length > 0 ? { id: 'custom', emoji: '✏️', label: 'Custom', tabs: next } : null);
  };

  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase mb-2">World-Building Template <span className="normal-case text-muted-foreground/60">(optional)</span></p>
      <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
        {PROJECT_TEMPLATES.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleTemplateClick(t)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm text-left transition-colors ${
              selected?.id === t.id
                ? 'border-sanctum-green bg-sanctum-green/10 text-sanctum-green'
                : 'border-border bg-muted/40 text-foreground hover:border-sanctum-green/40 hover:bg-muted'
            }`}
          >
            <span className="text-base leading-none">{t.emoji}</span>
            <span className="truncate">{t.label}</span>
          </button>
        ))}

        {/* Custom button */}
        <button
          type="button"
          onClick={handleCustomClick}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm text-left transition-colors ${
            selected?.id === 'custom'
              ? 'border-sanctum-purple bg-sanctum-purple/10 text-sanctum-purple'
              : 'border-dashed border-border bg-muted/20 text-muted-foreground hover:border-sanctum-purple/40 hover:text-foreground'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Custom</span>
        </button>
      </div>

      {/* Custom tab builder */}
      {showCustomInput && (
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <Input
              value={customInput}
              onChange={e => setCustomInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleCustomAdd(); } }}
              placeholder="Tab name e.g. 'Magic System'..."
              className="bg-muted border-border text-sm h-8 flex-1"
            />
            <button
              type="button"
              onClick={handleCustomAdd}
              className="px-3 h-8 rounded-md bg-sanctum-purple/20 text-sanctum-purple text-xs hover:bg-sanctum-purple/30 transition-colors"
            >
              Add
            </button>
          </div>
          {customTabs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {customTabs.map(tab => (
                <span
                  key={tab}
                  className="flex items-center gap-1 text-xs bg-sanctum-purple/10 text-sanctum-purple px-2 py-0.5 rounded-full border border-sanctum-purple/20"
                >
                  {tab}
                  <button type="button" onClick={() => removeCustomTab(tab)} className="hover:text-destructive ml-0.5 leading-none">&times;</button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Preview selected tabs */}
      {selected && selected.id !== 'custom' && (
        <div className="mt-2 flex flex-wrap gap-1">
          {selected.tabs.map(tab => (
            <span key={tab} className="text-xs bg-sanctum-green/10 text-sanctum-green px-2 py-0.5 rounded-full border border-sanctum-green/20">{tab}</span>
          ))}
        </div>
      )}
    </div>
  );
}