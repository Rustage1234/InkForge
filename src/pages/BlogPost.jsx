import React from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Seo from '@/components/seo/Seo';
import { getPostBySlug, blogPosts } from '@/lib/blogPosts';

const markdownComponents = {
  h2: ({ node, ...props }) => <h2 className="mt-8 mb-3 text-xl font-bold text-foreground" {...props} />,
  h3: ({ node, ...props }) => <h3 className="mt-6 mb-2 text-lg font-semibold text-foreground" {...props} />,
  p: ({ node, ...props }) => <p className="mb-4 leading-relaxed" {...props} />,
  ul: ({ node, ...props }) => <ul className="mb-4 list-disc space-y-1.5 pl-5" {...props} />,
  ol: ({ node, ...props }) => <ol className="mb-4 list-decimal space-y-1.5 pl-5" {...props} />,
  strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
  a: ({ node, ...props }) => <a className="text-sanctum-green hover:underline" {...props} />,
};

export default function BlogPost() {
  const { slug } = useParams();
  const post = getPostBySlug(slug);

  if (!post) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center md:px-8">
        <h1 className="mb-4 text-3xl font-bold text-foreground">Article not found</h1>
        <p className="mb-8 text-muted-foreground">The post you're looking for doesn't exist or may have moved.</p>
        <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-sanctum-green hover:gap-2.5 transition-all">
          <ArrowLeft className="h-4 w-4" /> Back to blog
        </Link>
      </section>
    );
  }

  const related = blogPosts.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <>
      <Seo
        title={post.title}
        description={post.excerpt}
        path={`/blog/${post.slug}`}
        type="article"
      />

      <article className="mx-auto max-w-3xl px-6 pt-16 pb-12 md:px-8">
        <Link to="/blog" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All articles
        </Link>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <span className="text-xs font-medium uppercase tracking-wider text-sanctum-green">{post.category}</span>
          <h1 className="mt-3 mb-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">{post.title}</h1>
          <div className="mb-10 flex items-center gap-3 text-sm text-muted-foreground">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>
          <div className="text-base text-muted-foreground">
            <ReactMarkdown components={markdownComponents}>{post.content}</ReactMarkdown>
          </div>
        </motion.div>
      </article>

      <section className="mx-auto max-w-3xl px-6 py-12 md:px-8">
        <h2 className="mb-6 text-xl font-semibold text-foreground">Keep reading</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {related.map((p) => (
            <Link
              key={p.slug}
              to={`/blog/${p.slug}`}
              className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-sanctum-green/30"
            >
              <span className="text-xs font-medium uppercase tracking-wider text-sanctum-green">{p.category}</span>
              <h3 className="mt-2 text-sm font-semibold text-foreground transition-colors group-hover:text-sanctum-green">{p.title}</h3>
            </Link>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to="/features" className="inline-flex items-center gap-1.5 text-sm font-medium text-sanctum-green hover:gap-2.5 transition-all">
            Explore InkForge features <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}