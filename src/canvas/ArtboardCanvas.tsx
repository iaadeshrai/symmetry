import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  DEFAULT_FX,
  DEFAULT_STROKE,
  type LayerNode,
  type Point2D,
} from '../types/symmetry';
import {
  ARTBOARD_GAP_X,
  ARTBOARD_GAP_Y,
  computeBoardPositions,
  findLayerById,
  flattenLayers,
  useSymmetryStore,
} from '../state/useSymmetryStore';
import { uid } from '../state/sampleData';
import {
  arcPathD,
  applyTextCase,
  buildFxFilterList,
  getLayerBounds,
  getLayerTransform,
  smoothPathD,
  starPolygonPoints,
} from './svgHelpers';

interface DragSession {
  kind: 'pan' | 'move' | 'moveMulti' | 'marquee' | 'artboard' | 'resize' | 'rotate' | 'draw' | 'shape' | 'node' | 'gradient';
  startClientX: number;
  startClientY: number;
  startArtX: number;
  startArtY: number;
  handle?: string;
  nodeIdx?: number;
  origPanX?: number;
  origPanY?: number;
  origLayer?: LayerNode;
  origLayers?: LayerNode[];
  marqueeAdditive?: boolean;
  points?: Point2D[];
  shapeStart?: Point2D;
}

function samplePolyline(points: Point2D[], step: number): Point2D[] {
  if (points.length === 0) return [];
  const safeStep = Math.max(4, step);
  const out: Point2D[] = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 0.001) continue;
    let dist = safeStep - carry;
    while (dist <= segLen) {
      const t = dist / segLen;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      dist += safeStep;
    }
    carry = segLen - (dist - safeStep);
  }
  return out;
}

interface TouchGestureState {
  active: boolean;
  maxTouches: number;
  startTime: number;
  moved: boolean;
  startPoints: Map<number, { x: number; y: number }>;
  pinchStartDist: number;
  pinchStartZoom: number;
  pinchStartMid: { x: number; y: number };
  pinchStartPan: { x: number; y: number };
}

