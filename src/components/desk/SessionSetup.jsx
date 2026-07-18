import db from '@/api/base44Client';
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Play, Target, Clock, FolderOpen, Plus, X, Flame, Trophy } from 'lucide-react';
import AccountabilityPicker from './AccountabilityPicker';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSanctum } from '@/lib/SanctumContext';
import { useAuth } from '@/lib/AuthContext';
import { clearLocal, loadLocal } from '@/lib/autosave';
import { getStreakBreakMessage } from '@/lib/streakNotifications';

export default function SessionSetup({ onStart, initialProjectId }) {
  const { profile, activatePendingBoosts } = useSanctum();
  const { user } = useAuth();
  const [wordGoal, setWordGoal] = useState(500);
  const [duration, setDuration] = useState(45);
  const [projectId, setProjectId] = useState(initialProjectId || 'none');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [projectContent, setProjectContent] = useState(null);
  const [accountability, setAccountability] = useState('standard');
  const [errors, setErrors] = useState({});
  const [globalEventId, setGlobalEventId] = useState(null); // set when a global event mode is selected
  const queryClient = useQueryClient();

  // Streak warning — will the streak reset if user starts now?
  const streakWillReset = (() => {
    if (!profile?.streak || profile.streak === 0) return false;
    if (!profile.last_session_date) return false;
    const today = format(new Date(), 'yyyy-MM-dd');
    if (profile.last_session_date === today) return false;
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    return profile.last_session_date !== yesterday;
  })();

  const validate = () => {
    const errs = {};
    if (!wordGoal || wordGoal < 100) errs.wordGoal = 'Word goal must be at least 100 words';
    if (!duration || duration <= 0) errs.duration = 'Duration must be greater than 0';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Load project content when a project is selected
  // Priority: most recent Draft > local autosave (only if newer) > Project.content
  useEffect(() => {
    if (!projectId || projectId === 'none') {
      setProjectContent(null);
      return;
    }
    // Fetch most recent draft first — this is the canonical content source
    db.entities.Draft.filter({ project_id: projectId }, '-created_date', 1).then(drafts => {
      const latestDraft = drafts?.[0];
      const local = loadLocal(projectId);
      // Use local autosave only if it's newer than the latest draft (crash recovery / add-time flow)
      if (local?.html && local?.savedAt) {
        const draftDate = latestDraft?.created_date ? new Date(latestDraft.created_date) : new Date(0);
        if (new Date(local.savedAt) > draftDate) {
          setProjectContent(local.html);
          return;
        }
      }
      if (latestDraft?.content) {
        setProjectContent(latestDraft.content);
      } else {
        // Fall back to project's own saved content
        db.entities.Project.filter({ id: projectId }).then(results => {
          setProjectContent(results[0]?.content || null);
        });
      }
    });
  }, [projectId]);

  const { data: allProjects = [] } = useQuery({
    queryKey: ['session-setup-projects', user?.email],
    queryFn: () => db.entities.Project.filter({ status: 'active' }, '-created_date', 200),
    enabled: !!user?.email,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
  });
  const projects = allProjects.filter(p => p.created_by_id === user?.id);
  const collabProjects = allProjects.filter(p => p.created_by_id !== user?.id && (p.collaborator_emails || []).includes(user?.email));

  const { data: globalEvents = [] } = useQuery({
    queryKey: ['globalEvents-setup'],
    queryFn: () => db.entities.GlobalEvent.filter({ is_active: true }, '-created_date', 20),
    staleTime: 60000,
  });

  const today = new Date();
  const activeEvents = globalEvents.filter(e => !e.end_date || isAfter(parseISO(e.end_date), today));

  // If the selected project was deleted, reset to 'none'
  useEffect(() => {
    if (projectId !== 'none' && allProjects.length > 0 && !allProjects.find(p => p.id === projectId)) {
      setProjectId('none');
    }
  }, [allProjects, projectId]);

  const handleCreateProject = async () => {
    if (!newProjectTitle.trim()) return;
    setCreating(true);
    const p = await db.entities.Project.create({ title: newProjectTitle.trim(), status: 'active' });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    queryClient.invalidateQueries({ queryKey: ['session-setup-projects'] });
    setProjectId(p.id);
    setNewProjectTitle('');
    setShowNewProject(false);
    setCreating(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-lg mx-auto"
    >
      <div className="bg-card border border-border rounded-xl p-8 space-y-6">
        <div className="text-center mb-2">
          <h2 className="text-2xl font-bold text-foreground">Start a Session</h2>
          <p className="text-sm text-muted-foreground mt-1">Configure your writing session</p>
        </div>

        {streakWillReset && (
          <div className="flex items-start gap-2 bg-sanctum-red/10 border border-sanctum-red/30 rounded-lg px-3 py-2 text-xs text-sanctum-red">
            <Flame className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold block mb-0.5">⚠️ Streak will reset this session</span>
              {getStreakBreakMessage(profile.streak)}
            </span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <Label className="text-muted-foreground text-xs uppercase tracking-wider mb-2 flex items-center gap-2">
              <Target className="w-3 h-3 text-sanctum-green" /> Word Goal
            </Label>
            <Input
              type="number"
              value={wordGoal}
              onChange={e => { setWordGoal(e.target.value === '' ? '' : Number(e.target.value)); setErrors(prev => ({ ...prev, wordGoal: '' })); }}
              className={`bg-muted border-border text-foreground font-mono ${errors.wordGoal ? 'border-sanctum-red' : ''}`}
              min={100}
              step={50}
            />
            {errors.wordGoal && <p className="text-xs text-sanctum-red mt-1">{errors.wordGoal}</p>}
          </div>

          <div>
            <Label className="text-muted-foreground text-xs uppercase tracking-wider mb-2 flex items-center gap-2">
              <Clock className="w-3 h-3 text-sanctum-blue" /> Duration (minutes)
            </Label>
            <Input
              type="number"
              value={duration}
              onChange={e => { setDuration(Number(e.target.value)); setErrors(prev => ({ ...prev, duration: '' })); }}
              className={`bg-muted border-border text-foreground font-mono ${errors.duration ? 'border-sanctum-red' : ''}`}
              min={1}
              step={5}
            />
            {errors.duration && <p className="text-xs text-sanctum-red mt-1">{errors.duration}</p>}
          </div>

          <div>
            <Label className="text-muted-foreground text-xs uppercase tracking-wider mb-2 flex items-center gap-2">
              <FolderOpen className="w-3 h-3 text-sanctum-purple" /> Project / Event Mode
            </Label>
            <div className="flex gap-2">
              <Select
                value={globalEventId ? `event:${globalEventId}` : projectId}
                onValueChange={val => {
                  if (val.startsWith('event:')) {
                    setGlobalEventId(val.replace('event:', ''));
                    setProjectId('none');
                  } else {
                    setGlobalEventId(null);
                    setProjectId(val);
                  }
                }}
              >
                <SelectTrigger className="bg-muted border-border flex-1">
                  <SelectValue placeholder="No project" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No project (standalone)</SelectItem>
                  {projects.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-sanctum-green font-semibold border-t border-border mt-1 pt-2">
                        📚 My Projects
                      </div>
                      {projects.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                      ))}
                    </>
                  )}
                  {collabProjects.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-sanctum-blue font-semibold border-t border-border mt-1 pt-2">
                        🤝 Collaborated Projects
                      </div>
                      {collabProjects.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                      ))}
                    </>
                  )}
                  {activeEvents.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-sanctum-gold font-semibold border-t border-border mt-1 pt-2">
                        🏆 Global Events
                      </div>
                      {activeEvents.map(e => (
                        <SelectItem key={e.id} value={`event:${e.id}`}>
                          <span className="flex items-center gap-1.5">
                            <Trophy className="w-3 h-3 text-sanctum-gold" />
                            {e.name}
                          </span>
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowNewProject(v => !v)}
                className="border-border flex-shrink-0"
                title="Create new project"
              >
                {showNewProject ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </Button>
            </div>

            <AnimatePresence>
              {showNewProject && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex gap-2 mt-2">
                    <Input
                      value={newProjectTitle}
                      onChange={e => setNewProjectTitle(e.target.value)}
                      placeholder="New project name..."
                      className="bg-muted border-border text-foreground"
                      onKeyDown={e => e.key === 'Enter' && handleCreateProject()}
                      autoFocus
                    />
                    <Button
                      type="button"
                      onClick={handleCreateProject}
                      disabled={creating || !newProjectTitle.trim()}
                      className="bg-sanctum-purple/20 text-sanctum-purple hover:bg-sanctum-purple/30 border border-sanctum-purple/30 flex-shrink-0"
                    >
                      {creating ? '...' : 'Create'}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

          <AccountabilityPicker value={accountability} onChange={setAccountability} />

        {globalEventId && (
          <p className="text-xs text-sanctum-gold text-center bg-sanctum-gold/5 border border-sanctum-gold/20 rounded-lg py-2">
            🏆 Words written this session will count toward the global event leaderboard
          </p>
        )}
        {!globalEventId && projectId !== 'none' && (
          <p className="text-xs text-sanctum-green text-center bg-sanctum-green/5 border border-sanctum-green/20 rounded-lg py-2">
            {projectContent ? '📄 Most recent draft will be loaded into the editor' : '✦ New project — editor will start blank'}
          </p>
        )}

        <Button
          onClick={async () => {
            if (!validate()) return;
            const pid = projectId === 'none' ? '' : projectId;
            await activatePendingBoosts();
            // Clear the correct autosave key (never pass empty without intent)
            clearLocal(pid);
            onStart({ wordGoal, duration, projectId: pid, initialContent: projectContent || null, accountability, globalEventId: globalEventId || null });
          }}
          className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-white font-semibold py-6 text-base"
        >
          <Play className="w-4 h-4 mr-2" />
          Begin Session
        </Button>
      </div>
    </motion.div>
  );
}