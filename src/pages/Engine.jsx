import db from '@/api/base44Client';
import React, { useState, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import { Cpu, Copy, Loader2, Sparkles, Vault, BookText, FolderOpen, Globe, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '@/lib/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const SOURCE_TABS = [
  { id: 'ideas', label: 'From Ideas', icon: BookText },
  { id: 'projects', label: 'From Projects', icon: FolderOpen },
];

const STYLE_OPTIONS = [
  { group: 'Tone & Style', items: [
    { id: 'avoidCliches', label: 'Avoid Clichés' },
    { id: 'darkTone', label: 'Dark Tone' },
    { id: 'fastPaced', label: 'Fast-Paced' },
    { id: 'slowBurn', label: 'Slow Burn' },
    { id: 'highStakes', label: 'High Stakes' },
    { id: 'comicRelief', label: 'Comic Relief' },
  ]},
  { group: 'Structure & Narrative', items: [
    { id: 'nonLinearStructure', label: 'Non-Linear Structure' },
    { id: 'unreliableNarrator', label: 'Unreliable Narrator' },
    { id: 'multiplePoV', label: 'Multiple POV' },
    { id: 'openEnding', label: 'Open / Ambiguous Ending' },
  ]},
  { group: 'Themes & Subplots', items: [
    { id: 'romanticSubplot', label: 'Romantic Subplot' },
    { id: 'philosophicalThemes', label: 'Philosophical Themes' },
  ]},
];

const RESEARCH_TOPICS = [
  { id: 'history', label: 'Historical Context' },
  { id: 'science', label: 'Scientific Accuracy' },
  { id: 'mythology', label: 'Mythology & Folklore' },
  { id: 'geography', label: 'Geography & Locations' },
  { id: 'culture', label: 'Culture & Traditions' },
  { id: 'psychology', label: 'Psychology & Behaviour' },
];

export default function Engine() {
  const [activeTab, setActiveTab] = useState('ideas');
  const [selectedIdea, setSelectedIdea] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [options, setOptions] = useState({
    avoidCliches: false,
    darkTone: false,
    fastPaced: false,
    nonLinearStructure: false,
    unreliableNarrator: false,
    multiplePoV: false,
    romanticSubplot: false,
    comicRelief: false,
    openEnding: false,
    highStakes: false,
    slowBurn: false,
    philosophicalThemes: false,
  });
  const [researchEnabled, setResearchEnabled] = useState(false);
  const [researchTopics, setResearchTopics] = useState({
    history: false, science: false, mythology: false, geography: false, culture: false, psychology: false,
  });
  const [outline, setOutline] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingToVault, setSavingToVault] = useState(false);

  const { user } = useAuth();

  const { data: ideas = [] } = useQuery({
    queryKey: ['ideas', user?.email],
    queryFn: () => db.entities.Idea.filter({ created_by: user.email }, '-created_date', 100),
    enabled: !!user?.email,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => db.entities.Project.filter({ created_by: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  const hasSourceSelected = activeTab === 'ideas' ? !!selectedIdea : !!selectedProject;
  const selectedSource = useMemo(() => {
    if (activeTab === 'ideas') return ideas.find(i => i.id === selectedIdea);
    return projects.find(p => p.id === selectedProject);
  }, [activeTab, selectedIdea, selectedProject, ideas, projects]);

  const activeResearchTopics = useMemo(
    () => RESEARCH_TOPICS.filter(t => researchTopics[t.id]).map(t => t.label),
    [researchTopics]
  );

  const buildPrompt = (source) => {
    const optionsList = [];
    Object.entries(options).forEach(([key, val]) => {
      if (!val) return;
      const map = {
        avoidCliches: 'avoid clichés and overused tropes',
        darkTone: 'dark, gritty tone',
        fastPaced: 'fast-paced, high-action narrative',
        nonLinearStructure: 'non-linear, fragmented story structure',
        unreliableNarrator: 'unreliable narrator with hidden truths',
        multiplePoV: 'multiple POV characters',
        romanticSubplot: 'meaningful romantic subplot',
        comicRelief: 'moments of comic relief and levity',
        openEnding: 'ambiguous or open ending',
        highStakes: 'extremely high stakes — life, death, or world-altering consequences',
        slowBurn: 'slow burn tension and gradual reveals',
        philosophicalThemes: 'deep philosophical or moral themes',
      };
      if (map[key]) optionsList.push(map[key]);
    });

    const premise = activeTab === 'ideas'
      ? source.description || 'No description provided'
      : source.premise || source.description || 'No premise provided';

    const researchSection = researchEnabled
      ? `\n\nResearch focus areas the writer wants to explore: ${activeResearchTopics.length > 0 ? activeResearchTopics.join(', ') : 'General factual accuracy'}.
At the END of your outline, add a clearly-separated "## 📚 Research Resources" section. List 5–10 REAL, verifiable sources the writer should consult to ground this story in fact. For each entry include:
- A descriptive title
- The real source type (e.g. encyclopedia article, academic journal, museum archive, government dataset, reputable news outlet)
- A real, working URL when one is known; if uncertain, name the specific resource/page the writer can search for on a reputable site instead of inventing a URL
- A one-line note on why it is relevant to this story

Prioritise reputable, factual sources (Wikipedia, Britannica, government/museum sites, academic databases, NASA, WHO, peer-reviewed journals, archives like Project Gutenberg, JSTOR, arXiv, etc.). Do NOT fabricate sources that do not exist — if unsure of an exact URL, point to the real site's homepage or search path.`
      : '';

    return `Generate a detailed story outline for the following ${activeTab === 'ideas' ? 'idea' : 'project'}:

Title: ${source.title}
Genre: ${source.genre || 'General'}
${activeTab === 'ideas' ? 'Description' : 'Premise'}: ${premise}

Style preferences: ${optionsList.length > 0 ? optionsList.join(', ') : 'None specified'}

Please provide:
1. A compelling hook/opening
2. 3–5 major plot points
3. Character archetypes needed
4. A satisfying conclusion direction
5. Potential themes to explore${researchSection}

Format the outline in clear, readable markdown.`;
  };

  const handleGenerate = async () => {
    if (!selectedSource) return;

    setLoading(true);
    setOutline('');
    try {
      const prompt = buildPrompt(selectedSource);
      const payload = { prompt };
      if (researchEnabled) {
        payload.add_context_from_internet = true;
        payload.model = 'gemini_3_flash';
      }
      const result = await db.integrations.Core.InvokeLLM(payload);
      setOutline(typeof result === 'string' ? result : JSON.stringify(result));
    } catch (err) {
      toast.error('Failed to generate outline. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(outline);
    toast.success('Outline copied to clipboard');
  };

  const handleSaveToVault = async () => {
    if (!selectedSource || !outline) return;
    setSavingToVault(true);
    try {
      const title = `Engine Outline — ${new Date().toLocaleDateString()}`;
      if (activeTab === 'ideas') {
        await db.entities.IdeaVault.create({ idea_id: selectedSource.id, title, content: outline });
      } else {
        // For projects, stash as an idea linked vault entry keyed by a synthetic idea id
        const synthetic = await db.entities.Idea.create({
          title: `Project Idea — ${selectedSource.title}`,
          description: selectedSource.premise || '',
          genre: selectedSource.genre || '',
        });
        await db.entities.IdeaVault.create({ idea_id: synthetic.id, title, content: outline });
      }
      setSavingToVault(false);
      toast.success('Outline saved to Idea Vault!');
    } catch (err) {
      setSavingToVault(false);
      toast.error('Could not save to vault.');
    }
  };

  const toggleResearchTopic = (id, checked) => {
    setResearchTopics(prev => {
      const next = { ...prev, [id]: checked };
      if (Object.values(next).some(Boolean)) setResearchEnabled(true);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <div className="p-6 pb-0">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <Cpu className="w-6 h-6 text-sanctum-blue" /> Story Engine
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Generate story outlines from your ideas and projects</p>
      </div>

      {/* Source tabs */}
      <div className="px-6 pt-4">
        <div className="flex gap-1 bg-muted/50 p-1 rounded-lg w-fit">
          {SOURCE_TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setSelectedIdea(''); setSelectedProject(''); }}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 grid lg:grid-cols-3 gap-6 p-6 overflow-hidden min-h-0">
        {/* Controls */}
        <Card className="bg-card border-border p-6 space-y-5 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <Label className="text-xs text-muted-foreground uppercase mb-2 block">
                {activeTab === 'ideas' ? 'Select Idea' : 'Select Project'}
              </Label>
              <Select
                value={activeTab === 'ideas' ? selectedIdea : selectedProject}
                onValueChange={activeTab === 'ideas' ? setSelectedIdea : setSelectedProject}
              >
                <SelectTrigger className="bg-muted border-border">
                  <SelectValue placeholder={activeTab === 'ideas' ? 'Choose an idea' : 'Choose a project'} />
                </SelectTrigger>
                <SelectContent>
                  {(activeTab === 'ideas' ? ideas : projects).map(item => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.title}{activeTab === 'projects' && item.genre ? ` · ${item.genre}` : ''}
                    </SelectItem>
                  ))}
                  {(activeTab === 'ideas' ? ideas : projects).length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      No {activeTab === 'ideas' ? 'ideas' : 'projects'} yet.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </motion.div>
          </AnimatePresence>

          {/* Style options */}
          <div className="space-y-3">
            {STYLE_OPTIONS.map(group => (
              <div key={group.group}>
                <Label className="text-xs text-muted-foreground uppercase">{group.group}</Label>
                <div className="mt-1.5 space-y-1">
                  {group.items.map(opt => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <Checkbox
                        id={opt.id}
                        checked={options[opt.id]}
                        onCheckedChange={v => setOptions({ ...options, [opt.id]: v })}
                      />
                      <label htmlFor={opt.id} className="text-sm text-foreground cursor-pointer">{opt.label}</label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Research option */}
          <div className="rounded-lg border border-sanctum-blue/30 bg-sanctum-blue/5 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4 h-4 text-sanctum-blue mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="researchEnabled"
                    checked={researchEnabled}
                    onCheckedChange={v => setResearchEnabled(v)}
                  />
                  <label htmlFor="researchEnabled" className="text-sm font-medium text-foreground cursor-pointer">
                    Research real sources
                  </label>
                </div>
                <p className="text-xs text-muted-foreground mt-1 ml-6">
                  Pulls live, factual web context and lists real, verifiable research resources in the outline.
                </p>
              </div>
            </div>

            <AnimatePresence>
              {researchEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <Label className="text-xs text-muted-foreground uppercase mb-2 block">Research focus</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {RESEARCH_TOPICS.map(topic => (
                      <div key={topic.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`rt-${topic.id}`}
                          checked={researchTopics[topic.id]}
                          onCheckedChange={v => toggleResearchTopic(topic.id, v)}
                        />
                        <label htmlFor={`rt-${topic.id}`} className="text-xs text-foreground cursor-pointer">
                          {topic.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={!hasSourceSelected || loading}
            className="w-full bg-sanctum-blue hover:bg-sanctum-blue/90 text-white"
          >
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            {loading ? (researchEnabled ? 'Researching & generating…' : 'Generating…') : 'Generate Outline'}
          </Button>
        </Card>

        {/* Output */}
        <div className="lg:col-span-2 flex flex-col min-h-0">
          {outline ? (
            <Card className="bg-card border-border p-6 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <h3 className="font-semibold text-foreground">Generated Outline</h3>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={handleCopy} className="text-muted-foreground hover:text-foreground">
                    <Copy className="w-4 h-4 mr-1" /> Copy
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveToVault}
                    disabled={savingToVault}
                    className="bg-sanctum-gold/10 hover:bg-sanctum-gold/20 text-sanctum-gold border border-sanctum-gold/30 gap-1.5"
                  >
                    {savingToVault ? <Loader2 className="w-3 h-3 animate-spin" /> : <Vault className="w-3 h-3" />}
                    Save to Vault
                  </Button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto prose prose-invert prose-sm max-w-none text-foreground">
                <ReactMarkdown
                  components={{
                    a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" className="text-sanctum-blue underline flex items-center gap-0.5" />,
                  }}
                >
                  {outline}
                </ReactMarkdown>
              </div>
            </Card>
          ) : (
            <Card className="bg-card border-border flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p className="text-sm">Select an {activeTab === 'ideas' ? 'idea' : 'project'} and generate an outline</p>
                {researchEnabled && (
                  <p className="text-xs mt-2 text-sanctum-blue/70 flex items-center justify-center gap-1">
                    <Globe className="w-3 h-3" /> Real-source research enabled
                  </p>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}