import React, { useEffect } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { useToast } from '@/components/ui/use-toast';

export default function StreakNotificationToast() {
  const { streakNotification, setStreakNotification } = useSanctum();
  const { toast } = useToast();

  useEffect(() => {
    if (!streakNotification) return;

    const isBreak = streakNotification.type === 'break';

    toast({
      title: `${streakNotification.emoji} ${streakNotification.title}`,
      description: streakNotification.body,
      duration: isBreak ? 8000 : 6000,
      variant: isBreak ? 'destructive' : 'default',
    });

    // Clear after showing
    setStreakNotification(null);
  }, [streakNotification]);

  return null;
}