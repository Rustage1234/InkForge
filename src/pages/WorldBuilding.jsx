import db from '@/api/base44Client';
import React, { useState, useEffect, useRef } from 'react';

import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Globe, ChevronRight, CheckCircle2, User, MapPin, BookOpen, Network, Plus, Search, Trash2 } from 'lucide-react';
import RelationshipGraph from '@/components/worldbuilding/RelationshipGraph';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import WorldEntriesTab from '@/components/worldbuilding/WorldEntriesTab';
import { useNavigate, useLocation } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import CustomTabManager from '@/components/worldbuilding/CustomTabManager.jsx';
import GlobalWorldSearch from '@/components/worldbuilding/GlobalWorldSearch.jsx';
import { userStorage } from '@/lib/userStorage';
import PublicWorldsTab from '@/components/worldbuilding/PublicWorldsTab';

const SECTIONS = [
  {
    key: 'geography',
    label: 'Geography & Environment',
    emoji: '🗺️',
    placeholder: 'Describe the lands, terrain, climate zones, notable landmarks, oceans, mountains...',
    questions: ['What does the landscape look like?', 'What are the major regions?', 'What is the weather like in winter?'],
  },
  {
    key: 'government',
    label: 'Government & Politics',
    emoji: '⚖️',
    placeholder: 'What form of government exists? Who holds power? How are decisions made?',
    questions: ['What is the government structure?', 'Who rules and how did they gain power?', 'Are there political factions or conflicts?'],
  },
  {
    key: 'legal_system',
    label: 'Legal System',
    emoji: '📜',
    placeholder: 'How are laws enforced? What are punishments? Who judges crimes?',
    questions: ['What kind of legal system exists?', 'How are criminals tried?', 'What are the most serious crimes?'],
  },
  {
    key: 'economy',
    label: 'Economy & Trade',
    emoji: '💰',
    placeholder: 'What do people trade? What is the currency? Who controls wealth?',
    questions: ['What resources are valuable?', 'What is the trade system?', 'Are there rich and poor classes?'],
  },
  {
    key: 'daily_life',
    label: 'Daily Life & Customs',
    emoji: '🏡',
    placeholder: 'What do people do each day? What are common traditions, festivals, or rituals?',
    questions: ['What is a typical day like?', 'What customs are important?', 'How do people greet each other?'],
  },
  {
    key: 'food',
    label: 'Food & Drink',
    emoji: '🍲',
    placeholder: 'What do people eat and drink? Are there delicacies? What is forbidden?',
    questions: ['What do people eat daily?', 'Are there regional foods?', 'What do people drink socially?'],
  },
  {
    key: 'clothing',
    label: 'Clothing & Appearance',
    emoji: '👘',
    placeholder: 'What do people wear? Does it vary by class, region, or profession?',
    questions: ['What materials are clothes made from?', 'How does clothing signal status?', 'Are there cultural dress codes?'],
  },
  {
    key: 'religion',
    label: 'Religion & Belief Systems',
    emoji: '🕯️',
    placeholder: 'What gods or forces do people worship? What are sacred places or texts?',
    questions: ['What religions exist?', 'How does faith affect daily life?', 'Are there religious conflicts?'],
  },
  {
    key: 'history_lore',
    label: 'History & Lore',
    emoji: '📖',
    placeholder: 'What major events shaped this world? What myths or legends are told?',
    questions: ['What are the major historical events?', 'What wars or disasters shaped the world?', 'What do people believe about their origins?'],
  },
  {
    key: 'language',
    label: 'Language & Communication',
    emoji: '🗣️',
    placeholder: 'What languages are spoken? How do different groups communicate? Are there secret languages?',
    questions: ['What languages exist?', 'Is there a common tongue?', 'How do people write?'],
  },
  {
    key: 'technology_magic',
    label: 'Technology & Magic',
    emoji: '✨',
    placeholder: 'What technology exists? Is there magic? What are its rules and limits?',
    questions: ['What level of technology exists?', 'Is magic real? How does it work?', 'Who has access to magic or advanced tech?'],
  },
];

