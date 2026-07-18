import db from '@/api/base44Client';
import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { toast } from 'sonner';

export default function CustomTabManager({ open, onClose, onCreated, existingTabs, projectId, genre }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const isCreatingRef = useRef(false);

  const handleCreate = async () => {
    if (isCreatingRef.current) return;
    const label = name.trim();
    if (!label) return;
    isCreatingRef.current = true;

    const id = label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') + '_' + Date.now();
    if (existingTabs.find(t => t.label.toLowerCase() === label.toLowerCase())) {
      toast.error('A tab with this name already exists.');
      isCreatingRef.current = false;
      return;
    }

    setLoading(true);
    let fields = [];
    let seedContent = {};
    try {
      const genreContext = genre ? `a ${genre} story` : 'a fiction story';
      const result = await db.integrations.Core.InvokeLLM({
        prompt: `You are a worldbuilding assistant helping a writer working on ${genreContext}.
Generate 4-7 highly specific, structured fields for a worldbuilding tab called "${label}".

The fields must be deeply tailored to BOTH the genre ("${genre || 'fiction'}") AND the tab name ("${label}").
Think about what a serious ${genre || 'fiction'} writer would actually need to fill in for this specific category.

Reference examples (use these as a quality bar — apply the same logic to any genre/tab combination):
- Epic Fantasy "Magic System" → Rules & Limitations, Source of Power, Types of Magic, Magic in Society, Known Spells/Abilities
- Epic Fantasy "Bestiary" → Creature Name & Classification, Physical Description, Habitat & Behaviour, Threat Level & Weaknesses, Role in the World
- Thriller/Crime "Suspect Board" → Suspect Name & Profile, Motive, Alibi, Connection to Victim, Current Status
- Romance "Relationship Timeline" → First Meeting, First Conflict, Turning Points, Lowest Point, Resolution
- Horror "Fear Mechanics" → Core Fear, How Fear Escalates, What the Protagonist Does Not Know, Point of No Return, Rules of Survival
- Mystery "Clue Tracker" → Clue Description, Where Found, What It Points To, Is It a Red Herring, Has the Detective Found It

For each field also provide a pre_populated value: a short, specific guiding prompt written as an INSTRUCTION to the writer (e.g. "Describe the physical cost of using magic — fatigue, blood, years of life?"). This is the content the writer sees INSIDE the field when they first open the tab. It must be directly actionable and specific to the genre and tab.

Use "textarea" for descriptive fields and "text" for short factual fields. Never generate generic placeholders like "Add notes here".
Return JSON only.
Return format: { "fields": [{ "key": "snake_case_key", "label": "Human Label", "type": "text|textarea", "placeholder": "short input hint", "pre_populated": "specific guiding question or instruction the writer should answer" }] }`,
        response_json_schema: {
          type: 'object',
          properties: {
            fields: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  key: { type: 'string' },
                  label: { type: 'string' },
                  type: { type: 'string' },
                  placeholder: { type: 'string' },
                  pre_populated: { type: 'string' },
                },
              },
            },
          },
        },
      });
      fields = (result?.fields || []).map(({ pre_populated, ...f }) => {
        if (pre_populated) seedContent[f.key] = pre_populated;
        return f;
      });
    } catch {
      fields = [
        { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Describe this entry...' },
        { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Additional notes...' },
      ];
    }

    // Create a seed WorldEntry pre-populated with guiding content
    if (Object.keys(seedContent).length > 0) {
      await db.entities.WorldEntry.create({
        project_id: projectId || '',
        type: id,
        name: `${label} Template`,
        summary: `Pre-populated template for ${label}`,
        fields: seedContent,
        tags: ['template'],
      });
    }

    setLoading(false);
    isCreatingRef.current = false;

    const tab = { id, label, custom: true, fields };
    onCreated(tab);
    setName('');
    onClose();
    toast.success(`Tab "${label}" created!`);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Custom Tab</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">Name your new category (e.g. "Items", "Factions", "Spells"). AI will generate a template for it.</p>
        <Input
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              handleCreate();
            }
          }}
          placeholder="Tab name..."
          className="bg-muted border-border"
          autoFocus
        />
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleCreate} disabled={!name.trim() || loading} className="flex-1 bg-sanctum-purple hover:bg-sanctum-purple/90 text-white">
            {loading ? 'Generating...' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}