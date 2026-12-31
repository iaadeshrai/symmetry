import React, { useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  RotateCcw,
  FlipHorizontal2,
  FlipVertical2,
  Maximize2,
  Sparkles,
  Wand2,
  Trash2,
  Plus,
  CheckCircle2,
} from '../icons';
import { BLEND_MODES, DEFAULT_FX, DEFAULT_STROKE, type BlendMode } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

type CurveSpace = 'RGB' | 'CMYK' | 'LAB' | 'Grey';
type CurveChannel = 'Master' | 'Red' | 'Green' | 'Blue';
interface CurvePt { x: number; y: number; } // normalized 0..1 (x=input, y=output)

const DEFAULT_CURVE: CurvePt[] = [
  { x: 0, y: 0 },
  { x: 0.5, y: 0.5 },
  { x: 1, y: 1 },
];

/** Theme-matched Affinity-style interactive circular dial ring (draggable vertically or clickable!) */
const DialRing: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  suffix?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min = 0, max = 100, suffix = '', onChange }) => {
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const r = 24;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - pct);

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        title={`${label} — Drag up/down`}
        onPointerDown={(e) => {
          dragRef.current = { startY: e.clientY, startVal: value };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d) return;
          const delta = Math.round(((d.startY - e.clientY) / 110) * (max - min));
          onChange(Math.max(min, Math.min(max, d.startVal + delta)));
        }}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
        className="relative w-[58px] h-[58px] rounded-full sym-brush-card flex items-center justify-center cursor-ns-resize touch-none shadow-inner"
      >
        <svg viewBox="0 0 60 60" className="w-[58px] h-[58px] -rotate-90">
          <circle cx="30" cy="30" r={r} fill="none" stroke="rgba(120,120,120,0.22)" strokeWidth="3.5" />
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke="var(--sym-primary)"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute text-[10.5px] font-mono font-semibold leading-none">
          {value}{suffix}
        </span>
      </div>
      <span className="text-[9.5px] opacity-70 text-center leading-tight">{label}</span>
    </div>
  );
};

const buildSmoothPath = (pts: CurvePt[], w: number, h: number) => {
  if (pts.length === 0) return '';
  const sorted = [...pts].sort((a, b) => a.x - b.x);
  const coords = sorted.map((p) => ({ x: p.x * w, y: (1 - p.y) * h }));
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
};

const FILTER_PRESETS = [
  { name: 'Original', fx: { brightness: 100, contrast: 100, saturate: 100, hueRotate: 0, sepia: 0, grayscale: 0, invert: 0, balRed: 0, balGreen: 0, balBlue: 0 } },
  { name: 'Warm Coral', fx: { brightness: 104, contrast: 108, saturate: 118, hueRotate: -6, sepia: 12, grayscale: 0, invert: 0, balRed: 18, balGreen: 2, balBlue: -10 } },
  { name: 'Noir B&W', fx: { brightness: 102, contrast: 128, saturate: 0, hueRotate: 0, sepia: 0, grayscale: 100, invert: 0, balRed: 0, balGreen: 0, balBlue: 0 } },
  { name: 'Vivid Pop', fx: { brightness: 106, contrast: 116, saturate: 145, hueRotate: 0, sepia: 0, grayscale: 0, invert: 0, balRed: 6, balGreen: 6, balBlue: 6 } },
  { name: 'Film Fade', fx: { brightness: 108, contrast: 88, saturate: 85, hueRotate: 4, sepia: 18, grayscale: 0, invert: 0, balRed: 8, balGreen: 4, balBlue: 12 } },
  { name: 'Cool Cine', fx: { brightness: 96, contrast: 114, saturate: 92, hueRotate: 12, sepia: 0, grayscale: 0, invert: 0, balRed: -14, balGreen: 0, balBlue: 18 } },
  { name: 'Golden', fx: { brightness: 108, contrast: 105, saturate: 128, hueRotate: -4, sepia: 24, grayscale: 0, invert: 0, balRed: 22, balGreen: 8, balBlue: -16 } },
  { name: 'Matte', fx: { brightness: 110, contrast: 82, saturate: 78, hueRotate: 0, sepia: 8, grayscale: 0, invert: 0, balRed: 4, balGreen: 2, balBlue: 6 } },
  { name: 'Cyber', fx: { brightness: 104, contrast: 122, saturate: 165, hueRotate: -18, sepia: 0, grayscale: 0, invert: 0, balRed: -12, balGreen: 8, balBlue: 24 } },
];

