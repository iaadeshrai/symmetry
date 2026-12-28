import React, { useRef } from 'react';
import { ImagePlus, RotateCcw, FlipHorizontal2, FlipVertical2, Maximize2, Sparkles } from '../icons';
import { BLEND_MODES, type BlendMode } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';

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
    setLayerBlendMode,
    flipSelectedLayer,
    importImageLayer,
    showToast,
  } = useSymmetryStore();
  const fileRef = useRef<HTMLInputElement>(null);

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

          {/* v3.0 Levels, Curves & HSL Lightness */}
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <div className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Levels, Curves & HSL</div>
            <div className="flex justify-center py-1">
              <svg width="180" height="58" viewBox="0 0 180 58" className="rounded-lg bg-black/20">
                <line x1="0" y1="58" x2="180" y2="0" stroke="rgba(255,255,255,0.22)" strokeDasharray="3 3" />
                <path
                  d={`M 0 ${58 - ((layer.fx.levelsBlack ?? 0) * 0.4)} Q 90 ${29 - (layer.fx.curvesMid ?? 0) * 0.5} 180 ${((255 - (layer.fx.levelsWhite ?? 255)) * 0.3)}`}
                  fill="none"
                  stroke="#58EEFF"
                  strokeWidth="2.2"
                />
              </svg>
            </div>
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
        </>
      )}
    </div>
  );
};
