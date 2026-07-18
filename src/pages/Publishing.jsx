import db from '@/api/base44Client';
import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/lib/AuthContext';
import { Download, ExternalLink, FileText, Globe, Eye, Copy, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const PLATFORMS = [
  {
    id: 'kdp', name: 'Kindle Direct Publishing', icon: '📚',
    color: 'text-sanctum-gold', bg: 'bg-sanctum-gold/10 border-sanctum-gold/20',
    formats: ['DOCX (recommended)', 'HTML', 'TXT'],
    steps: [
      'Export your manuscript as TXT or HTML from InkForge',
      'Convert to DOCX using Word or Google Docs',
      'Visit kdp.amazon.com and sign in',
      'Click "Create" → "Kindle eBook"',
      'Upload your manuscript file',
      'Set cover, pricing, and distribution',
      'Publish!',
    ],
    url: 'https://kdp.amazon.com',
  },
  {
    id: 'goodreads', name: 'Goodreads', icon: '📖',
    color: 'text-sanctum-green', bg: 'bg-sanctum-green/10 border-sanctum-green/20',
    formats: ['Author profile', 'Book listing'],
    steps: [
      'Publish your book on a platform first (e.g., KDP, Smashwords)',
      'Visit goodreads.com/author/program',
      'Apply for the Author Program',
      'Add your book via ISBN or ASIN',
      'Create your author profile',
      'Engage with readers and reviews',
    ],
    url: 'https://goodreads.com/author/program',
  },
  {
    id: 'webtoon', name: 'Webtoon Canvas', icon: '🎨',
    color: 'text-sanctum-purple', bg: 'bg-sanctum-purple/10 border-sanctum-purple/20',
    formats: ['HTML export', 'TXT (script format)'],
    steps: [
      'Export your story as TXT for use as a script',
      'Visit canvas.webtoons.com',
      'Create a creator account',
      'Start a new series with genre and synopsis',
      'Upload illustrated episodes (800px × 1280px JPG/PNG)',
      'Schedule or publish your episodes',
    ],
    url: 'https://canvas.webtoons.com',
  },
];

const SHUNN_CSS = `
@page { size: letter; margin: 1in; }
body { font-family: "Courier New", Courier, monospace; font-size: 12pt; line-height: 2; color: #000; }
h1.manuscript-title { text-align: center; font-size: 12pt; font-weight: normal; text-transform: uppercase; margin-bottom: 0; }
p.manuscript-author { text-align: center; margin-top: 0; }
p.manuscript-body { text-indent: 0.5in; margin: 0; }
p.chapter-break { text-align: center; margin: 3em 0 0; page-break-before: always; font-weight: bold; text-transform: uppercase; }
p.scene-break { text-align: center; margin: 1em 0; }
`;

export default function Publishing() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('export');
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [exportFormat, setExportFormat] = useState('txt');
  const [exporting, setExporting] = useState(false);
  const [selectedDraft, setSelectedDraft] = useState('');
  const [manuscriptProjectId, setManuscriptProjectId] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const { data: drafts = [] } = useQuery({
    queryKey: ['drafts-pub', user?.email],
    queryFn: () => db.entities.Draft.filter({ created_by: user.email }, '-created_date', 50),
    enabled: !!user?.email,
    refetchInterval: 5000,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-for-publish'],
    queryFn: () => db.entities.Project.filter({ status: 'active' }),
  });

  const { data: profile } = useQuery({
    queryKey: ['profile-pub', user?.email],
    queryFn: async () => {
      const p = await db.entities.UserProfile.filter({ created_by: user.email });
      return p[0] || null;
    },
    enabled: !!user?.email,
  });

  const { data: manuscriptDrafts = [] } = useQuery({
    queryKey: ['manuscript-drafts', user?.email, manuscriptProjectId],
    queryFn: () => db.entities.Draft.filter({ created_by: user.email, project_id: manuscriptProjectId }, '-created_date', 10),
    enabled: !!user?.email && !!manuscriptProjectId,
  });

  useEffect(() => {
    if (selectedDraft && !drafts.find(d => d.id === selectedDraft)) setSelectedDraft('');
  }, [drafts, selectedDraft]);

  const selectedProject = projects.find(p => p.id === manuscriptProjectId);
  const latestDraft = manuscriptDrafts[0];

  const manuscriptHtml = useMemo(() => {
    if (!latestDraft || !selectedProject) return '';
    const div = document.createElement('div');
    div.innerHTML = latestDraft.content || '';
    const text = div.innerText || '';
    const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
    const authorName = profile?.display_name || user?.full_name || 'Author';
    let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${selectedProject.title} — Manuscript</title><style>${SHUNN_CSS}</style></head><body>`;
    html += `<h1 class="manuscript-title">${selectedProject.title}</h1>`;
    html += `<p class="manuscript-author">by ${authorName}</p><p>&nbsp;</p>`;
    paragraphs.forEach(para => {
      const t = para.trim();
      if (/^(chapter|part|book|act|section)\s/i.test(t)) {
        html += `<p class="chapter-break">${t}</p>`;
      } else if (t === '#' || t === '***' || t === '* * *') {
        html += '<p class="scene-break">#</p>';
      } else {
        html += `<p class="manuscript-body">${t}</p>`;
      }
    });
    html += '</body></html>';
    return html;
  }, [latestDraft, selectedProject, profile, user]);

  const manuscriptWordCount = useMemo(() => {
    if (!manuscriptHtml) return 0;
    const div = document.createElement('div');
    div.innerHTML = manuscriptHtml;
    const t = div.innerText || '';
    return t.trim() ? t.trim().split(/\s+/).length : 0;
  }, [manuscriptHtml]);

  const handleExportManuscript = () => {
    const blob = new Blob([manuscriptHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selectedProject?.title || 'manuscript').replace(/\s+/g, '_')}_manuscript.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Manuscript exported');
  };

  const handleCopyManuscript = () => {
    const div = document.createElement('div');
    div.innerHTML = manuscriptHtml;
    navigator.clipboard.writeText(div.innerText || '');
    toast.success('Copied to clipboard');
  };

  const handleExportDraft = async () => {
    const draft = drafts.find(d => d.id === selectedDraft);
    if (!draft) return;
    setExporting(true);
    const title = draft.title || 'manuscript';
    const htmlContent = draft.content || '';
    const div = document.createElement('div');
    div.innerHTML = htmlContent;
    const plainText = div.innerText;
    let blob, filename;
    if (exportFormat === 'txt') {
      blob = new Blob([plainText], { type: 'text/plain' }); filename = `${title}.txt`;
    } else if (exportFormat === 'html') {
      const full = `<!DOCTYPE html>\n<html>\n<head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Georgia,serif;max-width:720px;margin:2rem auto;line-height:1.8;}</style></head>\n<body>\n${htmlContent}\n</body>\n</html>`;
      blob = new Blob([full], { type: 'text/html' }); filename = `${title}.html`;
    } else if (exportFormat === 'rtf') {
      const escaped = plainText.replace(/\\/g, '\\\\').replace(/[{}]/g, c => '\\' + c);
      const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Times New Roman;}}\\f0\\fs24 ${escaped.replace(/\n/g, '\\par\n')}}`;
      blob = new Blob([rtf], { type: 'application/rtf' }); filename = `${title}.rtf`;
    } else if (exportFormat === 'docx') {
      const wordHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>${title}</title></head><body>${htmlContent}</body></html>`;
      blob = new Blob([wordHtml], { type: 'application/msword' }); filename = `${title}.doc`;
    } else if (exportFormat === 'md') {
      let md = htmlContent
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n').replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
        .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n').replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
        .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*').replace(/<br\s*\/?>/gi, '\n')
        .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n').replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
      blob = new Blob([md], { type: 'text/markdown' }); filename = `${title}.md`;
    } else if (exportFormat === 'epub_html') {
      const full = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml">\n<head><meta charset="utf-8" /><title>${title}</title></head>\n<body>\n${htmlContent}\n</body>\n</html>`;
      blob = new Blob([full], { type: 'application/xhtml+xml' }); filename = `${title}.xhtml`;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  const platform = PLATFORMS.find(p => p.id === selectedPlatform);
  const TABS = [
    { id: 'export', label: 'Export Draft' },
    { id: 'manuscript', label: 'Manuscript Format' },
    { id: 'platforms', label: 'Platforms' },
  ];

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sanctum-purple/10 flex items-center justify-center">
          <Globe className="w-5 h-5 text-sanctum-purple" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Publish Your Work</h1>
          <p className="text-sm text-muted-foreground">Format, export and publish to major platforms</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted rounded-lg p-1">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Export Tab */}
      {activeTab === 'export' && (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Download className="w-4 h-4 text-sanctum-green" /> Export Draft
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Select Draft</label>
              <select value={selectedDraft} onChange={e => setSelectedDraft(e.target.value)}
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none">
                <option value="">{drafts.length === 0 ? 'No drafts saved yet' : 'Choose a draft...'}</option>
                {drafts.map(d => (
                  <option key={d.id} value={d.id}>{d.title} ({d.word_count || 0} words)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Export Format</label>
              <select value={exportFormat} onChange={e => setExportFormat(e.target.value)}
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none">
                <option value="txt">Plain Text (.txt)</option>
                <option value="html">HTML (.html)</option>
                <option value="docx">Word Document (.doc)</option>
                <option value="rtf">Rich Text (.rtf)</option>
                <option value="md">Markdown (.md)</option>
                <option value="epub_html">EPUB HTML (.xhtml)</option>
              </select>
            </div>
          </div>
          <Button onClick={handleExportDraft} disabled={!selectedDraft || exporting} className="bg-sanctum-green hover:bg-sanctum-green/90 text-white">
            <Download className="w-4 h-4 mr-2" />
            {exporting ? 'Exporting...' : 'Download Export'}
          </Button>
        </div>
      )}

      {/* Manuscript Tab */}
      {activeTab === 'manuscript' && (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sanctum-purple" /> Shunn Manuscript Format
            </h2>
            <p className="text-xs text-muted-foreground">Industry-standard manuscript formatting: 12pt Courier, double-spaced, 1-inch margins, 0.5-inch paragraph indentation.</p>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Select Project</label>
              <select value={manuscriptProjectId} onChange={e => { setManuscriptProjectId(e.target.value); setShowPreview(false); }}
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none">
                <option value="">Choose a project...</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>

            {manuscriptProjectId && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {latestDraft ? (
                  <span className="text-sanctum-green">✓ {manuscriptWordCount.toLocaleString()} words · ~{Math.ceil(manuscriptWordCount / 250)} pages</span>
                ) : (
                  <span>No drafts found for this project</span>
                )}
              </div>
            )}

            {manuscriptProjectId && latestDraft && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setShowPreview(p => !p)} variant="outline" size="sm" className="border-sanctum-purple/30">
                  <Eye className="w-3.5 h-3.5 mr-1" /> {showPreview ? 'Hide Preview' : 'Preview'}
                </Button>
                <Button onClick={handleExportManuscript} size="sm" className="bg-sanctum-purple hover:bg-sanctum-purple/90 text-white">
                  <Download className="w-3.5 h-3.5 mr-1" /> Export HTML
                </Button>
                <Button onClick={handleCopyManuscript} variant="outline" size="sm" className="border-border">
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy Text
                </Button>
              </div>
            )}
          </div>

          {showPreview && manuscriptHtml && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="border border-border rounded-xl bg-white p-8 max-h-[60vh] overflow-y-auto">
              <div style={{ fontFamily: '"Courier New", Courier, monospace', fontSize: '12pt', lineHeight: 2, color: '#000' }}>
                <div style={{ textAlign: 'center', textTransform: 'uppercase', marginBottom: 0 }}>{selectedProject?.title}</div>
                <div style={{ textAlign: 'center', marginTop: 0, marginBottom: '2em' }}>by {profile?.display_name || user?.full_name || 'Author'}</div>
                {latestDraft?.content && (
                  <div>
                    {(() => {
                      const div = document.createElement('div');
                      div.innerHTML = latestDraft.content;
                      const text = div.innerText || '';
                      return text.split(/\n\n+/).filter(p => p.trim()).map((para, i) => {
                        const t = para.trim();
                        if (/^(chapter|part|book|act|section)\s/i.test(t)) {
                          return <p key={i} style={{ textAlign: 'center', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '3em', pageBreakBefore: 'always' }}>{t}</p>;
                        }
                        if (t === '#' || t === '***' || t === '* * *') {
                          return <p key={i} style={{ textAlign: 'center', margin: '1em 0' }}>#</p>;
                        }
                        return <p key={i} style={{ textIndent: '0.5in', margin: 0 }}>{t}</p>;
                      });
                    })()}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Platforms Tab */}
      {activeTab === 'platforms' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PLATFORMS.map(p => (
              <button key={p.id} onClick={() => setSelectedPlatform(selectedPlatform === p.id ? null : p.id)}
                className={`text-left p-4 rounded-xl border transition-all ${selectedPlatform === p.id ? p.bg : 'bg-card border-border hover:border-muted-foreground/30'}`}>
                <div className="text-2xl mb-2">{p.icon}</div>
                <p className={`text-sm font-semibold ${selectedPlatform === p.id ? p.color : 'text-foreground'}`}>{p.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{p.formats[0]}</p>
              </button>
            ))}
          </div>

          {platform && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className={`bg-card border rounded-xl p-5 space-y-4 ${platform.bg}`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-base font-bold ${platform.color}`}>{platform.icon} {platform.name} — Step by Step</h3>
                <a href={platform.url} target="_blank" rel="noopener noreferrer"
                  className={`flex items-center gap-1 text-xs ${platform.color} hover:underline`}>
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="space-y-2">
                {platform.steps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${platform.color}`}
                      style={{ backgroundColor: 'currentColor', color: '#000' }}>
                      <span style={{ color: '#fff', mixBlendMode: 'difference' }}>{i + 1}</span>
                    </span>
                    <p className="text-sm text-foreground">{step}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-2">
                <FileText className={`w-4 h-4 ${platform.color}`} />
                <span className="text-xs text-muted-foreground">Recommended: {platform.formats.join(', ')}</span>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}