import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { LOCATION_TYPES } from './LocationPanel';

const CANVAS_W = 2400;
const CANVAS_H = 1600;
const OCEAN = '#1e3a5f';

const MapCanvas = forwardRef(function MapCanvas({
  tool, terrainColor, brushSize, showGrid,
  layers, activeLayer,
  locations, spawnZones, monsterTypes,
  onLocationClick, onMapClick, onZoneComplete,
  strokes, onStrokeAdd,
  baseImage,
}, ref) {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const containerRef = useRef(null);
  const [viewport, setViewport] = useState({ x: 40, y: 20, scale: 0.35 });
  const isPainting = useRef(false);
  const lastPoint = useRef(null);
  const zonePoints = useRef([]);
  const [drawingZone, setDrawingZone] = useState(false);
  const [hovered, setHovered] = useState(null);
  const isPanning = useRef(false);
  const panStart = useRef(null);

  // Fill ocean on mount immediately so canvas is never blank
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = OCEAN;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }, []);

  // Redraw main canvas whenever strokes/layers/baseImage/showGrid change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const drawStrokes = () => {
      const layerOrder = ['terrain', 'political', 'locations', 'monsters'];
      for (const layerId of layerOrder) {
        if (!layers[layerId]) continue;
        for (const stroke of strokes.filter(s => s.layer === layerId)) {
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
          ctx.lineWidth = stroke.size;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = stroke.type === 'erase' ? OCEAN : stroke.color;
          ctx.beginPath();
          stroke.points.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (showGrid) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        const step = 40;
        for (let x = 0; x <= CANVAS_W; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke();
        }
        for (let y = 0; y <= CANVAS_H; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
        }
      }
    };

    // Always paint ocean synchronously first — canvas is never black
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = OCEAN;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (baseImage) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
        drawStrokes();
      };
      img.onerror = () => drawStrokes();
      img.src = baseImage;
    } else {
      drawStrokes();
    }
  }, [strokes, layers, showGrid, baseImage]);

  // Draw overlay (locations, zones, active zone drawing)
  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (layers.monsters) {
      for (const zone of spawnZones) {
        if (!zone.points || zone.points.length < 3) continue;
        ctx.fillStyle = zone.color || 'rgba(239,68,68,0.3)';
        ctx.strokeStyle = (zone.color || '#ef4444').slice(0, 7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        zone.points.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const cx = zone.points.reduce((s, p) => s + p.x, 0) / zone.points.length;
        const cy = zone.points.reduce((s, p) => s + p.y, 0) / zone.points.length;
        ctx.fillStyle = 'white';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`⚔ ${zone.name || 'Zone'}`, cx, cy);
      }
    }

    if (layers.locations) {
      for (const loc of locations) {
        const locType = LOCATION_TYPES.find(t => t.id === loc.type) || LOCATION_TYPES[0];
        const isHovered = hovered?.type === 'location' && hovered.id === loc.id;
        const r = isHovered ? 16 : 12;
        ctx.fillStyle = isHovered ? '#fff' : locType.color;
        ctx.strokeStyle = isHovered ? locType.color : '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(loc.x, loc.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `${isHovered ? 14 : 10}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(locType.icon, loc.x, loc.y);
        ctx.fillStyle = '#fff';
        ctx.font = '11px Inter, sans-serif';
        ctx.textBaseline = 'top';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;
        ctx.fillText(loc.name || 'Unnamed', loc.x, loc.y + r + 3);
        ctx.shadowBlur = 0;
      }
    }

    if (drawingZone && zonePoints.current.length > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      zonePoints.current.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.setLineDash([]);
      zonePoints.current.forEach(pt => {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, [strokes, locations, spawnZones, layers, hovered, drawingZone]);

  const screenToCanvas = useCallback((clientX, clientY) => {
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewport.x) / viewport.scale,
      y: (clientY - rect.top - viewport.y) / viewport.scale,
    };
  }, [viewport]);

  const handleMouseDown = useCallback((e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      isPanning.current = true;
      panStart.current = { x: e.clientX - viewport.x, y: e.clientY - viewport.y };
      return;
    }
    if (e.button !== 0) return;
    const pt = screenToCanvas(e.clientX, e.clientY);

    if (tool === 'location') {
      const existing = locations.find(l => Math.hypot(l.x - pt.x, l.y - pt.y) < 20);
      if (existing) { onLocationClick(existing); return; }
      onMapClick({ x: Math.round(pt.x), y: Math.round(pt.y) });
      return;
    }
    if (tool === 'monster') {
      setDrawingZone(true);
      zonePoints.current = [pt];
      return;
    }
    if (tool === 'select') return;
    if (tool === 'paint' || tool === 'erase') {
      isPainting.current = true;
      lastPoint.current = pt;
      onStrokeAdd({ type: tool === 'erase' ? 'erase' : 'brush', color: terrainColor, size: brushSize, layer: activeLayer, points: [pt], alpha: 1 });
    }
  }, [tool, terrainColor, brushSize, activeLayer, viewport, locations, onLocationClick, onMapClick, onStrokeAdd, screenToCanvas]);

  const handleMouseMove = useCallback((e) => {
    if (isPanning.current) {
      setViewport(vp => ({ ...vp, x: e.clientX - panStart.current.x, y: e.clientY - panStart.current.y }));
      return;
    }
    const pt = screenToCanvas(e.clientX, e.clientY);
    const hovLoc = locations.find(l => Math.hypot(l.x - pt.x, l.y - pt.y) < 18);
    const hovZone = !hovLoc && spawnZones.find(z => pointInPolygon(pt, z.points || []));
    setHovered(hovLoc ? { type: 'location', id: hovLoc.id } : hovZone ? { type: 'zone', id: hovZone.id } : null);
    if (!isPainting.current || !lastPoint.current) return;
    if (tool !== 'paint' && tool !== 'erase') return;
    onStrokeAdd(null, pt);
    lastPoint.current = pt;
  }, [tool, viewport, locations, spawnZones, screenToCanvas, onStrokeAdd]);

  const handleMouseUp = useCallback((e) => {
    if (isPanning.current) { isPanning.current = false; return; }
    isPainting.current = false;
    lastPoint.current = null;
    if (drawingZone) {
      const pt = screenToCanvas(e.clientX, e.clientY);
      const first = zonePoints.current[0];
      if (first && Math.hypot(pt.x - first.x, pt.y - first.y) < 20 && zonePoints.current.length >= 3) {
        onZoneComplete([...zonePoints.current]);
        zonePoints.current = [];
        setDrawingZone(false);
      } else {
        zonePoints.current = [...zonePoints.current, pt];
      }
    }
  }, [drawingZone, screenToCanvas, onZoneComplete]);

  const handleDoubleClick = useCallback(() => {
    if (drawingZone && zonePoints.current.length >= 3) {
      onZoneComplete([...zonePoints.current]);
      zonePoints.current = [];
      setDrawingZone(false);
    }
  }, [drawingZone, onZoneComplete]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    setViewport(vp => {
      const newScale = Math.min(Math.max(vp.scale * delta, 0.1), 4);
      const scaleDiff = newScale / vp.scale;
      return { scale: newScale, x: mouseX - scaleDiff * (mouseX - vp.x), y: mouseY - scaleDiff * (mouseY - vp.y) };
    });
  }, []);

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    getViewport: () => viewport,
    zoomIn: () => setViewport(vp => ({ ...vp, scale: Math.min(vp.scale * 1.2, 4) })),
    zoomOut: () => setViewport(vp => ({ ...vp, scale: Math.max(vp.scale * 0.8, 0.1) })),
    applyPreset: (drawFn) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = OCEAN;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      drawFn(ctx, CANVAS_W, CANVAS_H);
    },
  }));

  const getCursor = () => {
    if (tool === 'paint') return 'crosshair';
    if (tool === 'erase') return 'cell';
    if (tool === 'location') return 'copy';
    if (tool === 'monster') return drawingZone ? 'crosshair' : 'cell';
    return 'grab';
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden relative"
      style={{ background: OCEAN, cursor: getCursor(), minHeight: 0 }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      onWheel={handleWheel}
    >
      <div style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})`, transformOrigin: '0 0', position: 'absolute' }}>
        <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} style={{ display: 'block' }} />
        <canvas ref={overlayRef} width={CANVAS_W} height={CANVAS_H} style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }} />
      </div>

      <div className="absolute bottom-4 right-4 bg-black/60 text-white text-xs px-2 py-1 rounded font-mono select-none">
        {Math.round(viewport.scale * 100)}%
      </div>

      {drawingZone && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-sanctum-red/90 text-white text-xs px-3 py-1.5 rounded-full shadow select-none">
          Click to add points · Double-click or click near start to close zone
        </div>
      )}

      {hovered && (
        <HoverTooltip hovered={hovered} locations={locations} spawnZones={spawnZones} monsterTypes={monsterTypes} />
      )}
    </div>
  );
});

function HoverTooltip({ hovered, locations, spawnZones, monsterTypes }) {
  if (hovered.type === 'location') {
    const loc = locations.find(l => l.id === hovered.id);
    if (!loc) return null;
    const locType = LOCATION_TYPES.find(t => t.id === loc.type) || LOCATION_TYPES[0];
    return (
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-card border border-border rounded-lg px-3 py-2 shadow-xl pointer-events-none z-20 max-w-xs">
        <p className="text-sm font-bold text-foreground">{locType.icon} {loc.name}</p>
        <p className="text-xs text-muted-foreground capitalize">{loc.type}</p>
        {loc.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{loc.description}</p>}
      </div>
    );
  }
  if (hovered.type === 'zone') {
    const zone = spawnZones.find(z => z.id === hovered.id);
    if (!zone) return null;
    const monsters = (zone.monster_ids || []).map(id => monsterTypes.find(m => m.id === id)).filter(Boolean);
    return (
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-card border border-sanctum-red/30 rounded-lg px-3 py-2 shadow-xl pointer-events-none z-20 max-w-xs">
        <p className="text-sm font-bold text-sanctum-red">⚔ {zone.name}</p>
        <p className="text-xs text-muted-foreground">Spawn: {zone.spawn_rate} · {zone.rarity}</p>
        {monsters.length > 0 && <p className="text-xs text-muted-foreground mt-1">{monsters.map(m => m.name).join(', ')}</p>}
      </div>
    );
  }
  return null;
}

function pointInPolygon(pt, polygon) {
  if (!polygon || polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    if (((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

export default MapCanvas;