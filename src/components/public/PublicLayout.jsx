import React from 'react';
import { Outlet } from 'react-router-dom';
import PublicNav from './PublicNav';
import PublicFooter from './PublicFooter';
import { usePublicAuthRedirect } from '@/hooks/usePublicAuthRedirect';

export default function PublicLayout() {
  const checkingAuth = usePublicAuthRedirect();

  if (checkingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-muted border-t-sanctum-green rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Entering The Sanctum...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}