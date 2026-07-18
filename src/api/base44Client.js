import { createClient } from '@base44/sdk';

export const base44 = createClient({
  appId: import.meta.env.VITE_BASE44_APP_ID,
  appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL,
});

// Expose globally so components that read `globalThis.__B44_DB__` pick up
// the real client instead of falling back to their local no-op stub.
if (typeof globalThis !== 'undefined') {
  globalThis.__B44_DB__ = base44;
}

export const db = base44;
export default db;
