import React from 'react';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';

export const StrokePanel: React.FC = () => {
  const { docs, activeDocId, selectedLayerId, strokeWidth, setStrokeWidth, updateLayer } = useSymmetryStore();
  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

  const currentWidth = layer ? layer.stroke.width : strokeWidth;

  return (
    <div className="space-y-4">
      <div className="sym-subcard rounded-2xl p-3 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#9aa5b5]">Stroke Width</span>
          <span className="font-mono text-white">{currentWidth.toFixed(1)} pt</span>
        </div>
        <input
          type="range"
          min={0}
          max={36}
          step={0.5}
          value={currentWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="sym-slider w-full"
        />
        <div className="flex items-center gap-1">
          {[0, 2, 4, 8, 16].map((w) => (
            <button
              key={w}
              onClick={() => setStrokeWidth(w)}
              className={`flex-1 h-7 rounded-md text-[10.5px] font-mono transition ${
                Math.abs(currentWidth - w) < 0.1
                  ? 'bg-[#58EEFF] text-white'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#cbd5e1]'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {layer && (
        <>
          <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
            <div className="text-[10.5px] uppercase tracking-wider text-[#8b95a5]">Line Cap</div>
            <div className="grid grid-cols-3 gap-1">
              {(['butt', 'round', 'square'] as const).map((cap) => (
                <button
                  key={cap}
                  onClick={() => updateLayer(layer.id, { stroke: { ...layer.stroke, cap } }, true, 'Stroke Cap')}
                  className={`h-8 rounded-lg text-[11px] capitalize transition ${
                    layer.stroke.cap === cap ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'
                  }`}
                >
                  {cap}
                </button>
              ))}
            </div>

            <div className="text-[10.5px] uppercase tracking-wider text-[#8b95a5] pt-1">Corner Join</div>
            <div className="grid grid-cols-3 gap-1">
              {(['miter', 'round', 'bevel'] as const).map((join) => (
                <button
                  key={join}
                  onClick={() => updateLayer(layer.id, { stroke: { ...layer.stroke, join } }, true, 'Stroke Join')}
                  className={`h-8 rounded-lg text-[11px] capitalize transition ${
                    layer.stroke.join === join ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'
                  }`}
                >
                  {join}
                </button>
              ))}
            </div>
          </div>

          <label className="sym-subcard rounded-2xl p-3 flex items-center justify-between cursor-pointer">
            <span className="text-xs text-white">Dashed Stroke</span>
            <input
              type="checkbox"
              checked={layer.stroke.dashed}
              onChange={(e) => updateLayer(layer.id, { stroke: { ...layer.stroke, dashed: e.target.checked } }, true, 'Dash Pattern')}
              className="accent-[#58EEFF] w-4 h-4"
            />
          </label>
        </>
      )}
    </div>
  );
};
