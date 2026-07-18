import db from '@/api/base44Client';
import React, { useState, useMemo } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Plus, FolderOpen, Lightbulb, Trash2, Pencil, ExternalLink, Book, Vault, Users } from 'lucide-react';
import IdeaVaultModal from '@/components/ideas/IdeaVaultModal';
import { AnimatePresence } from 'framer-motion';
import ReadingMode from '@/components/projects/ReadingMode';
import { loadLocal } from '@/lib/autosave';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import ProjectStatistics from '@/components/projects/ProjectStatistics';
import { useAuth } from '@/lib/AuthContext';
import ProjectTemplatePicker from '@/components/projects/ProjectTemplatePicker';
import { userStorage } from '@/lib/userStorage';
import { useSanctum } from '@/lib/SanctumContext';
import CollaborationTab from '@/components/projects/CollaborationTab';

const GENRES = ['Fantasy', 'Sci-Fi', 'Romance', 'Thriller', 'Horror', 'Literary Fiction', 'Mystery', 'Non-Fiction', 'Other'];
const TABS = ['Projects', 'Statistics', 'Ideas', 'Collaboration'];

export default function Projects() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { recalculateTotalWords } = useSanctum();
  const [activeTab, setActiveTab] = useState('Projects');
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [ideaDialogOpen, setIdeaDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [projectForm, setProjectForm] = useState({ title: '', premise: '', genre: '', word_goal: 10000 });
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [ideaForm, setIdeaForm] = useState({ title: '', description: '', genre: '' });
  const [ideaPopup, setIdeaPopup] = useState(null);
  const [editingIdea, setEditingIdea] = useState(null);
  const [readingProject, setReadingProject] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'project'|'idea', item }
  const [deleting, setDeleting] = useState(false);

  const [vaultIdea, setVaultIdea] = useState(null);
  const [projectPopup, setProjectPopup] = useState(null);

  const queryClient = useQueryClient();

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => db.entities.Project.filter({ created_by: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const { data: allDrafts = [] } = useQuery({
    queryKey: ['drafts', user?.email],
    queryFn: () => db.entities.Draft.filter({ created_by: user.email }, '-created_date', 500),
    enabled: !!user?.email,
  });

  // Merge latest draft word count + content into each project for display
  const projectsWithLatestDraft = useMemo(() => {
    return projects.map(p => {
      const projectDrafts = allDrafts
        .filter(d => d.project_id === p.id)
        .sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      const latest = projectDrafts[0];
      if (!latest) return p;
      return {
        ...p,
        current_words: latest.word_count || 0,
        content: latest.content || '',
      };
    });
  }, [projects, allDrafts]);

  const { data: ideas = [], isLoading: loadingIdeas } = useQuery({
    queryKey: ['ideas', user?.email],
    queryFn: () => db.entities.Idea.filter({ created_by: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const [generatingTabs, setGeneratingTabs] = useState(false);

  const createProject = useMutation({
    mutationFn: (data) => db.entities.Project.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects'] }); queryClient.invalidateQueries({ queryKey: ['session-setup-projects'] }); },
  });

  const updateProject = useMutation({
    mutationFn: ({ id, data }) => db.entities.Project.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects'] }); queryClient.invalidateQueries({ queryKey: ['session-setup-projects'] }); setProjectDialogOpen(false); resetProjectForm(); },
  });

  const deleteProject = useMutation({
    mutationFn: async (id) => {
      // Cascade delete all data tied to this project
      const [drafts, sessions, worlds, entries, maps] = await Promise.all([
        db.entities.Draft.filter({ project_id: id }, '-created_date', 500),
        db.entities.WritingSession.filter({ project_id: id }, '-created_date', 500),
        db.entities.WorldBuilding.filter({ project_id: id }, '-created_date', 10),
        db.entities.WorldEntry.filter({ project_id: id }, '-created_date', 500),
        db.entities.WorldMap.filter({ project_id: id }, '-created_date', 10),
      ]);
      await Promise.all([
        ...drafts.map(d => db.entities.Draft.delete(d.id)),
        ...sessions.map(s => db.entities.WritingSession.delete(s.id)),
        ...worlds.map(w => db.entities.WorldBuilding.delete(w.id)),
        ...entries.map(e => db.entities.WorldEntry.delete(e.id)),
        ...maps.map(m => db.entities.WorldMap.delete(m.id)),
        db.entities.Project.delete(id),
      ]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['session-setup-projects'] });
      queryClient.invalidateQueries({ queryKey: ['worldEntries'] });
      queryClient.invalidateQueries({ queryKey: ['worlds'] });
      // Recalculate total_words since drafts were deleted
      recalculateTotalWords().catch(() => {});
    },
  });

  const createIdea = useMutation({
    mutationFn: (data) => db.entities.Idea.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['ideas'] }); setIdeaDialogOpen(false); setIdeaForm({ title: '', description: '', genre: '' }); },
  });

  const updateIdea = useMutation({
    mutationFn: ({ id, data }) => db.entities.Idea.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['ideas'] }); setIdeaDialogOpen(false); setEditingIdea(null); setIdeaForm({ title: '', description: '', genre: '' }); },
  });

  const deleteIdea = useMutation({
    mutationFn: async (id) => {
      // Cascade delete vault entries tied to this idea
      const vaultEntries = await db.entities.IdeaVault.filter({ idea_id: id }, '-created_date', 200);
      await Promise.all(vaultEntries.map(e => db.entities.IdeaVault.delete(e.id)));
      await db.entities.Idea.delete(id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] }),
  });

  const openEditIdea = (idea) => {
    setEditingIdea(idea);
    setIdeaForm({ title: idea.title, description: idea.description || '', genre: idea.genre || '' });
  };

  const handleSubmitIdea = () => {
    if (editingIdea) {
      updateIdea.mutate({ id: editingIdea.id, data: ideaForm });
    } else {
      createIdea.mutate(ideaForm);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    if (confirmDelete.type === 'project') {
      await deleteProject.mutateAsync(confirmDelete.item.id);
    } else {
      await deleteIdea.mutateAsync(confirmDelete.item.id);
    }
    setDeleting(false);
    setConfirmDelete(null);
  };

  const resetProjectForm = () => { setProjectForm({ title: '', premise: '', genre: '', word_goal: 10000 }); setEditing(null); setSelectedTemplate(null); };

  const applyTemplateToProject = async (template, projectId, genre) => {
    if (!template || !template.tabs || template.tabs.length === 0) return;
    const key = `sanctum_custom_world_tabs__${projectId}`;

    // Generate AI fields + seed content for each tab concurrently
    const tabs = await Promise.all(template.tabs.map(async (tabLabel) => {
      const id = tabLabel.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now() + Math.random().toString(36).slice(2, 5);
      let fields = [];
      let seedContent = {};
      try {
        const result = await db.integrations.Core.InvokeLLM({
          prompt: `You are a worldbuilding assistant helping a ${genre || 'fiction'} writer.
Generate 4-7 highly specific, structured fields for a worldbuilding tab called "${tabLabel}" in a ${genre || 'fiction'} story.

The fields must be deeply tailored to BOTH the genre ("${genre}") AND the tab name ("${tabLabel}").
Think about what a serious ${genre} writer would actually need to fill in for this specific category.

Reference examples (use these as a quality bar — apply the same logic to any genre/tab combination):
- Epic Fantasy "Magic System" → Rules & Limitations, Source of Power, Types of Magic, Magic in Society, Known Spells/Abilities
- Epic Fantasy "Bestiary" → Creature Name & Classification, Physical Description, Habitat & Behaviour, Threat Level & Weaknesses, Role in the World
- Epic Fantasy "Pantheon & Religion" → Deity Name & Domain, Origin Myth, Worship Practices & Rituals, Relationship Between Gods, Impact on Mortal World
- Thriller/Crime "Suspect Board" → Suspect Name & Profile, Motive, Alibi, Connection to Victim, Current Status
- Thriller/Crime "Evidence Log" → Evidence Item, Where/When Found, Chain of Custody, What It Proves or Disproves, Current Location
- Thriller/Crime "Crime Timeline" → Date & Time, Event, Who Was Present, What It Reveals, Contradictions With Other Evidence
- Romance "Relationship Timeline" → First Meeting, First Conflict, Turning Points, Lowest Point, Resolution
- Romance "Character Chemistry Notes" → What draws them together, What pushes them apart, Unspoken tensions, Communication differences, What each needs
- Horror "Fear Mechanics" → Core Fear, How Fear Escalates, What the Protagonist Does Not Know, Point of No Return, Rules of Survival
- Horror "Monster/Entity Rules" → What It Is, Origin, How It Hunts or Operates, Weaknesses, What Happens if Rules Are Broken
- Sci-Fi "Technology & Ships" → Technology Name, How It Works, Who Has Access, Limitations & Failure Points, Impact on Society
- Sci-Fi "Galactic Politics" → Faction Name, Who They Control, Their Goals, Enemies & Allies, Current Political Tension
- Mystery "Clue Tracker" → Clue Description, Where Found, What It Points To, Is It a Red Herring, Has the Detective Found It
- Mystery "Reveal Timeline" → What the Reader Learns, What the Detective Learns, What the Killer Knows, Chapter/Scene, Impact on Investigation

For each field also provide a pre_populated value: a short, specific guiding prompt written as an INSTRUCTION to the writer (e.g. "Describe the physical cost of using magic — fatigue, blood, years of life?"). This is the content the writer sees INSIDE the field when they first open the tab. It must be directly actionable and specific to ${genre} + ${tabLabel}.

Use "textarea" for descriptive fields and "text" for short factual fields.
Return JSON only.
Return format: { "fields": [{ "key": "snake_case_key", "label": "Human Label", "type": "text|textarea", "placeholder": "short input hint", "pre_populated": "specific guiding question or instruction the writer should answer" }] }`,
          response_json_schema: {
            type: 'object',
            properties: {
              fields: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    key: { type: 'string' },
                    label: { type: 'string' },
                    type: { type: 'string' },
                    placeholder: { type: 'string' },
                    pre_populated: { type: 'string' },
                  },
                },
              },
            },
          },
        });
        fields = (result?.fields || []).map(({ pre_populated, ...f }) => {
          if (pre_populated) seedContent[f.key] = pre_populated;
          return f;
        });
      } catch {
        fields = [
          { key: 'description', label: 'Description', type: 'textarea', placeholder: `Describe this ${tabLabel} entry...` },
          { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Additional notes...' },
        ];
      }

      // Create a seed WorldEntry for this tab pre-populated with the guiding content
      if (Object.keys(seedContent).length > 0) {
        await db.entities.WorldEntry.create({
          project_id: projectId,
          type: id,
          name: `${tabLabel} Template`,
          summary: `Pre-populated template for ${tabLabel}`,
          fields: seedContent,
          tags: ['template'],
        });
      }

      return { id, label: tabLabel, custom: true, fields };
    }));

    userStorage.setItem(key, JSON.stringify(tabs));
  };

  const handleSubmitProject = async () => {
    if ((projectForm.word_goal || 0) < 1000) return;
    if (editing) {
      updateProject.mutate({ id: editing.id, data: projectForm });
    } else {
      const newProject = await createProject.mutateAsync({ ...projectForm, current_words: 0, status: 'active' });
      if (selectedTemplate) {
        setGeneratingTabs(true);
        try {
          await applyTemplateToProject(selectedTemplate, newProject.id, projectForm.genre);
        } finally {
          setGeneratingTabs(false);
        }
      }
      setProjectDialogOpen(false);
      resetProjectForm();
    }
  };

  const openEditProject = (p) => {
    setEditing(p);
    setProjectForm({ title: p.title, premise: p.premise || '', genre: p.genre || '', word_goal: p.word_goal || 10000 });
    setProjectDialogOpen(true);
  };

  return (
    <div className="p-6 lg:p-10 max-w-5xl">
      <AnimatePresence>
        {readingProject && <ReadingMode project={readingProject} onClose={() => setReadingProject(null)} />}
      </AnimatePresence>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Projects</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your writing projects and ideas</p>
        </div>
        {activeTab === 'Statistics' || activeTab === 'Collaboration' ? null : activeTab === 'Projects' ? (
          <Dialog open={projectDialogOpen} onOpenChange={(o) => { setProjectDialogOpen(o); if (!o) resetProjectForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-sanctum-green hover:bg-sanctum-green/90 text-white">
                <Plus className="w-4 h-4 mr-2" /> New Project
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border text-foreground">
              <DialogHeader>
                <DialogTitle>{editing ? 'Edit Project' : 'New Project'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Title</Label>
                  <Input value={projectForm.title} onChange={e => setProjectForm({ ...projectForm, title: e.target.value })} className="bg-muted border-border" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Premise</Label>
                  <Textarea value={projectForm.premise} onChange={e => setProjectForm({ ...projectForm, premise: e.target.value })} className="bg-muted border-border h-24" />
                </div>
                {!editing && (
                  <ProjectTemplatePicker selected={selectedTemplate} onSelect={setSelectedTemplate} />
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground uppercase">Genre</Label>
                    <Select value={GENRES.includes(projectForm.genre) ? projectForm.genre : ''} onValueChange={v => setProjectForm({ ...projectForm, genre: v })}>
                      <SelectTrigger className="bg-muted border-border"><SelectValue placeholder={projectForm.genre || "Select genre"} /></SelectTrigger>
                      <SelectContent>
                        {GENRES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                        <div className="p-2 border-t border-border mt-1">
                          <Input
                            value={GENRES.includes(projectForm.genre) ? '' : projectForm.genre}
                            onChange={e => setProjectForm({ ...projectForm, genre: e.target.value })}
                            placeholder="Custom genre..."
                            className="bg-muted border-border text-sm h-7"
                            onKeyDown={e => e.stopPropagation()}
                            onClick={e => e.stopPropagation()}
                          />
                        </div>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground uppercase">Word Goal (min 1,000)</Label>
                    <Input type="number" min={1000} value={projectForm.word_goal} onChange={e => setProjectForm({ ...projectForm, word_goal: e.target.value === '' ? '' : Number(e.target.value) })} className="bg-muted border-border font-mono" />
                  </div>
                </div>
                <Button onClick={handleSubmitProject} disabled={(projectForm.word_goal || 0) < 1000 || createProject.isPending || generatingTabs} className="w-full bg-sanctum-green hover:bg-sanctum-green/90 text-white">
                  {createProject.isPending ? 'Creating project...' : generatingTabs ? '✨ Generating world tabs...' : editing ? 'Update Project' : 'Create Project'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        ) : (
          <Dialog open={ideaDialogOpen} onOpenChange={(o) => { setIdeaDialogOpen(o); if (!o) { setEditingIdea(null); setIdeaForm({ title: '', description: '', genre: '' }); } }}>
            <DialogTrigger asChild>
              <Button className="bg-sanctum-gold hover:bg-sanctum-gold/90 text-black font-semibold">
                <Plus className="w-4 h-4 mr-2" /> New Idea
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border text-foreground">
              <DialogHeader><DialogTitle>{editingIdea ? 'Edit Idea' : 'New Idea'}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Title</Label>
                  <Input value={ideaForm.title} onChange={e => setIdeaForm({ ...ideaForm, title: e.target.value })} className="bg-muted border-border" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Description / Blurb</Label>
                  <Textarea value={ideaForm.description} onChange={e => setIdeaForm({ ...ideaForm, description: e.target.value })} className="bg-muted border-border h-32" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Genre</Label>
                  <Select value={GENRES.includes(ideaForm.genre) ? ideaForm.genre : ''} onValueChange={v => setIdeaForm({ ...ideaForm, genre: v })}>
                    <SelectTrigger className="bg-muted border-border"><SelectValue placeholder={ideaForm.genre || "Select genre"} /></SelectTrigger>
                    <SelectContent>
                      {GENRES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      <div className="p-2 border-t border-border mt-1">
                        <Input
                          value={GENRES.includes(ideaForm.genre) ? '' : ideaForm.genre}
                          onChange={e => setIdeaForm({ ...ideaForm, genre: e.target.value })}
                          placeholder="Custom genre..."
                          className="bg-muted border-border text-sm h-7"
                          onKeyDown={e => e.stopPropagation()}
                          onClick={e => e.stopPropagation()}
                        />
                      </div>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleSubmitIdea} disabled={!ideaForm.title} className="w-full bg-sanctum-gold hover:bg-sanctum-gold/90 text-black font-semibold">
                  {editingIdea ? 'Update Idea' : 'Save Idea'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-muted/50 p-1 rounded-lg w-fit">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Collaboration Tab */}
      {activeTab === 'Collaboration' && <CollaborationTab />}

      {/* Statistics Tab */}
      {activeTab === 'Statistics' && <ProjectStatistics />}

      {/* Projects Tab */}
      {activeTab === 'Projects' && (
        loadingProjects ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-muted border-t-sanctum-green rounded-full animate-spin" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <FolderOpen className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No projects yet. Create your first project!</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projectsWithLatestDraft.map((p, i) => {
              const progress = p.word_goal > 0 ? Math.min((p.current_words || 0) / p.word_goal * 100, 100) : 0;
              return (
                <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="bg-card border-border p-5 hover:border-sanctum-green/30 transition-colors group cursor-pointer" onClick={() => setProjectPopup(p)}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-foreground">{p.title}</h3>
                        {p.genre && <span className="text-xs text-sanctum-purple bg-sanctum-purple/10 px-2 py-0.5 rounded-full">{p.genre}</span>}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                       <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-sanctum-blue" title="Reading Mode" onClick={(e) => { e.stopPropagation(); setReadingProject(p); }}>
                         <Book className="w-3 h-3" />
                       </Button>
                       <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={(e) => { e.stopPropagation(); openEditProject(p); }}>
                          <Pencil className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); setConfirmDelete({ type: 'project', item: p }); }}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    {p.premise && <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{p.premise}</p>}
                    <div className="flex items-center gap-3 mb-3">
                      <Progress value={progress} className="flex-1 h-2 bg-muted [&>div]:bg-sanctum-green" />
                      <span className="text-xs font-mono text-muted-foreground">{p.current_words || 0}/{p.word_goal}</span>
                    </div>
                    <Button
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); navigate('/Desk', { state: { openProjectId: p.id } }); }}
                      className="w-full h-7 text-xs bg-sanctum-green/10 text-sanctum-green hover:bg-sanctum-green/20 border border-sanctum-green/30 gap-1.5"
                    >
                      <ExternalLink className="w-3 h-3" /> Open
                    </Button>
                   </Card>
                </motion.div>
              );
            })}
          </div>
        )
      )}

      {/* Ideas Tab */}
      {activeTab === 'Ideas' && (
        loadingIdeas ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-muted border-t-sanctum-gold rounded-full animate-spin" />
          </div>
        ) : ideas.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Lightbulb className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No ideas yet. Start capturing your inspirations!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ideas.map((idea, i) => (
              <motion.div key={idea.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="bg-card border-border p-5 hover:border-sanctum-gold/30 transition-colors group cursor-pointer" onClick={() => setIdeaPopup(idea)}>
                   <div className="flex items-start justify-between mb-2">
                     <h3 className="font-semibold text-foreground">{idea.title}</h3>
                     <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                       <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-sanctum-gold" title="Idea Vault" onClick={(e) => { e.stopPropagation(); setVaultIdea(idea); }}>
                         <Vault className="w-3 h-3" />
                       </Button>
                       <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-sanctum-gold" onClick={(e) => { e.stopPropagation(); openEditIdea(idea); setIdeaDialogOpen(true); }}>
                         <Pencil className="w-3 h-3" />
                       </Button>
                       <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); setConfirmDelete({ type: 'idea', item: idea }); }}>
                         <Trash2 className="w-3 h-3" />
                       </Button>
                     </div>
                   </div>
                   {idea.genre && <span className="text-xs text-sanctum-purple bg-sanctum-purple/10 px-2 py-0.5 rounded-full">{idea.genre}</span>}
                   {idea.description && (
                     <p className="text-sm text-muted-foreground mt-3 line-clamp-4">{idea.description}</p>
                   )}
                 </Card>
              </motion.div>
            ))}
          </div>
        )
      )}

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!confirmDelete}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={confirmDelete?.type === 'project' ? 'Delete Project' : 'Delete Idea'}
        description={`Are you sure you want to delete "${confirmDelete?.item?.title}"? This cannot be undone.`}
      />

      {/* Idea Vault Modal */}
      {vaultIdea && (
        <IdeaVaultModal
          idea={vaultIdea}
          open={!!vaultIdea}
          onClose={() => setVaultIdea(null)}
        />
      )}

      {/* Project Details Popup */}
      <Dialog open={!!projectPopup} onOpenChange={(o) => { if (!o) setProjectPopup(null); }}>
        <DialogContent className="bg-card border-border text-foreground max-w-lg">
          <DialogHeader>
            <DialogTitle>{projectPopup?.title}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center gap-2 flex-wrap">
            {projectPopup?.genre && (
              <span className="text-xs text-sanctum-purple bg-sanctum-purple/10 px-2 py-0.5 rounded-full">{projectPopup.genre}</span>
            )}
            {projectPopup?.status && (
              <span className="text-xs text-sanctum-green bg-sanctum-green/10 px-2 py-0.5 rounded-full capitalize">{projectPopup.status}</span>
            )}
          </div>
          {projectPopup?.word_goal != null && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Progress value={projectPopup.word_goal > 0 ? Math.min((projectPopup.current_words || 0) / projectPopup.word_goal * 100, 100) : 0} className="flex-1 h-2 bg-muted [&>div]:bg-sanctum-green" />
                <span className="text-xs font-mono text-muted-foreground">{projectPopup.current_words || 0}/{projectPopup.word_goal}</span>
              </div>
            </div>
          )}
          {projectPopup?.premise && (
            <div className="overflow-y-auto max-h-48 pr-2">
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{projectPopup.premise}</p>
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => { const p = projectPopup; setProjectPopup(null); openEditProject(p); }}
              className="flex-1 border-border text-foreground hover:bg-muted gap-1.5"
            >
              <Pencil className="w-3 h-3" /> Edit
            </Button>
            <Button
              size="sm"
              onClick={() => { const p = projectPopup; setProjectPopup(null); navigate('/Desk', { state: { openProjectId: p.id } }); }}
              className="flex-1 bg-sanctum-green hover:bg-sanctum-green/90 text-white gap-1.5"
            >
              <ExternalLink className="w-3 h-3" /> Open
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Idea Description Popup */}
      <Dialog open={!!ideaPopup} onOpenChange={(o) => { if (!o) setIdeaPopup(null); }}>
        <DialogContent className="bg-card border-border text-foreground max-w-lg">
          <DialogHeader>
            <DialogTitle>{ideaPopup?.title}</DialogTitle>
          </DialogHeader>
          {ideaPopup?.genre && (
            <span className="text-xs text-sanctum-purple bg-sanctum-purple/10 px-2 py-0.5 rounded-full w-fit">{ideaPopup.genre}</span>
          )}
          <div className="overflow-y-auto h-64 pr-2">
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{ideaPopup?.description}</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}