import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Globe, Target, Clock } from 'lucide-react';
import Seo from '@/components/seo/Seo';
import { blogPosts } from '@/lib/blogPosts';

const ICONS = {
  'World-building': { icon: Globe, color: 'text-sanctum-blue', bg: 'bg-sanctum-blue/10' },
  'Story planning': { icon: Target, color: 'text-sanctum-green', bg: 'bg-sanctum-green/10' },
  Productivity: { icon: Clock, color: 'text-sanctum-gold', bg: 'bg-sanctum-gold/10' },
  Craft: { icon: BookOpen, color: 'text-sanctum-purple', bg: 'bg-sanctum-purple/10' },
};

const TOPICS = ['World-building', 'Story planning', 'Productivity', 'Craft'];

export default function Blog() {
  return (
    <>
      <Seo
        title="Blog"
        description="The InkForge blog covers creative writing tips, world-building guides, story planning techniques, and writing productivity strategies for storytellers."
        path="/blog"
      />

      <section className="mx-auto max-w-6xl px-6 pt-20 pb-10 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-2xl">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground md:text-5xl">The InkForge blog</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Guides on world-building, story planning, and writing productivity — to help you write more and finish what you start.
          </p>
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-6 md:px-8">
        <h2 className="sr-only">Browse by topic</h2>
        <div className="flex flex-wrap gap-2.5">
          {TOPICS.map((t) => (
            <span key={t} className="rounded-full border border-border bg-card px-4 py-1.5 text-sm text-muted-foreground">
              {t}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-8 md:px-8">
        <h2 className="mb-8 text-2xl font-bold text-foreground">Latest articles</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {blogPosts.map((post, i) => {
            const meta = ICONS[post.category] || ICONS.Craft;
            const Icon = meta.icon;
            return (
              <motion.article
                key={post.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 3) * 0.07, duration: 0.4 }}
              >
                <Link to={`/blog/${post.slug}`} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-sanctum-green/30">
                  <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${meta.bg}`}>
                    <Icon className={`h-5 w-5 ${meta.color}`} />
                  </div>
                  <span className="mb-2 text-xs font-medium uppercase tracking-wider text-sanctum-green">{post.category}</span>
                  <h3 className="mb-2 text-lg font-semibold text-foreground transition-colors group-hover:text-sanctum-green">
                    {post.title}
                  </h3>
                  <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>
                  <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
                    <span>{post.date}</span>
                    <span>{post.readTime}</span>
                  </div>
                </Link>
              </motion.article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 md:px-8">
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <h2 className="mb-3 text-2xl font-bold text-foreground">Put these tips into practice</h2>
          <p className="mb-7 text-base text-muted-foreground">Start writing and world-building in InkForge today.</p>
          <Link to="/features" className="inline-flex items-center gap-1.5 text-sm font-medium text-sanctum-green hover:gap-2.5 transition-all">
            Explore features <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}