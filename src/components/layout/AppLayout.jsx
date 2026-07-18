import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import BottomNav from '@/components/layout/BottomNav';
import LockdownBar from '@/components/layout/LockdownBar';
import SyncStatusBar from '@/components/layout/SyncStatusBar';
import { useSanctum } from '@/lib/SanctumContext';
import { useLocation } from 'react-router-dom';
import WritingEditor from '@/components/desk/WritingEditor';
import SessionCompleteModal from '@/components/desk/SessionCompleteModal';
import FailureModal from '@/components/desk/FailureModal';
import { useOnlineStatus } from '@/lib/useOnlineStatus';
import EmailOptInModal from '@/components/notifications/EmailOptInModal';
import StreakNotificationToast from '@/components/notifications/StreakNotificationToast';
import { hasSeenEmailPrompt, markEmailPromptSeen, saveEmailPrefs } from '@/lib/emailNotifications';

import { saveLocal } from '@/lib/autosave';
import { syncBundleToDb, getUnsyncedVersions } from '@/lib/localVersions';

export default function AppLayout() {
  const location = useLocation();
  const {
    sessionConfig, setSessionConfig,
    extraTime, setExtraTime,
    editorKey, setEditorKey,
    showComplete, setShowComplete,
    showFailure, setShowFailure,
    sessionResults, setSessionResults,
    pendingSessionData, setPendingSessionData,
    completeSession,
    profile, updateProfile,
  } = useSanctum();

  const { isOnline, isSyncing, pendingCount, lastSynced, sync } = useOnlineStatus();
  const onDesk = location.pathname === '/Desk';
  const collapsed = onDesk;

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  // Global 10-min sync: bundle unsynced local versions → DB, regardless of session state
  useEffect(() => {
    let currentUser = null;
    db.auth.me().then(u => { currentUser = u; }).catch(() => {});

    const runSync = async () => {
      if (!currentUser?.email) {
        try { currentUser = await db.auth.me(); } catch { return; }
      }
      // Get all accessible projects (owned + shared)
      const projects = await db.entities.Project.list('-created_date', 200).catch(() => []);
      const projectIds = ['default', ...(projects.map(p => p.id))];
      for (const pid of projectIds) {
        const unsynced = await getUnsyncedVersions(pid, 5).catch(() => []);
        if (unsynced.length > 0) {
          syncBundleToDb(pid, currentUser.email, db).catch(() => {});
        }
      }
    };

    // Run immediately on mount, then every 10 minutes
    runSync();
    const t = setInterval(runSync, 10 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (hasSeenEmailPrompt()) return;
    db.auth.me().then(user => {
      if (user?.email) {
        setUserEmail(user.email);
        setShowEmailModal(true);
      }
    }).catch(() => {});
  }, []);

  const handleEmailPrefs = (prefs) => {
    saveEmailPrefs(prefs);
    markEmailPromptSeen();
    setShowEmailModal(false);
  };

  const handleSessionEnd = async (data) => {
    setPendingSessionData(data);
    setSessionConfig(null);
    setShowComplete(true);
    try {
      const results = await completeSession(data);
      setSessionResults(results);
    } catch (e) {
      console.error('Session completion error:', e);
    }
  };

  const handleAddTime = (mins) => {
    // Preserve the latest session content into autosave BEFORE remounting,
    // so the new editor instance loads it back correctly.
    // pendingSessionData.html contains the content captured at session end.
    if (pendingSessionData?.html && pendingSessionData?.projectId !== undefined) {
      const pid = pendingSessionData.projectId || '';
      const words = pendingSessionData.wordsWritten || 0;
      saveLocal(pid, pendingSessionData.html, words);
    }
    setExtraTime(e => e + mins * 60);
    setShowComplete(false);
    setSessionConfig(prev => {
      if (!prev) return prev;
      return { ...prev, duration: prev.duration + mins };
    });
    setEditorKey(k => k + 1);
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <BottomNav />
      <div className={`flex flex-col flex-1 overflow-hidden relative transition-all duration-300 ${collapsed ? 'lg:ml-16' : 'lg:ml-56'}`}>
        <LockdownBar />
        <SyncStatusBar isOnline={isOnline} isSyncing={isSyncing} pendingCount={pendingCount} lastSynced={lastSynced} onSyncNow={sync} />

        <main className="flex-1 overflow-hidden">
          {sessionConfig && (
            <div className={`absolute inset-0 z-10 bg-background ${onDesk ? 'block' : 'hidden'}`}>
              <WritingEditor
                key={editorKey}
                config={sessionConfig}
                onEnd={handleSessionEnd}
                forcePaused={!onDesk}
              />
            </div>
          )}

          <div className={sessionConfig && onDesk ? 'invisible h-0 overflow-hidden' : 'h-full overflow-auto pb-16 lg:pb-0'}>
            <Outlet />
          </div>
        </main>

        {showComplete && pendingSessionData && (
          <SessionCompleteModal
            results={sessionResults}
            sessionData={pendingSessionData}
            onClose={() => { setShowComplete(false); setPendingSessionData(null); setSessionResults(null); }}
            onAddTime={handleAddTime}
            windowHours={profile?.strict_window_hours || 3}
            missedCount={profile?.missed_scheduled_sessions || 0}
            onConfirmSchedule={(isoString) => updateProfile({ next_scheduled_session: isoString })}
          />
        )}

        {showFailure && pendingSessionData && (
          <FailureModal
            sessionData={pendingSessionData}
            onClose={() => { setShowFailure(false); setPendingSessionData(null); }}
          />
        )}
      </div>

      {showEmailModal && (
        <EmailOptInModal userEmail={userEmail} onSave={handleEmailPrefs} />
      )}

      <StreakNotificationToast />
    </div>
  );
}