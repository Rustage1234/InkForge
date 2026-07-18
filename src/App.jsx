import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
// Note: Landing is public; AuthenticatedApp handles all /Home, /Desk etc routes
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { SanctumProvider } from '@/lib/SanctumContext';
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import DevAuthSync from '@/components/dev/DevAuthSync';
import Login from '@/pages/Login';

const PAGE_TITLES = {
  '/Home': 'Home',
  '/Desk': 'Desk',
  '/Projects': 'Projects',
  '/Versions': 'Versions',
  '/Engine': 'Story Engine',
  '/Import': 'Import',
  '/Shop': 'Shop',
  '/Dashboard': 'Dashboard',
  '/Achievements': 'Achievements',
  '/WorldBuilding': 'World Building',
  '/Challenges': 'Challenges',
  '/Inventory': 'Inventory',
  '/Publishing': 'Publishing',
  '/WriterProfile': 'Writer Profile',
  '/Community': 'Community',
  '/Admin': 'Admin',
};

function TitleUpdater() {
  const location = useLocation();
  useEffect(() => {
    const title = PAGE_TITLES[location.pathname];
    document.title = title ? `${title} | Inkforge` : 'Inkforge';
    // Authenticated app pages are private — never index them.
    let robots = document.head.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
  }, [location.pathname]);
  return null;
}
import { ThemeProvider } from '@/lib/ThemeContext';

import AppLayout from '@/components/layout/AppLayout';
import SanctumVault from '@/components/auth/SanctumVault';
import { useState } from 'react';

import Home from '@/pages/Home';
import Landing from '@/pages/Landing';
import Features from '@/pages/Features';
import UseCases from '@/pages/UseCases';
import About from '@/pages/About';
import Blog from '@/pages/Blog';
import BlogPost from '@/pages/BlogPost';
import Contact from '@/pages/Contact';
import PublicLayout from '@/components/public/PublicLayout';
import Desk from '@/pages/Desk';
import Projects from '@/pages/Projects';
import Versions from '@/pages/Versions';
import Engine from '@/pages/Engine';
import Import from '@/pages/Import';
import Shop from '@/pages/Shop';
import Dashboard from '@/pages/Dashboard';
import Achievements from '@/pages/Achievements';
import WorldBuilding from '@/pages/WorldBuilding';
import Challenges from '@/pages/Challenges';
import Inventory from '@/pages/Inventory';
import Publishing from '@/pages/Publishing';
import WriterProfile from '@/pages/WriterProfile';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import Community from '@/pages/Community';
import Admin from '@/pages/Admin';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const [vaultUnlocked, setVaultUnlocked] = useState(false);

  useEffect(() => {
    const handler = () => setVaultUnlocked(false);
    window.addEventListener('sanctum-lock', handler);
    return () => window.removeEventListener('sanctum-lock', handler);
  }, []);

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-muted border-t-sanctum-green rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Entering The Sanctum...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  // Show vault PIN screen before the app
  if (!vaultUnlocked) {
    return <SanctumVault onUnlocked={() => setVaultUnlocked(true)} />;
  }

  return (
    <SanctumProvider>
      <TitleUpdater />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/Home" element={<Home />} />
          <Route path="/Desk" element={<Desk />} />
          <Route path="/Projects" element={<Projects />} />
          <Route path="/Versions" element={<Versions />} />
          <Route path="/Engine" element={<Engine />} />
          <Route path="/Import" element={<Import />} />
          <Route path="/Shop" element={<Shop />} />
          <Route path="/Dashboard" element={<Dashboard />} />
          <Route path="/Achievements" element={<Achievements />} />
          <Route path="/WorldBuilding" element={<WorldBuilding />} />
          <Route path="/Challenges" element={<Challenges />} />
          <Route path="/Account" element={<Navigate to="/Dashboard" replace />} />
          <Route path="/Inventory" element={<Inventory />} />
          <Route path="/Publishing" element={<Publishing />} />
          <Route path="/WriterProfile" element={<WriterProfile />} />
          <Route path="/Community" element={<Community />} />
          <Route path="/Admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </SanctumProvider>
  );
};

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/features" element={<Features />} />
              <Route path="/use-cases" element={<UseCases />} />
              <Route path="/about" element={<About />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/contact" element={<Contact />} />
            </Route>
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/*" element={
              <AuthProvider>
                <AuthenticatedApp />
              </AuthProvider>
            } />
          </Routes>
        </Router>
        <Toaster />
        {import.meta.env.DEV && <DevAuthSync />}
      </QueryClientProvider>
    </ThemeProvider>
  )
}

export default App