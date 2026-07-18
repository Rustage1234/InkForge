import db from '@/api/base44Client';
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Feather, Target, Sparkles, Users, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

import Seo from '@/components/seo/Seo';

const VALUES = [
  { icon: Target, title: 'Focus over features', desc: 'We build tools that help you write more, not dashboards that distract you from writing.' },
  { icon: Sparkles, title: 'Creativity first', desc: 'Every feature exists to serve the storyteller. Technology should fade into the background.' },
  { icon: Users, title: 'Writers, not data', desc: 'Your stories are yours. We never sell your data or train AI on your writing without consent.' },
];

export default function About() {
  const handleLogin = () => db.auth.redirectToLogin('/Home');

  return (
    <>
      <Seo
        title="About"
        description="InkForge was built by a writer and developer who wanted a single beautiful home for every part of the creative writing journey. Learn our story and mission."
        path="/about"
      />

      <section className="mx-auto max-w-3xl px-6 pt-20 pb-12 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground md:text-5xl">Our story</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            InkForge began with a simple frustration: the tools for writers were scattered across a dozen apps. A notebook for ideas, a separate app for world-building, a word processor for drafting, and a spreadsheet for tracking progress.
          </p>
        </motion.div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-8 md:px-8">
        <div className="space-y-6 text-base leading-relaxed text-muted-foreground">
          <h2 className="text-2xl font-bold text-foreground">The mission</h2>
          <p>
            We set out to build a single, beautiful home for the entire creative writing journey — one where planning a story, building a world, and writing every day live together in harmony. A place where the tools get out of the way and the writing can finally begin.
          </p>

          <h2 className="pt-4 text-2xl font-bold text-foreground">How InkForge started</h2>
          <p>
            InkForge was designed and built by <span className="font-medium text-foreground">Rivaan Kapoor</span> — a writer and developer who wanted a single, beautiful home for every part of the creative writing journey. What started as a personal project to fix a fragmented workflow became a platform for storytellers everywhere.
          </p>

          <h2 className="pt-4 text-2xl font-bold text-foreground">What we believe</h2>
          <p>
            Great stories deserve great tools. But great tools should feel like a quiet desk and a fresh notebook — not a noisy dashboard. We believe in focus, in building habits, and in technology that serves the craft instead of interrupting it.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 md:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.title} className="rounded-2xl border border-border bg-card p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                <v.icon className="h-5 w-5 text-sanctum-green" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-foreground">{v.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 md:px-8">
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <Feather className="mx-auto mb-4 h-7 w-7 text-sanctum-green" />
          <h2 className="mb-3 text-2xl font-bold text-foreground md:text-3xl">Built by writers, for writers</h2>
          <p className="mb-7 text-base text-muted-foreground">Join InkForge and write the worlds only you can imagine.</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={handleLogin} size="lg" className="gap-2 bg-sanctum-green px-8 text-base text-white hover:bg-sanctum-green/90">
              Start Writing <ArrowRight className="h-4 w-4" />
            </Button>
            <Link to="/contact">
              <Button size="lg" variant="outline" className="border-border px-8 text-base text-muted-foreground hover:text-foreground">
                Get in touch
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}