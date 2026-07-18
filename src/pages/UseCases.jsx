import db from '@/api/base44Client';
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Globe, Layers, Feather, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

import Seo from '@/components/seo/Seo';

const PERSONAS = [
  {
    icon: BookOpen,
    color: 'text-sanctum-green',
    bg: 'bg-sanctum-green/10',
    title: 'Novelists',
    desc: 'Draft your manuscript in a distraction-free editor, set word-count goals, and track your progress chapter by chapter. Version history means every draft is safe.',
    points: ['Chapter-by-chapter progress', 'Word-count & session goals', 'Safe, restorable version history'],
  },
  {
    icon: Globe,
    color: 'text-sanctum-blue',
    bg: 'bg-sanctum-blue/10',
    title: 'World-builders',
    desc: 'Craft characters, locations, and lore in a connected world-building workspace. Draw custom maps and link every detail so your universe stays consistent.',
    points: ['Linked characters, locations & lore', 'Custom world maps', 'Consistent, searchable world bible'],
  },
  {
    icon: Layers,
    color: 'text-sanctum-purple',
    bg: 'bg-sanctum-purple/10',
    title: 'Series writers',
    desc: 'Track continuity across multiple books. Keep timelines, character arcs, and world details aligned so your series holds together from book one to book ten.',
    points: ['Multi-book project tracking', 'Continuity & timeline tools', 'Shared world elements across books'],
  },
  {
    icon: Feather,
    color: 'text-sanctum-gold',
    bg: 'bg-sanctum-gold/10',
    title: 'Daily writers & hobbyists',
    desc: 'Build a lasting writing habit with daily challenges, streaks, and achievements. Turn writing productivity into a rewarding, game-like practice.',
    points: ['Daily writing challenges', 'Streaks & XP progression', 'Achievements that motivate'],
  },
];

export default function UseCases() {
  const handleLogin = () => db.auth.redirectToLogin('/Home');

  return (
    <>
      <Seo
        title="Use Cases"
        description="How writers use InkForge: novelists drafting manuscripts, world-builders crafting lore, series writers tracking continuity, and hobbyists building daily writing habits."
        path="/use-cases"
      />

      <section className="mx-auto max-w-6xl px-6 pt-20 pb-12 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-2xl">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground md:text-5xl">Built for every kind of storyteller</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Whether you're drafting your first novel, building an entire fictional universe, or just trying to write more often, InkForge adapts to the way you create.
          </p>
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-10 md:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {PERSONAS.map((p, i) => (
            <motion.article
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 2) * 0.08, duration: 0.4 }}
              className="rounded-2xl border border-border bg-card p-7"
            >
              <div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${p.bg}`}>
                <p.icon className={`h-5 w-5 ${p.color}`} />
              </div>
              <h2 className="mb-2 text-xl font-semibold text-foreground">{p.title}</h2>
              <p className="mb-5 text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
              <ul className="space-y-2 text-sm text-foreground">
                {p.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-sanctum-green" /> {pt}
                  </li>
                ))}
              </ul>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 md:px-8">
        <div className="glow-green rounded-2xl border border-sanctum-green/20 bg-card p-10 text-center">
          <h2 className="mb-3 text-2xl font-bold text-foreground md:text-3xl">Find your workflow</h2>
          <p className="mb-7 text-base text-muted-foreground">See how InkForge fits the way you write, then start your first project today.</p>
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
        </div>
      </section>
    </>
  );
}