import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Trash2, Search, Mail, MailOpen, Archive, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await db.entities.ContactMessage.filter({}, '-created_date', 500);
      setMessages(data);
    } catch (e) {
      console.error('Failed to load messages:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (msg, status) => {
    try {
      await db.entities.ContactMessage.update(msg.id, { status });
      toast.success(`Message marked as ${status}`);
      load();
    } catch (e) {
      toast.error('Failed to update message');
    }
  };

  const handleDelete = async (msg) => {
    if (!confirm(`Delete message from ${msg.name}?`)) return;
    try {
      await db.entities.ContactMessage.delete(msg.id);
      toast.success('Message deleted');
      load();
    } catch (e) {
      toast.error('Failed to delete message');
    }
  };

  const filtered = messages.filter(m =>
    !search ||
    m.name?.toLowerCase().includes(search.toLowerCase()) ||
    m.email?.toLowerCase().includes(search.toLowerCase()) ||
    m.message?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" /></div>;
  }

  return (
    <div>
      <div className="relative mb-4">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, or message..." className="bg-muted pl-9" />
      </div>

      {filtered.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground py-12">No messages found.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(msg => (
            <Card key={msg.id} className="bg-card border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h4 className="text-sm font-semibold text-foreground truncate">{msg.name}</h4>
                    <Badge className={`text-[9px] border-0 ${
                      msg.status === 'new' ? 'bg-sanctum-green/20 text-sanctum-green' :
                      msg.status === 'read' ? 'bg-sanctum-blue/20 text-sanctum-blue' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {msg.status}
                    </Badge>
                  </div>
                  <a href={`mailto:${msg.email}`} className="text-xs text-sanctum-green hover:underline">{msg.email}</a>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(msg.created_date).toLocaleString()}</p>
                  <p className="text-sm text-foreground mt-2 whitespace-pre-wrap">{msg.message}</p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {msg.status === 'new' && (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-sanctum-blue" onClick={() => updateStatus(msg, 'read')} title="Mark as read">
                      <MailOpen className="w-4 h-4" />
                    </Button>
                  )}
                  {msg.status !== 'archived' && (
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={() => updateStatus(msg, 'archived')} title="Archive">
                      <Archive className="w-4 h-4" />
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleDelete(msg)} title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}