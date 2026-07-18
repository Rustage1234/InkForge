import db from '@/api/base44Client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, X, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Generates a 6-digit code and sends it via email
async function sendVerificationCode(toEmail, code) {
  await db.integrations.Core.SendEmail({
    to: toEmail,
    subject: 'Your Sanctum Email Verification Code',
    body: `Your verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not request this, ignore this email.\n\n— The Sanctum`,
  });
}

export default function ChangeEmailModal({ currentEmail, onSave, onClose, title = 'Change Notification Email' }) {
  const [step, setStep] = useState('input'); // 'input' | 'verify' | 'done'
  const [newEmail, setNewEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentCode, setSentCode] = useState('');
  const [codeExpiry, setCodeExpiry] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (!newEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    setError('');
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(generated);
    setCodeExpiry(Date.now() + 10 * 60 * 1000);
    try {
      await sendVerificationCode(newEmail.trim(), generated);
    } catch {
      setError('Failed to send email. Please try again.');
      setLoading(false);
      return;
    }
    setLoading(false);
    setStep('verify');
  };

  const handleVerify = () => {
    if (Date.now() > codeExpiry) {
      setError('Code expired. Please request a new one.');
      return;
    }
    if (code.trim() !== sentCode) {
      setError('Incorrect code. Please try again.');
      return;
    }
    setError('');
    setStep('done');
    onSave(newEmail.trim());
  };

  const handleResend = async () => {
    setLoading(true);
    setError('');
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(generated);
    setCodeExpiry(Date.now() + 10 * 60 * 1000);
    try {
      await sendVerificationCode(newEmail.trim(), generated);
    } catch {
      setError('Failed to send email. Please try again.');
    }
    setLoading(false);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 16 }}
          transition={{ type: 'spring', damping: 22, stiffness: 300 }}
          className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-sanctum-green" />
              <h2 className="text-sm font-semibold text-foreground">{title}</h2>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5">
            {step === 'input' && (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Currently: <span className="text-foreground font-mono">{currentEmail}</span>
                </p>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">New Email Address</label>
                  <Input
                    type="email"
                    value={newEmail}
                    onChange={e => { setNewEmail(e.target.value); setError(''); }}
                    placeholder="you@example.com"
                    className="bg-background"
                    onKeyDown={e => e.key === 'Enter' && handleSendCode()}
                  />
                </div>
                {error && <p className="text-xs text-destructive">{error}</p>}
                <Button
                  onClick={handleSendCode}
                  disabled={loading || !newEmail.trim()}
                  className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-black font-semibold gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  Send Verification Code
                </Button>
              </div>
            )}

            {step === 'verify' && (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  A 6-digit code was sent to <span className="text-sanctum-green font-mono">{newEmail}</span>. Enter it below.
                </p>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Verification Code</label>
                  <Input
                    value={code}
                    onChange={e => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                    placeholder="000000"
                    className="bg-background font-mono text-center text-lg tracking-widest"
                    maxLength={6}
                    onKeyDown={e => e.key === 'Enter' && handleVerify()}
                  />
                </div>
                {error && <p className="text-xs text-destructive">{error}</p>}
                <Button
                  onClick={handleVerify}
                  disabled={code.length < 6}
                  className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-black font-semibold gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Confirm
                </Button>
                <button
                  onClick={handleResend}
                  disabled={loading}
                  className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-1"
                >
                  {loading ? 'Resending...' : 'Resend code'}
                </button>
              </div>
            )}

            {step === 'done' && (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-sanctum-green mx-auto" />
                <p className="text-sm font-medium text-foreground">Email updated!</p>
                <p className="text-xs text-muted-foreground">{newEmail} is now your active email.</p>
                <Button onClick={onClose} className="w-full mt-4 bg-sanctum-green hover:bg-sanctum-green/90 text-black font-semibold">Done</Button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}