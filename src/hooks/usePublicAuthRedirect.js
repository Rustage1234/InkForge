import db from '@/api/base44Client';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Checks if the current visitor is authenticated.
 * If they are, redirects them to /Home (which routes through the vault lock screen).
 * Returns `true` while the auth check is in-flight, `false` once resolved (and not authenticated).
 */
export function usePublicAuthRedirect() {
  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let cancelled = false;
    db.auth.isAuthenticated().then((authed) => {
      if (cancelled) return;
      if (authed) {
        navigate('/Home', { replace: true });
      } else {
        setCheckingAuth(false);
      }
    }).catch(() => {
      if (!cancelled) setCheckingAuth(false);
    });
    return () => { cancelled = true; };
  }, [navigate]);

  return checkingAuth;
}