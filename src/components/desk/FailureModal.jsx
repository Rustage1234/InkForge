import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, LogOut } from 'lucide-react';

export default function FailureModal({ open, onAddTime, onExit }) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="bg-card border-border text-foreground max-w-sm" hideClose>
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold text-sanctum-red flex items-center justify-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Goal Not Met
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <p className="text-center text-muted-foreground text-sm">
            Time's up but you haven't reached your word goal. Would you like to continue?
          </p>

          <div className="space-y-2">
            <Button onClick={onAddTime} className="w-full bg-sanctum-blue hover:bg-sanctum-blue/90 text-white">
              <Clock className="w-4 h-4 mr-2" /> Add 5 Minutes
            </Button>
            <Button onClick={onExit} variant="outline" className="w-full border-border text-muted-foreground">
              <LogOut className="w-4 h-4 mr-2" /> End Session
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}