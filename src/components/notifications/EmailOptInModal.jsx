import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, BellOff, Mail, Flame, CalendarCheck, Trophy, X, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { requestPushPermission, isPushSupported } from '@/lib/pushNotifications';
import ChangeEmailModal from '@/components/account/ChangeEmailModal';
import { getEmailPrefs, saveEmailPrefs } from '@/lib/emailNotifications';

const NOTIFICATION_TYPES = [
  { id: 'daily_challenges', icon: CalendarCheck, label: 'Daily Challenge Reminders', description: 'Get a nudge each day so you never miss completing a challenge.' },
  { id: 'streak_at_risk', icon: Flame, label: 'Streak at Risk Alerts', description: "We'll warn you before midnight if your writing streak is about to break." },
  { id: 'achievements', icon: Trophy, label: 'Achievement Unlocked', description: "Celebrate every time you hit a new milestone — sent right to your inbox." },
];

export default function EmailOptInModal({ userEmail, onSave }) {
  const [selected, setSelected] = useState({ daily_challenges: true, streak_at_risk: true, achievements: true });
  const [step, setStep] = useState('ask'); // 'ask' | 'customize'
  const [notifEmail, setNotifEmail] = useState(userEmail);
  const [showEmailChange, setShowEmailChange] = useState(false);

  const toggle = (id) => setSelected(s => ({ ...s, [id]: !s[id] }));

  const handleAcceptAll = () => {
    if (isPushSupported()) requestPushPermission();
    onSave({ enabled: true, notif_email: notifEmail, ...Object.fromEntries(NOTIFICATION_TYPES.map(t => [t.id, true])) });
  };

  // After customizing, go back to 'ask' so user explicitly chooses yes/no
  const handleSaveCustom = () => {
    // Persist the selection for when they click yes on the ask screen
    setStep('ask');
  };

  const handleDecline = () => {
    onSave({ enabled: false, notif_email: notifEmail, daily_challenges: false, streak_at_risk: false, achievements: false });
  };

  const handleEmailSaved = (email) => {
    setNotifEmail(email);
    // Persist immediately in case user closes without finishing
    const prefs = getEmailPrefs() || {};
    saveEmailPrefs({ ...prefs, notif_email: email });
    setShowEmailChange(false);
  };

  return (
    <>
    {showEmailChange && (
      <ChangeEmailModal
        currentEmail={notifEmail}
        title="Change Notification Email"
        onSave={handleEmailSaved}
        onClose={() => setShowEmailChange(false)}
      />
    )}
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', damping: 22, stiffness: 300 }}
          className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        >
          {/* Header */}
          <div className="relative bg-gradient-to-br from-sanctum-green/10 to-sanctum-purple/10 p-8 text-center border-b border-border">
            <div className="w-16 h-16 rounded-2xl bg-sanctum-green/20 border border-sanctum-green/30 flex items-center justify-center mx-auto mb-4">
              <Bell className="w-8 h-8 text-sanctum-green" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-1">Never miss a beat</h2>
            <p className="text-sm text-muted-foreground">
              Want email reminders to keep your writing streak alive and your challenges on track?
            </p>
            <div className="flex items-center justify-center gap-1.5 mt-2">
              <p className="text-xs text-muted-foreground/60">Sent to: <span className="text-sanctum-green font-mono">{notifEmail}</span></p>
              <button onClick={() => setShowEmailChange(true)} className="text-muted-foreground/50 hover:text-sanctum-green transition-colors">
                <Pencil className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Body */}
          {step === 'ask' ? (
            <div className="p-6 flex flex-col gap-3">
              <Button
                onClick={handleAcceptAll}
                className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-white font-semibold h-11"
              >
                <Bell className="w-4 h-4 mr-2" /> Yes, keep me in the loop
              </Button>
              <Button
                variant="outline"
                onClick={() => setStep('customize')}
                className="w-full h-10 text-sm border-border"
              >
                Customize notifications
              </Button>
              <button
                onClick={handleDecline}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-1"
              >
                No thanks, I'll miss out
              </button>
            </div>
          ) : (
            <div className="p-6 flex flex-col gap-4">
              <p className="text-sm font-medium text-foreground mb-1">Choose what you want to hear about:</p>
              {NOTIFICATION_TYPES.map(({ id, icon: Icon, label, description }) => (
                <button
                  key={id}
                  onClick={() => toggle(id)}
                  className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                    selected[id]
                      ? 'border-sanctum-green/40 bg-sanctum-green/5'
                      : 'border-border bg-muted/30 opacity-60'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${selected[id] ? 'bg-sanctum-green/20' : 'bg-muted'}`}>
                    <Icon className={`w-4 h-4 ${selected[id] ? 'text-sanctum-green' : 'text-muted-foreground'}`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                  </div>
                  <div className={`ml-auto w-4 h-4 rounded-full border-2 flex-shrink-0 mt-1 transition-colors ${selected[id] ? 'bg-sanctum-green border-sanctum-green' : 'border-muted-foreground'}`} />
                </button>
              ))}
              <div className="flex gap-2 mt-2">
                <Button variant="outline" onClick={() => setStep('ask')} className="flex-1 h-9 text-sm">Back</Button>
                <Button onClick={handleSaveCustom} className="flex-1 h-9 text-sm bg-sanctum-green hover:bg-sanctum-green/90 text-white">Save preferences</Button>
              </div>
              <p className="text-xs text-muted-foreground text-center -mt-1">Your choices are saved. Click "Yes, keep me in the loop" to enable.</p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
    </>
  );
}