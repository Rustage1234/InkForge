import db from '@/api/base44Client';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, MessageSquare, Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Seo from '@/components/seo/Seo';

import { toast } from 'sonner';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await db.entities.ContactMessage.create({
        name: form.name,
        email: form.email,
        message: form.message,
      });
      setSubmitted(true);
    } catch (err) {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Contact"
        description="Get in touch with the InkForge team. Questions, feedback, or partnership ideas — we'd love to hear from fellow writers."
        path="/contact"
      />

      <section className="mx-auto max-w-3xl px-6 pt-20 pb-12 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground md:text-5xl">Get in touch</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Questions, feedback, or ideas for InkForge? We'd love to hear from fellow writers.
          </p>
        </motion.div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-10 md:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 className="mb-6 text-xl font-semibold text-foreground">Send us a message</h2>
            {submitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-sanctum-green/30 bg-card p-8 text-center"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sanctum-green/10">
                  <Check className="h-6 w-6 text-sanctum-green" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-foreground">Thanks for reaching out!</h3>
                <p className="text-sm text-muted-foreground">We've received your message and will get back to you soon.</p>
                <Button
                  onClick={() => { setSubmitted(false); setForm({ name: '', email: '', message: '' }); }}
                  variant="outline"
                  className="mt-6 border-border text-foreground"
                >
                  Send another message
                </Button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-foreground">Name</label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-sanctum-green focus:ring-1 focus:ring-sanctum-green"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">Email</label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-sanctum-green focus:ring-1 focus:ring-sanctum-green"
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-foreground">Message</label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full resize-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-sanctum-green focus:ring-1 focus:ring-sanctum-green"
                    placeholder="How can we help?"
                  />
                </div>
                <Button type="submit" disabled={submitting} className="w-full gap-2 bg-sanctum-green text-white hover:bg-sanctum-green/90">
                  {submitting ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</> : <>Send message <ArrowRight className="h-4 w-4" /></>}
                </Button>
              </form>
            )}
          </div>

          <aside className="lg:col-span-2">
            <h2 className="mb-6 text-xl font-semibold text-foreground">Other ways to reach us</h2>
            <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5">
                <Mail className="mb-3 h-5 w-5 text-sanctum-green" />
                <h3 className="mb-1 text-sm font-semibold text-foreground">Email</h3>
                <p className="text-sm text-muted-foreground">Reach us through the support channels inside the InkForge app for the fastest response.</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <MessageSquare className="mb-3 h-5 w-5 text-sanctum-green" />
                <h3 className="mb-1 text-sm font-semibold text-foreground">Feedback</h3>
                <p className="text-sm text-muted-foreground">Have a feature idea or found a bug? Send it our way — we read every message.</p>
              </div>
            </div>
            <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-5">
              <p className="text-sm text-muted-foreground">
                Looking for answers first? Browse the{' '}
                <Link to="/blog" className="font-medium text-sanctum-green hover:underline">blog</Link>{' '}
                or the{' '}
                <Link to="/features" className="font-medium text-sanctum-green hover:underline">features page</Link>.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}