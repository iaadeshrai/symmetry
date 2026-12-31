import React from 'react';
import { RotateCcw } from '../icons';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { ColorWheelButton } from './ColorWheelButton';

export const FxPanel: React.FC = () => {
  const { docs, activeDocId, selectedLayerId, updateLayer } = useSymmetryStore();
  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

  if (!layer) {
    return <div className="text-xs text-[#8b95a5] py-8 text-center">Select a layer to edit live FX.</div>;
  }

  const updateFx = (patch: Partial<typeof layer.fx>) => {
    updateLayer(layer.id, { fx: { ...layer.fx, ...patch } });
  };

  // Derive polar Angle (-180..+180 deg) & Distance (0..120 px) from shadowX / shadowY
  const sx = layer.fx.shadowX ?? 0;
  const sy = layer.fx.shadowY ?? 0;
  const distance = Math.round(Math.hypot(sx, sy));
  const angleDeg = distance === 0 ? 90 : Math.round((Math.atan2(sy, sx) * 180) / Math.PI);

  const setPolarShadow = (nextAngleDeg: number, nextDist: number) => {
    const rad = (nextAngleDeg * Math.PI) / 180;
    updateFx({
      shadowX: Math.round(Math.cos(rad) * nextDist),
      shadowY: Math.round(Math.sin(rad) * nextDist),
    });
  };

  const handleDialPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const deg = Math.round((Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI);
    setPolarShadow(deg, Math.max(4, distance || 12));
  };

  const fmtSigned = (n: number) => (n > 0 ? `+${n}` : `${n}`);

  return (
    <div className="space-y-3">
      {/* Affinity iPad Video (lLqNJ7Tx-ZI): 1-Tap Sticker / Badge Outline */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">Sticker Outline</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                updateLayer(layer.id, {
                  stroke: {
                    ...layer.stroke,
                    color: '#FFFFFF',
                    width: Math.max(10, layer.stroke.width || 12),
                    join: 'round',
                    cap: 'round',
                  },
                  fx: {
                    ...layer.fx,
                    shadowEnabled: true,
                    shadowX: 0,
                    shadowY: 8,
                    shadowBlur: 18,
                  },
                });
              }}
              className="h-6 px-2.5 rounded-full sym-brush-active text-[10px] font-semibold transition active:scale-95"
            >
              + Badge
            </button>
            {layer.stroke.width > 0 && (
              <button
                type="button"
                onClick={() => updateLayer(layer.id, { stroke: { ...layer.stroke, color: 'none', width: 0 } })}
                className="h-6 px-2 rounded-full sym-brush-cat text-[10px] transition"
              >
                Off
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <ColorWheelButton
            value={layer.stroke.color === 'none' ? '#FFFFFF' : layer.stroke.color}
            onChange={(hex) =>
              updateLayer(layer.id, {
                stroke: { ...layer.stroke, color: hex, width: Math.max(4, layer.stroke.width || 10), join: 'round', cap: 'round' },
              })
            }
            title="Sticker Outline Color"
            className="w-6 h-6 rounded-full border border-black/20 shrink-0 cursor-pointer"
          />
          <input
            type="range"
            min={0}
            max={40}
            value={Math.round(layer.stroke.width || 0)}
            onChange={(e) => {
              const w = Number(e.target.value);
              updateLayer(layer.id, {
                stroke: {
                  ...layer.stroke,
                  color: w === 0 ? 'none' : (layer.stroke.color === 'none' ? '#FFFFFF' : layer.stroke.color),
                  width: w,
                  join: 'round',
                  cap: 'round',
                },
              });
            }}
            className="sym-slider flex-1"
          />
          <span className="font-mono w-9 text-right">{Math.round(layer.stroke.width || 0)}px</span>
        </div>
      </div>

      {/* Drop Shadow with Live Angle Dial + X / Y (- / +) + Distance + Blur */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={layer.fx.shadowEnabled}
              onChange={(e) => updateFx({ shadowEnabled: e.target.checked })}
              style={{ accentColor: 'var(--sym-primary)' }}
              className="w-4 h-4"
            />
            <span className="text-xs font-medium">Drop Shadow</span>
          </label>
          {layer.fx.shadowEnabled && (
            <button
              onClick={() => updateFx({ shadowX: 0, shadowY: 8, shadowBlur: 18 })}
              title="Reset Shadow"
              className="text-[10px] hover:opacity-80 flex items-center gap-1"
              style={{ color: 'var(--sym-primary)' }}
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>

        {layer.fx.shadowEnabled && (
          <div className="space-y-2.5">
            {/* Interactive Polar Angle Dial + Angle / Distance Readout */}
            <div className="flex items-center gap-3">
              <div
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  handleDialPointer(e);
                }}
                onPointerMove={(e) => {
                  if (e.buttons === 1) handleDialPointer(e);
                }}
                title="Drag to rotate shadow angle (-180° to +180°)"
                className="relative w-14 h-14 rounded-full bg-black/20 border border-white/20 flex items-center justify-center shrink-0 cursor-crosshair touch-none select-none"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                <span
                  className="absolute left-1/2 top-1/2 h-[2.5px] w-[22px] origin-left rounded-full pointer-events-none"
                  style={{ backgroundColor: 'var(--sym-primary)', transform: `translateY(-50%) rotate(${angleDeg}deg)` }}
                />
              </div>

              <div className="flex-1 space-y-1.5 text-[10.5px]">
                <div className="flex items-center gap-2">
                  <span className="text-[#8b95a5] w-10">Angle</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={angleDeg}
                    onChange={(e) => setPolarShadow(Number(e.target.value), Math.max(2, distance || 12))}
                    className="sym-slider flex-1"
                  />
                  <span className="font-mono text-white w-10 text-right">{fmtSigned(angleDeg)}°</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#8b95a5] w-10">Dist</span>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    value={Math.min(120, distance)}
                    onChange={(e) => setPolarShadow(angleDeg, Number(e.target.value))}
                    className="sym-slider flex-1"
                  />
                  <span className="font-mono text-white w-10 text-right">{distance}px</span>
                </div>
              </div>
            </div>

            {/* Direct X (- / +) & Y (- / +) Offset Controls */}
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-10">X ±</span>
              <input
                type="range"
                min={-100}
                max={100}
                value={sx}
                onChange={(e) => updateFx({ shadowX: Number(e.target.value) })}
                className="sym-slider flex-1"
              />
              <input
                type="number"
                min={-100}
                max={100}
                value={sx}
                onChange={(e) => updateFx({ shadowX: Math.max(-100, Math.min(100, Number(e.target.value) || 0)) })}
                className="w-12 h-6 px-1 rounded-full bg-black/15 font-mono text-[10px] text-center outline-none"
              />
            </div>

            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-10">Y ±</span>
              <input
                type="range"
                min={-100}
                max={100}
                value={sy}
                onChange={(e) => updateFx({ shadowY: Number(e.target.value) })}
                className="sym-slider flex-1"
              />
              <input
                type="number"
                min={-100}
                max={100}
                value={sy}
                onChange={(e) => updateFx({ shadowY: Math.max(-100, Math.min(100, Number(e.target.value) || 0)) })}
                className="w-12 h-6 px-1 rounded-full bg-black/15 font-mono text-[10px] text-center outline-none"
              />
            </div>

            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-10">Blur</span>
              <input
                type="range"
                min={0}
                max={100}
                value={layer.fx.shadowBlur}
                onChange={(e) => updateFx({ shadowBlur: Number(e.target.value) })}
                className="sym-slider flex-1"
              />
              <span className="font-mono text-white w-10 text-right">{layer.fx.shadowBlur}px</span>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[10px] text-[#8b95a5]">Shadow Color</span>
              <div className="flex items-center gap-1.5">
                {['rgba(0,0,0,0.55)', '#0055FF', '#0d1117', '#58EEFF'].map((c) => (
                  <button
                    key={c}
                    onClick={() => updateFx({ shadowColor: c })}
                    className={`w-5 h-5 rounded-full border ${layer.fx.shadowColor === c ? 'border-white scale-110' : 'border-white/25'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <ColorWheelButton
                  value={layer.fx.shadowColor.startsWith('#') ? layer.fx.shadowColor : '#000000'}
                  onChange={(hex) => updateFx({ shadowColor: hex })}
                  rainbow
                  title="Pick Shadow Color"
                  className="w-5 h-5 rounded-full border border-white/30 cursor-pointer shrink-0"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Outer Glow */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs font-medium text-white">Outer Glow</span>
          <input
            type="checkbox"
            checked={layer.fx.glowEnabled}
            onChange={(e) => updateFx({ glowEnabled: e.target.checked })}
            className="accent-[#58EEFF] w-4 h-4"
          />
        </label>
        {layer.fx.glowEnabled && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-10">Radius</span>
              <input type="range" min={0} max={80} value={layer.fx.glowBlur} onChange={(e) => updateFx({ glowBlur: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-8 text-right">{layer.fx.glowBlur}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {['#58EEFF', '#0055FF', '#38bdf8', '#4ade80', '#facc15', '#ECE9DA'].map((c) => (
                <button
                  key={c}
                  onClick={() => updateFx({ glowColor: c })}
                  className={`w-6 h-6 rounded-full border ${layer.fx.glowColor === c ? 'border-white scale-110' : 'border-white/20'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Gaussian Blur */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs font-medium text-white">Gaussian Blur</span>
          <input
            type="checkbox"
            checked={layer.fx.blurEnabled}
            onChange={(e) => updateFx({ blurEnabled: e.target.checked })}
            className="accent-[#58EEFF] w-4 h-4"
          />
        </label>
        {layer.fx.blurEnabled && (
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-10">Blur</span>
            <input type="range" min={0} max={40} value={layer.fx.blurRadius} onChange={(e) => updateFx({ blurRadius: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono text-white w-8 text-right">{layer.fx.blurRadius}</span>
          </div>
        )}
      </div>

      {/* Non-Destructive Color Balance / Vibrance */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-white">Adjustments</span>
          <button
            onClick={() => updateFx({ brightness: 100, contrast: 100, saturate: 100, hueRotate: 0 })}
            className="text-[10px] text-[#58EEFF] hover:text-white transition"
          >
            Reset
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-14">Bright</span>
          <input type="range" min={50} max={150} value={layer.fx.brightness ?? 100} onChange={(e) => updateFx({ brightness: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-8 text-right">{layer.fx.brightness ?? 100}%</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-14">Contrast</span>
          <input type="range" min={50} max={150} value={layer.fx.contrast ?? 100} onChange={(e) => updateFx({ contrast: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-8 text-right">{layer.fx.contrast ?? 100}%</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-14">Vibrance</span>
          <input type="range" min={0} max={200} value={layer.fx.saturate ?? 100} onChange={(e) => updateFx({ saturate: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-8 text-right">{layer.fx.saturate ?? 100}%</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="text-[#8b95a5] w-14">Hue</span>
          <input type="range" min={-180} max={180} value={layer.fx.hueRotate ?? 0} onChange={(e) => updateFx({ hueRotate: Number(e.target.value) })} className="sym-slider flex-1" />
          <span className="font-mono text-white w-8 text-right">{fmtSigned(layer.fx.hueRotate ?? 0)}°</span>
        </div>
      </div>
    </div>
  );
};
