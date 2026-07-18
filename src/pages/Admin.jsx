import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { Navigate } from 'react-router-dom';
import { Shield, FileText, Globe, Zap, ShieldAlert, Users, LayoutDashboard, Mail } from 'lucide-react';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminPosts from '@/components/admin/AdminPosts';
import AdminEvents from '@/components/admin/AdminEvents';
import AdminPrompts from '@/components/admin/AdminPrompts';
import AdminModerationLogs from '@/components/admin/AdminModerationLogs';
import AdminUsers from '@/components/admin/AdminUsers';
import AdminMessages from '@/components/admin/AdminMessages';

const TABS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'posts', label: 'Posts', icon: FileText },
  { key: 'events', label: 'Events', icon: Globe },
  { key: 'prompts', label: 'Prompts', icon: Zap },
  { key: 'moderation', label: 'Moderation', icon: ShieldAlert },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'messages', label: 'Messages', icon: Mail },
];

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');

  // Only users with the admin role can access this page
  if (user && user.role !== 'admin') {
    return <Navigate to="/Home" replace />;
  }
  if (!user) {
    return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" /></div>;
  }

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-sanctum-purple/20 flex items-center justify-center">
          <Shield className="w-5 h-5 text-sanctum-purple" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">Manage all content, moderation, and users</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 border-b border-border overflow-x-auto">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap ${
              tab === key
                ? 'border-sanctum-purple text-sanctum-purple'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'overview' && <AdminOverview />}
      {tab === 'posts' && <AdminPosts />}
      {tab === 'events' && <AdminEvents />}
      {tab === 'prompts' && <AdminPrompts />}
      {tab === 'moderation' && <AdminModerationLogs />}
      {tab === 'users' && <AdminUsers />}
      {tab === 'messages' && <AdminMessages />}
    </div>
  );
}