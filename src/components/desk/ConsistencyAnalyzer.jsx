import db from '@/api/base44Client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { X, AlertTriangle, CheckCircle2, Loader2, ShieldAlert, Lightbulb } from 'lucide-react';

const SEVERITY_STYLES = {
  high: { border: 'border-sanctum-red/40', bg: 'bg-sanctum-red/5', icon: 'text-sanctum-red', label: 'bg-sanctum-red/20 text-sanctum-red' },
  medium: { border: 'border-sanctum-gold/40', bg: 'bg-sanctum-gold/5', icon: 'text-sanctum-gold', label: 'bg-sanctum-gold/20 text-sanctum-gold' },
  low: { border: 'border-sanctum-blue/40', bg: 'bg-sanctum-blue/5', icon: 'text-sanctum-blue', label: 'bg-sanctum-blue/20 text-sanctum-blue' },
};

export default function ConsistencyAnalyzer({ projectId, getText, onClose }) {
  const [loading, setLoading] = useState(false);
  const [issues, setIssues] = useState(null);
  const [analysisRan, setAnalysisRan] = useState(false);

  const runAnalysis = async () => {
    const draftText = getText();
    if (!draftText.trim() || draftText.trim().split(/\s+/).length < 50) {
      setIssues([]);
      setAnalysisRan(true);
      return;
    }

    setLoading(true);
    setIssues(null);

    // Fetch world-building data in parallel
    const [worldData, characters, locations, lore] = await Promise.all([
      projectId && projectId !== 'none'
        ? db.entities.WorldBuilding.filter({ project_id: projectId }, '-created_date', 1).catch(() => [])
        : Promise.resolve([]),
      projectId && projectId !== 'none'
        ? db.entities.WorldEntry.filter({ project_id: projectId, type: 'character' }, '-created_date', 50).catch(() => [])
        : Promise.resolve([]),
      projectId && projectId !== 'none'
        ? db.entities.WorldEntry.filter({ project_id: projectId, type: 'location' }, '-created_date', 50).catch(() => [])
        : Promise.resolve([]),
      projectId && projectId !== 'none'
        ? db.entities.WorldEntry.filter({ project_id: projectId, type: 'lore' }, '-created_date', 50).catch(() => [])
        : Promise.resolve([]),
    ]);

    const world = worldData[0] || {};

    const worldContext = [
      world.geography && `Geography: ${world.geography}`,
      world.government && `Government: ${world.government}`,
      world.technology_magic && `Magic/Technology rules: ${world.technology_magic}`,
      world.religion && `Religion: ${world.religion}`,
      world.history_lore && `History: ${world.history_lore}`,
    ].filter(Boolean).join('\n\n');

    const characterContext = characters.map(c =>
      `Character "${c.name}": ${c.summary || ''} ${c.content ? '— ' + c.content.slice(0, 300) : ''}`
    ).join('\n');

    const locationContext = locations.map(l =>
      `Location "${l.name}": ${l.summary || ''}`
    ).join('\n');

    const loreContext = lore.map(l =>
      `Lore "${l.name}": ${l.summary || ''} ${l.content ? '— ' + l.content.slice(0, 200) : ''}`
    ).join('\n');

    const prompt = `You are a professional story editor and continuity checker. Analyze the following draft against the world-building database and identify inconsistencies or rule violations.

## WORLD-BUILDING DATABASE
${worldContext || '(No world data provided)'}

### Characters
${characterContext || '(No characters defined)'}

### Locations
${locationContext || '(No locations defined)'}

### Lore & Rules
${loreContext || '(No lore defined)'}

## DRAFT TO ANALYZE
${draftText.slice(0, 8000)}

## TASK
Find specific inconsistencies between the draft and the world-building database. Look for:
- Characters being in two places at once, or behaving contrary to their established traits/abilities
- Magic or technology being used in ways that violate established rules
- Geographical or location errors (places described incorrectly or in wrong proximity)
- Historical or lore contradictions
- Timeline impossibilities
- Any other continuity errors

For each issue found, provide:
1. A short title
2. Severity (high, medium, or low)
3. The specific text excerpt from the draft that contains the issue (10-20 words)
4. A clear explanation of why it's an inconsistency
5. A specific correction suggestion

If no inconsistencies are found, return an empty array.
Only flag real problems — do not invent issues if there are none.`;

    const result = await db.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          issues: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                severity: { type: 'string', enum: ['high', 'medium', 'low'] },
                excerpt: { type: 'string' },
                explanation: { type: 'string' },
                suggestion: { type: 'string' },
              },
            },
          },
        },
      },
    });

    setIssues(result.issues || []);
    setAnalysisRan(true);
    setLoading(false);
  };

  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 300, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      className="border-l border-border bg-card/60 backdrop-blur-sm flex flex-col flex-shrink-0 overflow-hidden"
      style={{ minWidth: 0 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-sanctum-purple" />
          <span className="text-sm font-semibold text-foreground">Consistency Check</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {!analysisRan && !loading && (
          <div className="text-center py-8 px-3">
            <ShieldAlert className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-1">Scan your draft for plot holes and world-building violations.</p>
            <p className="text-xs text-muted-foreground/60">Checks characters, magic rules, locations & lore against your world database.</p>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-6 h-6 text-sanctum-purple animate-spin" />
            <p className="text-sm text-muted-foreground">Analyzing draft...</p>
            <p className="text-xs text-muted-foreground/60">Comparing against world database</p>
          </div>
        )}

        {analysisRan && !loading && issues?.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <CheckCircle2 className="w-8 h-8 text-sanctum-green" />
            <p className="text-sm font-medium text-foreground">No issues found!</p>
            <p className="text-xs text-muted-foreground text-center">Your draft is consistent with the world-building database.</p>
          </div>
        )}

        <AnimatePresence>
          {(issues || []).map((issue, i) => {
            const style = SEVERITY_STYLES[issue.severity] || SEVERITY_STYLES.low;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`rounded-lg border p-3 ${style.border} ${style.bg}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-xs font-semibold text-foreground leading-tight">{issue.title}</p>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase flex-shrink-0 ${style.label}`}>
                    {issue.severity}
                  </span>
                </div>
                {issue.excerpt && (
                  <p className="text-xs text-muted-foreground italic border-l-2 border-border pl-2 mb-2 line-clamp-2">
                    "{issue.excerpt}"
                  </p>
                )}
                <p className="text-xs text-muted-foreground mb-2">{issue.explanation}</p>
                <div className="flex items-start gap-1.5 bg-sanctum-green/5 border border-sanctum-green/20 rounded p-2">
                  <Lightbulb className="w-3 h-3 text-sanctum-green mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-sanctum-green/90">{issue.suggestion}</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border">
        <Button
          onClick={runAnalysis}
          disabled={loading}
          className="w-full bg-sanctum-purple hover:bg-sanctum-purple/90 text-white h-8 text-xs"
        >
          {loading ? (
            <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Analyzing...</>
          ) : (
            <><ShieldAlert className="w-3 h-3 mr-1.5" /> {analysisRan ? 'Re-analyze' : 'Run Analysis'}</>
          )}
        </Button>
        {!projectId || projectId === 'none' ? (
          <p className="text-[10px] text-muted-foreground text-center mt-1.5">No project linked — analysis uses draft text only</p>
        ) : (
          <p className="text-[10px] text-muted-foreground text-center mt-1.5">Checking against project world data</p>
        )}
      </div>
    </motion.div>
  );
}