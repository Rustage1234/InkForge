import React, { useState } from 'react';
import { useSanctum } from '@/lib/SanctumContext';
import { Button } from '@/components/ui/button';
import { ChevronRight, ChevronLeft, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';

const STEPS = [
  {
    page: '/Desk',
    title: '🖊️ The Writing Desk',
    description: 'Welcome to the Desk — your writing hub. Set a word goal, session duration, and pick a project (or create one on the spot). Hit Begin Session and write without distractions.',
  },
  {
    page: '/Desk',
    title: '📁 Projects in Sessions',
    description: 'Every session can be tied to a project. Choose an existing project or click + to create a new one. All auto-saves and drafts are linked to that project.',
  },
  {
    page: '/Projects',
    title: '📁 Projects',
    description: 'Organize your writing into projects with word count goals. Track your progress toward finishing each manuscript.',
  },
  {
    page: '/WorldBuilding',
    title: '🌍 World Anvil',
    description: 'Build your fictional world here. Add locations, characters, lore, factions, and more — a living wiki for your story.',
  },
  {
    page: '/Versions',
    title: '📜 Version History',
    description: 'Every draft you save — manually or via auto-save every 2 minutes — appears here. Filter by project to find exactly what you need.',
  },
  {
    page: '/Engine',
    title: '🤖 Story Engine',
    description: 'Let AI generate full structured outlines with characters, plot arcs, and scenes. A powerful starting point for any story.',
  },
  {
    page: '/Import',
    title: '📤 Import',
    description: 'Import existing writing from outside The Sanctum. Bring in your manuscripts to continue working on them here.',
  },
  {
    page: '/Publishing',
    title: '📖 Publish',
    description: 'When your work is ready, use Publishing to prepare and share your writing with the world.',
  },
  {
    page: '/Shop',
    title: '🛒 The Shop',
    description: 'Spend the currency you earn writing on powerful boosts — XP multipliers, Focus Shields, Time Boosts, and more.',
  },
  {
    page: '/Inventory',
    title: '🎒 Inventory',
    description: 'View and activate items you\'ve purchased from the Shop. Manage your boosts and consumables here.',
  },
  {
    page: '/Leaderboard',
    title: '🏅 Leaderboard',
    description: 'See how you stack up against other writers. Compete on words written, sessions completed, and streaks.',
  },
  {
    page: '/Achievements',
    title: '🏆 Achievements',
    description: 'Unlock milestones by writing consistently, leveling up, and hitting goals. Proof of your dedication.',
  },
  {
    page: '/Challenges',
    title: '📅 Challenges',
    description: 'Daily and weekly challenges push your limits and reward you with bonus XP and currency. Check back every day!',
  },
  {
    page: '/Friends',
    title: '👥 Friends',
    description: 'Connect with other writers in The Sanctum. Send friend requests, view their profiles, and see how your peers are progressing on the leaderboard.',
  },
  {
    page: '/Dashboard',
    title: '📊 Dashboard & Profile',
    description: 'Click your name at the bottom of the sidebar to reach Dashboard & Profile. See all stats, XP, boosts, and manage your Sanctum identity in one place.',
  },
  {
    page: '/Desk',
    title: "🚀 You're All Set!",
    description: "You know The Sanctum. Now go write something great. The words won't write themselves!",
  },
];

export default function TutorialOverlay() {
  const { profile, updateProfile, tutorialActive, setTutorialActive } = useSanctum();
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  if (!tutorialActive) return null;

  const current = STEPS[step];
  const isLast = step >= STEPS.length - 1;

  const goToStep = (nextStep) => {
    const target = STEPS[nextStep];
    if (target) {
      setStep(nextStep);
      if (target.page !== location.pathname) {
        navigate(target.page);
      }
    }
  };

  const handleNext = async () => {
    if (isLast) {
      await updateProfile({ tutorial_completed: true });
      setTutorialActive(false);
    } else {
      goToStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) goToStep(step - 1);
  };

  const handleSkip = async () => {
    await updateProfile({ tutorial_completed: true });
    setTutorialActive(false);
    navigate('/Desk');
  };

  return (
    <div className="fixed inset-0 z-[200] pointer-events-none">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] pointer-events-auto" onClick={() => {}} />

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -16 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="pointer-events-auto w-full max-w-sm"
          >
            <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
              <div className="h-1 bg-muted">
                <motion.div
                  className="h-full bg-sanctum-green"
                  animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex gap-1.5 flex-wrap max-w-[200px]">
                    {STEPS.map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-full transition-all duration-300 ${
                          i === step ? 'w-5 h-1.5 bg-sanctum-green' : i < step ? 'w-1.5 h-1.5 bg-sanctum-green/40' : 'w-1.5 h-1.5 bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <button onClick={handleSkip} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-muted">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="mb-6 text-center">
                  <h2 className="text-lg font-bold text-foreground mb-2">{current.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{current.description}</p>
                  {(current.page !== '/Desk' || step > 0) && (
                    <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-sanctum-green/70 bg-sanctum-green/5 border border-sanctum-green/15 px-2.5 py-1 rounded-full">
                      <span>📍</span>
                      <span>{current.page.replace('/', '')}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="sm" onClick={handleBack} disabled={step === 0} className="text-muted-foreground disabled:opacity-30">
                    <ChevronLeft className="w-4 h-4 mr-1" /> Back
                  </Button>
                  <div className="flex items-center gap-2">
                    <button onClick={handleSkip} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors">
                      Skip tour
                    </button>
                    <Button onClick={handleNext} size="sm" className="bg-sanctum-green hover:bg-sanctum-green/90 text-white">
                      {isLast ? 'Start Writing' : 'Next'} <ChevronRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-center text-xs text-white/40 mt-3">{step + 1} of {STEPS.length}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}