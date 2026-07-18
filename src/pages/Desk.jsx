import React from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import SessionSetup from '@/components/desk/SessionSetup';
import { useLocation } from 'react-router-dom';

export default function Desk() {
  const { sessionConfig, setSessionConfig, setEditorKey } = useSanctum();
  const location = useLocation();
  const initialProjectId = location.state?.openProjectId || null;

  const handleStart = (config) => {
    setEditorKey(k => k + 1);
    setSessionConfig(config);
  };

  if (sessionConfig) {
    return <div className="h-screen bg-background" />;
  }

  return (
    <div className="h-screen bg-background flex items-center justify-center p-6">
      <SessionSetup onStart={handleStart} initialProjectId={initialProjectId} />
    </div>
  );
}