export const ArtboardCanvas: React.FC = () => {
  const {
    docs,
    activeDocId,
    mode,
    activeTool,
    selectedLayerId,
    selectedLayerIds,
    setSelectedLayer,
    setSelectedLayers,
    toggleLayerSelection,
    primaryColor,
    strokeColor,
    strokeWidth,
    brushOpacity,
    brush,
    symmetryGuide,
    shiftLocked,
    viewport,
    fullscreenUi,
    setViewport,
    switchArtboardPage,
    addArtboardPage,
    openPanel,
    addLayer,
    updateLayer,
    batchUpdateLayers,
    deleteLayer,
    requestDeleteSelectedLayers,
    commitHistorySnapshot,
    updateArtboardPageMeta,
    applyBooleanOp,
    applyColor,
    setTool,
    showToast,
  } = useSymmetryStore();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const gestureRef = useRef<TouchGestureState>({
    active: false,
    maxTouches: 0,
    startTime: 0,
    moved: false,
    startPoints: new Map(),
    pinchStartDist: 0,
    pinchStartZoom: 1,
    pinchStartMid: { x: 0, y: 0 },
    pinchStartPan: { x: 0, y: 0 },
  });
  const longPressRef = useRef<{ timer: number | null; x: number; y: number; fired: boolean }>({
    timer: null,
    x: 0,
    y: 0,
    fired: false,
  });
  const [spaceDown, setSpaceDown] = useState(false);
  const [penPoints, setPenPoints] = useState<Point2D[]>([]);
  const [liveFreehand, setLiveFreehand] = useState<Point2D[] | null>(null);
  const [liveShape, setLiveShape] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [liveMarquee, setLiveMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [liveArtboardDrag, setLiveArtboardDrag] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [pressRing, setPressRing] = useState<{ x: number; y: number; label: string } | null>(null);
  const [measurePts, setMeasurePts] = useState<{ a: Point2D; b: Point2D | null } | null>(null);
  const [smartGuides, setSmartGuides] = useState<{
    vLines: { x: number; y1: number; y2: number }[];
    hLines: { y: number; x1: number; x2: number }[];
    gaps: { x1: number; y1: number; x2: number; y2: number; label: string }[];
  } | null>(null);
  const [dropperLoupe, setDropperLoupe] = useState<{ x: number; y: number; color: string; prev: string } | null>(null);
  const pixelBufRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; scale: number; ready: boolean } | null>(null);
  const dropperRafRef = useRef<number | null>(null);
  const dropperScrubRef = useRef(false);
  const doc = docs.find((d) => d.id === activeDocId);

  // Rasterize the live SVG artboard (including photos, gradients, blends, glows & filters)
  // into an offscreen pixel buffer whenever Eyedropper mode activates so EVERY pixel can be sampled accurately.
  useEffect(() => {
    if (activeTool !== 'eyedropper') {
      pixelBufRef.current = null;
      dropperScrubRef.current = false;
      setDropperLoupe(null);
      return;
    }
    const svgEl = svgRef.current;
    if (!svgEl || !doc) return;
    let cancelled = false;
    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(doc.width, doc.height));
    const bufW = Math.max(1, Math.round(doc.width * scale));
    const bufH = Math.max(1, Math.round(doc.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = bufW;
    canvas.height = bufH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Pre-fill artboard background immediately
    ctx.fillStyle = doc.background || '#ffffff';
    ctx.fillRect(0, 0, bufW, bufH);
    pixelBufRef.current = { canvas, ctx, scale, ready: false };

    try {
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.querySelectorAll('[data-sym-overlay="true"]').forEach((n) => n.remove());
      clone.setAttribute('width', String(bufW));
      clone.setAttribute('height', String(bufH));
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const xml = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          ctx.fillStyle = doc.background || '#ffffff';
          ctx.fillRect(0, 0, bufW, bufH);
          ctx.drawImage(img, 0, 0, bufW, bufH);
          pixelBufRef.current = { canvas, ctx, scale, ready: true };
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } catch { /* fallback to DOM sampling */ }

    return () => {
      cancelled = true;
      if (dropperRafRef.current !== null) {
        cancelAnimationFrame(dropperRafRef.current);
        dropperRafRef.current = null;
      }
    };
  }, [activeTool, doc?.id, doc?.layers, doc?.background, doc?.width, doc?.height]);

  const sampleColorAtPoint = (clientX: number, clientY: number): string => {
    const svgEl = svgRef.current;
    const buf = pixelBufRef.current;
    if (svgEl && buf && buf.ready && doc) {
      const rect = svgEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        const px = Math.max(0, Math.min(buf.canvas.width - 1, Math.floor(((clientX - rect.left) / rect.width) * buf.canvas.width)));
        const py = Math.max(0, Math.min(buf.canvas.height - 1, Math.floor(((clientY - rect.top) / rect.height) * buf.canvas.height)));
        try {
          const data = buf.ctx.getImageData(px, py, 1, 1).data;
          const toH = (v: number) => v.toString(16).padStart(2, '0');
          return `#${toH(data[0])}${toH(data[1])}${toH(data[2])}`.toUpperCase();
        } catch { /* fall through to DOM */ }
      }
    }
    const stack = document.elementsFromPoint(clientX, clientY);
    for (const el of stack) {
      const nodeEl = (el as Element).closest?.('[data-sym-layer-id]');
      if (nodeEl) {
        const lid = nodeEl.getAttribute('data-sym-layer-id');
        if (lid && doc) {
          const found = findLayerById(doc.layers, lid);
          if (found) {
            if (found.fill && found.fill !== 'none' && /^#[0-9a-fA-F]{3,6}$/.test(found.fill)) return found.fill.toUpperCase();
            if (found.stroke.color && found.stroke.color !== 'none' && /^#[0-9a-fA-F]{3,6}$/.test(found.stroke.color)) return found.stroke.color.toUpperCase();
          }
        }
      }
      if ((el as Element).getAttribute?.('data-sym-artboard') === 'true' && doc) {
        return doc.background.toUpperCase();
      }
    }
    return (doc?.background || primaryColor || '#0055FF').toUpperCase();
  };

  const scheduleLoupeUpdate = (clientX: number, clientY: number) => {
    if (dropperRafRef.current !== null) return;
    dropperRafRef.current = requestAnimationFrame(() => {
      dropperRafRef.current = null;
      const sampled = sampleColorAtPoint(clientX, clientY);
      setDropperLoupe({ x: clientX, y: clientY, color: sampled, prev: primaryColor });
    });
  };

  const clearLongPress = () => {
    if (longPressRef.current.timer !== null) {
      window.clearTimeout(longPressRef.current.timer);
      longPressRef.current.timer = null;
    }
  };

  const triggerPressToSelect = (clientX: number, clientY: number) => {
    const stack = document.elementsFromPoint(clientX, clientY);
    let foundLayerId: string | null = null;
    for (const el of stack) {
      const target = (el as Element).closest?.('[data-sym-layer-id]');
      if (target) {
        foundLayerId = target.getAttribute('data-sym-layer-id');
        break;
      }
    }
    const store = useSymmetryStore.getState();
    const curDoc = store.docs.find((d) => d.id === store.activeDocId);
    if (foundLayerId && curDoc) {
      const layer = findLayerById(curDoc.layers, foundLayerId);
      store.setSelectedLayer(foundLayerId);
      store.setTool('move');
      try { navigator.vibrate?.(18); } catch { /* ignore */ }
      setPressRing({ x: clientX, y: clientY, label: layer?.name || 'Layer' });
      store.showToast(`Selected: ${layer?.name || 'Layer'}`);
      window.setTimeout(() => setPressRing(null), 650);
    } else {
      setPressRing({ x: clientX, y: clientY, label: 'No layer' });
      store.showToast('Press & hold on any shape to select');
      window.setTimeout(() => setPressRing(null), 450);
    }
  };

  // Multi-finger touch gestures:
  // 2-finger tap = Undo | 3-finger tap = Redo | 4-finger tap = Full Screen | 2-finger pinch = Zoom & Pan
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (!g.active) {
        g.active = true;
        g.maxTouches = e.touches.length;
        g.startTime = Date.now();
        g.moved = false;
        g.startPoints.clear();
      } else {
        g.maxTouches = Math.max(g.maxTouches, e.touches.length);
      }

      if (e.touches.length >= 2) {
        // Cancel single-finger drawing/long-press when a multi-touch gesture starts
        clearLongPress();
        if (dragRef.current && (dragRef.current.kind === 'draw' || dragRef.current.kind === 'shape')) {
          dragRef.current = null;
          setLiveFreehand(null);
          setLiveShape(null);
        }
      }

      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        if (!g.startPoints.has(t.identifier)) {
          g.startPoints.set(t.identifier, { x: t.clientX, y: t.clientY });
        }
      }

      if (e.touches.length === 2) {
        const a = e.touches[0];
        const b = e.touches[1];
        const vp = useSymmetryStore.getState().viewport;
        g.pinchStartDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        g.pinchStartZoom = vp.zoom;
        g.pinchStartMid = { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
        g.pinchStartPan = { x: vp.panX, y: vp.panY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (!g.active) return;
      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        const s = g.startPoints.get(t.identifier);
        if (s && Math.hypot(t.clientX - s.x, t.clientY - s.y) > 16) {
          g.moved = true;
        }
      }
      if (e.touches.length === 2 && g.pinchStartDist > 12) {
        e.preventDefault();
        const a = e.touches[0];
        const b = e.touches[1];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        const midX = (a.clientX + b.clientX) / 2;
        const midY = (a.clientY + b.clientY) / 2;
        const nextZoom = Math.max(0.02, Math.min(100, g.pinchStartZoom * (dist / g.pinchStartDist)));
        if (Math.abs(dist - g.pinchStartDist) > 10 || Math.hypot(midX - g.pinchStartMid.x, midY - g.pinchStartMid.y) > 10) {
          g.moved = true;
          useSymmetryStore.getState().setViewport({
            zoom: nextZoom,
            panX: g.pinchStartPan.x + (midX - g.pinchStartMid.x),
            panY: g.pinchStartPan.y + (midY - g.pinchStartMid.y),
          });
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (e.touches.length > 0) return;
      if (!g.active) return;
      const dt = Date.now() - g.startTime;
      const maxT = g.maxTouches;
      const moved = g.moved;
      g.active = false;
      g.maxTouches = 0;
      g.startPoints.clear();

      if (!moved && dt <= 380) {
        const store = useSymmetryStore.getState();
        if (maxT === 2) {
          if (store.historyIndex > 0) store.undo();
          else store.showToast('2-Finger Tap · Nothing to Undo');
        } else if (maxT === 3) {
          if (store.historyIndex < store.history.length - 1) store.redo();
          else store.showToast('3-Finger Tap · Nothing to Redo');
        } else if (maxT === 4) {
          store.toggleFullscreenUi();
        }
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      clearLongPress();
    };
  }, []);

  const selectedLayer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

  // Keyboard shortcuts (Space pan, Escape finish pen, Delete remove layer, Cmd/Ctrl+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        setSpaceDown(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) useSymmetryStore.getState().redo();
        else useSymmetryStore.getState().undo();
      } else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        useSymmetryStore.getState().toggleFullscreenUi();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        const curDoc = useSymmetryStore.getState().docs.find((d) => d.id === useSymmetryStore.getState().activeDocId);
        if (curDoc) {
          e.preventDefault();
          const allIds = flattenLayers(curDoc.layers).filter((l) => l.visible && !l.locked && l.type !== 'group').map((l) => l.id);
          useSymmetryStore.getState().setSelectedLayers(allIds);
          useSymmetryStore.getState().showToast(`Selected ${allIds.length} layers`);
        }
      } else if (e.key === 'Enter' && penPoints.length >= 2) {
        finishPenPath(false);
      } else if (e.key === 'Escape') {
        setPenPoints([]);
        setSelectedLayer(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedLayerId || selectedLayerIds.length > 0)) {
        requestDeleteSelectedLayers();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [penPoints, selectedLayerId, selectedLayerIds]);

  if (!doc) return null;

  const clientToArtboard = (clientX: number, clientY: number): Point2D => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * doc.width,
      y: ((clientY - rect.top) / rect.height) * doc.height,
    };
  };

  const finishPenPath = (closed: boolean) => {
    if (penPoints.length < 2) {
      setPenPoints([]);
      return;
    }
    const xs = penPoints.map((p) => p.x);
    const ys = penPoints.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    const newPath: LayerNode = {
      id: uid('lyr'),
      name: 'Pen Curve',
      type: 'path',
      visible: true,
      locked: false,
      opacity: brushOpacity / 100,
      noise: 0,
      blendMode: 'normal',
      tagColor: '#58EEFF',
      x: minX,
      y: minY,
      width: Math.max(16, maxX - minX),
      height: Math.max(16, maxY - minY),
      rotation: 0,
      fill: closed ? primaryColor : 'none',
      stroke: { ...DEFAULT_STROKE, color: strokeColor === 'none' ? primaryColor : strokeColor, width: Math.max(1, strokeWidth) },
      fx: { ...DEFAULT_FX },
      points: penPoints,
      closed,
    };
    addLayer(newPath, closed ? 'Close Vector Path' : 'Draw Pen Path', true);
    setPenPoints([]);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      const nextZoom = Math.max(0.02, Math.min(100, viewport.zoom * factor));
      setViewport({ zoom: nextZoom });
    }
  };

  const handleBackgroundPointerDown = (e: React.PointerEvent) => {
    if (e.button === 0 && e.isPrimary && activeTool !== 'eyedropper') {
      clearLongPress();
      longPressRef.current = {
        x: e.clientX,
        y: e.clientY,
        fired: false,
        timer: window.setTimeout(() => {
          longPressRef.current.fired = true;
          longPressRef.current.timer = null;
          if (dragRef.current && (dragRef.current.kind === 'draw' || dragRef.current.kind === 'shape')) {
            dragRef.current = null;
            setLiveFreehand(null);
            setLiveShape(null);
          }
          triggerPressToSelect(e.clientX, e.clientY);
        }, 450),
      };
    }

    if (e.button === 1 || spaceDown || activeTool === 'hand') {
      dragRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startArtX: 0,
        startArtY: 0,
        origPanX: viewport.panX,
        origPanY: viewport.panY,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'zoom') {
      const factor = e.altKey ? 0.8 : 1.25;
      setViewport({ zoom: Math.max(0.02, Math.min(100, viewport.zoom * factor)) });
      return;
    }

    const pt = clientToArtboard(e.clientX, e.clientY);

    if (activeTool === 'move') {
      if (!e.shiftKey) setSelectedLayer(null);
      dragRef.current = {
        kind: 'marquee',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startArtX: pt.x,
        startArtY: pt.y,
        marqueeAdditive: e.shiftKey,
      };
      setLiveMarquee({ x: pt.x, y: pt.y, w: 0, h: 0 });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'eyedropper') {
      dropperScrubRef.current = true;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      const sampled = sampleColorAtPoint(e.clientX, e.clientY);
      setDropperLoupe({ x: e.clientX, y: e.clientY, color: sampled, prev: primaryColor });
      return;
    }

    if (activeTool === 'pen') {
      if (penPoints.length >= 3) {
        const first = penPoints[0];
        if (Math.hypot(pt.x - first.x, pt.y - first.y) < 22) {
          finishPenPath(true);
          return;
        }
      }
      setPenPoints((prev) => [...prev, pt]);
      return;
    }

    if (activeTool === 'brush' || activeTool === 'pencil') {
      dragRef.current = {
        kind: 'draw',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startArtX: pt.x,
        startArtY: pt.y,
        points: [pt],
      };
      setLiveFreehand([pt]);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'artboard') {
      const deskRect = deskRef.current?.getBoundingClientRect();
      const dx = deskRect ? (e.clientX - deskRect.left) / Math.max(0.01, viewport.zoom) : 0;
      const dy = deskRect ? (e.clientY - deskRect.top) / Math.max(0.01, viewport.zoom) : 0;
      dragRef.current = {
        kind: 'artboard',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startArtX: dx,
        startArtY: dy,
      };
      setLiveArtboardDrag({ x: dx, y: dy, w: 0, h: 0 });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'rect' || activeTool === 'ellipse' || activeTool === 'star' || activeTool === 'frame') {
      dragRef.current = {
        kind: 'shape',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startArtX: pt.x,
        startArtY: pt.y,
        shapeStart: pt,
      };
      setLiveShape({ x: pt.x, y: pt.y, w: 0, h: 0 });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === 'text') {
      addLayer(
        {
          id: uid('lyr'),
          name: 'Artistic Text',
          type: 'text',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#facc15',
          x: pt.x - 160, y: pt.y - 40, width: 320, height: 80, rotation: 0,
          fill: primaryColor, stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
          text: 'Symmetry',
          fontSize: 58,
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 700,
          letterSpacing: 2,
        },
        'Add Text',
        true
      );
      setTool('move');
      return;
    }

    if (activeTool === 'textPath') {
      addLayer(
        {
          id: uid('lyr'),
          name: 'Curved Text Path',
          type: 'textPath',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
          x: pt.x - 240, y: pt.y - 240, width: 480, height: 480, rotation: 0,
          fill: doc.background === '#ECE9DA' || doc.background === '#eef6fb' ? '#0d1117' : '#ECE9DA',
          stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
          text: 'TEXT ON CURVED PATH',
          fontSize: 40,
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 700,
          letterSpacing: 6,
          arcRadius: 240,
          arcAngle: 210,
          textOffset: 50,
        },
        'Add Curved Text',
        true
      );
      setTool('move');
      return;
    }

    if (activeTool === 'measure') {
      if (!measurePts || measurePts.b) {
        setMeasurePts({ a: pt, b: null });
      } else {
        setMeasurePts({ a: measurePts.a, b: pt });
        const dist = Math.round(Math.hypot(pt.x - measurePts.a.x, pt.y - measurePts.a.y));
        showToast(`Measured distance: ${dist}px`);
      }
      return;
    }

    if (activeTool === 'table') {
      const tw = 360;
      const th = 220;
      const rows = 3;
      const cols = 3;
      const cellLines: LayerNode[] = [
        {
          id: uid('tbl_box'), name: 'Table Border', type: 'rect',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
          x: pt.x - tw / 2, y: pt.y - th / 2, width: tw, height: th, rotation: 0, cornerRadius: 8,
          fill: 'rgba(255,255,255,0.06)', stroke: { ...DEFAULT_STROKE, color: strokeColor === 'none' ? '#58EEFF' : strokeColor, width: 2 }, fx: { ...DEFAULT_FX },
        },
      ];
      for (let r = 1; r < rows; r += 1) {
        cellLines.push({
          id: uid('tbl_r'), name: `Row ${r}`, type: 'path',
          visible: true, locked: false, opacity: 0.7, noise: 0, blendMode: 'normal', tagColor: 'none',
          x: pt.x - tw / 2, y: pt.y - th / 2 + (th / rows) * r, width: tw, height: 2, rotation: 0,
          fill: 'none', stroke: { ...DEFAULT_STROKE, color: '#58EEFF', width: 1.5 }, fx: { ...DEFAULT_FX },
          points: [{ x: pt.x - tw / 2, y: pt.y - th / 2 + (th / rows) * r }, { x: pt.x + tw / 2, y: pt.y - th / 2 + (th / rows) * r }],
        });
      }
      for (let c = 1; c < cols; c += 1) {
        cellLines.push({
          id: uid('tbl_c'), name: `Col ${c}`, type: 'path',
          visible: true, locked: false, opacity: 0.7, noise: 0, blendMode: 'normal', tagColor: 'none',
          x: pt.x - tw / 2 + (tw / cols) * c, y: pt.y - th / 2, width: 2, height: th, rotation: 0,
          fill: 'none', stroke: { ...DEFAULT_STROKE, color: '#58EEFF', width: 1.5 }, fx: { ...DEFAULT_FX },
          points: [{ x: pt.x - tw / 2 + (tw / cols) * c, y: pt.y - th / 2 }, { x: pt.x - tw / 2 + (tw / cols) * c, y: pt.y + th / 2 }],
        });
      }
      addLayer(
        {
          id: uid('grp'), name: 'Table 3×3', type: 'group',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
          x: pt.x - tw / 2, y: pt.y - th / 2, width: tw, height: th, rotation: 0,
          fill: 'none', stroke: { ...DEFAULT_STROKE, width: 0 }, fx: { ...DEFAULT_FX },
          expanded: true, children: cellLines,
        },
        'Add 3×3 Table',
        true
      );
      setTool('move');
      showToast('Inserted 3×3 vector table');
      return;
    }

    if (activeTool === 'crop') {
      showToast('Artboard framing active — drag canvas with Hand or Zoom to reframe');
    }

    if (activeTool === 'floodFill' && doc) {
      const bg = primaryColor === 'none' ? '#ffffff' : primaryColor;
      const targetBoardId = doc.activeArtboardId || doc.artboards?.[0]?.id;
      if (targetBoardId) updateArtboardPageMeta(targetBoardId, { background: bg });
      showToast(`Artboard background filled: ${bg}`);
    }
  };

  const handleLayerPointerDown = (e: React.PointerEvent, node: LayerNode) => {
    if (spaceDown || activeTool === 'hand' || activeTool === 'zoom') return;
    e.stopPropagation();

    if (activeTool === 'eyedropper') {
      dropperScrubRef.current = true;
      wrapperRef.current?.setPointerCapture?.(e.pointerId);
      const sampled = sampleColorAtPoint(e.clientX, e.clientY);
      setDropperLoupe({ x: e.clientX, y: e.clientY, color: sampled, prev: primaryColor });
      return;
    }

    if (activeTool === 'eraser') {
      if (!node.locked) {
        deleteLayer(node.id);
        showToast(`Erased ${node.name}`);
      }
      return;
    }

    if (activeTool === 'corner') {
      if (node.type === 'rect') {
        const nextR = ((node.cornerRadius ?? 0) + 12) % 80;
        updateLayer(node.id, { cornerRadius: nextR }, true, `Corner Radius ${nextR}px`);
        showToast(`Corner radius: ${nextR}px`);
      } else {
        showToast('Corner tool works on Rectangles');
      }
      return;
    }

    if (activeTool === 'contour') {
      const nextW = Math.min(32, (node.stroke.width || 0) + 4);
      updateLayer(node.id, { stroke: { ...node.stroke, color: node.stroke.color === 'none' ? primaryColor : node.stroke.color, width: nextW } }, true, 'Contour Offset');
      showToast(`Contour stroke expanded to ${nextW}px`);
      return;
    }

    if (activeTool === 'gradient') {
      const fromCol = primaryColor === 'none' ? '#94FF9B' : primaryColor;
      const nextGrad = node.fillGradient
        ? { ...node.fillGradient, angle: (node.fillGradient.angle + 45) % 360 }
        : { angle: 135, from: fromCol, to: '#1e1b4b' };
      updateLayer(node.id, { fillGradient: nextGrad }, true, 'Linear Gradient');
      showToast(`Applied gradient (${nextGrad.angle}°) — drag handles to adjust`);
      return;
    }

    if (activeTool === 'floodFill') {
      if (node.locked) {
        showToast(`${node.name} is locked`);
        return;
      }
      const nextFill = primaryColor === 'none' ? 'none' : primaryColor;
      updateLayer(
        node.id,
        {
          fill: nextFill,
          fillGradient: undefined,
          ...(node.type === 'path' ? { closed: true } : {}),
        },
        true,
        `Flood Fill ${node.name}`
      );
      showToast(`Filled ${node.name} with ${nextFill}`);
      return;
    }

    if (activeTool === 'knife') {
      if (node.locked) {
        showToast(`${node.name} is locked`);
        return;
      }
      if (node.type === 'path' && node.points && node.points.length >= 3) {
        const mid = Math.floor(node.points.length / 2);
        const firstPts = node.points.slice(0, mid + 1);
        const secondPts = node.points.slice(mid);
        updateLayer(node.id, { points: firstPts, closed: false }, true, `Knife split ${node.name}`);
        addLayer(
          {
            ...JSON.parse(JSON.stringify(node)),
            id: uid('lyr'),
            name: `${node.name} Cut`,
            points: secondPts,
            closed: false,
          },
          `Knife piece`,
          false
        );
        showToast(`Split ${node.name} into 2 vector paths`);
      } else {
        showToast('Knife splits drawn vector strokes (3+ points)');
      }
      return;
    }

    if (activeTool === 'transparency') {
      if (node.locked) return;
      const steps = [1, 0.75, 0.5, 0.25];
      const curIdx = steps.findIndex((s) => Math.abs(node.opacity - s) < 0.12);
      const nextOp = steps[(curIdx + 1) % steps.length];
      updateLayer(node.id, { opacity: nextOp }, true, `Opacity ${Math.round(nextOp * 100)}%`);
      showToast(`${node.name} opacity: ${Math.round(nextOp * 100)}%`);
      return;
    }

    if (activeTool === 'width') {
      if (node.locked) return;
      const nextW = (node.stroke.width || 0) >= 32 ? 2 : (node.stroke.width || 0) + 4;
      updateLayer(
        node.id,
        { stroke: { ...node.stroke, color: node.stroke.color === 'none' ? (primaryColor === 'none' ? '#1a1a1a' : primaryColor) : node.stroke.color, width: nextW } },
        true,
        `Stroke Width ${nextW}px`
      );
      showToast(`Stroke width: ${nextW}px`);
      return;
    }

    if (activeTool === 'builder') {
      if (selectedLayerId && selectedLayerId !== node.id) {
        setSelectedLayer(node.id);
        applyBooleanOp('add');
        showToast('Shape Builder merged selected vector shapes');
      } else {
        setSelectedLayer(node.id);
        showToast('Select another shape with Shape Builder to merge');
      }
      return;
    }

    if (activeTool === 'blend') {
      if (!node.locked) {
        const blendSteps = ['normal', 'multiply', 'screen', 'overlay'] as const;
        const curIdx = blendSteps.indexOf(node.blendMode as typeof blendSteps[number]);
        const nextBlend = blendSteps[(curIdx + 1) % blendSteps.length];
        updateLayer(node.id, { blendMode: nextBlend }, true, `Blend: ${nextBlend}`);
        showToast(`Blend mode: ${nextBlend}`);
      }
      return;
    }

    if (activeTool !== 'move' && activeTool !== 'node') return;

    if (activeTool === 'move' && e.shiftKey) {
      toggleLayerSelection(node.id);
      return;
    }

    const pt = clientToArtboard(e.clientX, e.clientY);

    // If clicking a layer already inside a multi-selection, drag ALL selected layers together!
    if (activeTool === 'move' && selectedLayerIds.length > 1 && selectedLayerIds.includes(node.id)) {
      const groupNodes = selectedLayerIds
        .map((id) => findLayerById(doc.layers, id))
        .filter((l): l is LayerNode => Boolean(l && !l.locked));
      if (groupNodes.length > 0) {
        dragRef.current = {
          kind: 'moveMulti',
          startClientX: e.clientX,
          startClientY: e.clientY,
          startArtX: pt.x,
          startArtY: pt.y,
          origLayers: JSON.parse(JSON.stringify(groupNodes)) as LayerNode[],
        };
        wrapperRef.current?.setPointerCapture(e.pointerId);
      }
      return;
    }

    setSelectedLayer(node.id);
    if (node.locked) return;

    dragRef.current = {
      kind: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startArtX: pt.x,
      startArtY: pt.y,
      origLayer: JSON.parse(JSON.stringify(node)) as LayerNode,
    };
    wrapperRef.current?.setPointerCapture(e.pointerId);
  };

  const handleHandlePointerDown = (e: React.PointerEvent, handle: string) => {
    if (!selectedLayer || selectedLayer.locked) return;
    e.stopPropagation();
    const pt = clientToArtboard(e.clientX, e.clientY);
    dragRef.current = {
      kind: handle === 'rotate' ? 'rotate' : 'resize',
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startArtX: pt.x,
      startArtY: pt.y,
      origLayer: JSON.parse(JSON.stringify(selectedLayer)) as LayerNode,
    };
    wrapperRef.current?.setPointerCapture(e.pointerId);
  };

  const handleNodePointerDown = (e: React.PointerEvent, nodeIdx: number) => {
    if (!selectedLayer || selectedLayer.locked) return;
    e.stopPropagation();
    const pt = clientToArtboard(e.clientX, e.clientY);
    dragRef.current = {
      kind: 'node',
      nodeIdx,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startArtX: pt.x,
      startArtY: pt.y,
      origLayer: JSON.parse(JSON.stringify(selectedLayer)) as LayerNode,
    };
    wrapperRef.current?.setPointerCapture(e.pointerId);
  };

  const handleGradientPointerDown = (e: React.PointerEvent, end: 'start' | 'end') => {
    if (!selectedLayer || selectedLayer.locked || !selectedLayer.fillGradient) return;
    e.stopPropagation();
    const pt = clientToArtboard(e.clientX, e.clientY);
    dragRef.current = {
      kind: 'gradient',
      handle: end,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startArtX: pt.x,
      startArtY: pt.y,
      origLayer: JSON.parse(JSON.stringify(selectedLayer)) as LayerNode,
    };
    wrapperRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activeTool === 'eyedropper') {
      scheduleLoupeUpdate(e.clientX, e.clientY);
      return;
    }
    if (dropperLoupe) setDropperLoupe(null);

    if (longPressRef.current.timer !== null) {
      if (Math.hypot(e.clientX - longPressRef.current.x, e.clientY - longPressRef.current.y) > 10) {
        clearLongPress();
      }
    }
    const sess = dragRef.current;
    if (!sess) return;

    if (sess.kind === 'pan') {
      setViewport({
        panX: (sess.origPanX ?? 0) + (e.clientX - sess.startClientX),
        panY: (sess.origPanY ?? 0) + (e.clientY - sess.startClientY),
      });
      return;
    }

    if (sess.kind === 'artboard') {
      const deskRect = deskRef.current?.getBoundingClientRect();
      const dx = deskRect ? (e.clientX - deskRect.left) / Math.max(0.01, viewport.zoom) : 0;
      const dy = deskRect ? (e.clientY - deskRect.top) / Math.max(0.01, viewport.zoom) : 0;
      setLiveArtboardDrag({
        x: Math.min(sess.startArtX, dx),
        y: Math.min(sess.startArtY, dy),
        w: Math.abs(dx - sess.startArtX),
        h: Math.abs(dy - sess.startArtY),
      });
      return;
    }

    const pt = clientToArtboard(e.clientX, e.clientY);

    if (sess.kind === 'gradient' && sess.origLayer?.fillGradient) {
      const orig = sess.origLayer;
      const cx = orig.x + orig.width / 2;
      const cy = orig.y + orig.height / 2;
      const dx = pt.x - cx;
      const dy = pt.y - cy;
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
      if (sess.handle === 'start') deg += 180;
      deg = ((deg % 360) + 360) % 360;
      updateLayer(orig.id, { fillGradient: { ...orig.fillGradient!, angle: deg } }, false);
      return;
    }

    if (sess.kind === 'marquee') {
      const x = Math.min(sess.startArtX, pt.x);
      const y = Math.min(sess.startArtY, pt.y);
      const w = Math.abs(pt.x - sess.startArtX);
      const h = Math.abs(pt.y - sess.startArtY);
      setLiveMarquee({ x, y, w, h });
      return;
    }

    if (sess.kind === 'moveMulti' && sess.origLayers) {
      const dx = pt.x - sess.startArtX;
      const dy = pt.y - sess.startArtY;
      const patches: Record<string, Partial<LayerNode>> = {};
      for (const ol of sess.origLayers) {
        if (ol.type === 'path' && ol.points) {
          patches[ol.id] = {
            x: ol.x + dx,
            y: ol.y + dy,
            points: ol.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
          };
        } else {
          patches[ol.id] = { x: ol.x + dx, y: ol.y + dy };
        }
      }
      batchUpdateLayers(patches);
      return;
    }

    if (sess.kind === 'draw' && sess.points) {
      const last = sess.points[sess.points.length - 1];
      if (Math.hypot(pt.x - last.x, pt.y - last.y) > 4) {
        sess.points.push(pt);
        setLiveFreehand([...sess.points]);
      }
      return;
    }

    if (sess.kind === 'shape' && sess.shapeStart) {
      let dx = pt.x - sess.shapeStart.x;
      let dy = pt.y - sess.shapeStart.y;
      if (shiftLocked || e.shiftKey) {
        const m = Math.max(Math.abs(dx), Math.abs(dy));
        dx = dx < 0 ? -m : m;
        dy = dy < 0 ? -m : m;
      }
      setLiveShape({
        x: dx < 0 ? sess.shapeStart.x + dx : sess.shapeStart.x,
        y: dy < 0 ? sess.shapeStart.y + dy : sess.shapeStart.y,
        w: Math.abs(dx),
        h: Math.abs(dy),
      });
      return;
    }

    const orig = sess.origLayer;
    if (!orig) return;

    if (sess.kind === 'move' && doc) {
      let dx = pt.x - sess.startArtX;
      let dy = pt.y - sess.startArtY;
      const curX = orig.x + dx;
      const curY = orig.y + dy;
      const curW = orig.width;
      const curH = orig.height;

      const thresh = 7 / Math.max(0.25, viewport.zoom);
      const others = doc.layers.filter((l) => l.id !== orig.id && l.visible);
      const refBoxes = [
        { x: 0, y: 0, width: doc.width, height: doc.height },
        ...others.map((l) => ({ x: l.x, y: l.y, width: l.width, height: l.height })),
      ];

      const vLines: { x: number; y1: number; y2: number }[] = [];
      const hLines: { y: number; x1: number; x2: number }[] = [];
      const gaps: { x1: number; y1: number; x2: number; y2: number; label: string }[] = [];

      let snapDx = 0;
      let snapDy = 0;
      let bestVx = Infinity;
      let bestHy = Infinity;

      const curXs = [curX, curX + curW / 2, curX + curW];
      const curYs = [curY, curY + curH / 2, curY + curH];

      for (const b of refBoxes) {
        const bXs = [b.x, b.x + b.width / 2, b.x + b.width];
        const bYs = [b.y, b.y + b.height / 2, b.y + b.height];
        for (const cx of curXs) {
          for (const bx of bXs) {
            const diff = Math.abs(cx - bx);
            if (diff < thresh && diff < bestVx) {
              bestVx = diff;
              snapDx = bx - cx;
            }
          }
        }
        for (const cy of curYs) {
          for (const by of bYs) {
            const diff = Math.abs(cy - by);
            if (diff < thresh && diff < bestHy) {
              bestHy = diff;
              snapDy = by - cy;
            }
          }
        }
      }

      if (viewport.snapEnabled) {
        if (bestVx < thresh) dx += snapDx;
        if (bestHy < thresh) dy += snapDy;
      }

      const fx = orig.x + dx;
      const fy = orig.y + dy;
      const fRight = fx + curW;
      const fBottom = fy + curH;
      const fCx = fx + curW / 2;
      const fCy = fy + curH / 2;

      for (const b of refBoxes) {
        const bRight = b.x + b.width;
        const bBottom = b.y + b.height;
        const bCx = b.x + b.width / 2;
        const bCy = b.y + b.height / 2;
        for (const x of [fx, fCx, fRight]) {
          for (const bx of [b.x, bCx, bRight]) {
            if (Math.abs(x - bx) < 1.5) {
              vLines.push({ x: bx, y1: Math.min(fy, b.y) - 18, y2: Math.max(fBottom, bBottom) + 18 });
            }
          }
        }
        for (const y of [fy, fCy, fBottom]) {
          for (const by of [b.y, bCy, bBottom]) {
            if (Math.abs(y - by) < 1.5) {
              hLines.push({ y: by, x1: Math.min(fx, b.x) - 18, x2: Math.max(fRight, bRight) + 18 });
            }
          }
        }
      }

      // Compute nearest horizontal & vertical gaps between shapes (Figma/Affinity smart rulers!)
      let nearestH: { x1: number; y1: number; x2: number; y2: number; dist: number } | null = null;
      let nearestV: { x1: number; y1: number; x2: number; y2: number; dist: number } | null = null;
      for (const o of others) {
        const oR = o.x + o.width;
        const oB = o.y + o.height;
        const vOverlap = Math.min(fBottom, oB) - Math.max(fy, o.y);
        if (vOverlap > 0) {
          const midY = Math.max(fy, o.y) + vOverlap / 2;
          if (fx > oR) {
            const d = Math.round(fx - oR);
            if (d > 2 && (!nearestH || d < nearestH.dist)) nearestH = { x1: oR, y1: midY, x2: fx, y2: midY, dist: d };
          } else if (o.x > fRight) {
            const d = Math.round(o.x - fRight);
            if (d > 2 && (!nearestH || d < nearestH.dist)) nearestH = { x1: fRight, y1: midY, x2: o.x, y2: midY, dist: d };
          }
        }
        const hOverlap = Math.min(fRight, oR) - Math.max(fx, o.x);
        if (hOverlap > 0) {
          const midX = Math.max(fx, o.x) + hOverlap / 2;
          if (fy > oB) {
            const d = Math.round(fy - oB);
            if (d > 2 && (!nearestV || d < nearestV.dist)) nearestV = { x1: midX, y1: oB, x2: midX, y2: fy, dist: d };
          } else if (o.y > fBottom) {
            const d = Math.round(o.y - fBottom);
            if (d > 2 && (!nearestV || d < nearestV.dist)) nearestV = { x1: midX, y1: fBottom, x2: midX, y2: o.y, dist: d };
          }
        }
      }
      if (nearestH) gaps.push({ x1: nearestH.x1, y1: nearestH.y1, x2: nearestH.x2, y2: nearestH.y2, label: `${nearestH.dist} px` });
      if (nearestV) gaps.push({ x1: nearestV.x1, y1: nearestV.y1, x2: nearestV.x2, y2: nearestV.y2, label: `${nearestV.dist} px` });

      setSmartGuides(vLines.length || hLines.length || gaps.length ? { vLines, hLines, gaps } : null);

      if (orig.type === 'path' && orig.points) {
        updateLayer(orig.id, {
          x: fx,
          y: fy,
          points: orig.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
        });
      } else {
        updateLayer(orig.id, { x: fx, y: fy });
      }
      return;
    }

    if (sess.kind === 'resize' && sess.handle) {
      const dx = pt.x - sess.startArtX;
      const dy = pt.y - sess.startArtY;
      let nx = orig.x;
      let ny = orig.y;
      let nw = orig.width;
      let nh = orig.height;
      if (sess.handle.includes('e')) nw = Math.max(24, orig.width + dx);
      if (sess.handle.includes('s')) nh = Math.max(24, orig.height + dy);
      if (sess.handle.includes('w')) {
        const nextW = Math.max(24, orig.width - dx);
        nx = orig.x + (orig.width - nextW);
        nw = nextW;
      }
      if (sess.handle.includes('n')) {
        const nextH = Math.max(24, orig.height - dy);
        ny = orig.y + (orig.height - nextH);
        nh = nextH;
      }
      if (shiftLocked || e.shiftKey) {
        const ratio = orig.width / Math.max(1, orig.height);
        nh = nw / ratio;
      }
      updateLayer(orig.id, {
        x: nx,
        y: ny,
        width: nw,
        height: nh,
        ...(orig.type === 'textPath' ? { arcRadius: Math.max(80, Math.min(nw, nh) / 2) } : {}),
      });
      return;
    }

    if (sess.kind === 'rotate') {
      const cx = orig.x + orig.width / 2;
      const cy = orig.y + orig.height / 2;
      let deg = (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI + 90;
      if (shiftLocked || e.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      }
      updateLayer(orig.id, { rotation: Math.round(deg) });
      return;
    }

    if (sess.kind === 'node' && sess.nodeIdx !== undefined && orig.points) {
      const nextPts = orig.points.map((p, idx) => (idx === sess.nodeIdx ? pt : p));
      updateLayer(orig.id, { points: nextPts });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    clearLongPress();
    if (activeTool === 'eyedropper' && dropperScrubRef.current) {
      dropperScrubRef.current = false;
      const sampled = sampleColorAtPoint(e.clientX, e.clientY);
      applyColor(sampled);
      showToast(`Sampled ${sampled}`);
      setDropperLoupe(null);
      setTool('move');
      return;
    }
    const sess = dragRef.current;
    if (!sess) return;
    dragRef.current = null;
    if (smartGuides) setSmartGuides(null);

    if (sess.kind === 'draw' && sess.points && sess.points.length >= 2) {
      const buildStrokeNode = (pts: Point2D[], suffix = ''): LayerNode => {
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        const maxX = Math.max(...xs);
        const maxY = Math.max(...ys);
        return {
          id: uid('lyr'),
          name: `${mode === 'pixel' ? 'Pixel Brush' : 'Vector Stroke'}${suffix}`,
          type: 'path',
          visible: true, locked: false, opacity: (brush.opacity || brushOpacity) / 100, noise: 0, blendMode: 'normal',
          tagColor: mode === 'pixel' ? '#a78bfa' : '#58EEFF',
          x: minX, y: minY, width: Math.max(12, maxX - minX), height: Math.max(12, maxY - minY), rotation: 0,
          fill: 'none',
          stroke: {
            ...DEFAULT_STROKE,
            color: primaryColor === 'none' ? strokeColor : primaryColor,
            width: Math.max(1.5, brush.size || strokeWidth),
            dashed: brush.dashed,
          },
          fx: {
            ...DEFAULT_FX,
            // Pure crisp vector strokes across ALL modes (zero forced blur!) — blur only if user explicitly sets Softness > 0
            blurEnabled: brush.blur > 0,
            blurRadius: brush.blur > 0 ? brush.blur : 0,
            glowEnabled: brush.glow,
            glowBlur: brush.glow ? 12 : 0,
            glowColor: primaryColor === 'none' ? '#94FF9B' : primaryColor,
          },
          points: pts,
          closed: false,
          ...(brush.tipImage ? { brushTip: brush.tipImage, brushSpacing: brush.spacing ?? 35 } : {}),
        };
      };

      const baseNode = buildStrokeNode(sess.points);
      if (symmetryGuide === 'none') {
        addLayer(
          baseNode,
          brush.tipImage ? 'Stamp Brush Stroke' : mode === 'pixel' ? 'Pixel Stroke' : 'Brush Stroke',
          false
        );
      } else {
        const children: LayerNode[] = [baseNode];
        if (symmetryGuide === 'vertical' || symmetryGuide === 'quad') {
          children.push(buildStrokeNode(sess.points.map((p) => ({ x: doc.width - p.x, y: p.y })), ' (Mir V)'));
        }
        if (symmetryGuide === 'horizontal' || symmetryGuide === 'quad') {
          children.push(buildStrokeNode(sess.points.map((p) => ({ x: p.x, y: doc.height - p.y })), ' (Mir H)'));
        }
        if (symmetryGuide === 'quad') {
          children.push(buildStrokeNode(sess.points.map((p) => ({ x: doc.width - p.x, y: doc.height - p.y })), ' (Mir 4×)'));
        }
        addLayer(
          {
            id: uid('grp'),
            name: `Symmetry ${symmetryGuide.toUpperCase()}`,
            type: 'group',
            visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
            x: 0, y: 0, width: doc.width, height: doc.height, rotation: 0,
            fill: 'none', stroke: { ...DEFAULT_STROKE, width: 0 }, fx: { ...DEFAULT_FX },
            expanded: false, children,
          },
          `Symmetry Stroke (${symmetryGuide})`,
          false
        );
      }
      setLiveFreehand(null);
      return;
    }

    if (sess.kind === 'artboard') {
      const box = liveArtboardDrag;
      setLiveArtboardDrag(null);
      if (box && box.w >= 80 && box.h >= 80) {
        const curPos = computeBoardPositions(
          doc.artboards && doc.artboards.length > 0
            ? doc.artboards
            : [{ id: `${doc.id}_ab1`, name: 'Artboard 1', width: doc.width, height: doc.height, colorSpace: doc.colorSpace, background: doc.background, layers: doc.layers }]
        );
        const minX = Math.min(...curPos.map((b) => b.gx));
        const minY = Math.min(...curPos.map((b) => b.gy));
        addArtboardPage({
          width: Math.round(box.w),
          height: Math.round(box.h),
          background: '#ffffff',
          colorSpace: doc.colorSpace,
          posX: Math.round(minX + box.x),
          posY: Math.round(minY + box.y),
        });
        setTool('move');
      } else {
        showToast('Drag a larger area (min 80×80 px) to create an Artboard');
      }
      return;
    }

    if (sess.kind === 'shape' && liveShape && liveShape.w > 8 && liveShape.h > 8) {
      if (activeTool === 'frame') {
        const frameCount = doc.layers.filter((l) => l.name.startsWith('Frame')).length + 1;
        addLayer(
          {
            id: uid('frm'),
            name: `Frame ${frameCount}`,
            type: 'rect',
            visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
            x: liveShape.x, y: liveShape.y, width: liveShape.w, height: liveShape.h, rotation: 0,
            cornerRadius: 0,
            fill: '#ffffff',
            stroke: { ...DEFAULT_STROKE, color: '#94a3b8', width: 2 },
            fx: { ...DEFAULT_FX },
          },
          `Add Frame ${frameCount}`,
          true
        );
        setLiveShape(null);
        setTool('move');
        showToast(`Created Frame ${frameCount} (${Math.round(liveShape.w)}×${Math.round(liveShape.h)})`);
        return;
      }
      const t = activeTool as 'rect' | 'ellipse' | 'star';
      addLayer(
        {
          id: uid('lyr'),
          name: t === 'rect' ? 'Rectangle' : t === 'ellipse' ? 'Ellipse' : 'Star',
          type: t,
          visible: true, locked: false, opacity: brushOpacity / 100, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
          x: liveShape.x, y: liveShape.y, width: liveShape.w, height: liveShape.h, rotation: 0,
          fill: primaryColor,
          stroke: { ...DEFAULT_STROKE, color: strokeColor, width: strokeWidth },
          fx: { ...DEFAULT_FX },
          ...(t === 'rect' ? { cornerRadius: 16 } : {}),
          ...(t === 'star' ? { starPoints: 5, starInnerRatio: 0.44 } : {}),
        },
        `Draw ${t}`,
        true
      );
      setLiveShape(null);
      return;
    }

    if (sess.kind === 'marquee') {
      const box = liveMarquee;
      setLiveMarquee(null);
      if (box && box.w > 6 && box.h > 6) {
        const hitIds = doc.layers
          .filter((l) => {
            if (!l.visible || l.locked) return false;
            const b = getLayerBounds(l);
            return !(b.x + b.width < box.x || b.x > box.x + box.w || b.y + b.height < box.y || b.y > box.y + box.h);
          })
          .map((l) => l.id);
        if (hitIds.length > 0) {
          const nextIds = sess.marqueeAdditive ? Array.from(new Set([...selectedLayerIds, ...hitIds])) : hitIds;
          setSelectedLayers(nextIds);
          showToast(`Selected ${nextIds.length} ${nextIds.length === 1 ? 'layer' : 'layers'}`);
        } else if (!sess.marqueeAdditive) {
          setSelectedLayer(null);
        }
      }
      return;
    }

    setLiveFreehand(null);
    setLiveShape(null);
    setLiveMarquee(null);

    if (sess.kind === 'move' || sess.kind === 'moveMulti' || sess.kind === 'resize' || sess.kind === 'rotate' || sess.kind === 'node') {
      commitHistorySnapshot(
        sess.kind === 'moveMulti'
          ? `Move ${sess.origLayers?.length || 2} Layers`
          : sess.kind === 'move'
            ? 'Move Layer'
            : sess.kind === 'resize'
              ? 'Resize Layer'
              : sess.kind === 'rotate'
                ? 'Rotate Layer'
                : 'Edit Node'
      );
    }
  };

  const renderSvgNode = (node: LayerNode, isReadOnly = false, idPrefix = ''): React.ReactNode => {
    if (!node.visible) return null;
    const tf = getLayerTransform(node);
    const hasBal = Boolean((node.fx.balRed ?? 0) !== 0 || (node.fx.balGreen ?? 0) !== 0 || (node.fx.balBlue ?? 0) !== 0);
    const balId = `${idPrefix}bal_${node.id}`;
    const filterParts = buildFxFilterList(node.fx, node.noise, 'sym_noise_filter');
    if (hasBal) filterParts.push(`url(#${balId})`);
    const style: React.CSSProperties = {
      mixBlendMode: node.blendMode,
      filter: filterParts.length ? filterParts.join(' ') : undefined,
      cursor: isReadOnly ? 'pointer' : activeTool === 'eyedropper' ? 'crosshair' : activeTool === 'move' ? 'move' : undefined,
      pointerEvents: isReadOnly ? 'none' : undefined,
    };
    const strokeDash = node.stroke.dashed ? `${Math.max(6, node.stroke.width * 3)} ${Math.max(6, node.stroke.width * 2.5)}` : undefined;
    const balFilterEl = hasBal ? (
      <defs key={`defs_${node.id}`}>
        <filter id={balId}>
          <feColorMatrix
            type="matrix"
            values={`${(1 + (node.fx.balRed ?? 0) / 100).toFixed(3)} 0 0 0 ${((node.fx.balRed ?? 0) / 250).toFixed(3)} 0 ${(1 + (node.fx.balGreen ?? 0) / 100).toFixed(3)} 0 0 ${((node.fx.balGreen ?? 0) / 250).toFixed(3)} 0 0 ${(1 + (node.fx.balBlue ?? 0) / 100).toFixed(3)} 0 ${((node.fx.balBlue ?? 0) / 250).toFixed(3)} 0 0 0 1 0`}
          />
        </filter>
      </defs>
    ) : null;

    if (node.type === 'group') {
      return (
        <g
          key={node.id}
          data-sym-layer-id={isReadOnly ? undefined : node.id}
          opacity={node.opacity}
          transform={tf || undefined}
          style={style}
        >
          {(node.children || []).map((c) => renderSvgNode(c, isReadOnly, idPrefix))}
        </g>
      );
    }

    const gradId = `${idPrefix}grad_${node.id}`;
    const opMaskId = `${idPrefix}opmask_${node.id}`;
    const opGradId = `${idPrefix}opgrad_${node.id}`;
    const clipId = `${idPrefix}clip_${node.id}`;
    const resolvedFill = node.fillGradient ? `url(#${gradId})` : node.fill;
    const gradDef = node.fillGradient ? (() => {
      const g = node.fillGradient;
      const stops = (g.stops && g.stops.length >= 2 ? g.stops : [{ color: g.from, offset: 0 }, { color: g.to, offset: 100 }])
        .slice()
        .sort((a, b) => a.offset - b.offset);
      const rad = (g.angle * Math.PI) / 180;
      const x1 = `${Math.round(50 - 50 * Math.cos(rad))}%`;
      const y1 = `${Math.round(50 - 50 * Math.sin(rad))}%`;
      const x2 = `${Math.round(50 + 50 * Math.cos(rad))}%`;
      const y2 = `${Math.round(50 + 50 * Math.sin(rad))}%`;
      return (
        <defs key={`gdef_${node.id}`}>
          {g.type === 'radial' ? (
            <radialGradient id={gradId} cx="50%" cy="50%" r="65%">
              {stops.map((st, idx) => (
                <stop key={idx} offset={`${st.offset}%`} stopColor={st.color} stopOpacity={(st.opacity ?? 100) / 100} />
              ))}
            </radialGradient>
          ) : (
            <linearGradient id={gradId} x1={x1} y1={y1} x2={x2} y2={y2}>
              {stops.map((st, idx) => (
                <stop key={idx} offset={`${st.offset}%`} stopColor={st.color} stopOpacity={(st.opacity ?? 100) / 100} />
              ))}
            </linearGradient>
          )}
        </defs>
      );
    })() : null;
    const opMaskDef = node.opacityGradient?.enabled ? (
      <defs key={`omdef_${node.id}`}>
        <linearGradient
          id={opGradId}
          x1="0%"
          y1="0%"
          x2={`${Math.round(50 + 50 * Math.cos((node.opacityGradient.angle * Math.PI) / 180))}%`}
          y2={`${Math.round(50 + 50 * Math.sin((node.opacityGradient.angle * Math.PI) / 180))}%`}
        >
          <stop offset="0%" stopColor="white" stopOpacity={node.opacityGradient.startOpacity / 100} />
          <stop offset="100%" stopColor="white" stopOpacity={node.opacityGradient.endOpacity / 100} />
        </linearGradient>
        <mask id={opMaskId}>
          <rect x={-200} y={-200} width={5000} height={5000} fill={`url(#${opGradId})`} />
        </mask>
      </defs>
    ) : null;
    const opMaskAttr = node.opacityGradient?.enabled ? `url(#${opMaskId})` : undefined;

    if (node.type === 'rect') {
      return (
        <React.Fragment key={node.id}>
          {gradDef}
          {opMaskDef}
          <rect
            data-sym-layer-id={node.id}
            x={node.x}
            y={node.y}
            width={node.width}
            height={node.height}
            rx={node.cornerRadius ?? 0}
            fill={resolvedFill}
            stroke={node.stroke.color}
            strokeWidth={node.stroke.width}
            strokeLinecap={node.stroke.cap}
            strokeLinejoin={node.stroke.join}
            strokeDasharray={strokeDash}
            opacity={node.opacity}
            mask={opMaskAttr}
            transform={tf || undefined}
            style={style}
            onPointerDown={(e) => handleLayerPointerDown(e, node)}
          />
        </React.Fragment>
      );
    }

    if (node.type === 'ellipse') {
      return (
        <React.Fragment key={node.id}>
          {gradDef}
          {opMaskDef}
          <ellipse
            data-sym-layer-id={node.id}
            cx={node.x + node.width / 2}
            cy={node.y + node.height / 2}
            rx={node.width / 2}
            ry={node.height / 2}
            fill={resolvedFill}
            stroke={node.stroke.color}
            strokeWidth={node.stroke.width}
            strokeDasharray={strokeDash}
            opacity={node.opacity}
            mask={opMaskAttr}
            transform={tf || undefined}
            style={style}
            onPointerDown={(e) => handleLayerPointerDown(e, node)}
          />
        </React.Fragment>
      );
    }

    if (node.type === 'star') {
      return (
        <React.Fragment key={node.id}>
          {gradDef}
          {opMaskDef}
          <polygon
            data-sym-layer-id={node.id}
            points={starPolygonPoints(node.x, node.y, node.width, node.height, node.starPoints ?? 5, node.starInnerRatio ?? 0.44)}
            fill={resolvedFill}
            stroke={node.stroke.color}
            strokeWidth={node.stroke.width}
            strokeLinejoin={node.stroke.join}
            opacity={node.opacity}
            mask={opMaskAttr}
            transform={tf || undefined}
            style={style}
            onPointerDown={(e) => handleLayerPointerDown(e, node)}
          />
        </React.Fragment>
      );
    }

    if (node.type === 'path' && node.points && node.points.length > 0) {
      if (node.brushTip) {
        const sizePx = Math.max(8, node.stroke.width * 2.2);
        const stepPx = Math.max(6, sizePx * ((node.brushSpacing ?? 35) / 100));
        const stamps = samplePolyline(node.points, stepPx);
        return (
          <g
            key={node.id}
            data-sym-layer-id={node.id}
            opacity={node.opacity}
            transform={tf || undefined}
            style={style}
            onPointerDown={(e) => handleLayerPointerDown(e, node)}
          >
            {stamps.map((sp, i) => (
              <image
                key={i}
                href={node.brushTip}
                x={sp.x - sizePx / 2}
                y={sp.y - sizePx / 2}
                width={sizePx}
                height={sizePx}
                preserveAspectRatio="xMidYMid meet"
              />
            ))}
          </g>
        );
      }
      return (
        <path
          key={node.id}
          data-sym-layer-id={node.id}
          d={smoothPathD(node.points, node.closed)}
          fill={node.fill}
          stroke={node.stroke.color}
          strokeWidth={node.stroke.width}
          strokeLinecap={node.stroke.cap}
          strokeLinejoin={node.stroke.join}
          strokeDasharray={strokeDash}
          opacity={node.opacity}
          transform={tf || undefined}
          style={style}
          onPointerDown={(e) => handleLayerPointerDown(e, node)}
        />
      );
    }

    if (node.type === 'text') {
      const decor = [node.underline ? 'underline' : '', node.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ') || 'none';
      const anchor = node.textAlign === 'left' ? 'start' : node.textAlign === 'right' ? 'end' : 'middle';
      const tx = node.textAlign === 'left' ? node.x + (node.indentLeft ?? 0) : node.textAlign === 'right' ? node.x + node.width : node.x + node.width / 2;
      const baseText = applyTextCase(node.text || 'Text', node.textCase);
      const displayText = node.listStyle === 'bullet' ? `• ${baseText}` : node.listStyle === 'number' ? `1. ${baseText}` : baseText;
      const scriptScale = node.scriptMode === 'super' || node.scriptMode === 'sub' ? 0.65 : 1;
      const scriptShift = node.scriptMode === 'super' ? -(node.fontSize ?? 48) * 0.32 : node.scriptMode === 'sub' ? (node.fontSize ?? 48) * 0.16 : 0;
      const charCx = tx;
      const charCy = node.y + (node.fontSize ?? 48) - (node.baselineShift ?? 0) + scriptShift;
      const charTransforms: string[] = [];
      if (tf) charTransforms.push(tf);
      if ((node.shearDeg ?? 0) !== 0 || (node.scaleX ?? 100) !== 100 || (node.scaleY ?? 100) !== 100) {
        charTransforms.push(`translate(${charCx} ${charCy}) skewX(${-(node.shearDeg ?? 0)}) scale(${(node.scaleX ?? 100) / 100} ${(node.scaleY ?? 100) / 100}) translate(${-charCx} ${-charCy})`);
      }
      return (
        <React.Fragment key={node.id}>
          {balFilterEl}
          <text
            data-sym-layer-id={node.id}
            x={tx}
            y={charCy}
            textAnchor={anchor}
            fill={node.fill}
            stroke={node.stroke.width > 0 ? node.stroke.color : 'none'}
            strokeWidth={node.stroke.width}
            fontFamily={node.fontFamily || '"Space Grotesk", sans-serif'}
            fontSize={(node.fontSize ?? 48) * scriptScale}
            fontWeight={node.fontWeight ?? 700}
            fontStyle={node.italic ? 'italic' : 'normal'}
            textDecoration={decor}
            letterSpacing={(node.letterSpacing ?? 0) + (node.kerning ?? 0) * 0.05}
            opacity={node.opacity}
            transform={charTransforms.length ? charTransforms.join(' ') : undefined}
            style={style}
            onPointerDown={(e) => handleLayerPointerDown(e, node)}
          >
            {displayText}
          </text>
        </React.Fragment>
      );
    }

    if (node.type === 'textPath') {
      const pid = `${idPrefix}live_arc_${node.id}`;
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      const r = node.arcRadius ?? Math.min(node.width, node.height) / 2;
      const arcD = arcPathD(cx, cy, r, node.arcAngle ?? 210);
      const isSelected = !isReadOnly && node.id === selectedLayerId;

      return (
        <g
          key={node.id}
          data-sym-layer-id={node.id}
          opacity={node.opacity}
          transform={tf || undefined}
          style={style}
          onPointerDown={(e) => handleLayerPointerDown(e, node)}
        >
          <defs>
            <path id={pid} d={arcD} />
          </defs>
          {(isSelected || viewport.showGuides) && (
            <path
              d={arcD}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={isSelected ? 2 : 0}
              strokeDasharray="6 6"
              opacity={isSelected ? 0.75 : 0}
            />
          )}
          <text
            fill={node.fill}
            fontFamily={node.fontFamily || '"Space Grotesk", sans-serif'}
            fontSize={node.fontSize ?? 44}
            fontWeight={node.fontWeight ?? 700}
            fontStyle={node.italic ? 'italic' : 'normal'}
            letterSpacing={node.letterSpacing ?? 6}
          >
            <textPath href={`#${pid}`} startOffset={`${node.textOffset ?? 50}%`} textAnchor="middle">
              {applyTextCase(node.text || 'CURVED TEXT', node.textCase)}
            </textPath>
          </text>
        </g>
      );
    }

    if (node.type === 'pixel' && node.imageData) {
      const clipDef = node.clipFrame ? (
        <defs key={`cdef_${node.id}`}>
          <clipPath id={clipId}>
            {node.clipFrame === 'ellipse' ? (
              <ellipse cx={node.x + node.width / 2} cy={node.y + node.height / 2} rx={node.width / 2} ry={node.height / 2} />
            ) : node.clipFrame === 'star' ? (
              <polygon points={starPolygonPoints(node.x, node.y, node.width, node.height, node.starPoints ?? 5, node.starInnerRatio ?? 0.44)} />
            ) : (
              <rect x={node.x} y={node.y} width={node.width} height={node.height} rx={node.cornerRadius ?? 28} />
            )}
          </clipPath>
        </defs>
      ) : null;
      return (
        <React.Fragment key={node.id}>
          {balFilterEl}
          {opMaskDef}
          {clipDef}
          <image
            data-sym-layer-id={node.id}
            href={node.imageData}
            x={node.x}
            y={node.y}
            width={node.width}
            height={node.height}
            preserveAspectRatio={node.clipFrame ? 'xMidYMid slice' : undefined}
            clipPath={node.clipFrame ? `url(#${clipId})` : undefined}
            mask={opMaskAttr}
            opacity={node.opacity}
            transform={tf || undefined}
            style={style}
            onPointerDown={(e) => handleLayerPointerDown(e, node)}
          />
        </React.Fragment>
      );
    }

    return null;
  };

  const bounds = selectedLayerIds.length === 1 && selectedLayer && selectedLayer.type !== 'group' ? getLayerBounds(selectedLayer) : null;
  const multiSelectedLayers = selectedLayerIds.length > 1
    ? selectedLayerIds.map((id) => findLayerById(doc.layers, id)).filter((l): l is LayerNode => Boolean(l && l.visible))
    : [];
  const multiBounds = multiSelectedLayers.length > 1
    ? (() => {
        const bs = multiSelectedLayers.map((l) => getLayerBounds(l));
        const minBx = Math.min(...bs.map((b) => b.x));
        const minBy = Math.min(...bs.map((b) => b.y));
        const maxBx = Math.max(...bs.map((b) => b.x + b.width));
        const maxBy = Math.max(...bs.map((b) => b.y + b.height));
        return { x: minBx, y: minBy, width: maxBx - minBx, height: maxBy - minBy };
      })()
    : null;
  const activeAbId = doc.activeArtboardId || doc.artboards?.[0]?.id || `${doc.id}_ab1`;
  const boards = (doc.artboards && doc.artboards.length > 0
    ? doc.artboards
    : [{ id: `${doc.id}_ab1`, name: doc.title || 'Artboard 1', width: doc.width, height: doc.height, colorSpace: doc.colorSpace, background: doc.background, layers: doc.layers }]
  ).map((ab) =>
    ab.id === activeAbId
      ? { ...ab, width: doc.width, height: doc.height, background: doc.background, colorSpace: doc.colorSpace, layers: doc.layers }
      : ab
  );
  const positioned = computeBoardPositions(boards);
  const deskMinX = Math.min(...positioned.map((b) => b.gx));
  const deskMinY = Math.min(...positioned.map((b) => b.gy));
  const deskMaxX = Math.max(...positioned.map((b) => b.gx + b.width));
  const deskMaxY = Math.max(...positioned.map((b) => b.gy + b.height));
  const deskW = Math.max(200, deskMaxX - deskMinX);
  const deskH = Math.max(200, deskMaxY - deskMinY);
  const plusBtnScale = Math.min(2.2, Math.max(0.55, 0.88 / Math.max(0.15, viewport.zoom)));
  const plusOffset = Math.max(58, Math.round(54 * plusBtnScale));
  const fitAllBoards = () => {
    const vw = typeof window !== 'undefined' ? Math.max(320, window.innerWidth - 200) : 1024;
    const vh = typeof window !== 'undefined' ? Math.max(280, window.innerHeight - 210) : 640;
    const fitZ = Math.max(0.02, Math.min(1, Math.min(vw / Math.max(1, deskW + 220), vh / Math.max(1, deskH + 220))));
    setViewport({ zoom: fitZ, panX: 0, panY: 0 });
  };
  const cursorCls = spaceDown || activeTool === 'hand'
    ? 'cursor-grab active:cursor-grabbing'
    : activeTool === 'zoom'
      ? 'cursor-zoom-in'
      : activeTool === 'artboard' || activeTool === 'frame' || activeTool === 'pen' || activeTool === 'brush' || activeTool === 'pencil' || activeTool === 'rect' || activeTool === 'ellipse' || activeTool === 'star' || activeTool === 'eyedropper'
        ? 'cursor-crosshair'
        : 'cursor-default';

  return (
    <div
      ref={wrapperRef}
      onWheel={handleWheel}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => { if (dropperLoupe) setDropperLoupe(null); }}
      className={`relative w-full h-full sym-canvas-bg overflow-hidden flex items-center justify-center touch-none ${cursorCls}`}
    >
      {/* Scaled & Panned 2D Multi-Artboard Desk (Right + adds right, Bottom + adds below!) */}
      <div
        ref={deskRef}
        className="relative will-change-transform shrink-0"
        style={{
          width: deskW,
          height: deskH,
          transform: `translate(${viewport.panX}px, ${viewport.panY}px) scale(${viewport.zoom})`,
        }}
      >
        <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
          <defs>
            <pattern id="sym_grid_pattern" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(88,238,255,0.18)" strokeWidth="1" />
            </pattern>
            <filter id="sym_noise_filter">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="noise" />
              <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
              <feComponentTransfer in="gray" result="soft">
                <feFuncA type="linear" slope="0.16" />
              </feComponentTransfer>
              <feBlend in="SourceGraphic" in2="soft" mode="overlay" />
            </filter>
          </defs>
        </svg>

        {positioned.map((board, bIdx) => {
          const isActiveBoard = board.id === activeAbId;
          const prefix = `${board.id.replace(/[^a-zA-Z0-9_]/g, '')}_`;
          const hasRightNeighbor = positioned.some(
            (other) => other.id !== board.id && other.gx >= board.gx + board.width - 20 && other.gx <= board.gx + board.width + ARTBOARD_GAP_X + 60 && Math.abs(other.gy - board.gy) < Math.max(board.height, other.height) * 0.75
          );
          const hasBottomNeighbor = positioned.some(
            (other) => other.id !== board.id && other.gy >= board.gy + board.height - 20 && other.gy <= board.gy + board.height + ARTBOARD_GAP_Y + 60 && Math.abs(other.gx - board.gx) < Math.max(board.width, other.width) * 0.75
          );

          return (
            <div
              key={board.id}
              className="absolute"
              style={{ left: board.gx - deskMinX, top: board.gy - deskMinY, width: board.width, height: board.height }}
            >
              {/* Clickable Artboard Title Header — tap to select & customize Size / BG Color / Name! */}
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  switchArtboardPage(board.id);
                  setSelectedLayer(null);
                  openPanel('appearance');
                }}
                title="Click to select Artboard & customize Size / Color"
                className={`absolute -top-9 left-0 text-[15px] font-mono tracking-wide whitespace-nowrap flex items-center gap-2 px-2.5 py-0.5 rounded-full transition ${
                  isActiveBoard
                    ? 'bg-[#58EEFF]/20 text-[#0f172a]'
                    : 'text-[#8b95a5] hover:bg-white/20 hover:text-[#0f172a]'
                }`}
                style={{ transformOrigin: 'left bottom', transform: `scale(${Math.min(1.8, Math.max(0.75, 0.85 / Math.max(0.15, viewport.zoom)))})` }}
              >
                <span
                  className={`w-3 h-3 rounded-full border border-black/20 shrink-0 ${board.background === 'transparent' ? 'sym-checker' : ''}`}
                  style={board.background === 'transparent' ? undefined : { backgroundColor: board.background }}
                />
                <span className="font-medium">{board.name || `Artboard ${bIdx + 1}`}</span>
                <span className="opacity-55">{board.width}×{board.height}</span>
                <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${board.colorSpace === 'CMYK' ? 'bg-amber-500/25 text-amber-600' : 'bg-[#58EEFF]/30 text-[#06141a]'}`}>
                  {board.colorSpace}
                </span>
              </button>

              {isActiveBoard ? (
                <motion.div
                  key={board.id}
                  initial={{ opacity: 0.85, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                  className="relative"
                >
                  <svg
                    ref={svgRef}
                    data-sym-artboard="true"
                    width={board.width}
                    height={board.height}
                    viewBox={`0 0 ${board.width} ${board.height}`}
                    className={`block rounded-[2px] border-2 border-[#58EEFF] ${viewport.showBleed ? 'overflow-visible' : ''} ${board.background === 'transparent' ? 'sym-checker' : ''}`}
                    style={{
                      backgroundColor: board.background === 'transparent' ? 'transparent' : board.background,
                      filter: board.colorSpace === 'CMYK' ? 'saturate(0.88) contrast(0.98)' : undefined,
                    }}
                  >
                    {/* Optional Grid Overlay */}
                    {viewport.showGrid && (
                      <rect width={board.width} height={board.height} fill="url(#sym_grid_pattern)" pointerEvents="none" />
                    )}

                    {/* Live Master Page Overlay (Header / Footer / Columns) */}
                    {(() => {
                      const mst = board.masterPageId ? (doc.masterPages || []).find((m) => m.id === board.masterPageId) : null;
                      if (!mst) return null;
                      const pad = Math.round(Math.min(board.width, board.height) * 0.045);
                      const colGap = 24;
                      const colW = mst.showColumns > 1 ? (board.width - pad * 2 - colGap * (mst.showColumns - 1)) / mst.showColumns : 0;
                      return (
                        <g data-sym-overlay="true" pointerEvents="none">
                          {mst.showMarginFrame && (
                            <rect x={pad} y={pad} width={board.width - pad * 2} height={board.height - pad * 2} fill="none" stroke={mst.accentColor} strokeWidth={1.5} strokeDasharray="8 6" opacity={0.35} />
                          )}
                          {mst.showColumns > 1 &&
                            Array.from({ length: mst.showColumns }).map((_, i) => (
                              <rect
                                key={i}
                                x={pad + i * (colW + colGap)}
                                y={pad}
                                width={colW}
                                height={board.height - pad * 2}
                                fill={mst.accentColor}
                                opacity={0.04}
                              />
                            ))}
                          {mst.showHeader && (
                            <text x={pad} y={pad - 12} fill={mst.accentColor} fontSize={Math.max(12, Math.round(board.height * 0.015))} fontFamily="Manrope, sans-serif" opacity={0.7}>
                              {mst.headerText}
                            </text>
                          )}
                          {mst.showFooter && (
                            <text x={pad} y={board.height - pad + Math.max(16, Math.round(board.height * 0.02))} fill={mst.accentColor} fontSize={Math.max(11, Math.round(board.height * 0.014))} fontFamily="Manrope, sans-serif" opacity={0.6}>
                              {mst.footerText} {bIdx + 1}
                            </text>
                          )}
                        </g>
                      );
                    })()}

                    {/* Optional Print Bleed (3mm ≈ 36px) & Safe Margin Guides */}
                    {viewport.showBleed && (
                      <g data-sym-overlay="true" pointerEvents="none">
                        <rect
                          x={-36}
                          y={-36}
                          width={board.width + 72}
                          height={board.height + 72}
                          fill="none"
                          stroke="#58EEFF"
                          strokeWidth={2 / Math.max(0.25, viewport.zoom)}
                          strokeDasharray="12 8"
                        />
                        <rect
                          x={Math.round(board.width * 0.05)}
                          y={Math.round(board.height * 0.05)}
                          width={Math.round(board.width * 0.9)}
                          height={Math.round(board.height * 0.9)}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth={1.5 / Math.max(0.25, viewport.zoom)}
                          strokeDasharray="8 6"
                          opacity={0.7}
                        />
                      </g>
                    )}

                    {/* Render Active Board Layers */}
                    {board.layers.map((n) => renderSvgNode(n, false, prefix))}

          {/* Symmetry Mirror Drawing Guide Axes */}
          {symmetryGuide !== 'none' && (
            <g data-sym-overlay="true" pointerEvents="none" opacity={0.65}>
              {(symmetryGuide === 'vertical' || symmetryGuide === 'quad') && (
                <line
                  x1={doc.width / 2}
                  y1={0}
                  x2={doc.width / 2}
                  y2={doc.height}
                  stroke="#58EEFF"
                  strokeWidth={2 / Math.max(0.25, viewport.zoom)}
                  strokeDasharray="10 8"
                />
              )}
              {(symmetryGuide === 'horizontal' || symmetryGuide === 'quad') && (
                <line
                  x1={0}
                  y1={doc.height / 2}
                  x2={doc.width}
                  y2={doc.height / 2}
                  stroke="#58EEFF"
                  strokeWidth={2 / Math.max(0.25, viewport.zoom)}
                  strokeDasharray="10 8"
                />
              )}
            </g>
          )}

          {/* Live Freehand Stroke Preview */}
          {liveFreehand && liveFreehand.length > 1 && (
            brush.tipImage ? (
              <g opacity={(brush.opacity || brushOpacity) / 100} pointerEvents="none">
                {(() => {
                  const sizePx = Math.max(8, Math.max(1.5, brush.size || strokeWidth) * 2.2);
                  const stepPx = Math.max(6, sizePx * ((brush.spacing ?? 35) / 100));
                  return samplePolyline(liveFreehand, stepPx).map((sp, i) => (
                    <image
                      key={i}
                      href={brush.tipImage}
                      x={sp.x - sizePx / 2}
                      y={sp.y - sizePx / 2}
                      width={sizePx}
                      height={sizePx}
                    />
                  ));
                })()}
              </g>
            ) : (
              <path
                d={smoothPathD(liveFreehand, false)}
                fill="none"
                stroke={primaryColor === 'none' ? strokeColor : primaryColor}
                strokeWidth={Math.max(1.5, brush.size || strokeWidth)}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={brush.dashed ? '8 8' : undefined}
                opacity={(brush.opacity || brushOpacity) / 100}
                pointerEvents="none"
              />
            )
          )}

          {/* Live Shape Preview */}
          {liveShape && liveShape.w > 2 && (
            activeTool === 'ellipse' ? (
              <ellipse
                cx={liveShape.x + liveShape.w / 2}
                cy={liveShape.y + liveShape.h / 2}
                rx={liveShape.w / 2}
                ry={liveShape.h / 2}
                fill={primaryColor}
                fillOpacity={0.35}
                stroke="#58EEFF"
                strokeWidth={3}
                strokeDasharray="8 6"
                pointerEvents="none"
              />
            ) : activeTool === 'star' ? (
              <polygon
                points={starPolygonPoints(liveShape.x, liveShape.y, liveShape.w, liveShape.h, 5, 0.44)}
                fill={primaryColor}
                fillOpacity={0.35}
                stroke="#58EEFF"
                strokeWidth={3}
                pointerEvents="none"
              />
            ) : (
              <rect
                x={liveShape.x}
                y={liveShape.y}
                width={liveShape.w}
                height={liveShape.h}
                rx={16}
                fill={primaryColor}
                fillOpacity={0.35}
                stroke="#58EEFF"
                strokeWidth={3}
                strokeDasharray="8 6"
                pointerEvents="none"
              />
            )
          )}

          {/* Active Pen Tool Points Preview */}
          {penPoints.length > 0 && (
            <g pointerEvents="none">
              <path
                d={smoothPathD(penPoints, false)}
                fill="none"
                stroke="#58EEFF"
                strokeWidth={3}
                strokeDasharray="6 6"
              />
              {penPoints.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={i === 0 ? 10 : 6} fill="#fff" stroke="#58EEFF" strokeWidth={3} />
              ))}
            </g>
          )}

          {/* Multi-Selection Outlines + Combined Bounding Box */}
          {multiBounds && activeTool === 'move' && (
            <g data-sym-overlay="true" pointerEvents="none">
              {multiSelectedLayers.map((ml) => {
                const mb = getLayerBounds(ml);
                return (
                  <rect
                    key={ml.id}
                    x={mb.x}
                    y={mb.y}
                    width={mb.width}
                    height={mb.height}
                    fill="rgba(88,238,255,0.06)"
                    stroke="#58EEFF"
                    strokeWidth={1.5 / Math.max(0.2, viewport.zoom)}
                    strokeDasharray={`${5 / Math.max(0.2, viewport.zoom)} ${4 / Math.max(0.2, viewport.zoom)}`}
                  />
                );
              })}
              <rect
                x={multiBounds.x}
                y={multiBounds.y}
                width={multiBounds.width}
                height={multiBounds.height}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={2 / Math.max(0.2, viewport.zoom)}
              />
              <text
                x={multiBounds.x}
                y={multiBounds.y - 10 / Math.max(0.25, viewport.zoom)}
                fill="#0284c7"
                fontSize={13 / Math.max(0.25, viewport.zoom)}
                fontWeight="600"
              >
                {multiSelectedLayers.length} selected
              </text>
            </g>
          )}

          {/* Rubber-Band Marquee Box Selection Preview */}
          {liveMarquee && liveMarquee.w > 2 && (
            <rect
              data-sym-overlay="true"
              x={liveMarquee.x}
              y={liveMarquee.y}
              width={liveMarquee.w}
              height={liveMarquee.h}
              fill="rgba(88, 238, 255, 0.16)"
              stroke="#58EEFF"
              strokeWidth={2 / Math.max(0.2, viewport.zoom)}
              strokeDasharray={`${6 / Math.max(0.2, viewport.zoom)} ${4 / Math.max(0.2, viewport.zoom)}`}
              pointerEvents="none"
            />
          )}

          {/* Transform Bounding Box + Handles */}
          {selectedLayer && bounds && activeTool === 'move' && (
            <g data-sym-overlay="true" transform={getLayerTransform(selectedLayer) || undefined}>
              <rect
                x={bounds.x}
                y={bounds.y}
                width={bounds.width}
                height={bounds.height}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={2 / Math.max(0.25, viewport.zoom)}
                pointerEvents="none"
              />
              {/* Rotation Stem & Handle */}
              <line
                x1={bounds.x + bounds.width / 2}
                y1={bounds.y}
                x2={bounds.x + bounds.width / 2}
                y2={bounds.y - 36 / Math.max(0.3, viewport.zoom)}
                stroke="#38bdf8"
                strokeWidth={2 / Math.max(0.25, viewport.zoom)}
              />
              <circle
                cx={bounds.x + bounds.width / 2}
                cy={bounds.y - 36 / Math.max(0.3, viewport.zoom)}
                r={8 / Math.max(0.3, viewport.zoom)}
                fill="#fff"
                stroke="#58EEFF"
                strokeWidth={2.5 / Math.max(0.3, viewport.zoom)}
                className="cursor-grab"
                onPointerDown={(e) => handleHandlePointerDown(e, 'rotate')}
              />
              {/* 8 Resize Handles */}
              {[
                { id: 'nw', x: bounds.x, y: bounds.y },
                { id: 'n', x: bounds.x + bounds.width / 2, y: bounds.y },
                { id: 'ne', x: bounds.x + bounds.width, y: bounds.y },
                { id: 'e', x: bounds.x + bounds.width, y: bounds.y + bounds.height / 2 },
                { id: 'se', x: bounds.x + bounds.width, y: bounds.y + bounds.height },
                { id: 's', x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height },
                { id: 'sw', x: bounds.x, y: bounds.y + bounds.height },
                { id: 'w', x: bounds.x, y: bounds.y + bounds.height / 2 },
              ].map((h) => {
                const s = 11 / Math.max(0.3, viewport.zoom);
                return (
                  <rect
                    key={h.id}
                    x={h.x - s / 2}
                    y={h.y - s / 2}
                    width={s}
                    height={s}
                    rx={2}
                    fill="#ffffff"
                    stroke="#38bdf8"
                    strokeWidth={2 / Math.max(0.3, viewport.zoom)}
                    className="cursor-nwse-resize"
                    onPointerDown={(e) => handleHandlePointerDown(e, h.id)}
                  />
                );
              })}
            </g>
          )}

          {/* Affinity iPad Interactive Linear Gradient Handle Line */}
          {selectedLayer && selectedLayer.fillGradient && activeTool === 'gradient' && (() => {
            const g = selectedLayer.fillGradient;
            const cx = selectedLayer.x + selectedLayer.width / 2;
            const cy = selectedLayer.y + selectedLayer.height / 2;
            const r = Math.min(selectedLayer.width, selectedLayer.height) * 0.44;
            const rad = (g.angle * Math.PI) / 180;
            const x1 = cx - Math.cos(rad) * r;
            const y1 = cy - Math.sin(rad) * r;
            const x2 = cx + Math.cos(rad) * r;
            const y2 = cy + Math.sin(rad) * r;
            const inv = 1 / Math.max(0.3, viewport.zoom);
            return (
              <g>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#ffffff"
                  strokeWidth={4 * inv}
                  strokeLinecap="round"
                  pointerEvents="none"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#1a1a1a"
                  strokeWidth={1.8 * inv}
                  strokeLinecap="round"
                  pointerEvents="none"
                />
                <circle
                  cx={x1}
                  cy={y1}
                  r={10 * inv}
                  fill={g.from}
                  stroke="#ffffff"
                  strokeWidth={2.5 * inv}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => handleGradientPointerDown(e, 'start')}
                />
                <circle
                  cx={x2}
                  cy={y2}
                  r={10 * inv}
                  fill={g.to}
                  stroke="#ffffff"
                  strokeWidth={2.5 * inv}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => handleGradientPointerDown(e, 'end')}
                />
              </g>
            );
          })()}

          {/* Node Tool Editable Anchor Points */}
          {selectedLayer && selectedLayer.type === 'path' && selectedLayer.points && activeTool === 'node' && (
            <g>
              {selectedLayer.points.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={8 / Math.max(0.3, viewport.zoom)}
                  fill="#ffffff"
                  stroke="#58EEFF"
                  strokeWidth={2.5 / Math.max(0.3, viewport.zoom)}
                  className="cursor-move"
                  onPointerDown={(e) => handleNodePointerDown(e, idx)}
                />
              ))}
            </g>
          )}

          {/* Figma & Affinity Studio Smart Ruler Alignment Guides + Between-Shape Gap Badges */}
          {smartGuides && (() => {
            const inv = 1 / Math.max(0.25, viewport.zoom);
            const sw = 1.5 * inv;
            const tick = 5 * inv;
            const fs = 11 * inv;
            return (
              <g pointerEvents="none">
                {smartGuides.vLines.map((l, idx) => (
                  <line key={`vg_${idx}`} x1={l.x} y1={l.y1} x2={l.x} y2={l.y2} stroke="#FF3B6B" strokeWidth={sw} strokeDasharray={`${5 * inv} ${3 * inv}`} />
                ))}
                {smartGuides.hLines.map((l, idx) => (
                  <line key={`hg_${idx}`} x1={l.x1} y1={l.y} x2={l.x2} y2={l.y} stroke="#FF3B6B" strokeWidth={sw} strokeDasharray={`${5 * inv} ${3 * inv}`} />
                ))}
                {smartGuides.gaps.map((g, idx) => {
                  const mx = (g.x1 + g.x2) / 2;
                  const my = (g.y1 + g.y2) / 2;
                  const isHoriz = Math.abs(g.y2 - g.y1) < 1;
                  const pw = (g.label.length * 6.5 + 12) * inv;
                  const ph = 18 * inv;
                  return (
                    <g key={`gap_${idx}`}>
                      <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} stroke="#FF3B6B" strokeWidth={sw} />
                      {isHoriz ? (
                        <>
                          <line x1={g.x1} y1={g.y1 - tick} x2={g.x1} y2={g.y1 + tick} stroke="#FF3B6B" strokeWidth={sw} />
                          <line x1={g.x2} y1={g.y2 - tick} x2={g.x2} y2={g.y2 + tick} stroke="#FF3B6B" strokeWidth={sw} />
                        </>
                      ) : (
                        <>
                          <line x1={g.x1 - tick} y1={g.y1} x2={g.x1 + tick} y2={g.y1} stroke="#FF3B6B" strokeWidth={sw} />
                          <line x1={g.x2 - tick} y1={g.y2} x2={g.x2 + tick} y2={g.y2} stroke="#FF3B6B" strokeWidth={sw} />
                        </>
                      )}
                      <rect x={mx - pw / 2} y={my - ph / 2} width={pw} height={ph} rx={ph / 2} fill="#FF3B6B" />
                      <text x={mx} y={my + 3.8 * inv} textAnchor="middle" fill="#ffffff" fontSize={fs} fontWeight="700">
                        {g.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })()}

          {/* Measure / Ruler Tool Live Distance Line */}
          {measurePts && (
            <g pointerEvents="none">
              <circle cx={measurePts.a.x} cy={measurePts.a.y} r={7 / Math.max(0.3, viewport.zoom)} fill="#58EEFF" />
              {measurePts.b && (
                <>
                  <line
                    x1={measurePts.a.x}
                    y1={measurePts.a.y}
                    x2={measurePts.b.x}
                    y2={measurePts.b.y}
                    stroke="#58EEFF"
                    strokeWidth={2.5 / Math.max(0.3, viewport.zoom)}
                    strokeDasharray="6 4"
                  />
                  <circle cx={measurePts.b.x} cy={measurePts.b.y} r={7 / Math.max(0.3, viewport.zoom)} fill="#58EEFF" />
                  <text
                    x={(measurePts.a.x + measurePts.b.x) / 2}
                    y={(measurePts.a.y + measurePts.b.y) / 2 - 12 / Math.max(0.3, viewport.zoom)}
                    textAnchor="middle"
                    fill="#58EEFF"
                    fontSize={16 / Math.max(0.3, viewport.zoom)}
                    fontWeight="600"
                  >
                    {Math.round(Math.hypot(measurePts.b.x - measurePts.a.x, measurePts.b.y - measurePts.a.y))} px
                  </text>
                </>
              )}
            </g>
          )}
                  </svg>
                </motion.div>
              ) : (
                /* Inactive Artboard Live Preview — tap anywhere to activate it! */
                <div
                  onPointerDown={(e) => {
                    if (spaceDown || activeTool === 'hand') return;
                    e.stopPropagation();
                    switchArtboardPage(board.id);
                  }}
                  className="cursor-pointer rounded-[2px] border border-black/15 hover:border-[#58EEFF]/80 transition"
                >
                  <svg
                    width={board.width}
                    height={board.height}
                    viewBox={`0 0 ${board.width} ${board.height}`}
                    className={`block rounded-[1px] ${board.background === 'transparent' ? 'sym-checker' : ''}`}
                    style={{
                      backgroundColor: board.background === 'transparent' ? 'transparent' : board.background,
                      filter: board.colorSpace === 'CMYK' ? 'saturate(0.88) contrast(0.98)' : undefined,
                    }}
                  >
                    {board.layers.map((n) => renderSvgNode(n, true, prefix))}
                  </svg>
                </div>
              )}

              {/* Floating Mint + Button BELOW Each Artboard (adds new Artboard directly BELOW!) */}
              {!hasBottomNeighbor && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    addArtboardPage({
                      width: board.width,
                      height: board.height,
                      background: board.background,
                      colorSpace: board.colorSpace,
                      placement: 'bottom',
                      anchorId: board.id,
                    });
                  }}
                  title="Add new Artboard below this page"
                  className="absolute left-1/2 w-12 h-12 rounded-full bg-[#58EEFF] text-[#06141a] flex items-center justify-center text-[26px] font-medium leading-none shadow-[0_6px_18px_var(--sym-primary-glow)] hover:scale-110 active:scale-95 transition"
                  style={{
                    top: board.height + plusOffset,
                    transform: `translate(-50%, -50%) scale(${plusBtnScale})`,
                  }}
                >
                  +
                </button>
              )}

              {/* Floating Mint + Button on RIGHT Edge (adds new Artboard directly to the RIGHT!) */}
              {!hasRightNeighbor && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    addArtboardPage({
                      width: board.width,
                      height: board.height,
                      background: board.background,
                      colorSpace: board.colorSpace,
                      placement: 'right',
                      anchorId: board.id,
                    });
                  }}
                  title="Add new Artboard to the right"
                  className="absolute top-1/2 w-12 h-12 rounded-full bg-[#58EEFF] text-[#06141a] flex items-center justify-center text-[26px] font-medium leading-none shadow-[0_6px_18px_var(--sym-primary-glow)] hover:scale-110 active:scale-95 transition"
                  style={{
                    left: board.width + plusOffset,
                    transform: `translate(-50%, -50%) scale(${plusBtnScale})`,
                  }}
                >
                  +
                </button>
              )}
            </div>
          );
        })}

        {/* Live Custom Artboard Drag-to-Create Preview */}
        {liveArtboardDrag && liveArtboardDrag.w > 6 && (
          <div
            className="absolute pointer-events-none border-2 border-dashed border-[#58EEFF] bg-[#58EEFF]/15 rounded-[2px] flex items-center justify-center z-40"
            style={{
              left: liveArtboardDrag.x,
              top: liveArtboardDrag.y,
              width: liveArtboardDrag.w,
              height: liveArtboardDrag.h,
            }}
          >
            <span
              className="px-2.5 py-1 rounded-full bg-[#06141a]/85 text-[#94FF9B] font-mono text-[13px] whitespace-nowrap"
              style={{ transform: `scale(${Math.min(2.2, Math.max(0.6, 0.9 / Math.max(0.15, viewport.zoom)))})` }}
            >
              Artboard · {Math.round(liveArtboardDrag.w)} × {Math.round(liveArtboardDrag.h)}
            </span>
          </div>
        )}
      </div>

      {/* Pen Tool Completion Floating Pill */}
      {penPoints.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 sym-dock h-10 px-2 rounded-full flex items-center gap-1.5 animate-sym-pop">
          <span className="text-[11px] text-[#9aa5b5] px-2">{penPoints.length} pts</span>
          <button
            onClick={(e) => { e.stopPropagation(); finishPenPath(false); }}
            className="h-7 px-3 rounded-full bg-white/10 hover:bg-white/20 text-[11px] text-white"
          >
            Finish Open
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); finishPenPath(true); }}
            className="h-7 px-3 rounded-full bg-[#58EEFF] text-[11px] text-white"
          >
            Close Path
          </button>
        </div>
      )}

      {/* Live Liquid Glass Hollow Eyedropper Ring (transparent glass center shows live BG pixels!) */}
      {activeTool === 'eyedropper' && dropperLoupe && (
        <div
          className="fixed top-0 left-0 z-50 pointer-events-none will-change-transform"
          style={{
            transform: `translate3d(${Math.round(dropperLoupe.x)}px, ${Math.round(dropperLoupe.y)}px, 0) translate(-50%, -50%)`,
          }}
        >
          {/* Floating Glass HEX Pill above ring */}
          <div className="absolute -top-9 left-1/2 -translate-x-1/2 sym-dock px-2.5 h-6 rounded-full flex items-center gap-1.5 text-[10px] font-mono font-medium whitespace-nowrap">
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/80 shrink-0"
              style={{ backgroundColor: dropperLoupe.color }}
            />
            <span>{dropperLoupe.color}</span>
          </div>

          {/* Pure Hollow Optical Glass Ring colored live by detected pixel */}
          <div
            className="w-[72px] h-[72px] rounded-full relative flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.03) 56%, rgba(0,0,0,0.08) 100%)',
              backdropFilter: 'saturate(135%) brightness(1.06)',
              WebkitBackdropFilter: 'saturate(135%) brightness(1.06)',
              boxShadow: [
                `0 0 0 7px ${dropperLoupe.color}`,
                '0 0 0 8.5px rgba(255,255,255,0.88)',
                '0 14px 36px rgba(0,0,0,0.34)',
                'inset 0 0 0 1.5px rgba(255,255,255,0.85)',
                'inset 2px 4px 10px rgba(255,255,255,0.35)',
                'inset -2px -4px 10px rgba(0,0,0,0.18)',
              ].join(', '),
            }}
          >
            {/* Delicate glass crosshair pinpointing exact sampled pixel */}
            <span className="w-1.5 h-1.5 rounded-full bg-white/90 border border-black/50 shadow-sm" />
          </div>
        </div>
      )}

      {/* Long-press-to-select Ripple Ring */}
      {pressRing && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
          style={{ left: pressRing.x, top: pressRing.y }}
        >
          <span className="w-12 h-12 rounded-full border-2 border-[#58EEFF] bg-[#58EEFF]/15 animate-ping" />
          <span className="sym-dock px-2.5 py-0.5 rounded-full text-[10px] font-medium text-[#58EEFF] -mt-2">
            {pressRing.label}
          </span>
        </div>
      )}

      {/* Zoom Readout Badge (2% to 10,000%, hidden in Full Screen Zen mode) */}
      {!fullscreenUi && (
        <div className="fixed bottom-4 right-[74px] z-20 sym-dock h-7 px-1.5 rounded-full flex items-center gap-1 text-[10.5px] font-mono text-[#9aa5b5]">
          <button
            onClick={(e) => { e.stopPropagation(); setViewport({ zoom: Math.max(0.02, viewport.zoom / 1.5) }); }}
            title="Zoom Out (down to 2%)"
            className="w-5 h-5 rounded-full hover:bg-black/15 flex items-center justify-center transition"
          >
            −
          </button>
          <span className="min-w-[44px] text-center">{Math.round(viewport.zoom * 100).toLocaleString()}%</span>
          <button
            onClick={(e) => { e.stopPropagation(); setViewport({ zoom: Math.min(100, viewport.zoom * 1.5) }); }}
            title="Zoom In (up to 10,000%)"
            className="w-5 h-5 rounded-full hover:bg-black/15 flex items-center justify-center transition"
          >
            +
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); fitAllBoards(); }}
            className="text-[#58EEFF] hover:opacity-80 px-1 transition"
          >
            Fit
          </button>
        </div>
      )}
    </div>
  );
};