const BUILT_IN_TABS = [
  { id: 'world', label: 'World', icon: Globe },
  { id: 'character', label: 'Characters', icon: User },
  { id: 'location', label: 'Locations', icon: MapPin },
  { id: 'lore', label: 'Lore', icon: BookOpen },
  { id: 'relationships', label: 'Relationships', icon: Network },
  { id: 'public_worlds', label: 'Public Worlds', icon: Globe },
];

const customTabsKey = (projectId) => `sanctum_custom_world_tabs__${projectId || 'none'}`;
const tabOrderKey = (projectId) => `sanctum_tab_order__${projectId || 'none'}`;

export default function WorldBuilding() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingNav, setPendingNav] = useState(null);
  const [pendingTab, setPendingTab] = useState(null);
  const [pendingSection, setPendingSection] = useState(null);
  const [pendingProject, setPendingProject] = useState(null);
  const [activeTab, setActiveTab] = useState('world');
  const [activeSection, setActiveSection] = useState('geography');
  const [selectedProject, setSelectedProject] = useState('none');
  const [formData, setFormData] = useState({});
  const [worldId, setWorldId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [entryDirty, setEntryDirty] = useState(false);
  const anyDirty = dirty || entryDirty;

  // Custom tabs: [{ id, label, custom: true, fields: [...] }]
  const [customTabs, setCustomTabs] = useState([]);
  const [showAddTab, setShowAddTab] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [confirmDeleteTab, setConfirmDeleteTab] = useState(null); // tab id to delete

  const ALL_TABS_BASE = [
    ...BUILT_IN_TABS,
    ...customTabs.map(t => ({ ...t, icon: BookOpen })),
  ];

  const [tabOrder, setTabOrder] = useState([]);
  const dragTabRef = useRef(null);

  // Load project-specific tabs & order whenever selectedProject changes
  useEffect(() => {
    const savedTabs = (() => {
      try { return JSON.parse(userStorage.getItem(customTabsKey(selectedProject)) || '[]'); } catch { return []; }
    })();
    setCustomTabs(savedTabs);
    const builtInIds = BUILT_IN_TABS.map(t => t.id);
    const customIds = savedTabs.map(t => t.id);
    const allIds = [...builtInIds, ...customIds];
    const savedOrder = (() => {
      try {
        const saved = JSON.parse(userStorage.getItem(tabOrderKey(selectedProject)) || '[]');
        return saved.length ? saved : allIds;
      } catch { return allIds; }
    })();
    setTabOrder(savedOrder);
    setActiveTab('world');
  }, [selectedProject]);

  // Keep tabOrder in sync when customTabs change (new tabs appended)
  useEffect(() => {
    const allIds = ALL_TABS_BASE.map(t => t.id);
    const newIds = allIds.filter(id => !tabOrder.includes(id));
    if (newIds.length > 0) {
      const updated = [...tabOrder, ...newIds];
      setTabOrder(updated);
      userStorage.setItem(tabOrderKey(selectedProject), JSON.stringify(updated));
    }
  }, [customTabs]);

  const TABS = tabOrder
    .map(id => ALL_TABS_BASE.find(t => t.id === id))
    .filter(Boolean)
    .concat(ALL_TABS_BASE.filter(t => !tabOrder.includes(t.id)));

  const handleTabDragStart = (id) => { dragTabRef.current = id; };
  const handleTabDragOver = (e, id) => {
    e.preventDefault();
    const dragged = dragTabRef.current;
    if (!dragged || dragged === id) return;
    const ids = TABS.map(t => t.id);
    const from = ids.indexOf(dragged);
    const to = ids.indexOf(id);
    if (from === -1 || to === -1) return;
    const reordered = [...ids];
    reordered.splice(from, 1);
    reordered.splice(to, 0, dragged);
    setTabOrder(reordered);
    userStorage.setItem(tabOrderKey(selectedProject), JSON.stringify(reordered));
  };

  const handleCustomTabCreated = (tab) => {
    const updated = [...customTabs, tab];
    setCustomTabs(updated);
    userStorage.setItem(customTabsKey(selectedProject), JSON.stringify(updated));
    setActiveTab(tab.id);
  };

  const handleDeleteCustomTab = async (tabId) => {
    // Delete all WorldEntry records belonging to this tab type
    const toDelete = await db.entities.WorldEntry.filter({ type: tabId, created_by: user.email }, '-created_date', 500);
    await Promise.all(toDelete.map(e => db.entities.WorldEntry.delete(e.id)));

    // Clean up linked_ids references in other entries
    if (toDelete.length > 0) {
      const deletedIds = new Set(toDelete.map(e => e.id));
      const allOtherEntries = await db.entities.WorldEntry.filter({ created_by: user.email }, '-created_date', 500);
      const toUpdate = allOtherEntries.filter(e => (e.linked_ids || []).some(id => deletedIds.has(id)));
      await Promise.all(toUpdate.map(e =>
        db.entities.WorldEntry.update(e.id, { linked_ids: (e.linked_ids || []).filter(id => !deletedIds.has(id)) })
      ));
    }

    // Invalidate all worldEntry queries so stale data is cleared
    queryClient.invalidateQueries(['worldEntries']);

    const updated = customTabs.filter(t => t.id !== tabId);
    setCustomTabs(updated);
    userStorage.setItem(customTabsKey(selectedProject), JSON.stringify(updated));
    const newOrder = tabOrder.filter(id => id !== tabId);
    setTabOrder(newOrder);
    userStorage.setItem(tabOrderKey(selectedProject), JSON.stringify(newOrder));
    if (activeTab === tabId) setActiveTab('world');
    setConfirmDeleteTab(null);
    toast.success('Tab and all its entries deleted.');
  };

  const handleUpdateCustomTabFields = (tabId, fields) => {
    const updated = customTabs.map(t => t.id === tabId ? { ...t, fields } : t);
    setCustomTabs(updated);
    userStorage.setItem(customTabsKey(selectedProject), JSON.stringify(updated));
  };

  const getCustomTabFields = (tabId) => {
    return customTabs.find(t => t.id === tabId)?.fields || [];
  };

  // Warn before browser refresh/close
  useEffect(() => {
    const handler = (e) => {
      if (dirty) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  // Intercept sidebar link clicks when dirty
  useEffect(() => {
    if (!anyDirty) return;
    const handleClick = (e) => {
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingNav(href);
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [anyDirty, location.pathname]);

  const { data: projects = [] } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => db.entities.Project.filter({ created_by: user.email }, '-updated_date', 50),
    enabled: !!user?.email,
  });

  // All entries for global search
  const { data: allWorldEntries = [] } = useQuery({
    queryKey: ['worldEntries', 'all-search', selectedProject, user?.email],
    queryFn: () => db.entities.WorldEntry.filter({ created_by: user.email }, '-updated_date', 500),
    enabled: !!user?.email,
  });

  const { data: worlds = [], isLoading } = useQuery({
    queryKey: ['worlds', selectedProject, user?.email],
    queryFn: () => {
      const projectId = selectedProject !== 'none' ? selectedProject : '';
      return db.entities.WorldBuilding.filter({ project_id: projectId, created_by: user.email }, '-created_date', 1);
    },
    enabled: !!user?.email,
  });

  useEffect(() => {
    if (worlds.length > 0) {
      const w = worlds[0];
      setWorldId(w.id);
      setFormData({
        geography: w.geography || '',
        government: w.government || '',
        legal_system: w.legal_system || '',
        economy: w.economy || '',
        daily_life: w.daily_life || '',
        food: w.food || '',
        clothing: w.clothing || '',
        weather_winter: w.weather_winter || '',
        religion: w.religion || '',
        history_lore: w.history_lore || '',
        language: w.language || '',
        technology_magic: w.technology_magic || '',
      });
    } else {
      setWorldId(null);
      setFormData({});
    }
    setDirty(false);
  }, [worlds]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const data = { ...formData, project_id: selectedProject === 'none' ? '' : selectedProject };
      if (worldId) {
        return db.entities.WorldBuilding.update(worldId, data);
      } else {
        return db.entities.WorldBuilding.create(data);
      }
    },
    onSuccess: (result) => {
      setWorldId(result.id);
      setDirty(false);
      queryClient.invalidateQueries(['worlds']);
      toast.success('World saved!');
    },
  });

  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const currentSection = SECTIONS.find(s => s.key === activeSection);
  const completedSections = SECTIONS.filter(s => formData[s.key]?.trim()).length;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Custom tab dialogs */}
      <CustomTabManager
        open={showAddTab}
        onClose={() => setShowAddTab(false)}
        onCreated={handleCustomTabCreated}
        existingTabs={TABS}
        projectId={selectedProject !== 'none' ? selectedProject : null}
        genre={projects.find(p => p.id === selectedProject)?.genre || ''}
      />
      <GlobalWorldSearch
        open={showSearch}
        onClose={() => setShowSearch(false)}
        allEntries={allWorldEntries}
        customTabs={customTabs}
        onNavigate={(entry) => {
          const tabExists = TABS.find(t => t.id === entry.type);
          if (tabExists) setActiveTab(entry.type);
        }}
      />

      {/* Top tab bar */}
      <div className="flex items-center gap-1 px-4 pt-3 pb-0 border-b border-border bg-card/30 flex-shrink-0 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <div
              key={tab.id}
              className={`group flex items-center gap-1 border-b-2 -mb-px flex-shrink-0 ${
                isActive ? 'border-sanctum-blue' : 'border-transparent'
              }`}
            >
              <button
                draggable
                onDragStart={() => handleTabDragStart(tab.id)}
                onDragOver={(e) => handleTabDragOver(e, tab.id)}
                onClick={() => {
                  if (anyDirty && tab.id !== activeTab) {
                    setPendingTab(tab.id);
                    return;
                  }
                  setActiveTab(tab.id);
                  setEntryDirty(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive ? 'text-sanctum-blue' : 'text-muted-foreground hover:text-foreground'
                } cursor-grab active:cursor-grabbing`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
              {tab.custom && tab.id !== 'public_worlds' && (
                <button
                  onClick={e => { e.stopPropagation(); setConfirmDeleteTab(tab.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 mr-1 rounded text-muted-foreground hover:text-destructive transition-all"
                  title="Delete tab"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        {/* Add tab + Search */}
        <div className="flex items-center gap-1 px-2 pb-2 flex-shrink-0">
          <button
            onClick={() => setShowSearch(true)}
            title="Search all entries"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowAddTab(true)}
            title="Add custom tab"
            className="p-1.5 rounded-md text-muted-foreground hover:text-sanctum-purple hover:bg-muted transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Project selector in tab bar */}
        <div className="ml-auto pb-2 flex-shrink-0">
          <Select
            value={selectedProject}
            onValueChange={(val) => {
              if (anyDirty && val !== selectedProject) {
                setPendingProject(val);
              } else {
                setSelectedProject(val);
              }
            }}
          >
            <SelectTrigger className="h-7 text-xs bg-muted border-border w-40">
              <SelectValue placeholder="All projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No project</SelectItem>
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'relationships' ? (
        <div className="flex-1 overflow-hidden">
          <RelationshipGraph projectId={selectedProject !== 'none' ? selectedProject : null} customTabs={customTabs} />
        </div>
      ) : activeTab === 'public_worlds' ? (
        <div className="flex-1 overflow-y-auto p-6 lg:p-8 max-w-6xl">
          <PublicWorldsTab />
        </div>
      ) : activeTab !== 'world' ? (
        <div className="flex-1 overflow-hidden">
          <WorldEntriesTab
            projectId={selectedProject}
            type={activeTab}
            onDirtyChange={setEntryDirty}
            customTabFields={getCustomTabFields(activeTab)}
            onUpdateCustomTabFields={handleUpdateCustomTabFields}
            tabLabel={TABS.find(t => t.id === activeTab)?.label}
          />
        </div>
      ) : (
      <div className="flex flex-1 overflow-hidden">
      {/* Left sidebar — section list */}
      <div className="w-56 flex-shrink-0 border-r border-border bg-card/50 overflow-y-auto py-4">
        <div className="px-4 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-4 h-4 text-sanctum-blue" />
            <span className="text-sm font-bold text-foreground">World Anvil</span>
          </div>
          <p className="text-xs text-muted-foreground">{completedSections}/{SECTIONS.length} sections filled</p>
          <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-sanctum-blue transition-all duration-500"
              style={{ width: `${(completedSections / SECTIONS.length) * 100}%` }}
            />
          </div>
        </div>

        <nav className="space-y-0.5 px-2">
          {SECTIONS.map(section => {
            const isFilled = formData[section.key]?.trim();
            const isActive = activeSection === section.key;
            return (
              <button
                key={section.key}
                onClick={() => {
                  if (dirty && section.key !== activeSection) {
                    setPendingSection(section.key);
                    return;
                  }
                  setActiveSection(section.key);
                }}
                className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-sanctum-blue/10 text-sanctum-blue'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <span className="text-base leading-none">{section.emoji}</span>
                <span className="flex-1 truncate">{section.label}</span>
                {isFilled && <CheckCircle2 className="w-3 h-3 text-sanctum-green flex-shrink-0" />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main editor area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-10 max-w-3xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              {/* Section header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-3xl">{currentSection?.emoji}</span>
                    <h1 className="text-xl font-bold text-foreground">{currentSection?.label}</h1>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground ml-12">
                    <ChevronRight className="w-3 h-3" />
                    <span>World Building</span>
                    <ChevronRight className="w-3 h-3" />
                    <span>{currentSection?.label}</span>
                  </div>
                </div>
                <Button
                  onClick={() => saveMutation.mutate()}
                  disabled={saveMutation.isPending || !dirty}
                  size="sm"
                  className="bg-sanctum-blue hover:bg-sanctum-blue/90 text-white"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {saveMutation.isPending ? 'Saving...' : dirty ? 'Save' : 'Saved'}
                </Button>
              </div>

              {/* Guiding questions */}
              <Card className="bg-muted/40 border-border p-4 mb-5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Guiding Questions</p>
                <ul className="space-y-1.5">
                  {currentSection?.questions.map((q, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                      <span className="text-sanctum-blue mt-0.5">→</span>
                      {q}
                    </li>
                  ))}
                </ul>
              </Card>

              {/* Textarea */}
              <Textarea
                value={formData[activeSection] || ''}
                onChange={e => handleChange(activeSection, e.target.value)}
                placeholder={currentSection?.placeholder}
                className="min-h-[380px] bg-card border-border text-foreground text-sm leading-relaxed resize-none focus:border-sanctum-blue/60 focus:ring-sanctum-blue/20"
              />

              <div className="flex justify-between mt-3 text-xs text-muted-foreground">
                <span>{(formData[activeSection] || '').length} characters</span>
                <span>{(formData[activeSection] || '').trim() ? (formData[activeSection].trim().split(/\s+/).length) : 0} words</span>
              </div>

              {/* Navigation arrows */}
              <div className="flex justify-between mt-8">
                {SECTIONS.findIndex(s => s.key === activeSection) > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = SECTIONS[SECTIONS.findIndex(s => s.key === activeSection) - 1].key;
                      if (dirty) { setPendingSection(target); return; }
                      setActiveSection(target);
                    }}
                    className="text-xs"
                  >
                    ← Previous
                  </Button>
                )}
                <div className="flex-1" />
                {SECTIONS.findIndex(s => s.key === activeSection) < SECTIONS.length - 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = SECTIONS[SECTIONS.findIndex(s => s.key === activeSection) + 1].key;
                      if (dirty) { setPendingSection(target); return; }
                      setActiveSection(target);
                    }}
                    className="text-xs"
                  >
                    Next →
                  </Button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      </div>
      )}

      {/* Unsaved changes dialog — sidebar navigation */}
      <UnsavedDialog
        open={!!pendingNav}
        saving={saveMutation.isPending}
        onSave={async () => { await saveMutation.mutateAsync(); navigate(pendingNav); setPendingNav(null); }}
        onDiscard={() => { setDirty(false); navigate(pendingNav); setPendingNav(null); }}
        onCancel={() => setPendingNav(null)}
      />

      {/* Unsaved changes dialog — tab switch */}
      <UnsavedDialog
        open={!!pendingTab}
        saving={saveMutation.isPending}
        onSave={async () => { await saveMutation.mutateAsync(); setActiveTab(pendingTab); setPendingTab(null); }}
        onDiscard={() => { setDirty(false); setActiveTab(pendingTab); setPendingTab(null); }}
        onCancel={() => setPendingTab(null)}
      />

      {/* Unsaved changes dialog — next/prev section */}
      <UnsavedDialog
        open={!!pendingSection}
        saving={saveMutation.isPending}
        onSave={async () => { await saveMutation.mutateAsync(); setActiveSection(pendingSection); setPendingSection(null); }}
        onDiscard={() => { setDirty(false); setActiveSection(pendingSection); setPendingSection(null); }}
        onCancel={() => setPendingSection(null)}
      />

      {/* Delete tab confirmation */}
      <Dialog open={!!confirmDeleteTab} onOpenChange={() => setConfirmDeleteTab(null)}>
        <DialogContent className="bg-card border-border text-foreground max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Tab</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete the "{customTabs.find(t => t.id === confirmDeleteTab)?.label}" tab? This will permanently delete the tab and all entries inside it.
          </p>
          <DialogFooter className="flex gap-2 flex-col sm:flex-row">
            <Button variant="outline" onClick={() => setConfirmDeleteTab(null)} className="flex-1">Cancel</Button>
            <Button variant="destructive" onClick={() => handleDeleteCustomTab(confirmDeleteTab)} className="flex-1">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unsaved changes dialog — project switch */}
      <UnsavedDialog
        open={!!pendingProject}
        saving={saveMutation.isPending}
        onSave={async () => {
          if (dirty) await saveMutation.mutateAsync();
          setDirty(false); setEntryDirty(false);
          setSelectedProject(pendingProject); setPendingProject(null);
        }}
        onDiscard={() => { setDirty(false); setEntryDirty(false); setSelectedProject(pendingProject); setPendingProject(null); }}
        onCancel={() => setPendingProject(null)}
      />
    </div>
  );
}

function UnsavedDialog({ open, saving, onSave, onDiscard, onCancel }) {
  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="bg-card border-border text-foreground max-w-sm">
        <DialogHeader>
          <DialogTitle>Unsaved Changes</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">You have unsaved changes to this section. What would you like to do?</p>
        <DialogFooter className="flex gap-2 flex-col sm:flex-row">
          <Button variant="outline" onClick={onCancel} className="flex-1">Cancel</Button>
          <Button variant="ghost" onClick={onDiscard} className="flex-1 text-destructive hover:text-destructive">Discard</Button>
          <Button onClick={onSave} disabled={saving} className="flex-1 bg-sanctum-blue hover:bg-sanctum-blue/90 text-white">
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}