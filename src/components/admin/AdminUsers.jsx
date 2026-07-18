import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User as UserIcon, Loader2 } from 'lucide-react';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await db.entities.User.list();
        setUsers(data);
      } catch (e) {
        console.error('Failed to load users:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-blue rounded-full animate-spin" /></div>;
  }

  if (users.length === 0) {
    return <p className="text-center text-sm text-muted-foreground py-12">No users found.</p>;
  }

  return (
    <div className="space-y-2">
      {users.map(u => (
        <Card key={u.id} className="bg-card border-border p-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
            <UserIcon className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{u.full_name || u.email}</p>
            <p className="text-xs text-muted-foreground truncate">{u.email}</p>
          </div>
          <Badge className={`text-[9px] border-0 flex-shrink-0 ${u.role === 'admin' ? 'bg-sanctum-purple/20 text-sanctum-purple' : 'bg-muted text-muted-foreground'}`}>
            {u.role || 'user'}
          </Badge>
        </Card>
      ))}
    </div>
  );
}