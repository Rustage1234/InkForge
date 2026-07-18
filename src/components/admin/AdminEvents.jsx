import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Power, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO, isBefore } from 'date-fns';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await db.entities.GlobalEvent.filter({}, '-created_date', 500);
      setEvents(data);
    } catch (e) {
      console.error('Failed to load events:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (event) => {
    try {
      await db.entities.GlobalEvent.update(event.id, { is_active: !event.is_active });
      toast.success(`Event ${!event.is_active ? 'activated' : 'deactivated'}`);
      load();
    } catch (e) {
      toast.error('Failed to update event');
    }
  };

  const handleDelete = async (event) => {
    if (!confirm(`Remove event "${event.name}"? This will deactivate it.`)) return;
    try {
      await db.entities.GlobalEvent.update(event.id, { is_active: false, name: '[Removed] ' + event.name });
      toast.success('Event deactivated');
      load();
    } catch (e) {
      toast.error('Failed to remove event');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" /></div>;
  }

  if (events.length === 0) {
    return <p className="text-center text-sm text-muted-foreground py-12">No global events found.</p>;
  }

  return (
    <div className="space-y-3">
      {events.map(event => {
        const isPast = event.end_date && isBefore(parseISO(event.end_date), new Date());
        return (
          <Card key={event.id} className="bg-card border-border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h4 className="text-sm font-semibold text-foreground truncate">{event.name}</h4>
                  <Badge className={`text-[9px] border-0 ${event.is_active && !isPast ? 'bg-sanctum-green/20 text-sanctum-green' : 'bg-muted text-muted-foreground'}`}>
                    {isPast ? 'ended' : event.is_active ? 'active' : 'inactive'}
                  </Badge>
                  <Badge className="text-[9px] border-0 bg-sanctum-gold/20 text-sanctum-gold">{(event.event_type || '').replace('_', ' ')}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">by {event.creator_name} · {(event.total_contributed || 0).toLocaleString()}/{(event.target_value || 0).toLocaleString()}</p>
                {event.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{event.description}</p>}
                {event.end_date && <p className="text-xs text-muted-foreground mt-0.5">Ends {format(parseISO(event.end_date), 'MMM d, yyyy')}</p>}
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button size="icon" variant="ghost" className={`h-8 w-8 ${event.is_active ? 'text-sanctum-gold' : 'text-sanctum-green'}`} onClick={() => toggleActive(event)} title={event.is_active ? 'Deactivate' : 'Activate'}>
                  <Power className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleDelete(event)} title="Remove">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}