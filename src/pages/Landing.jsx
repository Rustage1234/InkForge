import db from '@/api/base44Client';
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Feather, Globe, Trophy, Zap, BookOpen, Sparkles, ArrowRight, Star, Map, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';

import Seo from '@/components/seo/Seo';

const FEATURES = [
  {
    icon: BookOpen,
    color: 'text-sanctum-green',
    bg: 'bg-sanctum-green/10',
    title: 'Writing Projects',
    desc: 'Track word counts, set goals, and write in a focused, distraction-free editor built for deep work.',
  },
  {
    icon: Globe,
    color: 'text-sanctum-blue',
    bg: 'bg-sanctum-blue/10',
    title: 'World Building',
    desc: "Build rich characters, locations, and lore. Draw custom maps and connect your universe's details.",
  },
  {
    icon: Sparkles,
    color: 'text-sanctum-purple',
    bg: 'bg-sanctum-purple/10',
    title: 'Story Engine',
    desc: 'AI-powered brainstorming, premise generation, and creative prompts to keep your ideas flowing.',
  },
  {
    icon: Trophy,
    color: 'text-sanctum-gold',
    bg: 'bg-sanctum-gold/10',
    title: 'Achievements & Challenges',
    desc: 'Earn XP, level up, and complete daily writing challenges. Make every word count toward your goals.',
  },
  {
    icon: Feather,
    color: 'text-sanctum-red',
    bg: 'bg-sanctum-red/10',
    title: 'Publishing',
    desc: 'Prepare your manuscript for the world. Export, review, and publish your finished work with ease.',
  },
  {
    icon: Zap,
    color: 'text-sanctum-green',
    bg: 'bg-sanctum-green/10',
    title: 'Version History',
    desc: 'Never lose a word. Local autosaves and cloud bundles keep every version of your story safe.',
  },
];

const STEPS = [
  { icon: Target, title: 'Plan', desc: 'Outline arcs, set word-count goals, and structure your story before you write a single chapter.' },
  { icon: Globe, title: 'Build', desc: 'Craft characters, locations, and lore in a connected world-building workspace.' },
  { icon: Feather, title: 'Write', desc: 'Drop into a distraction-free editor and hit your daily targets with streaks and challenges.' },
];

export default function Landing() {
  const handleLogin = () => db.auth.redirectToLogin('/Home');

  return (
    <>
      <Seo
        title="InkForge"
        description="Creative writing platform for novelists and storytellers."
        path="/"
      />

      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-6 pt-24 pb-20 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sanctum-green/20 bg-sanctum-green/10 px-3 py-1.5 text-xs font-medium text-sanctum-green">
            <Star className="h-3 w-3" /> The writer's creative sanctuary
          </div>
          <h1 className="mb-6 text-5xl font-bold leading-tight tracking-tight text-foreground md:text-7xl">
            Where stories are<br />
            <span className="text-sanctum-green">forged</span>.
          </h1>
          <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl">
            InkForge is a creative writing platform for serious storytellers — build worlds, write every day, track your progress, and bring your stories to life.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={handleLogin} size="lg" className="gap-2 bg-sanctum-green px-8 text-base text-white hover:bg-sanctum-green/90">
              Start Writing <ArrowRight className="h-4 w-4" />
            </Button>
            <Link to="/features">
              <Button size="lg" variant="outline" className="border-border px-8 text-base text-muted-foreground hover:text-foreground">
                Explore Features
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      <div className="mx-auto w-full max-w-4xl px-6">
        <div className="h-px bg-border" />
      </div>

      {/* Features */}
      <section className="w-full max-w-6xl px-6 py-20 md:px-12 mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-14 text-center"
        >
          <h2 className="mb-3 text-3xl font-bold text-foreground md:text-4xl">Everything a writer needs</h2>
          <p className="mx-auto max-w-lg text-base text-muted-foreground">
            From first draft to final chapter — InkForge has every tool you need to write, build, and grow.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07, duration: 0.4 }}
              className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-sanctum-green/30"
            >
              <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${f.bg}`}>
                <f.icon className={`h-5 w-5 ${f.color}`} />
              </div>
              <h3 className="mb-2 text-base font-semibold text-foreground">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link to="/features" className="inline-flex items-center gap-1.5 text-sm font-medium text-sanctum-green hover:gap-2.5 transition-all">
            See all features <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="w-full max-w-5xl px-6 py-16 md:px-12 mx-auto">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold text-foreground md:text-4xl">A home for every part of your process</h2>
          <p className="mx-auto max-w-lg text-base text-muted-foreground">
            Plan, build, and write — all in one connected workspace designed for storytellers.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="relative rounded-2xl border border-border bg-card p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                <s.icon className="h-5 w-5 text-sanctum-green" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">
                <span className="text-sanctum-green">0{i + 1}.</span> {s.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="w-full max-w-4xl px-6 pb-20 md:px-12 mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="glow-green rounded-2xl border border-sanctum-green/20 bg-card p-10 text-center"
        >
          <h2 className="mb-3 text-2xl font-bold text-foreground md:text-3xl">Ready to start your story?</h2>
          <p className="mb-7 text-base text-muted-foreground">Join InkForge and write the worlds only you can imagine.</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={handleLogin} size="lg" className="gap-2 bg-sanctum-green px-10 text-base text-white hover:bg-sanctum-green/90">
              Get Started <ArrowRight className="h-4 w-4" />
            </Button>
            <Link to="/blog">
              <Button size="lg" variant="outline" className="border-border px-8 text-base text-muted-foreground hover:text-foreground">
                Read the Blog
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>
    </>
  );
}