import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const LIVE_URL = 'https://inkantation.base44.app';
const STORAGE_KEY = 'inkforge_dev_synced_token';

/**
 * Dev-only helper. Base44's hosted login can't redirect back to
 * localhost, so this widget lets you log in on the live site once,
 * paste the resulting access token, and sync it into your local
 * session without leaving localhost afterward.
 *
 * The pasted token is remembered (STORAGE_KEY) so on future visits
 * you just hit "Re-sync" instead of re-pasting. If the token has
 * expired or was wrong, a small "change it here" link lets you
 * paste a fresh one.
 *
 * Only renders in `npm run dev` (import.meta.env.DEV) — stripped
 * out of production builds automatically.
 */
export default function DevAuthSync() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [token, setToken] = useState('');
  const [savedToken, setSavedToken] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setSavedToken(stored);
  }, []);

  const applyToken = (value) => {
    base44.setToken(value);
    localStorage.setItem(STORAGE_KEY, value);
    setSavedToken(value);
    setStatus({ type: 'success', message: 'Token synced. Reloading…' });
    setTimeout(() => window.location.reload(), 600);
  };

  const handleSync = () => {
    const trimmed = token.trim();
    if (!trimmed) {
      setStatus({ type: 'error', message: 'Paste a token first.' });
      return;
    }
    try {
      applyToken(trimmed);
    } catch (e) {
      setStatus({ type: 'error', message: 'Could not set token.' });
    }
  };

  const handleResync = () => {
    if (!savedToken) return;
    try {
      applyToken(savedToken);
    } catch (e) {
      setStatus({ type: 'error', message: 'Could not set token.' });
    }
  };

  const handleClear = () => {
    localStorage.removeItem('base44_access_token');
    localStorage.removeItem('token');
    localStorage.removeItem(STORAGE_KEY);
    setSavedToken(null);
    setToken('');
    setStatus({ type: 'success', message: 'Local session cleared. Reloading…' });
    setTimeout(() => window.location.reload(), 600);
  };

  const boxStyle = {
    position: 'fixed', bottom: 16, right: 16, zIndex: 9999,
    width: 320, padding: 16, borderRadius: 12, border: '1px solid #333',
    background: '#0a0a0a', color: '#eee', fontFamily: 'monospace', fontSize: 12,
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
  };

  // Collapsed, but a token has already been synced once before:
  // show just a "Re-sync" button + a small grey "wrong code?" link.
  if (!open && savedToken && !editing) {
    return (
      <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 9999, textAlign: 'right' }}>
        <button
          onClick={handleResync}
          style={{
            padding: '8px 12px', borderRadius: 8, border: '1px solid #444',
            background: '#111', color: '#0f0', fontSize: 12, fontFamily: 'monospace',
            cursor: 'pointer', opacity: 0.85, display: 'block', marginLeft: 'auto',
          }}
          title="Re-apply your saved dev auth token"
        >
          🔑 Re-sync
        </button>
        <button
          onClick={() => { setEditing(true); setOpen(true); }}
          style={{
            marginTop: 4, background: 'none', border: 'none', color: '#666',
            fontFamily: 'monospace', fontSize: 10, cursor: 'pointer', padding: 2,
          }}
        >
          wrong code? change it here
        </button>
      </div>
    );
  }

  // Fully collapsed, no token saved yet.
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed', bottom: 16, right: 16, zIndex: 9999,
          padding: '8px 12px', borderRadius: 8, border: '1px solid #444',
          background: '#111', color: '#0f0', fontSize: 12, fontFamily: 'monospace',
          cursor: 'pointer', opacity: 0.75,
        }}
        title="Dev-only: sync auth token from live site"
      >
        🔑 dev auth
      </button>
    );
  }

  // Expanded panel — first-time entry, or editing an existing token.
  return (
    <div style={boxStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <strong style={{ color: '#0f0' }}>Dev Auth Sync</strong>
        <button
          onClick={() => { setOpen(false); setEditing(false); setStatus(null); }}
          style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <p style={{ opacity: 0.7, marginBottom: 10, lineHeight: 1.4 }}>
        Base44 login can't redirect back to localhost. Log in on the live
        site, then paste your token here.
      </p>

      <a
        href={LIVE_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'block', textAlign: 'center', marginBottom: 10,
          padding: '6px 0', borderRadius: 6, border: '1px solid #0f0',
          color: '#0f0', textDecoration: 'none',
        }}
      >
        1. Open live site to log in ↗
      </a>

      <p style={{ opacity: 0.6, marginBottom: 6 }}>
        2. DevTools → Application → Local Storage → copy <code>base44_access_token</code>
      </p>

      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="paste token here"
        rows={2}
        style={{
          width: '100%', marginBottom: 8, padding: 6, borderRadius: 6,
          background: '#111', color: '#eee', border: '1px solid #333',
          fontFamily: 'monospace', fontSize: 11, resize: 'vertical',
        }}
      />

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={handleSync}
          style={{
            flex: 1, padding: '6px 0', borderRadius: 6, border: 'none',
            background: '#0f0', color: '#000', cursor: 'pointer', fontWeight: 'bold',
          }}
        >
          Sync token
        </button>
        <button
          onClick={handleClear}
          style={{
            padding: '6px 10px', borderRadius: 6, border: '1px solid #444',
            background: 'none', color: '#888', cursor: 'pointer',
          }}
        >
          Clear
        </button>
      </div>

      {status && (
        <p style={{ marginTop: 8, color: status.type === 'error' ? '#f55' : '#0f0' }}>
          {status.message}
        </p>
      )}
    </div>
  );
}
