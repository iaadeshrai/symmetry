import React from 'react';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';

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

  return (
    <div className="space-y-3">
      {/* Drop Shadow */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs font-medium text-white">Drop Shadow</span>
          <input
            type="checkbox"
            checked={layer.fx.shadowEnabled}
            onChange={(e) => updateFx({ shadowEnabled: e.target.checked })}
            className="accent-[#58EEFF] w-4 h-4"
          />
        </label>
        {layer.fx.shadowEnabled && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-10">Blur</span>
              <input type="range" min={0} max={60} value={layer.fx.shadowBlur} onChange={(e) => updateFx({ shadowBlur: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-7 text-right">{layer.fx.shadowBlur}</span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              <span className="text-[#8b95a5] w-10">Offset</span>
              <input type="range" min={-40} max={40} value={layer.fx.shadowY} onChange={(e) => updateFx({ shadowY: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-7 text-right">{layer.fx.shadowY}</span>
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
              <input type="range" min={0} max={48} value={layer.fx.glowBlur} onChange={(e) => updateFx({ glowBlur: Number(e.target.value) })} className="sym-slider flex-1" />
              <span className="font-mono text-white w-7 text-right">{layer.fx.glowBlur}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {['#58EEFF', '#38bdf8', '#4ade80', '#facc15', '#ECE9DA'].map((c) => (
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
            <input type="range" min={0} max={24} value={layer.fx.blurRadius} onChange={(e) => updateFx({ blurRadius: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono text-white w-7 text-right">{layer.fx.blurRadius}</span>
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
          <span className="font-mono text-white w-8 text-right">{layer.fx.hueRotate ?? 0}°</span>
        </div>
      </div>
    </div>
  );
};
