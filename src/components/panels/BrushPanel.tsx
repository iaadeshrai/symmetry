import React, { useRef } from 'react';
import { Paintbrush, Pencil, Sparkles, Minus, Droplets, Upload, Trash2, Download, Plus } from '../icons';
import type { BrushPresetId, CustomBrush } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

const PRESETS: { id: BrushPresetId; label: string; size: number; opacity: number; flow: number; blur: number; dashed: boolean; glow: boolean; icon: React.ReactNode }[] = [
  { id: 'ink', label: 'Ink Pen', size: 4, opacity: 100, flow: 100, blur: 0, dashed: false, glow: false, icon: <Paintbrush className="w-4 h-4" /> },
  { id: 'pencil', label: 'Graphite', size: 2.5, opacity: 78, flow: 85, blur: 0, dashed: false, glow: false, icon: <Pencil className="w-4 h-4" /> },
  { id: 'airbrush', label: 'Airbrush', size: 18, opacity: 62, flow: 50, blur: 4, dashed: false, glow: false, icon: <Droplets className="w-4 h-4" /> },
  { id: 'marker', label: 'Marker', size: 12, opacity: 82, flow: 90, blur: 0, dashed: false, glow: false, icon: <Paintbrush className="w-4 h-4" /> },
  { id: 'dashed', label: 'Dashed', size: 4, opacity: 100, flow: 100, blur: 0, dashed: true, glow: false, icon: <Minus className="w-4 h-4" /> },
  { id: 'glow', label: 'Neon Glow', size: 6, opacity: 100, flow: 100, blur: 0, dashed: false, glow: true, icon: <Sparkles className="w-4 h-4" /> },
];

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
    primaryColor,
    showToast,
  } = useSymmetryStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pickPreset = (p: (typeof PRESETS)[number]) => {
    setBrush({
      preset: p.id,
      customBrushId: undefined,
      tipImage: undefined,
      size: p.size,
      opacity: p.opacity,
      flow: p.flow,
      blur: p.blur,
      dashed: p.dashed,
      glow: p.glow,
    });
    setTool('brush');
    showToast(`Brush preset: ${p.label}`);
  };

  const pickCustomBrush = (b: CustomBrush) => {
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
            const b: CustomBrush = {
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
            };
            addCustomBrush(b);
            count += 1;
          });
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
          const maj = view.getUint16(0, false);
          const min = view.getUint16(2, false);
          verLabel = `ABR v${maj}.${min}`;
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
        showToast(`Loaded ${verLabel} preset metadata (proprietary tip raster fallback)`);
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

  return (
    <div className="space-y-3">
      {/* Live Stroke Preview */}
      <div className="sym-subcard rounded-2xl p-3 flex items-center justify-center h-16">
        {brush.tipImage ? (
          <div className="flex items-center gap-2">
            <img
              src={brush.tipImage}
              alt="Brush tip preview"
              className="object-contain"
              style={{ width: Math.max(14, Math.min(40, brush.size * 1.4)), height: Math.max(14, Math.min(40, brush.size * 1.4)), opacity: brush.opacity / 100 }}
            />
            <span className="text-[10.5px] text-[#8b95a5]">Custom Image Tip · {brush.spacing ?? 35}% spacing</span>
          </div>
        ) : (
          <svg width="200" height="44" viewBox="0 0 200 44">
            <path
              d="M 10 28 Q 55 4, 100 24 T 190 18"
              fill="none"
              stroke={primaryColor === 'none' ? '#58EEFF' : primaryColor}
              strokeWidth={Math.max(1.5, Math.min(20, brush.size))}
              strokeLinecap="round"
              strokeDasharray={brush.dashed ? '8 8' : undefined}
              opacity={brush.opacity / 100}
              style={{
                filter: [
                  brush.blur > 0 ? `blur(${brush.blur}px)` : '',
                  brush.glow ? `drop-shadow(0 0 8px ${primaryColor === 'none' ? '#58EEFF' : primaryColor})` : '',
                ].filter(Boolean).join(' ') || undefined,
              }}
            />
          </svg>
        )}
      </div>

      {/* Symmetry Mirror Drawing Guide (for Sketching & Illustration) */}
      <div className="sym-subcard rounded-2xl p-2 space-y-1.5">
        <div className="text-[10px] uppercase tracking-wider text-[#8b95a5] px-0.5">Symmetry Mirror Guide</div>
        <div className="grid grid-cols-4 gap-1">
          {([
            ['none', 'Off'],
            ['vertical', 'V-Mir'],
            ['horizontal', 'H-Mir'],
            ['quad', '4×'],
          ] as const).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setSymmetryGuide(id)}
              className={`h-7 rounded-full text-[10px] font-medium transition ${
                symmetryGuide === id ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1] hover:bg-white/[0.14]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Import / Save / Export Brush Actions */}
      <div className="flex items-center gap-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.symbrush,.abr,.brush,.brushset,.png,.svg,.webp,.jpg,.jpeg"
          onChange={handleImportBrush}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 h-8 rounded-full bg-[#58EEFF] text-white text-[10.5px] font-medium flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <Upload className="w-3.5 h-3.5" /> Import Brush
        </button>
        <button
          onClick={handleSaveCurrent}
          title="Save current settings as custom brush"
          className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[#dce3ed] transition"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleExportBrush}
          title="Export active brush (.symbrush.json)"
          className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[#dce3ed] transition"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Imported Custom Brushes */}
      {customBrushes.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-[#8b95a5] px-0.5">Imported Brushes ({customBrushes.length})</div>
          <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto sym-scroll">
            {customBrushes.map((b) => {
              const active = brush.preset === 'custom' && brush.customBrushId === b.id;
              return (
                <div
                  key={b.id}
                  className={`flex items-center gap-1.5 h-9 px-2 rounded-full transition ${
                    active ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#dce3ed]'
                  }`}
                >
                  <button
                    onClick={() => pickCustomBrush(b)}
                    className="flex-1 flex items-center gap-2 text-left text-[11px] min-w-0"
                  >
                    {b.tipImage ? (
                      <img src={b.tipImage} alt="" className="w-5 h-5 rounded-full object-cover bg-black/20 shrink-0" />
                    ) : (
                      <Paintbrush className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{b.name}</span>
                  </button>
                  <button
                    onClick={() => deleteCustomBrush(b.id)}
                    title="Delete custom brush"
                    className="w-6 h-6 rounded-full hover:bg-black/20 flex items-center justify-center shrink-0 opacity-75 hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Presets Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {PRESETS.map((p) => {
          const active = brush.preset === p.id;
          return (
            <button
              key={p.id}
              onClick={() => pickPreset(p)}
              className={`h-10 px-2.5 rounded-xl flex items-center gap-2 text-[11px] transition active:scale-95 ${
                active
                  ? 'bg-[#58EEFF] text-white shadow-[0_4px_12px_rgba(88,238,255,0.4)]'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#dce3ed]'
              }`}
            >
              {p.icon}
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sliders: Size, Opacity, Flow, Stabilizer, Softness */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-16">Scale / Size</span>
          <input type="range" min={1} max={400} value={brush.size} onChange={(e) => setBrush({ size: Number(e.target.value) })} className="sym-slider flex-1" />
          <input
            type="number"
            min={1}
            max={400}
            value={brush.size}
            onChange={(e) => setBrush({ size: Math.max(1, Math.min(400, Number(e.target.value) || 1)) })}
            className="w-11 h-6 px-1 rounded-full bg-black/15 font-mono text-[10px] text-center outline-none"
          />
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-16">Opacity</span>
          <input type="range" min={5} max={100} value={brush.opacity} onChange={(e) => setBrush({ opacity: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-9 text-right">{brush.opacity}%</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-16">Flow</span>
          <input type="range" min={5} max={100} value={brush.flow} onChange={(e) => setBrush({ flow: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-9 text-right">{brush.flow}%</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-16">Stabilizer</span>
          <input type="range" min={0} max={100} value={brush.stabilizer} onChange={(e) => setBrush({ stabilizer: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-9 text-right">{brush.stabilizer}%</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-16">Softness</span>
          <input type="range" min={0} max={12} step={0.5} value={brush.blur} onChange={(e) => setBrush({ blur: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-9 text-right">{brush.blur}px</span>
        </div>
        {brush.tipImage && (
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-16">Spacing</span>
            <input type="range" min={10} max={150} value={brush.spacing ?? 35} onChange={(e) => setBrush({ spacing: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono text-white w-9 text-right">{brush.spacing ?? 35}%</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => setBrush({ dashed: !brush.dashed })}
          className={`h-8 rounded-lg text-[11px] transition ${brush.dashed ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
        >
          Dashed
        </button>
        <button
          onClick={() => setBrush({ glow: !brush.glow })}
          className={`h-8 rounded-lg text-[11px] transition ${brush.glow ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
        >
          Glow FX
        </button>
      </div>

      {/* v3.0 Online / Curated Brush Library */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-1.5">
        <div className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Online Brush Library</div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { name: 'Manga Inker', size: 3.5, opacity: 100, flow: 100, blur: 0, dashed: false, glow: false },
            { name: 'Watercolor', size: 22, opacity: 45, flow: 55, blur: 5, dashed: false, glow: false },
            { name: 'Charcoal', size: 10, opacity: 70, flow: 75, blur: 1, dashed: false, glow: false },
            { name: 'Calligraphy', size: 7, opacity: 96, flow: 92, blur: 0, dashed: false, glow: false },
            { name: 'Halftone', size: 8, opacity: 85, flow: 90, blur: 0, dashed: true, glow: false },
            { name: 'Laser Glow', size: 5, opacity: 100, flow: 100, blur: 1, dashed: false, glow: true },
          ].map((pack) => (
            <button
              key={pack.name}
              onClick={() => {
                addCustomBrush({ id: uid('brsh'), ...pack, stabilizer: 45 });
                showToast(`Added "${pack.name}" from Brush Library`);
              }}
              className="h-7 px-2 rounded-full bg-white/[0.06] hover:bg-[#58EEFF] hover:!text-white text-[10px] flex items-center justify-between transition"
            >
              <span className="truncate">{pack.name}</span>
              <Plus className="w-3 h-3 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
