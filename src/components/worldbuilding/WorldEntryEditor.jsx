import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Save, Tag, Link2, X, User, MapPin, BookOpen, BarChart2, Pencil } from 'lucide-react';
import { StatBlockEditor } from './StatBlock';
import { motion } from 'framer-motion';
import TemplateEditor from './TemplateEditor.jsx';

const CHARACTER_FIELDS = [
  { key: 'role', label: 'Role / Title' },
  { key: 'age', label: 'Age' },
  { key: 'alignment', label: 'Alignment / Morality' },
  { key: 'motivation', label: 'Motivation' },
  { key: 'appearance', label: 'Appearance' },
  { key: 'backstory', label: 'Backstory' },
];

const LOCATION_FIELDS = [
  { key: 'region', label: 'Region / Territory' },
  { key: 'climate', label: 'Climate' },
  { key: 'population', label: 'Population' },
  { key: 'notable_features', label: 'Notable Features' },
  { key: 'history', label: 'History' },
];

const LORE_FIELDS = [
  { key: 'category', label: 'Category (event, myth, item...)' },
  { key: 'era', label: 'Era / Time Period' },
  { key: 'significance', label: 'Significance' },
  { key: 'known_by', label: 'Who Knows This' },
];

const TYPE_FIELDS = { character: CHARACTER_FIELDS, location: LOCATION_FIELDS, lore: LORE_FIELDS };
const TYPE_CONFIG = {
  character: { icon: User,     color: 'text-sanctum-purple', accent: 'border-sanctum-purple/40 focus:border-sanctum-purple/60' },
  location:  { icon: MapPin,   color: 'text-sanctum-blue',   accent: 'border-sanctum-blue/40 focus:border-sanctum-blue/60' },
  lore:      { icon: BookOpen, color: 'text-sanctum-gold',   accent: 'border-sanctum-gold/40 focus:border-sanctum-gold/60' },
};

function getFallbackConfig(type) {
  return { icon: BookOpen, color: 'text-sanctum-green', accent: 'border-sanctum-green/40 focus:border-sanctum-green/60' };
}

