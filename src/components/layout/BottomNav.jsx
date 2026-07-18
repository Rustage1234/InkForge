import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSanctum } from '@/lib/SanctumContext';
import { useAuth } from '@/lib/AuthContext';
import { getLevelFromXP } from '@/lib/gameConfig';
import { PenLine, FolderOpen, History, Cpu, ShoppingBag, Trophy, Globe, CalendarCheck, Package, BookOpen, Upload, Home, MoreHorizontal, X, User, Flame, Users, Lock, Shield } from 'lucide-react';
import NotificationBell from '@/components/notifications/NotificationBell';
import { Progress } from '@/components/ui/progress';
import { motion, AnimatePresence } from 'framer-motion';

const NAV_ITEMS = [
  { path: '/Home', label: 'Home', icon: Home },
  { path: '/Desk', label: 'Desk', icon: PenLine },
  { path: '/Projects', label: 'Projects', icon: FolderOpen },
  { path: '/WorldBuilding', label: 'World', icon: Globe },
];

const MORE_ITEMS = [
  { path: '/Versions', label: 'Versions', icon: History },
  { path: '/Engine', label: 'Engine', icon: Cpu },
  { path: '/Import', label: 'Import', icon: Upload },
  { path: '/Community', label: 'Community', icon: Users },
  { path: '/Publishing', label: 'Publish', icon: BookOpen },
  { path: '/Shop', label: 'Shop', icon: ShoppingBag },
  { path: '/Inventory', label: 'Inventory', icon: Package },
  { path: '/Achievements', label: 'Achievements', icon: Trophy },
  { path: '/Challenges', label: 'Challenges', icon: CalendarCheck },
];
// Admin link is shown only for users with the admin role.

export default function BottomNav() {
  const location = useLocation();
  const { profile } = useSanctum();
  const { user } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const moreItems = isAdmin
    ? [...MORE_ITEMS, { path: '/Admin', label: 'Admin', icon: Shield }]
    : MORE_ITEMS;

  const levelInfo = profile ? getLevelFromXP(profile.xp || 0) : { level: 1, currentXP: 0, xpNeeded: 100 };
  const xpPercent = levelInfo.xpNeeded > 0 ? (levelInfo.currentXP / levelInfo.xpNeeded) * 100 : 0;

  const isMoreActive = moreItems.some(i => i.path === location.pathname);

  return (
    <>
      {/* More Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 lg:hidden"
              onClick={() => setMoreOpen(false)}
            />

            {/* Drawer */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-16 left-0 right-0 z-50 bg-card border-t border-border rounded-t-2xl pb-2 lg:hidden"
            >
              {/* Dashboard / Profile Row */}
              <Link to="/Dashboard" onClick={() => setMoreOpen(false)}>
                <div className="mx-3 mt-3 mb-3 p-3 bg-muted/60 rounded-xl border border-border hover:border-sanctum-green/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                      {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-semibold text-foreground truncate">{profile?.display_name || 'Writer'}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-sanctum-red font-mono flex items-center gap-0.5">
                            <Flame className="w-3 h-3" />{profile?.streak || 0}
                          </span>
                          <span className="text-xs text-sanctum-gold font-mono">{profile?.currency || 0} ¤</span>
                          <span className="text-xs font-bold text-sanctum-purple">LVL {levelInfo.level}</span>
                          <NotificationBell />
                        </div>
                      </div>
                      <Progress value={xpPercent} className="h-1.5 bg-muted [&>div]:bg-sanctum-purple" />
                      <p className="text-xs text-muted-foreground mt-0.5">{levelInfo.currentXP} / {levelInfo.xpNeeded} XP</p>
                    </div>
                  </div>
                </div>
              </Link>

              {/* Lock button */}
              <div className="px-3 pb-2">
                <button
                  onClick={() => { setMoreOpen(false); window.dispatchEvent(new CustomEvent('sanctum-lock')); }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-muted/60 border border-border hover:border-sanctum-purple/30 text-muted-foreground hover:text-sanctum-purple transition-colors text-sm font-medium"
                >
                  <Lock className="w-4 h-4" /> Lock Sanctum
                </button>
              </div>

              {/* More nav items grid */}
              <div className="grid grid-cols-4 gap-1 px-3">
                {moreItems.map(({ path, label, icon: Icon }) => {
                  const isActive = location.pathname === path;
                  return (
                    <Link key={path} to={path} onClick={() => setMoreOpen(false)}>
                      <div className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl transition-colors ${
                        isActive
                          ? 'bg-sanctum-green/10 text-sanctum-green'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`}>
                        <Icon className="w-5 h-5" />
                        <span className="text-[10px] font-medium text-center leading-tight">{label}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-sidebar border-t border-sidebar-border lg:hidden">
        <div className="flex items-stretch h-16">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <Link key={path} to={path} className="flex-1" onClick={() => setMoreOpen(false)}>
                <div className={`flex flex-col items-center justify-center h-full gap-1 transition-colors ${
                  isActive
                    ? 'text-sanctum-green'
                    : 'text-sidebar-foreground'
                }`}>
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{label}</span>
                  {isActive && <div className="absolute bottom-1 w-1 h-1 rounded-full bg-sanctum-green" />}
                </div>
              </Link>
            );
          })}

          {/* More button */}
          <button
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
              isMoreActive || moreOpen ? 'text-sanctum-green' : 'text-sidebar-foreground'
            }`}
            onClick={() => setMoreOpen(v => !v)}
          >
            {moreOpen ? <X className="w-5 h-5" /> : <MoreHorizontal className="w-5 h-5" />}
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}