import db from '@/api/base44Client';
import React, { useRef, useEffect, useState, useCallback } from 'react';

import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, X, Info } from 'lucide-react';
import { StatBlockMini } from './StatBlock';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { userStorage } from '@/lib/userStorage';

const NODE_R = 32;
const COLORS = { character: '#7c3aed', location: '#0ea5e9', lore: '#f59e0b' };
const CUSTOM_COLORS = ['#4ade80','#f472b6','#fb923c','#34d399','#c084fc','#60a5fa','#fbbf24'];
const STORAGE_KEY = (pid) => `sanctum_relgraph_${pid || 'global'}`;

export default function RelationshipGraph({ projectId, customTabs = [] }) {
  const svgRef = useRef(null);
  const [nodes, setNodes] = useState([]);       // {id, entryId, label, type, x, y}
  const [edges, setEdges] = useState([]);       // {id, from, to, relType}
  const [dragging, setDragging] = useState(null); // nodeId
  const [drawingEdge, setDrawingEdge] = useState(null); // {fromId, mx, my}
  const [selected, setSelected] = useState(null); // {kind:'edge'|'node', id}
  const [relPicker, setRelPicker] = useState(null); // edgeId
  const [relForm, setRelForm] = useState({ label: '', color: '#94a3b8' });
  const [infoPanel, setInfoPanel] = useState(null); // entry obj
  const [viewport, setViewport] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const panStart = useRef(null);

  const { data: entries = [] } = useQuery({
    queryKey: ['worldentries', projectId],
    queryFn: () => projectId && projectId !== 'none'
      ? db.entities.WorldEntry.filter({ project_id: projectId }, 'name', 100)
      : db.entities.WorldEntry.list('name', 100),
  });

  // Load layout from localStorage (user-scoped)
  useEffect(() => {
    const saved = userStorage.getItem(STORAGE_KEY(projectId));
    if (saved) {
      try {
        const d = JSON.parse(saved);
        setNodes(d.nodes || []);
        setEdges(d.edges || []);
      } catch (_) {}
    }
  }, [projectId]);

  // Save layout to localStorage (user-scoped)
  useEffect(() => {
    userStorage.setItem(STORAGE_KEY(projectId), JSON.stringify({ nodes, edges }));
  }, [nodes, edges, projectId]);

  // Add entry as node if not already present
  const addNode = (entry) => {
    if (nodes.find(n => n.entryId === entry.id)) {
      toast.info(`${entry.name} is already on the graph`);
      return;
    }
    const x = 120 + Math.random() * 600;
    const y = 80 + Math.random() * 300;
    setNodes(prev => [...prev, { id: `n_${Date.now()}`, entryId: entry.id, label: entry.name, type: entry.type, x, y }]);
  };

  const removeNode = (nodeId) => {
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setEdges(prev => prev.filter(e => e.from !== nodeId && e.to !== nodeId));
    setSelected(null);
  };

  const removeEdge = (edgeId) => {
    setEdges(prev => prev.filter(e => e.id !== edgeId));
    setSelected(null);
    setRelPicker(null);
  };

  const getSVGPoint = (e) => {
    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    return { x: e.clientX - rect.left - viewport.x, y: e.clientY - rect.top - viewport.y };
  };

  const handleSVGMouseDown = (e) => {
    if (e.target === svgRef.current || e.target.classList.contains('bg-rect')) {
      isPanning.current = true;
      panStart.current = { x: e.clientX - viewport.x, y: e.clientY - viewport.y };
      setSelected(null);
      setRelPicker(null);
    }
  };

  const handleSVGMouseMove = useCallback((e) => {
    if (isPanning.current) {
      setViewport({ x: e.clientX - panStart.current.x, y: e.clientY - panStart.current.y });
      return;
    }
    if (dragging) {
      const pt = getSVGPoint(e);
      setNodes(prev => prev.map(n => n.id === dragging ? { ...n, x: pt.x, y: pt.y } : n));
    }
    if (drawingEdge) {
      const pt = getSVGPoint(e);
      setDrawingEdge(prev => ({ ...prev, mx: pt.x, my: pt.y }));
    }
  }, [dragging, drawingEdge, viewport]);

  const handleSVGMouseUp = useCallback((e) => {
    isPanning.current = false;
    if (dragging) { setDragging(null); return; }
    if (drawingEdge) {
      // Check if mouse is over a node
      const pt = getSVGPoint(e);
      const target = nodes.find(n => n.id !== drawingEdge.fromId && Math.hypot(n.x - pt.x, n.y - pt.y) < NODE_R + 8);
      if (target) {
        const exists = edges.find(ed =>
          (ed.from === drawingEdge.fromId && ed.to === target.id) ||
          (ed.from === target.id && ed.to === drawingEdge.fromId)
        );
        if (!exists) {
          const newEdge = { id: `e_${Date.now()}`, from: drawingEdge.fromId, to: target.id, relLabel: '', relColor: '#94a3b8' };
          setEdges(prev => [...prev, newEdge]);
          setRelForm({ label: '', color: '#94a3b8' });
          setRelPicker(newEdge.id);
        }
      }
      setDrawingEdge(null);
    }
  }, [dragging, drawingEdge, nodes, edges]);

  const handleNodeMouseDown = (e, node) => {
    e.stopPropagation();
    if (e.shiftKey) {
      // Start drawing edge
      const pt = getSVGPoint(e);
      setDrawingEdge({ fromId: node.id, mx: pt.x, my: pt.y });
    } else {
      setDragging(node.id);
      setSelected({ kind: 'node', id: node.id });
      setRelPicker(null);
    }
  };

  const handleEdgeClick = (e, edge) => {
    e.stopPropagation();
    setSelected({ kind: 'edge', id: edge.id });
    openRelPicker(edge.id);
  };

  const openRelPicker = (edgeId) => {
    const edge = edges.find(e => e.id === edgeId);
    setRelForm({ label: edge?.relLabel || '', color: edge?.relColor || '#94a3b8' });
    setRelPicker(edgeId);
  };

  const applyRelForm = (edgeId) => {
    setEdges(prev => prev.map(e => e.id === edgeId ? { ...e, relLabel: relForm.label, relColor: relForm.color } : e));
    setRelPicker(null);
  };

  const openInfo = (e, node) => {
    e.stopPropagation();
    const entry = entries.find(en => en.id === node.entryId);
    if (entry) setInfoPanel(entry);
  };

  const getEdgeMidpoint = (edge) => {
    const from = nodes.find(n => n.id === edge.from);
    const to = nodes.find(n => n.id === edge.to);
    if (!from || !to) return null;
    return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  };

  const characters = entries.filter(e => e.type === 'character');
  const locations = entries.filter(e => e.type === 'location');
  const lore = entries.filter(e => e.type === 'lore');
  const customGroups = customTabs.map((tab, idx) => ({
    label: tab.label,
    type: tab.id,
    color: CUSTOM_COLORS[idx % CUSTOM_COLORS.length],
    items: entries.filter(e => e.type === tab.id),
  })).filter(g => g.items.length > 0);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left panel — entry list */}
      <div className="w-52 flex-shrink-0 border-r border-border bg-card/50 flex flex-col overflow-hidden">
        <div className="p-3 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Drag to canvas</p>
          <p className="text-xs text-muted-foreground mt-0.5">Shift+drag node to connect</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {[
            { label: 'Characters', items: characters, type: 'character', color: COLORS.character },
            { label: 'Locations', items: locations, type: 'location', color: COLORS.location },
            { label: 'Lore', items: lore, type: 'lore', color: COLORS.lore },
            ...customGroups,
          ].map(({ label, items, type, color }) => (
            items.length > 0 && (
              <div key={type}>
                <p className="text-xs font-semibold px-1 mb-1" style={{ color }}>{label}</p>
                {items.map(entry => {
                  const onGraph = nodes.some(n => n.entryId === entry.id);
                  return (
                    <button
                      key={entry.id}
                      onClick={() => addNode(entry)}
                      className={`w-full text-left px-2 py-1.5 rounded text-xs flex items-center gap-2 transition-colors ${onGraph ? 'opacity-40 cursor-default' : 'hover:bg-secondary'}`}
                      disabled={onGraph}
                    >
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                      <span className="truncate text-foreground">{entry.name}</span>
                    </button>
                  );
                })}
              </div>
            )
          ))}
          {entries.length === 0 && (
            <p className="text-xs text-muted-foreground px-2 pt-2">No entries yet. Add characters and locations in the other tabs.</p>
          )}
        </div>
      </div>

      {/* Graph canvas */}
      <div className="flex-1 relative overflow-hidden bg-[#0d1117]">
        <svg
          ref={svgRef}
          className="w-full h-full"
          onMouseDown={handleSVGMouseDown}
          onMouseMove={handleSVGMouseMove}
          onMouseUp={handleSVGMouseUp}
          style={{ cursor: isPanning.current ? 'grabbing' : 'default' }}
        >
          {/* Dot grid background */}
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform={`translate(${viewport.x},${viewport.y})`}>
              <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.06)" />
            </pattern>
          </defs>
          <rect className="bg-rect" width="100%" height="100%" fill="url(#grid)" />

          <g transform={`translate(${viewport.x},${viewport.y})`}>
            {/* Edges */}
            {edges.map(edge => {
              const from = nodes.find(n => n.id === edge.from);
              const to = nodes.find(n => n.id === edge.to);
              if (!from || !to) return null;
              const color = edge.relColor || '#94a3b8';
              const label = edge.relLabel || '—';
              const mid = getEdgeMidpoint(edge);
              const isSelected = selected?.kind === 'edge' && selected.id === edge.id;
              return (
                <g key={edge.id}>
                  <line
                    x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                    stroke={color} strokeWidth={isSelected ? 3 : 2}
                    strokeOpacity={isSelected ? 1 : 0.7}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => handleEdgeClick(e, edge)}
                  />
                  {mid && (
                    <g onClick={(e) => handleEdgeClick(e, edge)} style={{ cursor: 'pointer' }}>
                      <circle cx={mid.x} cy={mid.y} r={14} fill="#1e293b" stroke={color} strokeWidth={1.5} />
                      <text x={mid.x} y={mid.y + 4} textAnchor="middle" fontSize="8" fill={color} fontWeight="bold">
                        {label.length > 8 ? label.slice(0, 7) + '…' : label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Drawing edge preview */}
            {drawingEdge && (() => {
              const from = nodes.find(n => n.id === drawingEdge.fromId);
              if (!from) return null;
              return <line x1={from.x} y1={from.y} x2={drawingEdge.mx} y2={drawingEdge.my} stroke="#94a3b8" strokeWidth={2} strokeDasharray="6 3" pointerEvents="none" />;
            })()}

            {/* Nodes */}
            {nodes.map(node => {
              const color = COLORS[node.type] || '#94a3b8';
              const isSelected = selected?.kind === 'node' && selected.id === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x},${node.y})`}
                  onMouseDown={(e) => handleNodeMouseDown(e, node)}
                  style={{ cursor: 'grab', userSelect: 'none' }}
                >
                  <circle r={NODE_R} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={isSelected ? 3 : 2} />
                  <text y={4} textAnchor="middle" fontSize="20" dominantBaseline="middle">
                    {node.type === 'character' ? '👤' : node.type === 'location' ? '📍' : node.type === 'lore' ? '📖' : '✦'}
                  </text>
                  <text y={NODE_R + 14} textAnchor="middle" fontSize="10" fill="white" fontWeight="500"
                    style={{ textShadow: '0 1px 3px black' }}>
                    {node.label.length > 14 ? node.label.slice(0, 13) + '…' : node.label}
                  </text>
                  {/* Info button */}
                  <circle cx={NODE_R - 4} cy={-(NODE_R - 4)} r={8} fill="#1e293b" stroke={color} strokeWidth={1}
                    onClick={(e) => openInfo(e, node)} style={{ cursor: 'pointer' }} />
                  <text x={NODE_R - 4} y={-(NODE_R - 4) + 4} textAnchor="middle" fontSize="9" fill={color}
                    onClick={(e) => openInfo(e, node)} style={{ cursor: 'pointer', pointerEvents: 'none' }}>i</text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Empty state */}
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-4xl mb-3">🕸️</p>
              <p className="text-sm text-muted-foreground">Click entries on the left to add them to the graph</p>
              <p className="text-xs text-muted-foreground mt-1">Shift+drag a node to draw a connection</p>
            </div>
          </div>
        )}

        {/* Hint bar */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-3 py-1 rounded-full pointer-events-none">
          Drag to pan · Shift+drag node to connect · Click edge label to change type
        </div>

        {/* Selected node actions */}
        {selected?.kind === 'node' && (
          <div className="absolute top-4 right-4 bg-card border border-border rounded-xl shadow-xl p-2 flex gap-2">
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => openInfo(null, nodes.find(n => n.id === selected.id))}>
              <Info className="w-3.5 h-3.5 mr-1" /> Info
            </Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive hover:text-destructive" onClick={() => removeNode(selected.id)}>
              <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
            </Button>
          </div>
        )}

        {/* Relationship picker */}
        <AnimatePresence>
          {relPicker && (() => {
            const edge = edges.find(e => e.id === relPicker);
            if (!edge) return null;
            const mid = getEdgeMidpoint(edge);
            if (!mid) return null;
            const svgRect = svgRef.current?.getBoundingClientRect();
            const px = mid.x + viewport.x;
            const py = mid.y + viewport.y;
            return (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                className="absolute z-30 bg-card border border-border rounded-xl shadow-2xl p-3 w-52"
                style={{ left: Math.min(px, (svgRect?.width || 800) - 220), top: Math.max(8, py - 100) }}
              >
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-muted-foreground">Label this connection</p>
                  <button onClick={() => setRelPicker(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Label input */}
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Rival, Mentor, Ally…"
                  value={relForm.label}
                  onChange={e => setRelForm(f => ({ ...f, label: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && applyRelForm(relPicker)}
                  className="w-full text-xs bg-secondary border border-border rounded px-2 py-1.5 mb-3 text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                />

                {/* Color swatches */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {['#4ade80','#f87171','#c084fc','#f472b6','#60a5fa','#fb923c','#fbbf24','#34d399','#94a3b8','#f97316'].map(c => (
                    <button
                      key={c}
                      onClick={() => setRelForm(f => ({ ...f, color: c }))}
                      className="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110"
                      style={{ background: c, borderColor: relForm.color === c ? 'white' : 'transparent' }}
                    />
                  ))}
                  {/* Custom color picker */}
                  <label className="w-5 h-5 rounded-full border-2 border-border cursor-pointer overflow-hidden" title="Custom color">
                    <input type="color" value={relForm.color} onChange={e => setRelForm(f => ({ ...f, color: e.target.value }))} className="opacity-0 w-full h-full cursor-pointer" />
                  </label>
                </div>

                {/* Preview */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-muted-foreground">Preview:</span>
                  <span className="text-xs px-2 py-0.5 rounded font-medium" style={{ background: relForm.color + '22', color: relForm.color, border: `1px solid ${relForm.color}44` }}>
                    {relForm.label || '—'}
                  </span>
                </div>

                <button
                  onClick={() => applyRelForm(relPicker)}
                  className="w-full text-xs font-medium py-1.5 rounded mb-1"
                  style={{ background: relForm.color + '33', color: relForm.color, border: `1px solid ${relForm.color}66` }}
                >
                  Apply
                </button>
                <button onClick={() => removeEdge(relPicker)} className="w-full text-xs text-destructive hover:text-destructive/80 flex items-center justify-center gap-1 py-1">
                  <Trash2 className="w-3 h-3" /> Remove connection
                </button>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* Info panel */}
        <AnimatePresence>
          {infoPanel && (
            <motion.div
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
              className="absolute right-4 top-4 w-64 bg-card border border-border rounded-xl shadow-2xl p-4 z-40"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold text-sm text-foreground">{infoPanel.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{infoPanel.type}</p>
                </div>
                <button onClick={() => setInfoPanel(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
              </div>
              {infoPanel.summary && <p className="text-xs text-foreground/80 mb-2">{infoPanel.summary}</p>}
              {(infoPanel.fields?.stats || []).length > 0 && (
                <div className="mb-2">
                  <StatBlockMini stats={infoPanel.fields.stats} />
                </div>
              )}
              {infoPanel.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {infoPanel.tags.map(t => <span key={t} className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">{t}</span>)}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}