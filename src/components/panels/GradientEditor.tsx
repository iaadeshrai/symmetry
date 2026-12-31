import React, { useRef, useState } from 'react';
import { Plus, Minus, ArrowLeftRight, Redo2, Trash2 } from '../icons';
import { ColorWheelButton } from './ColorWheelButton';

export interface GradientStop {
  color: string;
  offset: number; // 0..100
  opacity?: number; // 0..100
}

export interface GradientValue {
  type: 'linear' | 'radial';
  angle: number;
  from: string;
  to: string;
  stops: GradientStop[];
}

interface PresetItem {
  id: string;
  label: string;
  type: 'linear' | 'radial';
  angle: number;
  stops: GradientStop[];
  custom?: boolean;
}

const LIB_KEY = 'symmetry-grad-library-v1';

const BUILTIN_PRESETS: PresetItem[] = [
  { id: 'mint', label: 'Mint Fresh', type: 'linear', angle: 90, stops: [{ color: '#94FF9B', offset: 0, opacity: 100 }, { color: '#00C2FF', offset: 100, opacity: 100 }] },
  { id: 'silver', label: 'Soft Glass', type: 'linear', angle: 90, stops: [{ color: '#FFFFFF', offset: 0, opacity: 100 }, { color: '#999999', offset: 100, opacity: 100 }] },
  { id: 'sunset', label: 'Sunset', type: 'linear', angle: 135, stops: [{ color: '#FF6B35', offset: 0, opacity: 100 }, { color: '#FF2E93', offset: 52, opacity: 100 }, { color: '#4A00E0', offset: 100, opacity: 100 }] },
  { id: 'ocean', label: 'Ocean', type: 'linear', angle: 90, stops: [{ color: '#0055FF', offset: 0, opacity: 100 }, { color: '#58EEFF', offset: 50, opacity: 100 }, { color: '#94FF9B', offset: 100, opacity: 100 }] },
  { id: 'fade', label: 'Fade Clear', type: 'linear', angle: 90, stops: [{ color: '#0055FF', offset: 0, opacity: 100 }, { color: '#0055FF', offset: 100, opacity: 0 }] },
  { id: 'gold', label: 'Solar Gold', type: 'radial', angle: 90, stops: [{ color: '#FDE047', offset: 0, opacity: 100 }, { color: '#F97316', offset: 100, opacity: 100 }] },
];

