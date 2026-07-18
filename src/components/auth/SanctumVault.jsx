import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Eye, EyeOff, Shield, KeyRound, Mail, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { toast } from 'sonner';

// Simple hash for PIN storage (not cryptographic, just obfuscation)
function hashPin(pin) {
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    hash = ((hash << 5) - hash) + pin.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

function generateResetCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export default function SanctumVault({ onUnlocked }) {
  const [mode, setMode] = useState('loading'); // 'create' | 'enter' | 'forgot' | 'reset'
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [show, setShow] = useState(false);
  const [storedHash, setStoredHash] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [sentCode, setSentCode] = useState('');
  const [sending, setSending] = useState(false);
  const [enteredCode, setEnteredCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);
  const [lockoutEnd, setLockoutEnd] = useState(null); // timestamp ms
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const MAX_ATTEMPTS = 5;
  const LOCKOUT_SECONDS = 60;

  // On init, also restore any active lockout from localStorage
  const restoreLockout = (email) => {
    const stored = localStorage.getItem(`sanctum_lockout_${email}`);
    if (stored) {
      const end = parseInt(stored, 10);
      if (end > Date.now()) {
        setLocked(true);
        setLockoutEnd(end);
        setLockSecondsLeft(Math.ceil((end - Date.now()) / 1000));
      } else {
        localStorage.removeItem(`sanctum_lockout_${email}`);
      }
    }
  };

  // Countdown ticker while locked
  useEffect(() => {
    if (!lockoutEnd) return;
    const tick = setInterval(() => {
      const remaining = Math.ceil((lockoutEnd - Date.now()) / 1000);
      if (remaining <= 0) {
        setLocked(false);
        setLockoutEnd(null);
        setLockSecondsLeft(0);
        setAttempts(0);
        setPinError('');
        localStorage.removeItem(`sanctum_lockout_${userEmail}`);
        clearInterval(tick);
      } else {
        setLockSecondsLeft(remaining);
      }
    }, 500);
    return () => clearInterval(tick);
  }, [lockoutEnd, userEmail]);

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    const user = await db.auth.me();
    setUserEmail(user.email || '');
    const saved = localStorage.getItem(`sanctum_pin_${user.email}`);
    if (saved) {
      setStoredHash(saved);
      setMode('enter');
      restoreLockout(user.email);
    } else {
      setMode('create');
    }
  };

  const handleCreate = async () => {
    if (pin.length < 4) { toast.error('PIN must be at least 4 characters'); return; }
    if (pin !== confirmPin) { setPinError('PINs do not match'); return; }
    setPinError('');
    localStorage.setItem(`sanctum_pin_${userEmail}`, hashPin(pin));
    toast.success('Vault secured! Welcome to The Sanctum.');
    onUnlocked();
  };

  const handleEnter = () => {
    if (locked) return;
    if (hashPin(pin) === storedHash) {
      onUnlocked();
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      setPin('');
      if (newAttempts >= MAX_ATTEMPTS) {
        setLocked(true);
        const end = Date.now() + LOCKOUT_SECONDS * 1000;
        setLockoutEnd(end);
        setLockSecondsLeft(LOCKOUT_SECONDS);
        localStorage.setItem(`sanctum_lockout_${userEmail}`, String(end));
        setPinError(`Too many failed attempts. Vault locked for ${LOCKOUT_SECONDS} seconds.`);
        // Send security alert email
        db.integrations.Core.SendEmail({
          to: userEmail,
          subject: 'The Sanctum — Failed Vault Access',
          body: `Someone made ${MAX_ATTEMPTS} failed attempts to enter your Sanctum vault and has been locked out for ${LOCKOUT_SECONDS} seconds.<br/><br/>If this wasn't you, consider changing your PIN immediately via the "Forgot PIN" option.`
        });
      } else {
        setPinError(`Incorrect PIN. ${MAX_ATTEMPTS - newAttempts} attempt${MAX_ATTEMPTS - newAttempts === 1 ? '' : 's'} remaining.`);
      }
    }
  };

  const RESET_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes

  const handleSendReset = async () => {
    setSending(true);
    setPinError('');
    const code = generateResetCode();
    // Persist hashed code with expiration so it survives page refreshes
    const resetData = JSON.stringify({ hash: hashPin(code), expiresAt: Date.now() + RESET_CODE_TTL_MS });
    localStorage.setItem(`sanctum_reset_code_${userEmail}`, resetData);
    setSentCode(code);
    setEnteredCode('');
    setNewPin('');
    try {
      await db.integrations.Core.SendEmail({
        to: userEmail,
        subject: 'The Sanctum — Vault Reset Code',
        body: `Your InkForge Vault reset code is: <strong>${code}</strong><br/><br/>Enter this code in the app along with your new PIN to regain access.<br/><br/>This code is valid for 10 minutes. Do not share it with anyone.<br/><br/>If you did not request this, you can safely ignore this email.`
      });
    } catch (e) {
      setSending(false);
      setPinError('Failed to send reset code. Please try again.');
      return;
    }
    setSending(false);
    setMode('reset');
    toast.success('Reset code sent to ' + userEmail);
  };

  const handleReset = () => {
    setPinError('');
    // Read hashed code from localStorage (survives page refresh)
    const stored = localStorage.getItem(`sanctum_reset_code_${userEmail}`);
    if (!stored) {
      setPinError('Reset code expired or not requested. Please request a new code.');
      setMode('forgot');
      return;
    }
    let hash, expiresAt;
    try {
      ({ hash, expiresAt } = JSON.parse(stored));
    } catch {
      localStorage.removeItem(`sanctum_reset_code_${userEmail}`);
      setPinError('Invalid reset code. Please request a new one.');
      setMode('forgot');
      return;
    }
    if (Date.now() > expiresAt) {
      localStorage.removeItem(`sanctum_reset_code_${userEmail}`);
      setPinError('Reset code has expired. Please request a new one.');
      setMode('forgot');
      return;
    }
    if (hashPin(enteredCode) !== hash) { setPinError('Invalid reset code'); return; }
    if (newPin.length < 4) { setPinError('PIN must be at least 4 characters'); return; }
    localStorage.setItem(`sanctum_pin_${userEmail}`, hashPin(newPin));
    localStorage.removeItem(`sanctum_reset_code_${userEmail}`);
    localStorage.removeItem(`sanctum_lockout_${userEmail}`);
    setLocked(false);
    setLockoutEnd(null);
    setLockSecondsLeft(0);
    setAttempts(0);
    setPinError('');
    toast.success('Vault PIN reset!');
    onUnlocked();
  };

  const handleKeyDown = (e, action) => {
    if (e.key === 'Enter') action();
  };

  if (mode === 'loading') {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center p-4 z-[200]">
      {/* Ambient glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-sanctum-purple/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/2 -translate-x-1/2 w-64 h-64 bg-sanctum-green/5 rounded-full blur-3xl" />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -24, scale: 0.97 }}
          transition={{ duration: 0.25 }}
          className="relative w-full max-w-sm"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-sanctum-purple/10 border border-sanctum-purple/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
              {mode === 'create' ? <Shield className="w-8 h-8 text-sanctum-purple" /> :
               mode === 'enter' ? <Lock className="w-8 h-8 text-sanctum-purple" /> :
               <KeyRound className="w-8 h-8 text-sanctum-gold" />}
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {mode === 'create' && 'Secure The Vault'}
              {mode === 'enter' && 'Enter The Sanctum'}
              {mode === 'forgot' && 'Reset Your Vault'}
              {mode === 'reset' && 'Enter Reset Code'}
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              {mode === 'create' && 'Create a PIN to protect your writing space'}
              {mode === 'enter' && 'Your vault is locked. Enter your PIN.'}
              {mode === 'forgot' && `A reset code will be sent to ${userEmail}`}
              {mode === 'reset' && `Enter the 6-digit code sent to ${userEmail}`}
            </p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            {/* CREATE MODE */}
            {mode === 'create' && (
              <>
                <PinInput label="Create PIN" value={pin} onChange={e => { setPin(e); setPinError(''); }} show={show} setShow={setShow}
                  onKeyDown={(e) => handleKeyDown(e, handleCreate)} />
                <PinInput label="Confirm PIN" value={confirmPin} onChange={e => { setConfirmPin(e); setPinError(''); }} show={show} setShow={setShow}
                  onKeyDown={(e) => handleKeyDown(e, handleCreate)} />
                {pinError && (
                  <p className="text-xs text-sanctum-red font-medium text-center">{pinError}</p>
                )}
                <Button onClick={handleCreate} className="w-full bg-sanctum-purple hover:bg-sanctum-purple/90 text-white mt-2">
                  Lock Vault & Enter
                </Button>
              </>
            )}

            {/* ENTER MODE */}
            {mode === 'enter' && (
              <>
                <PinInput label="Your PIN" value={pin} onChange={v => { setPin(v); setPinError(''); }} show={show} setShow={setShow}
                  onKeyDown={(e) => handleKeyDown(e, handleEnter)} disabled={locked} />
                {pinError && (
                  <p className={`text-xs font-medium text-center ${locked ? 'text-sanctum-red' : 'text-sanctum-gold'}`}>{pinError}</p>
                )}
                <Button onClick={handleEnter} disabled={locked} className="w-full bg-sanctum-purple hover:bg-sanctum-purple/90 text-white disabled:opacity-50">
                  {locked ? `Locked (${lockSecondsLeft}s)` : 'Unlock'}
                </Button>
                <button onClick={() => { setMode('forgot'); setPinError(''); setAttempts(0); setLocked(false); }} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center pt-1">
                  Forgot PIN?
                </button>
              </>
            )}

            {/* FORGOT MODE */}
            {mode === 'forgot' && (
              <>
                <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{userEmail}</span>
                </div>
                {pinError && (
                  <p className="text-xs text-sanctum-red font-medium text-center">{pinError}</p>
                )}
                <Button onClick={handleSendReset} disabled={sending} className="w-full bg-sanctum-gold hover:bg-sanctum-gold/90 text-background">
                  {sending ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Sending...</> : 'Send Reset Code'}
                </Button>
                <button onClick={() => { setMode('enter'); setSentCode(''); setEnteredCode(''); setNewPin(''); setPinError(''); }} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center pt-1">
                  ← Back to login
                </button>
              </>
            )}

            {/* RESET MODE */}
            {mode === 'reset' && (
              <>
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">6-Digit Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={enteredCode}
                    onChange={e => { setEnteredCode(e.target.value.replace(/\D/g, '')); setPinError(''); }}
                    className="w-full bg-muted border border-border rounded-lg px-4 py-2.5 text-center text-xl font-mono tracking-[0.5em] text-foreground outline-none focus:border-sanctum-gold"
                    placeholder="000000"
                  />
                </div>
                <PinInput label="New PIN" value={newPin} onChange={e => { setNewPin(e); setPinError(''); }} show={show} setShow={setShow}
                  onKeyDown={(e) => handleKeyDown(e, handleReset)} />
                {pinError && (
                  <p className="text-xs text-sanctum-red font-medium text-center">{pinError}</p>
                )}
                <Button onClick={handleReset} className="w-full bg-sanctum-gold hover:bg-sanctum-gold/90 text-background">
                  Reset & Enter
                </Button>
                <button onClick={() => { setMode('forgot'); setEnteredCode(''); setNewPin(''); setSentCode(''); setPinError(''); }} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center pt-1">
                  ← Resend code
                </button>
              </>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function PinInput({ label, value, onChange, show, setShow, onKeyDown }) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1.5 block">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value.replace(/\D/g, ''))}
          onKeyDown={onKeyDown}
          className="w-full bg-muted border border-border rounded-lg px-4 py-2.5 text-foreground outline-none focus:border-sanctum-purple transition-colors pr-10 font-mono tracking-widest [&::-ms-reveal]:hidden [&::-webkit-contacts-auto-fill-button]:hidden"
          style={{ WebkitAppearance: 'none' }}
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}