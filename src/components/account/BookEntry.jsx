import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';

export default function BookEntry({ book, index, onChange, onRemove }) {
  const update = (field, value) => onChange(index, { ...book, [field]: value });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-lg bg-muted/30 border border-border">
      <Input
        placeholder="Title"
        value={book.title || ''}
        onChange={e => update('title', e.target.value)}
        className="sm:col-span-2 bg-background text-sm"
      />
      <Input
        placeholder="Year"
        value={book.year || ''}
        onChange={e => update('year', e.target.value)}
        className="bg-background text-sm"
      />
      <div className="flex gap-2">
        <Input
          placeholder="Genre"
          value={book.genre || ''}
          onChange={e => update('genre', e.target.value)}
          className="bg-background text-sm"
        />
        <Button size="icon" variant="ghost" onClick={() => onRemove(index)} className="text-muted-foreground hover:text-destructive flex-shrink-0">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}