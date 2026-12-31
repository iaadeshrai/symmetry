import React, { useRef, useState } from 'react';
import {
  Paintbrush,
  Pencil,
  Sparkles,
  Droplets,
  Upload,
  Trash2,
  Download,
  Plus,
  SlidersHorizontal,
  Boxes,
} from '../icons';
import type { BrushPresetId, CustomBrush } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

type BrushCategoryId = 'markers' | 'inking' | 'sketch' | 'paints' | 'fx' | 'custom';

interface LibraryBrush {
  id: string;
  preset: BrushPresetId;
  category: BrushCategoryId;
  label: string;
  size: number;
  opacity: number;
  flow: number;
  blur: number;
  dashed: boolean;
  glow: boolean;
  strokeVariant: 'taper' | 'textured' | 'bold' | 'dashed' | 'soft' | 'calli';
}

const CATEGORIES: { id: BrushCategoryId; label: string; icon: React.ReactNode }[] = [
  { id: 'markers', label: 'Markers', icon: <Paintbrush className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'sketch', label: 'Sketch', icon: <Pencil className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'inking', label: 'Inking', icon: <Paintbrush className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'paints', label: 'Paints', icon: <Droplets className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'fx', label: 'FX Glow', icon: <Sparkles className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'custom', label: 'Custom', icon: <Boxes className="w-3.5 h-3.5 shrink-0" /> },
];

const LIBRARY_BRUSHES: LibraryBrush[] = [
  // Crisp Vector Markers (blur: 0!)
  { id: 'marker', preset: 'marker', category: 'markers', label: 'Chisel Marker', size: 12, opacity: 86, flow: 95, blur: 0, dashed: false, glow: false, strokeVariant: 'bold' },
  { id: 'drymarker', preset: 'marker', category: 'markers', label: 'Flat Marker', size: 18, opacity: 64, flow: 90, blur: 0, dashed: false, glow: false, strokeVariant: 'bold' },
  { id: 'dashed', preset: 'dashed', category: 'markers', label: 'Dashed Vector', size: 4, opacity: 100, flow: 100, blur: 0, dashed: true, glow: false, strokeVariant: 'dashed' },
  { id: 'halftone', preset: 'dashed', category: 'markers', label: 'Halftone Dots', size: 8, opacity: 90, flow: 100, blur: 0, dashed: true, glow: false, strokeVariant: 'dashed' },

  // Crisp Vector Sketch Textures (blur: 0!)
  { id: 'pencil', preset: 'pencil', category: 'sketch', label: 'Graphite HB', size: 2.5, opacity: 82, flow: 90, blur: 0, dashed: false, glow: false, strokeVariant: 'textured' },
  { id: 'charcoal', preset: 'pencil', category: 'sketch', label: 'Charcoal Edge', size: 9, opacity: 74, flow: 85, blur: 0, dashed: false, glow: false, strokeVariant: 'bold' },
  { id: 'hatch', preset: 'dashed', category: 'sketch', label: 'Cross Hatch', size: 3, opacity: 85, flow: 95, blur: 0, dashed: true, glow: false, strokeVariant: 'textured' },

  // Crisp Vector Inking (blur: 0!)
  { id: 'ink', preset: 'ink', category: 'inking', label: 'Ink Pen', size: 4, opacity: 100, flow: 100, blur: 0, dashed: false, glow: false, strokeVariant: 'taper' },
  { id: 'manga', preset: 'ink', category: 'inking', label: 'Manga Inker', size: 3.5, opacity: 100, flow: 100, blur: 0, dashed: false, glow: false, strokeVariant: 'taper' },
  { id: 'technical', preset: 'ink', category: 'inking', label: 'Technical 0.5', size: 1.5, opacity: 100, flow: 100, blur: 0, dashed: false, glow: false, strokeVariant: 'taper' },
  { id: 'calligraphy', preset: 'ink', category: 'inking', label: 'Calligraphy', size: 7, opacity: 98, flow: 96, blur: 0, dashed: false, glow: false, strokeVariant: 'calli' },

  // Crisp Paints & Wash (zero forced blur — crisp vector edge!)
  { id: 'airbrush', preset: 'airbrush', category: 'paints', label: 'Soft Wash', size: 18, opacity: 42, flow: 65, blur: 0, dashed: false, glow: false, strokeVariant: 'soft' },
  { id: 'watercolor', preset: 'airbrush', category: 'paints', label: 'Watercolor Flat', size: 24, opacity: 32, flow: 60, blur: 0, dashed: false, glow: false, strokeVariant: 'soft' },
  { id: 'gouache', preset: 'marker', category: 'paints', label: 'Gouache Bold', size: 20, opacity: 92, flow: 95, blur: 0, dashed: false, glow: false, strokeVariant: 'bold' },

  // Crisp Vector Glow FX (blur: 0 — pure vector glow!)
  { id: 'glow', preset: 'glow', category: 'fx', label: 'Neon Glow', size: 5, opacity: 100, flow: 100, blur: 0, dashed: false, glow: true, strokeVariant: 'taper' },
  { id: 'laser', preset: 'glow', category: 'fx', label: 'Laser Vector', size: 3, opacity: 100, flow: 100, blur: 0, dashed: false, glow: true, strokeVariant: 'calli' },
  { id: 'stipple', preset: 'dashed', category: 'fx', label: 'Stipple Glow', size: 6, opacity: 95, flow: 100, blur: 0, dashed: true, glow: true, strokeVariant: 'dashed' },
];