function loadCustomPresets(): PresetItem[] {
  try {
    const raw = localStorage.getItem(LIB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PresetItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch { /* ignore */ }
  return [];
}

function hexToRgba(hex: string, opacity = 100): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const a = Math.max(0, Math.min(1, opacity / 100));
  return `rgba(${r},${g},${b},${a.toFixed(2)})`;
}

export const GradientEditor: React.FC<{
  value: GradientValue;
  onChange: (next: GradientValue) => void;
}> = ({ value, onChange }) => {
  const [tab, setTab] = useState<'custom' | 'libraries'>('custom');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [customPresets, setCustomPresets] = useState<PresetItem[]>(loadCustomPresets);
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<number | null>(null);

  const stops: GradientStop[] = (value.stops && value.stops.length >= 2
    ? value.stops
    : [{ color: value.from || '#FFFFFF', offset: 0, opacity: 100 }, { color: value.to || '#999999', offset: 100, opacity: 100 }]
  ).map((s) => ({ color: s.color, offset: Math.max(0, Math.min(100, Math.round(s.offset))), opacity: s.opacity ?? 100 }));

  const safeSel = Math.max(0, Math.min(stops.length - 1, selectedIdx));
  const sortedForBar = stops.slice().sort((a, b) => a.offset - b.offset);
  const barCss = `linear-gradient(90deg, ${sortedForBar.map((s) => `${hexToRgba(s.color, s.opacity)} ${s.offset}%`).join(', ')})`;

  const emit = (nextType: 'linear' | 'radial', nextAngle: number, nextStops: GradientStop[]) => {
    const sorted = nextStops.slice().sort((a, b) => a.offset - b.offset);
    onChange({
      type: nextType,
      angle: nextAngle,
      from: sorted[0]?.color || '#FFFFFF',
      to: sorted[sorted.length - 1]?.color || '#999999',
      stops: nextStops,
    });
  };

  const addStopAt = (offset: number) => {
    if (stops.length >= 8) return;
    const clamped = Math.max(0, Math.min(100, Math.round(offset)));
    const newStop: GradientStop = { color: stops[safeSel]?.color || '#58EEFF', offset: clamped, opacity: stops[safeSel]?.opacity ?? 100 };
    const next = [...stops, newStop];
    setSelectedIdx(next.length - 1);
    emit(value.type, value.angle, next);
  };

  const removeStop = (idx: number) => {
    if (stops.length <= 2) return;
    const next = stops.filter((_, i) => i !== idx);
    setSelectedIdx(Math.max(0, Math.min(next.length - 1, safeSel)));
    emit(value.type, value.angle, next);
  };

  const updateStop = (idx: number, patch: Partial<GradientStop>) => {
    const next = stops.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    emit(value.type, value.angle, next);
  };

  const reverseStops = () => {
    const reversed = stops.map((s) => ({ ...s, offset: 100 - s.offset }));
    emit(value.type, value.angle, reversed);
  };

  const rotate90 = () => {
    const nextAng = ((value.angle + 90 + 180) % 360) - 180;
    emit(value.type, nextAng, stops);
  };

  const saveToLibrary = () => {
    const item: PresetItem = {
      id: `cg_${Date.now()}`,
      label: `Custom ${customPresets.length + 1}`,
      type: value.type,
      angle: value.angle,
      stops: stops.map((s) => ({ ...s })),
      custom: true,
    };
    const next = [item, ...customPresets].slice(0, 12);
    setCustomPresets(next);
    try { localStorage.setItem(LIB_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setTab('libraries');
  };

  const deletePreset = (id: string) => {
    const next = customPresets.filter((p) => p.id !== id);
    setCustomPresets(next);
    try { localStorage.setItem(LIB_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const pointerToPct = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current !== null) return;
    addStopAt(pointerToPct(e.clientX));
  };

  const handlePinPointerDown = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    draggingRef.current = idx;
    setSelectedIdx(idx);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePinPointerMove = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingRef.current !== idx) return;
    e.stopPropagation();
    updateStop(idx, { offset: pointerToPct(e.clientX) });
  };

  const handlePinPointerUp = () => {
    draggingRef.current = null;
  };

  return (
    <div className="space-y-2.5 text-[10.5px]">
      {/* Top Figma-style Tabs: Custom | Libraries | + */}
      <div className="flex items-center justify-between border-b border-black/10 pb-1.5">
        <div className="flex items-center gap-1">
          {(['custom', 'libraries'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`h-6 px-2.5 rounded-lg capitalize font-medium transition ${
                tab === t ? 'bg-black/10' : 'text-[#8b95a5] hover:opacity-80'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => (tab === 'custom' ? addStopAt(50) : saveToLibrary())}
          title={tab === 'custom' ? 'Add color stop' : 'Save current gradient to library'}
          className="w-6 h-6 rounded-full hover:bg-black/10 flex items-center justify-center transition"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {tab === 'custom' ? (
        <>
          {/* Type Dropdown + Reverse (⇄) + Rotate 90° (↻) */}
          <div className="flex items-center justify-between gap-2">
            <select
              value={value.type}
              onChange={(e) => emit(e.target.value as 'linear' | 'radial', value.angle, stops)}
              className="h-7 px-2.5 rounded-lg bg-black/10 text-[11px] font-medium outline-none cursor-pointer"
            >
              <option value="linear" className="bg-[#161d24] text-white">Linear</option>
              <option value="radial" className="bg-[#161d24] text-white">Radial</option>
            </select>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={reverseStops}
                title="Reverse gradient stops"
                className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center transition active:scale-90"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={rotate90}
                title="Rotate gradient +90°"
                className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center transition active:scale-90"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Draggable Gradient Track + Floating Pin Handles */}
          <div className="pt-6 pb-1 px-1.5 select-none">
            <div
              ref={trackRef}
              onPointerDown={handleTrackPointerDown}
              title="Tap bar to add stop · Drag pins to move"
              className="relative w-full h-7 rounded-lg sym-checker border border-black/15 cursor-crosshair"
            >
              <div className="w-full h-full rounded-[7px]" style={{ background: barCss }} />
              {stops.map((st, idx) => {
                const isSel = idx === safeSel;
                return (
                  <button
                    key={idx}
                    type="button"
                    onPointerDown={(e) => handlePinPointerDown(idx, e)}
                    onPointerMove={(e) => handlePinPointerMove(idx, e)}
                    onPointerUp={handlePinPointerUp}
                    onPointerCancel={handlePinPointerUp}
                    className={`absolute -top-7 -translate-x-1/2 w-6 h-6 rounded-[6px] p-[2px] flex items-center justify-center shadow-md cursor-ew-resize transition-transform ${
                      isSel
                        ? 'bg-[#58EEFF] scale-110 z-20 ring-2 ring-white'
                        : 'bg-white/95 border border-black/20 z-10 hover:scale-105'
                    }`}
                    style={{ left: `${st.offset}%` }}
                  >
                    <span
                      className="w-full h-full rounded-[4px] border border-black/15 sym-checker overflow-hidden block"
                    >
                      <span
                        className="block w-full h-full"
                        style={{ backgroundColor: hexToRgba(st.color, st.opacity) }}
                      />
                    </span>
                    {/* Little pin pointer triangle */}
                    <span
                      className={`absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 ${
                        isSel ? 'bg-[#58EEFF]' : 'bg-white border-r border-b border-black/20'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stops Header + Add (+) */}
          <div className="flex items-center justify-between pt-0.5">
            <span className="font-medium text-[11px]">Stops</span>
            <button
              type="button"
              onClick={() => addStopAt(50)}
              disabled={stops.length >= 8}
              title="Add stop"
              className="w-6 h-6 rounded-full hover:bg-black/10 disabled:opacity-30 flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Figma-Style Stops Rows: [0%] [■ FFFFFF  100 %] [—] */}
          <div className="space-y-1 max-h-40 overflow-y-auto sym-scroll pr-0.5">
            {stops.map((st, idx) => {
              const isSel = idx === safeSel;
              const hexClean = st.color.replace('#', '').toUpperCase();
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex items-center gap-1 p-1 rounded-xl transition cursor-pointer ${
                    isSel ? 'bg-[#58EEFF]/20 ring-1 ring-[#58EEFF]/50' : 'hover:bg-black/[0.04]'
                  }`}
                >
                  {/* Position % */}
                  <div className="flex items-center bg-black/[0.07] rounded-lg px-1.5 h-7 w-[44px] shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={st.offset}
                      onChange={(e) => updateStop(idx, { offset: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                      className="w-full bg-transparent text-[10px] font-mono outline-none text-right"
                    />
                    <span className="text-[9px] opacity-60">%</span>
                  </div>

                  {/* Color Swatch + HEX + Opacity % */}
                  <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-black/[0.07] rounded-lg px-1.5 h-7">
                    <ColorWheelButton
                      value={st.color}
                      onChange={(hex) => updateStop(idx, { color: hex })}
                      title="Pick gradient stop colour"
                      className="w-4 h-4 rounded-[4px] border border-black/20 shrink-0 cursor-pointer sym-checker"
                      swatchStyle={{ backgroundColor: hexToRgba(st.color, st.opacity) }}
                    />
                    <input
                      value={hexClean}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
                        if (raw.length === 6) updateStop(idx, { color: `#${raw.toUpperCase()}` });
                      }}
                      placeholder="FFFFFF"
                      className="w-12 min-w-0 flex-1 bg-transparent font-mono text-[10px] outline-none uppercase"
                    />
                    <div className="flex items-center border-l border-black/10 pl-1.5 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={st.opacity ?? 100}
                        onChange={(e) => updateStop(idx, { opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                        className="w-7 bg-transparent font-mono text-[10px] outline-none text-right"
                      />
                      <span className="text-[9px] opacity-60">%</span>
                    </div>
                  </div>

                  {/* Remove Stop (—) */}
                  <button
                    type="button"
                    disabled={stops.length <= 2}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeStop(idx);
                    }}
                    title="Remove stop"
                    className="w-6 h-6 rounded-full hover:bg-rose-500/20 hover:text-rose-500 disabled:opacity-25 flex items-center justify-center shrink-0"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Linear Angle Control */}
          {value.type === 'linear' && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[#8b95a5] w-11 text-[10px]">Angle</span>
              <input
                type="range"
                min={-180}
                max={180}
                value={value.angle}
                onChange={(e) => emit(value.type, Number(e.target.value), stops)}
                className="sym-slider flex-1"
              />
              <span className="font-mono text-[10px] w-8 text-right">{value.angle}°</span>
            </div>
          )}
        </>
      ) : (
        /* Libraries Tab: Saved + Built-in Presets */
        <div className="space-y-2">
          <button
            type="button"
            onClick={saveToLibrary}
            className="w-full h-7 rounded-full bg-[#58EEFF] text-[#06141a] text-[10.5px] font-medium flex items-center justify-center gap-1 active:scale-95 transition"
          >
            <Plus className="w-3 h-3" /> Save Current Gradient
          </button>
          <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto sym-scroll pr-0.5">
            {[...customPresets, ...BUILTIN_PRESETS].map((pre) => {
              const sorted = pre.stops.slice().sort((a, b) => a.offset - b.offset);
              const bg = pre.type === 'radial'
                ? `radial-gradient(circle, ${sorted.map((s) => `${hexToRgba(s.color, s.opacity)} ${s.offset}%`).join(', ')})`
                : `linear-gradient(${pre.angle}deg, ${sorted.map((s) => `${hexToRgba(s.color, s.opacity)} ${s.offset}%`).join(', ')})`;
              return (
                <div
                  key={pre.id}
                  className="group relative rounded-xl p-1 bg-black/[0.06] hover:bg-black/[0.12] cursor-pointer transition"
                  onClick={() => {
                    emit(pre.type, pre.angle, pre.stops.map((s) => ({ ...s })));
                    setTab('custom');
                  }}
                >
                  <div className="w-full h-8 rounded-lg sym-checker overflow-hidden border border-black/10">
                    <div className="w-full h-full" style={{ background: bg }} />
                  </div>
                  <div className="text-[9.5px] truncate px-0.5 pt-0.5 font-medium">{pre.label}</div>
                  {pre.custom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deletePreset(pre.id);
                      }}
                      className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
