import db from '@/api/base44Client';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, MapPin, Building2, TreePine, Skull, Landmark, Save, Trash2, Upload } from 'lucide-react';

const LOCATION_TYPES = [
  { id: 'city',     label: 'City',      icon: '🏙️', color: '#f59e0b' },
  { id: 'village',  label: 'Village',   icon: '🏘️', color: '#86a96b' },
  { id: 'dungeon',  label: 'Dungeon',   icon: '🗡️', color: '#ef4444' },
  { id: 'landmark', label: 'Landmark',  icon: '🗿', color: '#a855f7' },
  { id: 'port',     label: 'Port',      icon: '⚓', color: '#3b82f6' },
  { id: 'ruins',    label: 'Ruins',     icon: '🏚️', color: '#6b7280' },
  { id: 'temple',   label: 'Temple',    icon: '⛪', color: '#d97706' },
  { id: 'custom',   label: 'Custom',    icon: '📍', color: '#ec4899' },
];

export default function LocationPanel({ location, onSave, onDelete, onClose }) {
  const [form, setForm] = useState({
    name: location?.name || '',
    description: location?.description || '',
    type: location?.type || 'city',
    image_url: location?.image_url || '',
  });
  const [uploading, setUploading] = useState(false);

  const locType = LOCATION_TYPES.find(t => t.id === form.type) || LOCATION_TYPES[0];

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await db.integrations.Core.UploadFile({ file });
    setForm(f => ({ ...f, image_url: file_url }));
    setUploading(false);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    onSave({ ...location, ...form });
  };

  return (
    <div className="absolute right-4 top-4 z-30 w-72 bg-card border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-lg">{locType.icon}</span>
          <span className="font-semibold text-sm text-foreground">{location?.id ? 'Edit Location' : 'New Location'}</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
      </div>

      <div className="p-4 space-y-3 overflow-y-auto max-h-[70vh]">
        {/* Image */}
        <div className="relative">
          {form.image_url ? (
            <img src={form.image_url} alt="" className="w-full h-28 object-cover rounded-lg border border-border" />
          ) : (
            <label className="w-full h-28 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-sanctum-green/50 transition-colors bg-muted/30">
              <Upload className="w-5 h-5 text-muted-foreground mb-1" />
              <span className="text-xs text-muted-foreground">{uploading ? 'Uploading…' : 'Upload Image'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>
          )}
          {form.image_url && (
            <button onClick={() => setForm(f => ({ ...f, image_url: '' }))} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Name */}
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Name *</label>
          <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Location name" className="h-8 text-sm" />
        </div>

        {/* Type */}
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Type</label>
          <div className="grid grid-cols-4 gap-1">
            {LOCATION_TYPES.map(t => (
              <button
                key={t.id}
                onClick={() => setForm(f => ({ ...f, type: t.id }))}
                title={t.label}
                className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg text-[10px] transition-colors ${
                  form.type === t.id ? 'bg-sanctum-green/20 ring-1 ring-sanctum-green/50' : 'hover:bg-secondary'
                }`}
              >
                <span className="text-sm">{t.icon}</span>
                <span className="text-muted-foreground leading-none">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Description</label>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Describe this location…"
            rows={3}
            className="w-full text-sm bg-background border border-input rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex gap-2 pt-1">
          <Button size="sm" onClick={handleSave} className="flex-1 bg-sanctum-green hover:bg-sanctum-green/90 text-white h-8 text-xs">
            <Save className="w-3.5 h-3.5 mr-1" /> Save
          </Button>
          {location?.id && (
            <Button size="sm" variant="destructive" onClick={() => onDelete(location.id)} className="h-8 text-xs px-2">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export { LOCATION_TYPES };