/** Expressive Procreate-style organic tapered stroke SVG preview */
const StrokePreview: React.FC<{ variant: LibraryBrush['strokeVariant']; active: boolean; glow?: boolean }> = ({
  variant,
  active,
  glow = false,
}) => {
  const color = active ? '#0d0f12' : 'currentColor';
  if (variant === 'dashed') {
    return (
      <svg viewBox="0 0 180 26" className="w-full h-6">
        <path
          d="M 8 15 Q 52 7, 94 14 T 172 11"
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="11 10"
          opacity={active ? 0.92 : 0.8}
        />
      </svg>
    );
  }
  if (variant === 'soft') {
    return (
      <svg viewBox="0 0 180 28" className="w-full h-7">
        <path
          d="M 8 16 C 38 11, 70 21, 110 15 C 138 10, 156 12, 172 14"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          opacity={active ? 0.65 : 0.5}
          style={{ filter: 'blur(2.5px)' }}
        />
        <path
          d="M 14 16 C 44 12, 74 20, 112 15 C 138 11, 154 13, 166 14"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          opacity={active ? 0.85 : 0.65}
          style={{ filter: 'blur(1px)' }}
        />
      </svg>
    );
  }
  if (variant === 'textured') {
    return (
      <svg viewBox="0 0 180 26" className="w-full h-6">
        <path
          d="M 8 15 C 35 18, 66 20, 108 12 C 136 8, 155 10, 172 12 C 154 14, 134 14, 104 17 C 66 22, 34 20, 8 15 Z"
          fill={color}
          opacity={active ? 0.82 : 0.68}
        />
        <path
          d="M 22 14 Q 82 11, 158 11"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
          strokeDasharray="3 3"
          opacity={active ? 0.45 : 0.35}
        />
      </svg>
    );
  }
  if (variant === 'calli') {
    return (
      <svg viewBox="0 0 180 26" className="w-full h-6">
        <path
          d="M 8 17 C 30 19, 64 23, 102 12 C 132 4, 154 6, 172 9 C 154 11, 132 10, 106 16 C 68 25, 32 23, 8 17 Z"
          fill={color}
          opacity={active ? 0.95 : 0.85}
          style={glow ? { filter: `drop-shadow(0 0 5px ${active ? '#ffffff' : 'var(--sym-primary)'})` } : undefined}
        />
      </svg>
    );
  }
  // 'taper' & 'bold' organic ribbon brush strokes matching Procreate Orca/Lovely/Olive style
  const path =
    variant === 'bold'
      ? 'M 8 12 C 30 14, 62 21, 98 12 C 132 4, 154 7, 172 11 C 156 15, 134 17, 102 19 C 64 22, 28 21, 8 12 Z'
      : 'M 8 13 C 34 15, 62 22, 98 14 C 130 7, 154 9, 172 11 C 152 14, 128 16, 98 18 C 60 22, 32 19, 8 13 Z';
  return (
    <svg viewBox="0 0 180 26" className="w-full h-6">
      <path
        d={path}
        fill={color}
        opacity={active ? 0.95 : 0.84}
        style={glow ? { filter: `drop-shadow(0 0 5px ${active ? '#ffffff' : 'var(--sym-primary)'})` } : undefined}
      />
    </svg>
  );
};

