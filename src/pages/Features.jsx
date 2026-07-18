import db from '@/api/base44Client';
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Globe, Sparkles, Zap, Trophy, Feather, ArrowRight, Check, Map, Users, Clock, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

import Seo from '@/components/seo/Seo';

const FEATURE_GROUPS = [
  {
    icon: BookOpen,
    color: 'text-sanctum-green',
    bg: 'bg-sanctum-green/10',
    title: 'Distraction-free writing editor',
    desc: 'A focused, beautiful editor built for deep work. Set word-count goals, run timed writing sessions, and watch your daily streak grow.',
    points: ['Timed focus sessions', 'Live word-count tracking', 'Daily streaks & writing goals'],
  },
  {
    icon: Globe,
    color: 'text-sanctum-blue',
    bg: 'bg-sanctum-blue/10',
    title: 'World-building tools',
    desc: 'Build rich characters, locations, and lore in a connected workspace. Draw custom maps and link every detail of your universe together.',
    points: ['Characters, locations & lore entries', 'Custom world maps', 'Cross-linked world elements'],
  },
  {
    icon: Sparkles,
    color: 'text-sanctum-purple',
    bg: 'bg-sanctum-purple/10',
    title: 'AI story engine',
    desc: 'Break through blocks with AI-powered brainstorming, premise generation, and creative prompts tailored to your story.',
    points: ['Premise & plot generators', 'Character idea prompts', 'Brainstorming assistant'],
  },
  {
    icon: Zap,
    color: 'text-sanctum-green',
    bg: 'bg-sanctum-green/10',
    title: 'Version history & autosave',
    desc: 'Never lose a word. Local autosaves and cloud bundles keep every version of your story safe and recoverable.',
    points: ['Automatic local autosave', 'Cloud version bundles', 'Restore any past draft'],
  },
  {
    icon: Trophy,
    color: 'text-sanctum-gold',
    bg: 'bg-sanctum-gold/10',
    title: 'Writing challenges & achievements',
    desc: 'Earn XP, level up, and complete daily writing challenges. Turn productivity into a game that keeps you coming back.',
    points: ['Daily writing challenges', 'XP & level progression', 'Unlockable achievements'],
  },
  {
    icon: Feather,
    color: 'text-sanctum-red',
    bg: 'bg-sanctum-red/10',
    title: 'Manuscript publishing',
    desc: 'Prepare your finished work for the world. Export, review, and publish your manuscript with clean, professional output.',
    points: ['Export to multiple formats', 'Manuscript review tools', 'One-click publishing prep'],
  },
];

const SECONDARY = [
  { icon: Map, title: 'Story maps', desc: 'Visualize plot arcs and chapter flow at a glance.' },
  { icon: Users, title: 'Character profiles', desc: 'Deep, linked character sheets that stay consistent.' },
  { icon: Clock, title: 'Writing analytics', desc: 'Track your most productive hours and habits.' },
  { icon: Shield, title: 'Vault PIN lock', desc: 'Keep your drafts private with local device locking.' },
];

export default function Features() {
  const handleLogin = () => db.auth.redirectToLogin('/Home');

  return (
    <>
      <Seo
        title="Features"
        description="Explore InkForge's writing features: a distraction-free editor, world-building tools, an AI story engine, version history, writing challenges, and manuscript publishing."
        path="/features"
      />

      <section className="mx-auto max-w-6xl px-6 pt-20 pb-12 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-2xl">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground md:text-5xl">Every tool a writer needs, in one place</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            InkForge brings story planning, world-building, and daily writing into a single focused workspace — so you spend less time juggling tools and more time writing.
          </p>
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-10 md:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {FEATURE_GROUPS.map((f, i) => (
            <motion.article
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 2) * 0.08, duration: 0.4 }}
              className="rounded-2xl border border-border bg-card p-7"
            >
              <div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${f.bg}`}>
                <f.icon className={`h-5 w-5 ${f.color}`} />
              </div>
              <h2 className="mb-2 text-xl font-semibold text-foreground">{f.title}</h2>
              <p className="mb-5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              <ul className="space-y-2.5">
                {f.points.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-sm text-foreground">
                    <Check className="h-4 w-4 text-sanctum-green" /> {p}
                  </li>
                ))}
              </ul>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12 md:px-8">
        <h2 className="mb-8 text-2xl font-bold text-foreground">And much more</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SECONDARY.map((s) => (
            <div key={s.title} className="rounded-2xl border border-border bg-card p-6">
              <s.icon className="mb-3 h-5 w-5 text-sanctum-green" />
              <h3 className="mb-1.5 text-base font-semibold text-foreground">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 md:px-8">
        <div className="glow-green rounded-2xl border border-sanctum-green/20 bg-card p-10 text-center">
          <h2 className="mb-3 text-2xl font-bold text-foreground md:text-3xl">Try every feature, free</h2>
          <p className="mb-7 text-base text-muted-foreground">Start writing today and explore the full toolkit. No credit card required.</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={handleLogin} size="lg" className="gap-2 bg-sanctum-green px-8 text-base text-white hover:bg-sanctum-green/90">
              Start Writing <ArrowRight className="h-4 w-4" />
            </Button>
            <Link to="/use-cases">
              <Button size="lg" variant="outline" className="border-border px-8 text-base text-muted-foreground hover:text-foreground">
                See Use Cases
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}