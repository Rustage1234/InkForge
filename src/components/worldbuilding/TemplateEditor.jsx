import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { toast } from 'sonner';

export default function TemplateEditor({ open, onClose, tabLabel, fields, onSave }) {
  const [localFields, setLocalFields] = useState(() => fields.map(f => ({ ...f })));

  const addField = () => {
    setLocalFields(prev => [...prev, {
      key: 'field_' + Date.now(),
      label: 'New Field',
      type: 'text',
      placeholder: '',
    }]);
  };

  const updateField = (idx, key, value) => {
    setLocalFields(prev => prev.map((f, i) => i === idx ? { ...f, [key]: value } : f));
  };

  const removeField = (idx) => {
    setLocalFields(prev => prev.filter((_, i) => i !== idx));
  };

  const moveField = (idx, dir) => {
    setLocalFields(prev => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSave = () => {
    // Ensure keys are unique and valid
    const seen = new Set();
    const sanitized = localFields.map(f => {
      let key = f.key.replace(/\s+/g, '_').replace(/[^a-z0-9_]/gi, '').toLowerCase() || 'field';
      while (seen.has(key)) key = key + '_2';
      seen.add(key);
      return { ...f, key };
    });
    onSave(sanitized);
    toast.success('Template saved!');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit Template — {tabLabel}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">Customize the fields shown for each entry in this tab.</p>
        <div className="flex-1 overflow-y-auto space-y-3 py-2">
          {localFields.map((field, idx) => (
            <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border">
              <div className="flex flex-col gap-1 mt-1">
                <button onClick={() => moveField(idx, -1)} disabled={idx === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <GripVertical className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 grid grid-cols-2 gap-2">
                <Input
                  value={field.label}
                  onChange={e => updateField(idx, 'label', e.target.value)}
                  placeholder="Field label"
                  className="bg-card border-border text-sm h-8"
                />
                <Select value={field.type} onValueChange={v => updateField(idx, 'type', v)}>
                  <SelectTrigger className="h-8 text-sm bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="textarea">Long Text</SelectItem>
                    <SelectItem value="slider">Slider</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={field.placeholder || ''}
                  onChange={e => updateField(idx, 'placeholder', e.target.value)}
                  placeholder="Placeholder hint..."
                  className="bg-card border-border text-sm h-8 col-span-2"
                />
                {field.type === 'slider' && (
                  <div className="col-span-2 flex gap-2">
                    <Input
                      type="number"
                      value={field.min ?? 0}
                      onChange={e => updateField(idx, 'min', Number(e.target.value))}
                      placeholder="Min"
                      className="bg-card border-border text-sm h-8 w-24"
                    />
                    <Input
                      type="number"
                      value={field.max ?? 100}
                      onChange={e => updateField(idx, 'max', Number(e.target.value))}
                      placeholder="Max"
                      className="bg-card border-border text-sm h-8 w-24"
                    />
                  </div>
                )}
              </div>
              <button onClick={() => removeField(idx)} className="text-muted-foreground hover:text-destructive mt-1 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            onClick={addField}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-border text-sm text-muted-foreground hover:text-foreground hover:border-muted-foreground transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Field
          </button>
        </div>
        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleSave} className="flex-1 bg-sanctum-blue hover:bg-sanctum-blue/90 text-white">Save Template</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}