export const BrushPanel: React.FC = () => {
  const {
    brush,
    customBrushes,
    symmetryGuide,
    setSymmetryGuide,
    setBrush,
    addCustomBrush,
    deleteCustomBrush,
    setTool,
    showToast,
  } = useSymmetryStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<BrushCategoryId>('inking');
  const [selectedLibId, setSelectedLibId] = useState<string>('ink');
  const [showControls, setShowControls] = useState<boolean>(false);

  const pickLibraryBrush = (b: LibraryBrush) => {
    setSelectedLibId(b.id);
    setBrush({
      preset: b.preset,
      customBrushId: undefined,
      tipImage: undefined,
      size: b.size,
      opacity: b.opacity,
      flow: b.flow,
      blur: b.blur,
      dashed: b.dashed,
      glow: b.glow,
    });
    setTool('brush');
    showToast(`Brush: ${b.label}`);
  };

  const pickCustomBrush = (b: CustomBrush) => {
    setSelectedLibId(b.id);
    setBrush({
      preset: 'custom',
      customBrushId: b.id,
      size: b.size,
      opacity: b.opacity,
      flow: b.flow,
      stabilizer: b.stabilizer ?? 35,
      blur: b.blur,
      dashed: b.dashed,
      glow: b.glow,
      spacing: b.spacing ?? 35,
      tipImage: b.tipImage,
    });
    setTool('brush');
    showToast(`Brush: ${b.name}`);
  };

  const handleImportBrush = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Custom Brush';

    if (ext === 'json' || ext === 'symbrush') {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const list: Partial<CustomBrush>[] = Array.isArray(parsed) ? parsed : [parsed];
          let count = 0;
          list.forEach((raw) => {
            addCustomBrush({
              id: uid('brsh'),
              name: String(raw.name || baseName).slice(0, 32),
              size: Math.max(1, Math.min(400, Number(raw.size) || 8)),
              opacity: Math.max(5, Math.min(100, Number(raw.opacity) || 90)),
              flow: Math.max(5, Math.min(100, Number(raw.flow) || 85)),
              stabilizer: Math.max(0, Math.min(100, Number(raw.stabilizer) || 35)),
              blur: Math.max(0, Math.min(12, Number(raw.blur) || 0)),
              dashed: Boolean(raw.dashed),
              glow: Boolean(raw.glow),
              spacing: Math.max(10, Math.min(150, Number(raw.spacing) || 35)),
              tipImage: typeof raw.tipImage === 'string' && raw.tipImage.startsWith('data:image/') ? raw.tipImage : undefined,
            });
            count += 1;
          });
          setCategory('custom');
          showToast(`Imported ${count} brush${count === 1 ? '' : 'es'}`);
        } catch {
          showToast('Invalid brush JSON / .symbrush file');
        }
      };
      reader.readAsText(file);
      return;
    }

    if (['png', 'svg', 'webp', 'jpg', 'jpeg'].includes(ext)) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl.startsWith('data:image/')) {
          showToast('Could not read brush tip image');
          return;
        }
        addCustomBrush({
          id: uid('brsh'),
          name: baseName.slice(0, 28),
          size: Math.max(8, brush.size),
          opacity: brush.opacity,
          flow: brush.flow,
          stabilizer: brush.stabilizer,
          blur: 0,
          dashed: false,
          glow: false,
          spacing: 35,
          tipImage: dataUrl,
        });
        setCategory('custom');
        showToast(`Imported tip brush: ${baseName}`);
      };
      reader.readAsDataURL(file);
      return;
    }

    if (ext === 'abr' || ext === 'brushset' || ext === 'brush') {
      const reader = new FileReader();
      reader.onload = () => {
        let verLabel = 'v1';
        if (ext === 'abr' && reader.result instanceof ArrayBuffer && reader.result.byteLength >= 4) {
          const view = new DataView(reader.result);
          verLabel = `ABR v${view.getUint16(0, false)}.${view.getUint16(2, false)}`;
        }
        addCustomBrush({
          id: uid('brsh'),
          name: `${baseName.slice(0, 20)} (${verLabel})`,
          size: Math.max(8, brush.size),
          opacity: 86,
          flow: 78,
          stabilizer: 40,
          blur: 1.5,
          dashed: false,
          glow: false,
          spacing: 30,
        });
        setCategory('custom');
        showToast(`Loaded ${verLabel} preset metadata`);
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    showToast('Unsupported file — pick .json, .symbrush, PNG or SVG');
  };

  const handleSaveCurrent = () => {
    const newBrush: CustomBrush = {
      id: uid('brsh'),
      name: `Custom ${customBrushes.length + 1}`,
      size: brush.size,
      opacity: brush.opacity,
      flow: brush.flow,
      stabilizer: brush.stabilizer,
      blur: brush.blur,
      dashed: brush.dashed,
      glow: brush.glow,
      spacing: brush.spacing ?? 35,
      tipImage: brush.tipImage,
    };
    addCustomBrush(newBrush);
    setCategory('custom');
    showToast(`Saved "${newBrush.name}"`);
  };

  const handleExportBrush = () => {
    const activeCustom = customBrushes.find((b) => b.id === brush.customBrushId);
    const payload: CustomBrush = activeCustom || {
      id: uid('brsh'),
      name: `Symmetry ${brush.preset}`,
      size: brush.size,
      opacity: brush.opacity,
      flow: brush.flow,
      stabilizer: brush.stabilizer,
      blur: brush.blur,
      dashed: brush.dashed,
      glow: brush.glow,
      spacing: brush.spacing ?? 35,
      tipImage: brush.tipImage,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.symbrush.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${payload.name}`);
  };

  const catBrushes = LIBRARY_BRUSHES.filter((b) => b.category === category);

  return (
    <div className="space-y-2.5">
      {/* Procreate-style Brush Library Header */}
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[12.5px] font-semibold tracking-tight">Brush Library</span>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.symbrush,.abr,.brush,.brushset,.png,.svg,.webp,.jpg,.jpeg"
            onChange={handleImportBrush}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            title="Toggle Brush Settings & Symmetry Guide"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
              showControls ? 'sym-brush-active' : 'sym-brush-cat'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSaveCurrent}
            title="Save Current Brush to Custom"
            className="w-7 h-7 rounded-full sym-brush-cat flex items-center justify-center transition active:scale-90"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Exact Procreate 2-Column Library: Left Categories + Right Organic Stroke Cards */}
      <div className="flex gap-2 items-stretch min-h-[246px]">
        {/* Left Category Tabs */}
        <div className="w-[104px] shrink-0 flex flex-col gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`h-9 px-2.5 rounded-full flex items-center gap-2 text-[11px] font-medium transition active:scale-95 ${
                  active ? 'sym-brush-active' : 'sym-brush-cat'
                }`}
              >
                {cat.icon}
                <span className="truncate">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Stroke Preview List */}
        <div className="flex-1 min-w-0 flex flex-col gap-2 max-h-[268px] overflow-y-auto sym-scroll-none pr-0.5">
          {category === 'custom' ? (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded-full bg-[#58EEFF] text-[#0d0f12] text-[10.5px] font-semibold flex items-center justify-center gap-1.5 shrink-0 active:scale-95 transition"
              >
                <Upload className="w-3.5 h-3.5" /> Import Brush File
              </button>
              {customBrushes.length === 0 ? (
                <div className="sym-brush-card rounded-[16px] p-4 text-center text-[10.5px] opacity-65">
                  No custom brushes yet. Tap <strong>+</strong> or import <code>.json / .abr / .png / .svg</code>.
                </div>
              ) : (
                customBrushes.map((b) => {
                  const active = brush.preset === 'custom' && brush.customBrushId === b.id;
                  return (
                    <div
                      key={b.id}
                      onClick={() => pickCustomBrush(b)}
                      style={{ borderRadius: '40px' }}
                      className={`px-3.5 py-2 cursor-pointer transition active:scale-[0.98] ${
                        active ? 'sym-brush-active' : 'sym-brush-card'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-[10.5px] font-semibold truncate">{b.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCustomBrush(b.id);
                          }}
                          title="Delete custom brush"
                          className="w-5 h-5 rounded-full hover:bg-black/15 flex items-center justify-center shrink-0 opacity-70 hover:opacity-100"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      {b.tipImage ? (
                        <img
                          src={b.tipImage}
                          alt={b.name}
                          className="h-6 object-contain opacity-85"
                        />
                      ) : (
                        <StrokePreview variant={b.dashed ? 'dashed' : b.blur > 2 ? 'soft' : 'taper'} active={active} glow={b.glow} />
                      )}
                    </div>
                  );
                })
              )}
            </>
          ) : (
            catBrushes.map((b) => {
              const active = brush.preset !== 'custom' && selectedLibId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => pickLibraryBrush(b)}
                  style={{ borderRadius: '40px' }}
                  className={`w-full px-3.5 py-2 text-left transition active:scale-[0.98] flex flex-col gap-0.5 ${
                    active ? 'sym-brush-active' : 'sym-brush-card'
                  }`}
                >
                  <span className="text-[10.5px] font-semibold leading-tight">{b.label}</span>
                  <StrokePreview variant={b.strokeVariant} active={active} glow={b.glow} />
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Collapsible / Quick Tuning Section (keeps ALL original controls accessible without crowding!) */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 h-7 rounded-full sym-brush-cat text-[10px] font-medium flex items-center justify-center gap-1 transition"
        >
          <Upload className="w-3 h-3" /> Import
        </button>
        <button
          type="button"
          onClick={handleExportBrush}
          className="flex-1 h-7 rounded-full sym-brush-cat text-[10px] font-medium flex items-center justify-center gap-1 transition"
        >
          <Download className="w-3 h-3" /> Export
        </button>
        <button
          type="button"
          onClick={() => setBrush({ dashed: !brush.dashed })}
          className={`flex-1 h-7 rounded-full text-[10px] font-medium transition ${
            brush.dashed ? 'sym-brush-active' : 'sym-brush-cat'
          }`}
        >
          Dashed
        </button>
        <button
          type="button"
          onClick={() => setBrush({ glow: !brush.glow })}
          className={`flex-1 h-7 rounded-full text-[10px] font-medium transition ${
            brush.glow ? 'sym-brush-active' : 'sym-brush-cat'
          }`}
        >
          Glow
        </button>
      </div>

      {showControls && (
        <div className="sym-subcard rounded-2xl p-2.5 space-y-2 animate-sym-pop">
          <div className="space-y-1">
            <div className="text-[9.5px] uppercase tracking-wider opacity-60 px-0.5">Symmetry Mirror Guide</div>
            <div className="grid grid-cols-4 gap-1">
              {([
                ['none', 'Off'],
                ['vertical', 'V-Mir'],
                ['horizontal', 'H-Mir'],
                ['quad', '4×'],
              ] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSymmetryGuide(id)}
                  className={`h-6 rounded-full text-[9.5px] font-medium transition ${
                    symmetryGuide === id ? 'sym-brush-active' : 'sym-brush-cat'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Size</span>
              <input type="range" min={1} max={400} value={brush.size} onChange={(e) => setBrush({ size: Number(e.target.value) })} className="sym-slider flex-1" />
              <input
                type="number"
                min={1}
                max={400}
                value={brush.size}
                onChange={(e) => setBrush({ size: Math.max(1, Math.min(400, Number(e.target.value) || 1)) })}
                className="w-11 h-6 px-1 rounded-full bg-black/10 font-mono text-[10px] text-center outline-none"
              />
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Opacity</span>
              <input type="range" min={5} max={100} value={brush.opacity} onChange={(e) => setBrush({ opacity: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{brush.opacity}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Flow</span>
              <input type="range" min={5} max={100} value={brush.flow} onChange={(e) => setBrush({ flow: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{brush.flow}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Stabilizer</span>
              <input type="range" min={0} max={100} value={brush.stabilizer} onChange={(e) => setBrush({ stabilizer: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{brush.stabilizer}%</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="opacity-70 w-14">Softness</span>
              <input type="range" min={0} max={12} step={0.5} value={brush.blur} onChange={(e) => setBrush({ blur: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{brush.blur}px</span>
            </div>
            {brush.tipImage && (
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="opacity-70 w-14">Spacing</span>
                <input type="range" min={10} max={150} value={brush.spacing ?? 35} onChange={(e) => setBrush({ spacing: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-9 text-right">{brush.spacing ?? 35}%</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
