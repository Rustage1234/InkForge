import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSanctum } from '@/lib/SanctumContext';
import { useAuth } from '@/lib/AuthContext';
import { getLevelFromXP } from '@/lib/gameConfig';
import { PenLine, FolderOpen, Upload, History, Cpu, ShoppingBag, Trophy, Globe, CalendarCheck, Package, BookOpen, User, Wifi, WifiOff, Home, Users, Lock, Shield } from 'lucide-react';
import NotificationBell from '@/components/notifications/NotificationBell';
import { motion } from 'framer-motion';
import { Progress } from '@/components/ui/progress';
import { useOnlineStatus } from '@/lib/useOnlineStatus';

const NAV_ITEMS = [
  { path: '/Home', label: 'Home', icon: Home },
  { path: '/Desk', label: 'Desk', icon: PenLine },
  { path: '/Projects', label: 'Projects', icon: FolderOpen },
  { path: '/WorldBuilding', label: 'World Anvil', icon: Globe },
  { path: '/Community', label: 'Community', icon: Users },
  { path: '/Versions', label: 'Versions', icon: History },
  { path: '/Engine', label: 'Engine', icon: Cpu },
  { path: '/Import', label: 'Import', icon: Upload },
  { path: '/Publishing', label: 'Publish', icon: BookOpen },
  { path: '/Shop', label: 'Shop', icon: ShoppingBag },
  { path: '/Inventory', label: 'Inventory', icon: Package },
  { path: '/Achievements', label: 'Achievements', icon: Trophy },
  { path: '/Challenges', label: 'Challenges', icon: CalendarCheck },
];

export default function Sidebar() {
  const location = useLocation();
  const { profile, sessionActive } = useSanctum();
  const { user } = useAuth();
  const { isOnline, pendingCount } = useOnlineStatus();
  const isAdmin = user?.role === 'admin';

  const navItems = isAdmin
    ? [...NAV_ITEMS, { path: '/Admin', label: 'Admin', icon: Shield }]
    : NAV_ITEMS;

  const levelInfo = profile ? getLevelFromXP(profile.xp || 0) : { level: 1, currentXP: 0, xpNeeded: 100 };
  const xpPercent = levelInfo.xpNeeded > 0 ? (levelInfo.currentXP / levelInfo.xpNeeded) * 100 : 0;

  // Collapse to icon-only when on the Desk page
  const collapsed = location.pathname === '/Desk';

  return (
    <aside className={`hidden lg:flex fixed left-0 top-0 h-full ${collapsed ? 'w-16' : 'w-56'} bg-sidebar border-r border-sidebar-border flex-col z-40 transition-all duration-300`}>
      {/* Navigation */}
      <nav className="flex-1 px-2 flex flex-col justify-evenly overflow-hidden">
        {navItems.map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path;
          return (
            <Link key={path} to={path}>
              <motion.div
                whileHover={{ x: 2 }}
                className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sanctum-green/10 text-sanctum-green'
                    : 'text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span>{label}</span>}
                {isActive && !collapsed && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sanctum-green" />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* Profile Card */}
      <div className="border-t border-sidebar-border">
        {/* Notification bell above avatar */}
        <div className={`flex items-center px-3 pt-1 gap-2 ${collapsed ? 'justify-center' : 'justify-end'}`}>
          <div title={isOnline ? (pendingCount > 0 ? `${pendingCount} pending sync` : 'Online') : 'Offline'}
            className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? (pendingCount > 0 ? 'bg-sanctum-gold' : 'bg-sanctum-green') : 'bg-sanctum-red'}`}
          />
          <NotificationBell />
          {!collapsed && (
            <button
              title="Lock Sanctum"
              onClick={() => window.dispatchEvent(new CustomEvent('sanctum-lock'))}
              className="text-muted-foreground hover:text-sanctum-purple transition-colors"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
        <Link to="/Dashboard">
          <div className="p-2 hover:bg-sidebar-accent transition-colors">
            {/* Collapsed or small screen: icon-only avatar */}
            <div className={`flex items-center justify-center mb-1 ${collapsed ? 'flex' : 'hidden'}`}>
              <div className="w-8 h-8 rounded-full overflow-hidden bg-muted flex items-center justify-center">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
            </div>
            {!collapsed && (
              <div className="flex items-center gap-3 mb-1">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{profile?.display_name || 'Writer'}</p>
                  <span className="text-xs font-semibold text-sanctum-purple">LVL {levelInfo.level}</span>
                </div>
              </div>
            )}
            {!collapsed && (
              <div className="block">
                <Progress value={xpPercent} className="h-1.5 bg-muted [&>div]:bg-sanctum-purple" />
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-sanctum-gold font-mono">{profile?.currency || 0} ¤</span>
                  <span className="text-xs text-sanctum-red">🔥 {profile?.streak || 0}</span>
                </div>
              </div>
            )}
          </div>
        </Link>
      </div>
    </aside>
  );
}