import db from '@/api/base44Client';
import React, { useEffect, useState } from 'react';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShieldAlert, Loader2 } from 'lucide-react';

export default function AdminModerationLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await db.entities.ModerationLog.filter({}, '-created_date', 200);
        setLogs(data);
      } catch (e) {
        console.error('Failed to load logs:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-red rounded-full animate-spin" /></div>;
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <ShieldAlert className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">No moderation activity yet.</p>
      </div>
    );
  }

  const decisionColor = {
    block: 'bg-sanctum-red/20 text-sanctum-red',
    flag: 'bg-sanctum-gold/20 text-sanctum-gold',
    allow: 'bg-sanctum-green/20 text-sanctum-green',
  };

  return (
    <div className="space-y-2">
      {logs.map(log => (
        <Card key={log.id} className="bg-card border-border p-3">
          <div className="flex items-start gap-3">
            <Badge className={`text-[9px] border-0 flex-shrink-0 ${decisionColor[log.decision] || 'bg-muted text-muted-foreground'}`}>
              {log.decision}
            </Badge>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{log.title || '(no title)'}</p>
              <p className="text-xs text-muted-foreground mt-0.5">by {log.user_email}</p>
              {log.reason && <p className="text-xs text-muted-foreground mt-1">{log.reason}</p>}
              {log.categories?.length > 0 && (
                <div className="flex gap-1 flex-wrap mt-1">
                  {log.categories.map((c, i) => (
                    <Badge key={i} variant="outline" className="text-[9px] h-4">{c}</Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}