export default function WorldEntryEditor({ entry, allEntries, onSave, isSaving, onDirtyChange, onFormChange, customTabFields, onUpdateCustomTabFields }) {
  const [form, setForm] = useState({});
  const [tagInput, setTagInput] = useState('');
  const [dirty, setDirty] = useState(false);
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);

  useEffect(() => {
    if (entry) {
      const initial = {
        name: entry.name || '',
        summary: entry.summary || '',
        content: entry.content || '',
        tags: entry.tags || [],
        linked_ids: entry.linked_ids || [],
        fields: entry.fields || {},
      };
      setForm(initial);
      setDirty(false);
      onDirtyChange?.(false);
      onFormChange?.(initial);
    }
  }, [entry?.id]);

  if (!entry) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        Select or create an entry to begin editing
      </div>
    );
  }

  const cfg = TYPE_CONFIG[entry.type] || getFallbackConfig(entry.type);
  const Icon = cfg.icon;
  // For built-in types use hardcoded fields; for custom tabs use customTabFields prop
  const structuredFields = TYPE_FIELDS[entry.type] || [];
  const isCustomType = !TYPE_FIELDS[entry.type];
  const customFields = isCustomType ? (customTabFields || []) : [];

  const set = (key, val) => {
    setForm(f => {
      const next = { ...f, [key]: val };
      onFormChange?.(next);
      return next;
    });
    setDirty(true);
    onDirtyChange?.(true);
  };
  const setField = (key, val) => {
    setForm(f => {
      const next = { ...f, fields: { ...f.fields, [key]: val } };
      onFormChange?.(next);
      return next;
    });
    setDirty(true);
    onDirtyChange?.(true);
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !(form.tags || []).includes(t)) {
      set('tags', [...(form.tags || []), t]);
    }
    setTagInput('');
  };
  const removeTag = (t) => set('tags', form.tags.filter(x => x !== t));

  const toggleLink = (id) => {
    const links = form.linked_ids || [];
    set('linked_ids', links.includes(id) ? links.filter(x => x !== id) : [...links, id]);
  };

  const linkable = allEntries.filter(e => e.id !== entry.id);

  return (
    <motion.div key={entry.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex-1 overflow-y-auto p-6 max-w-3xl">
      {/* Template editor modal */}
      {showTemplateEditor && (
        <TemplateEditor
          open={showTemplateEditor}
          onClose={() => setShowTemplateEditor(false)}
          tabLabel={entry.type}
          fields={isCustomType ? customFields : structuredFields.map(f => ({ ...f, type: 'text' }))}
          onSave={(updated) => { if (isCustomType) onUpdateCustomTabFields?.(entry.type, updated); }}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Icon className={`w-5 h-5 ${cfg.color}`} />
          <Input
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="Name..."
            className={`text-lg font-bold bg-transparent border-0 border-b rounded-none px-0 focus-visible:ring-0 focus:border-b ${cfg.accent} text-foreground h-auto py-1`}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTemplateEditor(true)}
            title="Edit template"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <Button
            size="sm"
            disabled={!dirty || isSaving}
            onClick={() => { onSave(form); setDirty(false); onDirtyChange?.(false); }}
            className="bg-sanctum-blue hover:bg-sanctum-blue/90 text-white"
          >
            <Save className="w-3.5 h-3.5 mr-1.5" />
            {isSaving ? 'Saving...' : dirty ? 'Save' : 'Saved'}
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="mb-4">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Summary</label>
        <Input
          value={form.summary}
          onChange={e => set('summary', e.target.value)}
          placeholder="One-line description..."
          className="bg-card border-border text-sm"
        />
      </div>

      {/* Structured Fields — built-in types */}
      {structuredFields.length > 0 && (
        <div className="mb-4">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Details</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {structuredFields.map(f => (
              <div key={f.key}>
                <label className="text-xs text-muted-foreground block mb-1">{f.label}</label>
                <Input
                  value={(form.fields || {})[f.key] || ''}
                  onChange={e => setField(f.key, e.target.value)}
                  placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}...`}
                  className="bg-card border-border text-sm h-8"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom tab fields */}
      {isCustomType && customFields.length > 0 && (
        <div className="mb-4">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Details</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {customFields.map(f => (
              <div key={f.key} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <label className="text-xs text-muted-foreground block mb-1">{f.label}</label>
                {f.type === 'textarea' ? (
                  <Textarea
                    value={(form.fields || {})[f.key] || ''}
                    onChange={e => setField(f.key, e.target.value)}
                    placeholder={f.placeholder || ''}
                    className="bg-card border-border text-sm resize-none min-h-[80px]"
                  />
                ) : f.type === 'slider' ? (
                  <div className="flex items-center gap-3 mt-2">
                    <Slider
                      min={f.min ?? 0}
                      max={f.max ?? 100}
                      step={1}
                      value={[(form.fields || {})[f.key] ?? f.min ?? 0]}
                      onValueChange={([v]) => setField(f.key, v)}
                      className="flex-1"
                    />
                    <span className="text-xs font-mono text-muted-foreground w-8 text-right">
                      {(form.fields || {})[f.key] ?? f.min ?? 0}
                    </span>
                  </div>
                ) : (
                  <Input
                    value={(form.fields || {})[f.key] || ''}
                    onChange={e => setField(f.key, e.target.value)}
                    placeholder={f.placeholder || ''}
                    className="bg-card border-border text-sm h-8"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="mb-4">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Notes & Description</label>
        <Textarea
          value={form.content}
          onChange={e => set('content', e.target.value)}
          placeholder="Detailed notes, backstory, description..."
          className="min-h-[200px] bg-card border-border text-sm leading-relaxed resize-none"
        />
      </div>

      {/* Stat Block — characters only */}
      {entry.type === 'character' && (
        <div className="mb-4">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <BarChart2 className="w-3.5 h-3.5" /> Stat Block
          </label>
          <StatBlockEditor
            stats={(form.fields || {}).stats || []}
            onChange={val => setField('stats', val)}
          />
        </div>
      )}

      {/* Tags */}
      <div className="mb-4">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
          <Tag className="w-3.5 h-3.5" /> Tags
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {(form.tags || []).map(tag => (
            <Badge key={tag} variant="secondary" className="text-xs gap-1 pr-1">
              {tag}
              <button onClick={() => removeTag(tag)} className="hover:text-destructive transition-colors">
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={tagInput}
            onChange={e => setTagInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
            placeholder="Add tag and press Enter..."
            className="bg-card border-border text-sm h-8 flex-1"
          />
          <Button size="sm" variant="outline" onClick={addTag} className="h-8 text-xs">Add</Button>
        </div>
      </div>

      {/* Links */}
      {linkable.length > 0 && (
        <div className="mb-4">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Link2 className="w-3.5 h-3.5" /> Linked Entries
          </label>
          <div className="flex flex-wrap gap-1.5">
            {linkable.map(e => {
              const linked = (form.linked_ids || []).includes(e.id);
              const eCfg = TYPE_CONFIG[e.type] || getFallbackConfig(e.type);
              const EIcon = eCfg.icon;
              return (
                <button
                  key={e.id}
                  onClick={() => toggleLink(e.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                    linked
                      ? `${eCfg.color} border-current bg-current/10`
                      : 'text-muted-foreground border-border hover:border-muted-foreground'
                  }`}
                >
                  <EIcon className="w-3 h-3" />
                  {e.name}
                </button>
              );
            })}
          </div>
          {(form.linked_ids || []).length > 0 && (
            <p className="text-xs text-muted-foreground mt-1.5">{form.linked_ids.length} linked</p>
          )}
        </div>
      )}
    </motion.div>
  );
}