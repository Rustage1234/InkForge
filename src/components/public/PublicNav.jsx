import db from '@/api/base44Client';
import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Feather, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const LINKS = [
  { label: 'Features', to: '/features' },
  { label: 'Use Cases', to: '/use-cases' },
  { label: 'Blog', to: '/blog' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export default function PublicNav() {
  const [open, setOpen] = useState(false);

  const handleLogin = () => db.auth.redirectToLogin('/Home');

  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 md:px-8 py-4" aria-label="Primary">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <Feather className="h-5 w-5 text-sanctum-green" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-foreground">InkForge</span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `text-sm transition-colors ${isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <button onClick={handleLogin} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Sign In
          </button>
          <Button onClick={handleLogin} className="bg-sanctum-green hover:bg-sanctum-green/90 text-white text-sm px-5">
            Start Writing
          </Button>
        </div>

        <button
          className="text-foreground md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-border/50 bg-background px-6 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={handleLogin} variant="outline" className="w-full border-border text-foreground">
              Sign In
            </Button>
            <Button onClick={handleLogin} className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-white">
              Start Writing
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}