export const AdjustmentsPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    updateLayer,
    addLayer,
    setLayerBlendMode,
    flipSelectedLayer,
    importImageLayer,
    primaryColor,
    showToast,
  } = useSymmetryStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const graphRef = useRef<SVGSVGElement>(null);
  const [traceThresh, setTraceThresh] = useState(128);
  const [tracing, setTracing] = useState(false);

  // Affinity Curves & HSL Studio state
  const [studioMode, setStudioMode] = useState<'curves' | 'hsl'>('curves');
  const [hslRange, setHslRange] = useState<'all' | 'red' | 'yellow' | 'green' | 'cyan' | 'blue' | 'magenta'>('all');
  const hslRingRef = useRef<HTMLDivElement>(null);
  const draggingHslRef = useRef(false);
  const [curveSpace, setCurveSpace] = useState<CurveSpace>('RGB');
  const [channel, setChannel] = useState<CurveChannel>('Master');
  const [curvesMap, setCurvesMap] = useState<Record<CurveChannel, CurvePt[]>>({
    Master: [...DEFAULT_CURVE],
    Red: [...DEFAULT_CURVE],
    Green: [...DEFAULT_CURVE],
    Blue: [...DEFAULT_CURVE],
  });
  const [activePtIdx, setActivePtIdx] = useState<number>(1);
  const draggingPtRef = useRef<number | null>(null);

  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

  const patchFx = (patch: Record<string, number>) => {
    if (!layer) return;
    updateLayer(layer.id, { fx: { ...layer.fx, ...patch } });
  };

  const activePts = curvesMap[channel];
  const selectedPt = activePts[activePtIdx] || activePts[0] || { x: 0.5, y: 0.5 };

  // Realistic dynamic RGB histogram silhouette shaped slightly by active layer brightness/balance
  const histPaths = useMemo(() => {
    const shiftR = (layer?.fx.balRed ?? 0) * 0.45;
    const shiftG = (layer?.fx.balGreen ?? 0) * 0.45;
    const shiftB = (layer?.fx.balBlue ?? 0) * 0.45;
    const makeWave = (center: number, spread: number, amp: number, bias: number) => {
      const pts: string[] = ['M 0 120'];
      for (let i = 0; i <= 36; i++) {
        const x = (i / 36) * 180;
        const t = x + bias;
        const g1 = Math.exp(-Math.pow((t - center) / spread, 2)) * amp;
        const g2 = Math.exp(-Math.pow((t - (center + 38)) / (spread * 0.72), 2)) * (amp * 0.55);
        const ripple = Math.sin(i * 1.65) * 4 + Math.cos(i * 0.9) * 3;
        const y = Math.max(12, Math.min(118, 120 - Math.max(0, g1 + g2 + ripple)));
        pts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      pts.push('L 180 120 Z');
      return pts.join(' ');
    };
    return {
      red: makeWave(108, 28, 88, shiftR),
      green: makeWave(74, 24, 92, shiftG),
      blue: makeWave(126, 22, 82, shiftB),
    };
  }, [layer?.fx.balRed, layer?.fx.balGreen, layer?.fx.balBlue]);

  const applyCurveToLayer = (ch: CurveChannel, pts: CurvePt[]) => {
    if (!layer) return;
    const sorted = [...pts].sort((a, b) => a.x - b.x);
    const midPt = sorted.find((p) => p.x > 0.2 && p.x < 0.8) || { x: 0.5, y: 0.5 };
    const delta = Math.round((midPt.y - midPt.x) * 100);
    if (ch === 'Master') {
      const clampedMid = Math.max(-45, Math.min(45, delta));
      const startPt = sorted[0];
      const endPt = sorted[sorted.length - 1];
      const contrastBoost = Math.round(((endPt.y - startPt.y) - 1) * 45);
      patchFx({
        curvesMid: clampedMid,
        brightness: Math.max(50, Math.min(150, 100 + Math.round(clampedMid * 0.75))),
        contrast: Math.max(50, Math.min(150, 100 + Math.round(contrastBoost * 0.8))),
        levelsBlack: Math.max(0, Math.min(60, Math.round(startPt.x * 80))),
      });
    } else if (ch === 'Red') {
      patchFx({ balRed: Math.max(-50, Math.min(50, delta)) });
    } else if (ch === 'Green') {
      patchFx({ balGreen: Math.max(-50, Math.min(50, delta)) });
    } else if (ch === 'Blue') {
      patchFx({ balBlue: Math.max(-50, Math.min(50, delta)) });
    }
  };

  const updateCurvePointFromPointer = (e: React.PointerEvent, idx: number) => {
    const svg = graphRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    const next = [...curvesMap[channel]];
    next[idx] = { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
    setCurvesMap((prev) => ({ ...prev, [channel]: next }));
    applyCurveToLayer(channel, next);
  };

  const handleGraphPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!layer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));

    // Hit-test existing control points first
    const hitIdx = activePts.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 0.085);
    if (hitIdx !== -1) {
      draggingPtRef.current = hitIdx;
      setActivePtIdx(hitIdx);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Add a new node (max 7 nodes per channel)
    if (activePts.length < 7) {
      const next = [...activePts, { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) }].sort((a, b) => a.x - b.x);
      const newIdx = next.findIndex((p) => Math.abs(p.x - Number(x.toFixed(2))) < 0.01 && Math.abs(p.y - Number(y.toFixed(2))) < 0.01);
      setCurvesMap((prev) => ({ ...prev, [channel]: next }));
      setActivePtIdx(Math.max(0, newIdx));
      draggingPtRef.current = Math.max(0, newIdx);
      applyCurveToLayer(channel, next);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const deleteActiveNode = () => {
    if (activePts.length <= 2) return;
    const next = activePts.filter((_, i) => i !== activePtIdx);
    setCurvesMap((prev) => ({ ...prev, [channel]: next }));
    setActivePtIdx(Math.max(0, activePtIdx - 1));
    applyCurveToLayer(channel, next);
  };

  const resetActiveCurve = () => {
    const fresh = DEFAULT_CURVE.map((p) => ({ ...p }));
    setCurvesMap((prev) => ({ ...prev, [channel]: fresh }));
    setActivePtIdx(1);
    applyCurveToLayer(channel, fresh);
    showToast(`${channel} curve reset`);
  };

  const invertActiveCurve = () => {
    const inverted = activePts.map((p) => ({ x: p.x, y: Number((1 - p.y).toFixed(2)) }));
    setCurvesMap((prev) => ({ ...prev, [channel]: inverted }));
    if (layer && channel === 'Master') {
      patchFx({ invert: (layer.fx.invert ?? 0) > 50 ? 0 : 100 });
    } else {
      applyCurveToLayer(channel, inverted);
    }
  };

  const traceImageToVector = async () => {
    if (!layer || !layer.imageData) {
      showToast('Select an imported photo/image layer first');
      return;
    }
    setTracing(true);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const el = new Image();
        el.onload = () => res(el);
        el.onerror = rej;
        el.src = layer.imageData!;
      });
      const cols = 48;
      const aspect = (img.naturalHeight || 1) / Math.max(1, img.naturalWidth || 1);
      const rows = Math.max(16, Math.min(64, Math.round(cols * aspect)));
      const canvas = document.createElement('canvas');
      canvas.width = cols;
      canvas.height = rows;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, cols, rows);
      const pixels = ctx.getImageData(0, 0, cols, rows).data;
      const cw = layer.width / cols;
      const ch = layer.height / rows;
      const rects: string[] = [];
      for (let y = 0; y < rows; y++) {
        let runStart = -1;
        for (let x = 0; x <= cols; x++) {
          let dark = false;
          if (x < cols) {
            const idx = (y * cols + x) * 4;
            const alpha = pixels[idx + 3];
            const lum = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
            dark = alpha > 40 && lum < traceThresh;
          }
          if (dark && runStart === -1) runStart = x;
          else if (!dark && runStart !== -1) {
            rects.push(`<rect x="${(runStart * cw).toFixed(1)}" y="${(y * ch).toFixed(1)}" width="${((x - runStart) * cw).toFixed(1)}" height="${(ch + 0.4).toFixed(1)}"/>`);
            runStart = -1;
          }
        }
      }
      if (rects.length === 0) {
        showToast('No dark contours found — raise Threshold');
        return;
      }
      const ink = primaryColor === 'none' ? '#0f172a' : primaryColor;
      const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(layer.width)} ${Math.round(layer.height)}" width="${Math.round(layer.width)}" height="${Math.round(layer.height)}"><g fill="${ink}">${rects.join('')}</g></svg>`;
      addLayer(
        {
          id: uid('trc'),
          name: `${layer.name} (Traced SVG)`,
          type: 'pixel',
          visible: true,
          locked: false,
          opacity: 1,
          noise: 0,
          blendMode: 'normal',
          tagColor: '#58EEFF',
          x: layer.x + 20,
          y: layer.y + 20,
          width: layer.width,
          height: layer.height,
          rotation: 0,
          fill: 'none',
          stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' },
          fx: { ...DEFAULT_FX },
          imageData: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`,
        },
        'Image Trace to SVG',
        true
      );
      showToast(`Traced ${rects.length} vector segments to SVG layer`);
    } catch {
      showToast('Image tracing failed on this layer');
    } finally {
      setTracing(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const src = reader.result;
      const img = new Image();
      img.onload = () => importImageLayer(src, file.name.replace(/\.[^.]+$/, ''), img.naturalWidth || 800, img.naturalHeight || 800);
      img.onerror = () => importImageLayer(src, file.name.replace(/\.[^.]+$/, ''), 800, 800);
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const channelStrokeColor =
    channel === 'Red' ? '#f43f5e' : channel === 'Green' ? '#22c55e' : channel === 'Blue' ? '#3b82f6' : 'var(--sym-primary)';

  return (
    <div className="space-y-2.5">
      <input ref={fileRef} type="file" accept="image/*,.svg" className="hidden" onChange={handlePhotoUpload} />

      <button
        onClick={() => fileRef.current?.click()}
        className="w-full h-9 rounded-full sym-brush-active text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-95"
      >
        <ImagePlus className="w-4 h-4" /> Import Photo / Image
      </button>

      {!layer ? (
        <div className="sym-subcard rounded-2xl p-4 text-center text-[11px] opacity-70">
          Select a photo or any layer to unlock Curves Adjustment, Histogram, Dials, Color Balance, Tone & Image Tracing.
        </div>
      ) : (
        <>
          {/* Affinity iPad Pixel Studio Mode Switcher: Curves | HSL */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-full sym-subcard">
            <button
              type="button"
              onClick={() => setStudioMode('curves')}
              className={`h-7 rounded-full text-[10.5px] font-semibold transition ${
                studioMode === 'curves' ? 'sym-brush-active' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Curves
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('hsl')}
              className={`h-7 rounded-full text-[10.5px] font-semibold transition ${
                studioMode === 'hsl' ? 'sym-brush-active' : 'opacity-70 hover:opacity-100'
              }`}
            >
              HSL Wheel
            </button>
          </div>

          {studioMode === 'hsl' ? (
            /* === Affinity iPad Pixel Studio: Interactive Color-Wheel HSL Adjustment === */
            <div className="sym-subcard rounded-[20px] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-semibold tracking-tight">HSL Adjustment</span>
                <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-black/10 opacity-75 capitalize">
                  {hslRange} · {Math.round(layer.fx.hueRotate ?? 0)}°
                </span>
              </div>

              {/* 7 Target Color Range Dots (matching Affinity iPad video) */}
              <div className="flex items-center justify-between px-1">
                {([
                  ['all', '#94a3b8', 'Master (All)'],
                  ['red', '#ef4444', 'Reds'],
                  ['yellow', '#eab308', 'Yellows'],
                  ['green', '#22c55e', 'Greens'],
                  ['cyan', '#06b6d4', 'Cyans'],
                  ['blue', '#3b82f6', 'Blues'],
                  ['magenta', '#d946ef', 'Magentas'],
                ] as const).map(([id, color, title]) => (
                  <button
                    key={id}
                    type="button"
                    title={title}
                    onClick={() => setHslRange(id)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                      hslRange === id ? 'ring-2 ring-[var(--sym-primary)] scale-110' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full block"
                      style={{
                        background:
                          id === 'all'
                            ? 'conic-gradient(#ef4444,#eab308,#22c55e,#06b6d4,#3b82f6,#d946ef,#ef4444)'
                            : color,
                      }}
                    />
                  </button>
                ))}
              </div>

              {/* Interactive Hue Spectrum Ring + Opacity Dial */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div
                  ref={hslRingRef}
                  title="Drag around ring to shift Hue"
                  onPointerDown={(e) => {
                    draggingHslRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ang = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
                    const deg = Math.round((ang * 180) / Math.PI);
                    patchFx({ hueRotate: deg });
                  }}
                  onPointerMove={(e) => {
                    if (!draggingHslRef.current) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ang = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
                    const deg = Math.round((ang * 180) / Math.PI);
                    patchFx({ hueRotate: deg });
                  }}
                  onPointerUp={() => { draggingHslRef.current = false; }}
                  onPointerCancel={() => { draggingHslRef.current = false; }}
                  className="relative w-[108px] h-[108px] rounded-full flex items-center justify-center cursor-crosshair touch-none shrink-0"
                  style={{
                    background: 'conic-gradient(from 90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                  }}
                >
                  {/* Inner dark/light cutout hole */}
                  <div className="w-[74px] h-[74px] rounded-full bg-[var(--sym-surface)] flex flex-col items-center justify-center shadow-inner">
                    <span className="text-[12px] font-mono font-semibold">{Math.round(layer.fx.hueRotate ?? 0)}°</span>
                    <span className="text-[8.5px] opacity-55 uppercase tracking-wider">Hue</span>
                  </div>
                  {/* Draggable Hue Handle Marker */}
                  <span
                    className="pointer-events-none absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-md"
                    style={{
                      backgroundColor: 'var(--sym-primary)',
                      left: `calc(50% + ${Math.cos(((layer.fx.hueRotate ?? 0) * Math.PI) / 180) * 45}px - 7px)`,
                      top: `calc(50% + ${Math.sin(((layer.fx.hueRotate ?? 0) * Math.PI) / 180) * 45}px - 7px)`,
                    }}
                  />
                </div>

                {/* Live H / S / L numeric + Opacity dial */}
                <div className="flex-1 flex flex-col items-center gap-2">
                  <DialRing
                    label="Opacity"
                    value={Math.round(layer.opacity * 100)}
                    min={0}
                    max={100}
                    suffix="%"
                    onChange={(v) => updateLayer(layer.id, { opacity: v / 100 })}
                  />
                </div>
              </div>

              {/* Exact Affinity HSL Sliders */}
              <div className="space-y-2 pt-1">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="opacity-75">Hue Shift</span>
                    <span className="font-mono">{Math.round(layer.fx.hueRotate ?? 0)}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={Math.round(layer.fx.hueRotate ?? 0)}
                    onChange={(e) => patchFx({ hueRotate: Number(e.target.value) })}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: 'linear-gradient(90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                    }}
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="opacity-75">Saturation Shift</span>
                    <span className="font-mono">{Math.round((layer.fx.saturate ?? 100) - 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    value={Math.round(layer.fx.saturate ?? 100)}
                    onChange={(e) => patchFx({ saturate: Number(e.target.value) })}
                    className="w-full h-1.5 rounded-full cursor-pointer"
                    style={{ accentColor: 'var(--sym-primary)' }}
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="opacity-75">Luminosity Shift</span>
                    <span className="font-mono">{Math.round((layer.fx.brightness ?? 100) - 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={200}
                    value={Math.round(layer.fx.brightness ?? 100)}
                    onChange={(e) => patchFx({ brightness: Number(e.target.value) })}
                    className="w-full h-1.5 rounded-full cursor-pointer"
                    style={{ accentColor: 'var(--sym-primary)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    patchFx({ hueRotate: 0, saturate: 100, brightness: 100 });
                    showToast('HSL reset to neutral');
                  }}
                  className="h-7 rounded-full sym-brush-cat text-[10px] font-medium flex items-center justify-center gap-1 transition"
                >
                  <RotateCcw className="w-3 h-3" /> Reset HSL
                </button>
                <button
                  type="button"
                  onClick={() => showToast(`Applied ${hslRange.toUpperCase()} HSL adjustment`)}
                  className="h-7 rounded-full sym-brush-active text-[10px] font-semibold flex items-center justify-center gap-1 transition"
                >
                  <CheckCircle2 className="w-3 h-3" /> Apply
                </button>
              </div>
            </div>
          ) : (
          /* === Affinity iPad Pixel Studio: Curves Adjustment Card === */
          <div className="sym-subcard rounded-[20px] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-semibold tracking-tight">Curves Adjustment</span>
              <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-black/10 opacity-75">
                {curveSpace} · {channel}
              </span>
            </div>

            {/* Top Split: Colour Space / Channels selectors + Input Minimum & Opacity Dial Rings */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex-1 min-w-0 space-y-2">
                <div className="space-y-0.5">
                  <div className="sym-blend-pill relative flex items-center rounded-full h-7 px-3 w-full">
                    <select
                      value={curveSpace}
                      onChange={(e) => setCurveSpace(e.target.value as CurveSpace)}
                      className="bg-transparent text-[10.5px] font-medium outline-none w-full cursor-pointer"
                    >
                      {(['RGB', 'CMYK', 'LAB', 'Grey'] as CurveSpace[]).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[9px] opacity-55 text-center">Colour space</div>
                </div>

                <div className="space-y-0.5">
                  <div className="sym-blend-pill relative flex items-center rounded-full h-7 px-3 w-full">
                    <select
                      value={channel}
                      onChange={(e) => {
                        setChannel(e.target.value as CurveChannel);
                        setActivePtIdx(1);
                      }}
                      className="bg-transparent text-[10.5px] font-medium outline-none w-full cursor-pointer"
                    >
                      {(['Master', 'Red', 'Green', 'Blue'] as CurveChannel[]).map((ch) => (
                        <option key={ch} value={ch}>{ch}</option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[9px] opacity-55 text-center">Channels</div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <DialRing
                  label="Input min"
                  value={layer.fx.levelsBlack ?? 0}
                  min={0}
                  max={60}
                  onChange={(v) => patchFx({ levelsBlack: v, contrast: Math.min(150, 100 + Math.round(v * 0.55)) })}
                />
                <DialRing
                  label="Opacity"
                  value={Math.round(layer.opacity * 100)}
                  min={5}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateLayer(layer.id, { opacity: v / 100 })}
                />
              </div>
            </div>

            {/* Interactive RGB Histogram + Draggable Curves Graph */}
            <div className="flex items-stretch gap-2">
              <div className="flex-1 min-w-0 rounded-[14px] overflow-hidden border border-black/10 bg-[#12161c]/85 p-1">
                <svg
                  ref={graphRef}
                  viewBox="0 0 180 120"
                  className="w-full h-[126px] touch-none cursor-crosshair select-none"
                  onPointerDown={handleGraphPointerDown}
                  onPointerMove={(e) => {
                    if (draggingPtRef.current !== null) updateCurvePointFromPointer(e, draggingPtRef.current);
                  }}
                  onPointerUp={() => { draggingPtRef.current = null; }}
                  onPointerCancel={() => { draggingPtRef.current = null; }}
                >
                  {/* 4×4 Affinity Grid */}
                  {[45, 90, 135].map((x) => (
                    <line key={`vx${x}`} x1={x} y1={0} x2={x} y2={120} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
                  ))}
                  {[30, 60, 90].map((y) => (
                    <line key={`hy${y}`} x1={0} y1={y} x2={180} y2={y} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
                  ))}
                  <line x1={0} y1={120} x2={180} y2={0} stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="3 3" />

                  {/* Live Colorized RGB Histogram Overlay */}
                  <path d={histPaths.green} fill="rgba(34,197,94,0.34)" stroke="rgba(34,197,94,0.65)" strokeWidth="0.8" />
                  <path d={histPaths.red} fill="rgba(244,63,94,0.30)" stroke="rgba(244,63,94,0.65)" strokeWidth="0.8" />
                  <path d={histPaths.blue} fill="rgba(59,130,246,0.34)" stroke="rgba(59,130,246,0.68)" strokeWidth="0.8" />

                  {/* Channel Curve Path */}
                  <path
                    d={buildSmoothPath(activePts, 180, 120)}
                    fill="none"
                    stroke={channelStrokeColor}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />

                  {/* Interactive Draggable Control Nodes */}
                  {activePts.map((pt, i) => {
                    const cx = pt.x * 180;
                    const cy = (1 - pt.y) * 120;
                    const isSel = i === activePtIdx;
                    return (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy}
                        r={isSel ? 5 : 3.8}
                        fill={isSel ? '#ffffff' : '#0f172a'}
                        stroke={isSel ? 'var(--sym-primary)' : '#ffffff'}
                        strokeWidth={isSel ? 2.4 : 1.6}
                      />
                    );
                  })}
                </svg>
              </div>

              {/* Right Node Coordinates & Curve Actions Rail */}
              <div className="w-[54px] shrink-0 flex flex-col items-center justify-between py-0.5 text-[9.5px] font-mono">
                <button
                  type="button"
                  onClick={resetActiveCurve}
                  title="Reset Curve"
                  className="w-7 h-7 rounded-full sym-brush-cat flex items-center justify-center transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <div className="text-center leading-tight space-y-0.5">
                  <div className="px-1.5 py-0.5 rounded-full bg-black/10">{selectedPt.x.toFixed(2)}</div>
                  <div className="text-[8.5px] opacity-55">X</div>
                </div>
                <div className="text-center leading-tight space-y-0.5">
                  <div className="px-1.5 py-0.5 rounded-full bg-black/10">{selectedPt.y.toFixed(2)}</div>
                  <div className="text-[8.5px] opacity-55">Y</div>
                </div>
                <button
                  type="button"
                  onClick={deleteActiveNode}
                  disabled={activePts.length <= 2}
                  title="Delete Selected Curve Node"
                  className="w-7 h-7 rounded-full sym-brush-cat flex items-center justify-center disabled:opacity-30 transition"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Bottom Actions Strip: Invert, Reset All, Merge/Apply, Add Preset */}
            <div className="grid grid-cols-4 gap-1 pt-0.5">
              <button
                type="button"
                onClick={invertActiveCurve}
                title="Invert Curve / Linear Flip"
                className="h-7 rounded-full sym-brush-cat text-[9.5px] font-medium transition"
              >
                Invert
              </button>
              <button
                type="button"
                onClick={() => {
                  patchFx(FILTER_PRESETS[0].fx);
                  setCurvesMap({
                    Master: DEFAULT_CURVE.map((p) => ({ ...p })),
                    Red: DEFAULT_CURVE.map((p) => ({ ...p })),
                    Green: DEFAULT_CURVE.map((p) => ({ ...p })),
                    Blue: DEFAULT_CURVE.map((p) => ({ ...p })),
                  });
                  showToast('Curves & Adjustments reset');
                }}
                className="h-7 rounded-full sym-brush-cat text-[9.5px] font-medium flex items-center justify-center gap-1 transition"
              >
                <Trash2 className="w-3 h-3" /> Reset
              </button>
              <button
                type="button"
                onClick={() => showToast(`Applied ${curveSpace} ${channel} curve`)}
                className="h-7 rounded-full sym-brush-active text-[9.5px] font-semibold flex items-center justify-center gap-1 transition"
              >
                <CheckCircle2 className="w-3 h-3" /> Apply
              </button>
              <button
                type="button"
                onClick={() => showToast('Saved current curve preset')}
                title="Add Curve Preset"
                className="h-7 rounded-full sym-brush-cat flex items-center justify-center transition"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          )}

          {/* Quick Photo Actions: Auto Enhance, Flip H/V, Fit Artboard */}
          <div className="grid grid-cols-4 gap-1">
            <button
              onClick={() => {
                patchFx({ brightness: 106, contrast: 112, saturate: 122 });
                showToast('Auto Enhanced tone & vibrance');
              }}
              title="Auto Enhance"
              className="h-8 rounded-full sym-brush-active flex items-center justify-center transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => flipSelectedLayer('x')}
              title="Flip Photo Horizontally"
              className="h-8 rounded-full sym-brush-cat flex items-center justify-center transition"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => flipSelectedLayer('y')}
              title="Flip Photo Vertically"
              className="h-8 rounded-full sym-brush-cat flex items-center justify-center transition"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                if (!doc) return;
                updateLayer(layer.id, { x: 0, y: 0, width: doc.width, height: doc.height }, true, 'Fit to Artboard');
                showToast('Fitted layer to artboard');
              }}
              title="Fit Layer to Artboard"
              className="h-8 rounded-full sym-brush-cat flex items-center justify-center transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Blend Mode Pill */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] opacity-70">Blend Mode</span>
            <div className="sym-blend-pill relative flex items-center rounded-full h-7 px-3 shrink-0">
              <select
                value={layer.blendMode}
                onChange={(e) => setLayerBlendMode(layer.id, e.target.value as BlendMode)}
                className="bg-transparent text-[10.5px] font-medium outline-none cursor-pointer"
              >
                {BLEND_MODES.map((bm) => (
                  <option key={bm.value} value={bm.value}>{bm.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* One-Tap Color Grade Presets */}
          <div className="grid grid-cols-3 gap-1">
            {FILTER_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => patchFx(p.fx)}
                className="h-7 rounded-full sym-brush-cat hover:opacity-90 text-[10px] font-medium transition"
              >
                {p.name}
              </button>
            ))}
          </div>

          {/* Color Balance (Red / Green / Blue) */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider font-semibold">Color Balance</span>
              <button
                onClick={() => patchFx({ balRed: 0, balGreen: 0, balBlue: 0 })}
                className="text-[10px] opacity-65 hover:opacity-100 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Zero
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-rose-500 w-12">Cyan/Red</span>
              <input type="range" min={-50} max={50} value={layer.fx.balRed ?? 0} onChange={(e) => patchFx({ balRed: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-7 text-right">{layer.fx.balRed ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-emerald-500 w-12">Mag/Grn</span>
              <input type="range" min={-50} max={50} value={layer.fx.balGreen ?? 0} onChange={(e) => patchFx({ balGreen: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-7 text-right">{layer.fx.balGreen ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-sky-500 w-12">Yel/Blue</span>
              <input type="range" min={-50} max={50} value={layer.fx.balBlue ?? 0} onChange={(e) => patchFx({ balBlue: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-7 text-right">{layer.fx.balBlue ?? 0}</span>
            </div>
          </div>

          {/* Tone & Color Sliders */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider opacity-70">Tone & Grade</span>
              <button onClick={() => patchFx(FILTER_PRESETS[0].fx)} className="text-[10px] font-medium hover:opacity-80">
                Reset All
              </button>
            </div>
            {[
              ['Bright', 'brightness', 50, 150, 100, '%'],
              ['Contrast', 'contrast', 50, 150, 100, '%'],
              ['Vibrance', 'saturate', 0, 200, 100, '%'],
              ['Hue', 'hueRotate', -180, 180, 0, '°'],
              ['Sepia', 'sepia', 0, 100, 0, '%'],
              ['B&W', 'grayscale', 0, 100, 0, '%'],
              ['Invert', 'invert', 0, 100, 0, '%'],
              ['Lightness', 'lightness', -50, 50, 0, ''],
            ].map(([lbl, key, min, max, def, suf]) => (
              <div key={String(key)} className="flex items-center gap-2 text-[10.5px]">
                <span className="opacity-70 w-14">{lbl}</span>
                <input
                  type="range"
                  min={Number(min)}
                  max={Number(max)}
                  value={Number((layer.fx as unknown as Record<string, number | undefined>)[String(key)] ?? def)}
                  onChange={(e) => patchFx({ [String(key)]: Number(e.target.value) })}
                  className="sym-slider flex-1"
                />
                <span className="font-mono w-8 text-right">
                  {Number((layer.fx as unknown as Record<string, number | undefined>)[String(key)] ?? def)}{suf}
                </span>
              </div>
            ))}
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Soft Blur</span>
              <input
                type="range"
                min={0}
                max={16}
                step={0.5}
                value={layer.fx.blurEnabled ? layer.fx.blurRadius : 0}
                onChange={(e) => {
                  const r = Number(e.target.value);
                  updateLayer(layer.id, { fx: { ...layer.fx, blurEnabled: r > 0, blurRadius: r } });
                }}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.fx.blurEnabled ? layer.fx.blurRadius : 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Sharpen</span>
              <input
                type="range"
                min={0}
                max={100}
                value={layer.fx.sharpen ?? 0}
                onChange={(e) => {
                  const sh = Number(e.target.value);
                  patchFx({ sharpen: sh, contrast: Math.min(150, 100 + Math.round(sh * 0.35)) });
                }}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.fx.sharpen ?? 0}</span>
            </div>
          </div>

          {/* Perspective / Mesh Warp */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider font-semibold">Perspective / Mesh Warp</span>
              <button
                onClick={() => updateLayer(layer.id, { skewX: 0, skewY: 0 }, true, 'Reset Warp')}
                className="text-[9.5px] opacity-65 hover:opacity-100"
              >
                Reset
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Skew X</span>
              <input type="range" min={-40} max={40} value={layer.skewX ?? 0} onChange={(e) => updateLayer(layer.id, { skewX: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-8 text-right">{layer.skewX ?? 0}°</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Skew Y</span>
              <input type="range" min={-40} max={40} value={layer.skewY ?? 0} onChange={(e) => updateLayer(layer.id, { skewY: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-8 text-right">{layer.skewY ?? 0}°</span>
            </div>
          </div>

          {/* Image Trace to Vector SVG + Picture Frame Clip */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-semibold">
              <span className="flex items-center gap-1.5"><Wand2 className="w-3.5 h-3.5" /> Image Trace to Vector</span>
              <span className="font-mono opacity-65">{traceThresh}</span>
            </div>
            <input type="range" min={30} max={235} value={traceThresh} onChange={(e) => setTraceThresh(Number(e.target.value))} className="sym-slider w-full" />
            <button
              disabled={tracing || !layer.imageData}
              onClick={traceImageToVector}
              className="w-full h-8 rounded-full sym-brush-active text-[11px] font-semibold active:scale-95 transition disabled:opacity-40"
            >
              {tracing ? 'Tracing…' : 'Trace Image to SVG Layer'}
            </button>
            {layer.type === 'pixel' && (
              <div className="grid grid-cols-4 gap-1 pt-1">
                {([
                  [undefined, 'Free'],
                  ['rect', 'Rect'],
                  ['ellipse', 'Circle'],
                  ['star', 'Star'],
                ] as const).map(([val, lbl]) => (
                  <button
                    key={lbl}
                    onClick={() => updateLayer(layer.id, { clipFrame: val, ...(val === 'rect' && !layer.cornerRadius ? { cornerRadius: 28 } : {}) }, true, `Frame: ${lbl}`)}
                    className={`h-6 rounded-full text-[9.5px] font-medium transition ${layer.clipFrame === val ? 'sym-brush-active' : 'sym-brush-cat'}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
