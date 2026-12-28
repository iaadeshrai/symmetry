import React, { useRef, useState } from 'react';
import { ImagePlus, RotateCcw, FlipHorizontal2, FlipVertical2, Maximize2, Sparkles, Wand2 } from '../icons';
import { BLEND_MODES, DEFAULT_FX, DEFAULT_STROKE, type BlendMode } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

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
  const [traceThresh, setTraceThresh] = useState(128);
  const [tracing, setTracing] = useState(false);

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
            const rx = (runStart * cw).toFixed(1);
            const ry = (y * ch).toFixed(1);
            const rw = ((x - runStart) * cw).toFixed(1);
            const rh = (ch + 0.4).toFixed(1);
            rects.push(`<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}"/>`);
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
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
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
          imageData: dataUrl,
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

  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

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

  const patchFx = (patch: Record<string, number>) => {
    if (!layer) return;
    updateLayer(layer.id, { fx: { ...layer.fx, ...patch } });
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,.svg"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      <button
        onClick={() => fileRef.current?.click()}
        className="w-full h-9 rounded-full bg-[#58EEFF] hover:bg-[#7bf3ff] text-white text-xs font-medium flex items-center justify-center gap-2 transition active:scale-95"
      >
        <ImagePlus className="w-4 h-4" /> Import Photo / Image
      </button>

      {!layer ? (
        <div className="sym-subcard rounded-2xl p-4 text-center text-[11px] text-[#8b95a5]">
          Select an image or any layer to tune Color Balance, Vibrance, Brightness, Contrast, Sepia, Grayscale & Invert.
        </div>
      ) : (
        <>
          {/* Quick Photo Actions: Auto Enhance, Flip H/V, Fit Artboard */}
          <div className="grid grid-cols-4 gap-1">
            <button
              onClick={() => {
                patchFx({ brightness: 106, contrast: 112, saturate: 122 });
                showToast('Auto Enhanced tone & vibrance');
              }}
              title="Auto Enhance"
              className="h-8 rounded-full bg-[#58EEFF]/20 hover:bg-[#58EEFF] text-[#58EEFF] hover:text-white flex items-center justify-center transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => flipSelectedLayer('x')}
              title="Flip Photo Horizontally"
              className="h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] flex items-center justify-center transition"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => flipSelectedLayer('y')}
              title="Flip Photo Vertically"
              className="h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] flex items-center justify-center transition"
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
              className="h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] flex items-center justify-center transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Blend Mode & Opacity */}
          <div className="grid grid-cols-2 gap-1.5 items-center">
            <select
              value={layer.blendMode}
              onChange={(e) => setLayerBlendMode(layer.id, e.target.value as BlendMode)}
              className="h-7 px-2 rounded-full bg-black/25 border border-white/10 text-[10.5px] text-white outline-none"
            >
              {BLEND_MODES.map((bm) => (
                <option key={bm.value} value={bm.value} className="bg-[#161d24]">{bm.label}</option>
              ))}
            </select>
            <div className="flex items-center gap-1.5 text-[10px]">
              <input
                type="range"
                min={5}
                max={100}
                value={Math.round(layer.opacity * 100)}
                onChange={(e) => updateLayer(layer.id, { opacity: Number(e.target.value) / 100 })}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-7 text-right">{Math.round(layer.opacity * 100)}%</span>
            </div>
          </div>

          {/* One-Tap Color Grade Presets */}
          <div className="grid grid-cols-3 gap-1">
            {FILTER_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => patchFx(p.fx)}
                className="h-7 rounded-full bg-white/[0.06] hover:bg-[#58EEFF] text-[10px] text-[#dce3ed] hover:text-white transition"
              >
                {p.name}
              </button>
            ))}
          </div>

          {/* Color Balance (Red / Green / Blue) */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">Color Balance</span>
              <button
                onClick={() => patchFx({ balRed: 0, balGreen: 0, balBlue: 0 })}
                className="text-[10px] text-[#8b95a5] hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Zero
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-rose-400 w-12">Cyan/Red</span>
              <input type="range" min={-50} max={50} value={layer.fx.balRed ?? 0} onChange={(e) => patchFx({ balRed: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-7 text-right">{layer.fx.balRed ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-emerald-400 w-12">Mag/Grn</span>
              <input type="range" min={-50} max={50} value={layer.fx.balGreen ?? 0} onChange={(e) => patchFx({ balGreen: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-7 text-right">{layer.fx.balGreen ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-sky-400 w-12">Yel/Blue</span>
              <input type="range" min={-50} max={50} value={layer.fx.balBlue ?? 0} onChange={(e) => patchFx({ balBlue: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-7 text-right">{layer.fx.balBlue ?? 0}</span>
            </div>
          </div>

          {/* Tone & Color Sliders */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider text-[#9aa5b5]">Tone & Grade</span>
              <button
                onClick={() => patchFx(FILTER_PRESETS[0].fx)}
                className="text-[10px] text-[#58EEFF] hover:text-white"
              >
                Reset All
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Bright</span>
              <input type="range" min={50} max={150} value={layer.fx.brightness ?? 100} onChange={(e) => patchFx({ brightness: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.brightness ?? 100}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Contrast</span>
              <input type="range" min={50} max={150} value={layer.fx.contrast ?? 100} onChange={(e) => patchFx({ contrast: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.contrast ?? 100}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Vibrance</span>
              <input type="range" min={0} max={200} value={layer.fx.saturate ?? 100} onChange={(e) => patchFx({ saturate: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.saturate ?? 100}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Hue</span>
              <input type="range" min={-180} max={180} value={layer.fx.hueRotate ?? 0} onChange={(e) => patchFx({ hueRotate: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.hueRotate ?? 0}°</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Sepia</span>
              <input type="range" min={0} max={100} value={layer.fx.sepia ?? 0} onChange={(e) => patchFx({ sepia: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.sepia ?? 0}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">B&W</span>
              <input type="range" min={0} max={100} value={layer.fx.grayscale ?? 0} onChange={(e) => patchFx({ grayscale: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.grayscale ?? 0}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Invert</span>
              <input type="range" min={0} max={100} value={layer.fx.invert ?? 0} onChange={(e) => patchFx({ invert: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.invert ?? 0}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Warmth</span>
              <input
                type="range"
                min={-40}
                max={40}
                value={layer.fx.balRed ?? 0}
                onChange={(e) => {
                  const w = Number(e.target.value);
                  patchFx({ balRed: w, balBlue: -w });
                }}
                className="sym-slider flex-1"
              />
              <span className="font-mono text-white w-8 text-right">{layer.fx.balRed ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Soft Blur</span>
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
              <span className="font-mono text-white w-8 text-right">{layer.fx.blurEnabled ? layer.fx.blurRadius : 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Sharpen</span>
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
              <span className="font-mono text-white w-8 text-right">{layer.fx.sharpen ?? 0}</span>
            </div>
          </div>

          {/* v3.5 Levels, Curves, HSL Lightness & Live Curve Energy */}
          {(() => {
            const black = layer.fx.levelsBlack ?? 0;
            const white = layer.fx.levelsWhite ?? 255;
            const mid = layer.fx.curvesMid ?? 0;
            const light = layer.fx.lightness ?? 0;
            const y0 = Math.max(2, Math.min(62, 62 - black * 0.48));
            const yMid = Math.max(2, Math.min(62, 31 - mid * 0.56 - light * 0.25));
            const y1 = Math.max(2, Math.min(62, (255 - white) * 0.35 + (light < 0 ? -light * 0.25 : 0)));
            const curveD = `M 0 ${y0.toFixed(1)} Q 90 ${yMid.toFixed(1)} 180 ${y1.toFixed(1)}`;
            const areaD = `${curveD} L 180 64 L 0 64 Z`;
            // Integrate normalized area under quadratic curve for Curve Energy %
            const samples = 24;
            let energySum = 0;
            const bars: number[] = [];
            for (let i = 0; i < samples; i++) {
              const t = i / (samples - 1);
              const inv = 1 - t;
              const y = inv * inv * y0 + 2 * inv * t * yMid + t * t * y1;
              const norm = Math.max(0, Math.min(1, (64 - y) / 64));
              // Bell-shaped tonal density weighted by active curve lift
              const tonal = Math.exp(-Math.pow((t - 0.5 + light * 0.004) / 0.34, 2));
              const h = Math.max(4, Math.min(58, Math.round((norm * 0.65 + tonal * 0.35) * 58)));
              bars.push(h);
              energySum += norm;
            }
            const energyPct = Math.round((energySum / samples) * 100);
            const shadowsPct = Math.round(((64 - y0) / 64) * 100);
            const midPct = Math.round(((64 - yMid) / 64) * 100);
            const highPct = Math.round(((64 - y1) / 64) * 100);

            return (
              <div className="sym-subcard rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Levels, Curves & Energy</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#58EEFF]/15 text-[#58EEFF]">
                    Energy {energyPct}%
                  </span>
                </div>

                <div className="flex justify-center py-0.5">
                  <svg width="100%" height="64" viewBox="0 0 180 64" preserveAspectRatio="none" className="rounded-xl bg-black/25 overflow-hidden">
                    <defs>
                      <linearGradient id="symCurveEnergyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--sym-primary)" stopOpacity="0.48" />
                        <stop offset="100%" stopColor="var(--sym-primary)" stopOpacity="0.04" />
                      </linearGradient>
                    </defs>
                    {/* Live Tonal Histogram Energy Bars */}
                    {bars.map((h, i) => (
                      <rect
                        key={i}
                        x={i * (180 / samples) + 1}
                        y={64 - h}
                        width={180 / samples - 2}
                        height={h}
                        rx="1.5"
                        fill="var(--sym-primary)"
                        opacity={0.18 + (h / 58) * 0.25}
                      />
                    ))}
                    <line x1="0" y1="64" x2="180" y2="0" stroke="rgba(255,255,255,0.22)" strokeDasharray="3 3" />
                    <path d={areaD} fill="url(#symCurveEnergyGrad)" />
                    <path d={curveD} fill="none" stroke="var(--sym-primary)" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </div>

                {/* Live Curve Energy Meter Bar + S/M/H Breakdown */}
                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-black/20 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${energyPct}%`,
                        background: 'linear-gradient(90deg, #58EEFF 0%, var(--sym-primary) 100%)',
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[9.5px] font-mono text-center opacity-80">
                    <span className="py-0.5 rounded-full bg-black/15">S {shadowsPct}%</span>
                    <span className="py-0.5 rounded-full bg-black/15">M {midPct}%</span>
                    <span className="py-0.5 rounded-full bg-black/15">H {highPct}%</span>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Curve</span>
              <input
                type="range"
                min={-40}
                max={40}
                value={layer.fx.curvesMid ?? 0}
                onChange={(e) => {
                  const mid = Number(e.target.value);
                  patchFx({ curvesMid: mid, brightness: Math.max(50, Math.min(150, 100 + Math.round(mid * 0.7))) });
                }}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.fx.curvesMid ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Black</span>
              <input
                type="range"
                min={0}
                max={60}
                value={layer.fx.levelsBlack ?? 0}
                onChange={(e) => {
                  const b = Number(e.target.value);
                  patchFx({ levelsBlack: b, contrast: Math.min(150, 100 + Math.round(b * 0.55)) });
                }}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.fx.levelsBlack ?? 0}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Lightness</span>
              <input
                type="range"
                min={-50}
                max={50}
                value={layer.fx.lightness ?? 0}
                onChange={(e) => {
                  const l = Number(e.target.value);
                  patchFx({ lightness: l, brightness: Math.max(50, Math.min(150, 100 + l)) });
                }}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.fx.lightness ?? 0}</span>
            </div>
          </div>

          {/* v3.0 Perspective / Mesh Warp (SkewX / SkewY) */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Perspective / Mesh Warp</span>
              <button
                onClick={() => updateLayer(layer.id, { skewX: 0, skewY: 0 }, true, 'Reset Warp')}
                className="text-[9.5px] text-[#8b95a5] hover:text-[#58EEFF]"
              >
                Reset
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Skew X</span>
              <input
                type="range"
                min={-40}
                max={40}
                value={layer.skewX ?? 0}
                onChange={(e) => updateLayer(layer.id, { skewX: Number(e.target.value) })}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.skewX ?? 0}°</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-14">Skew Y</span>
              <input
                type="range"
                min={-40}
                max={40}
                value={layer.skewY ?? 0}
                onChange={(e) => updateLayer(layer.id, { skewY: Number(e.target.value) })}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-8 text-right">{layer.skewY ?? 0}°</span>
            </div>
          </div>

          {/* v3.6 Image Tracing to Vector SVG + Quick Picture Frame Clip */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#58EEFF]">
              <span className="flex items-center gap-1.5"><Wand2 className="w-3.5 h-3.5" /> Image Trace to Vector</span>
              <span className="font-mono text-[#8b95a5]">{traceThresh}</span>
            </div>
            <input
              type="range"
              min={30}
              max={235}
              value={traceThresh}
              onChange={(e) => setTraceThresh(Number(e.target.value))}
              className="sym-slider w-full"
            />
            <button
              disabled={tracing || !layer.imageData}
              onClick={traceImageToVector}
              className="w-full h-8 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium active:scale-95 transition disabled:opacity-40"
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
                    className={`h-6 rounded-full text-[9.5px] transition ${layer.clipFrame === val ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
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
