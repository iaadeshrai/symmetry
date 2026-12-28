import React, { useRef, useState } from 'react';
import { GripHorizontal } from '../icons';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DraggableBox } from './DraggableBox';

interface PillSliderProps {
  value: number;
  min: number;
  max: number;
  showAccentDash?: boolean;
  label: string;
  onChange: (val: number) => void;
  onDragState: (active: boolean) => void;
}

/** Exact Procreate-style vertical capsule slider matching user's Reference Image 2 */
const VerticalPillSlider: React.FC<PillSliderProps> = ({
  value,
  min,
  max,
  showAccentDash = false,
  label,
  onChange,
  onDragState,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  // Thumb rides inside 120px track minus 28px thumb minus 4px padding = 88px travel
  const thumbTop = 2 + (1 - pct) * 88;
  const fillPct = Math.round(pct * 100);

  const updateFromClientY = (clientY: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = 1 - (clientY - rect.top - 15) / (rect.height - 30);
    const clamped = Math.max(0, Math.min(1, rel));
    const next = Math.round(min + clamped * (max - min));
    onChange(next);
  };

  return (
    <div
      ref={trackRef}
      title={label}
      className="sym-pill-slider select-none"
      onPointerDown={(e) => {
        draggingRef.current = true;
        onDragState(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientY(e.clientY);
      }}
      onPointerMove={(e) => {
        if (draggingRef.current) updateFromClientY(e.clientY);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
        onDragState(false);
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
        onDragState(false);
      }}
    >
      {/* Procreate live vertical level fill inside capsule */}
      <span
        className="absolute inset-x-[3px] bottom-[3px] rounded-full opacity-25 pointer-events-none transition-all duration-75"
        style={{
          height: `calc(${fillPct}% - 4px)`,
          minHeight: '6px',
          backgroundColor: 'var(--sym-primary)',
        }}
      />
      {/* Subtle Procreate center tick mark */}
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-[3px] rounded-full opacity-35 pointer-events-none"
        style={{ backgroundColor: 'var(--sym-text)' }}
      />
      {/* Full-circle sliding knob */}
      <span
        className="sym-pill-thumb"
        style={{ top: `${thumbTop}px` }}
      >
        {showAccentDash && (
          <span
            className="block w-2.5 h-[3px] rounded-full"
            style={{ backgroundColor: 'var(--sym-primary)' }}
          />
        )}
      </span>
    </div>
  );
};

export const ContextSubBar: React.FC = () => {
  const {
    primaryColor,
    strokeColor,
    activeColorTarget,
    setActiveColorTarget,
    strokeWidth,
    setStrokeWidth,
    brushOpacity,
    setBrushOpacity,
    startColorDrag,
    openPanel,
    floats,
    setFloatOffset,
  } = useSymmetryStore();

  const [hudMode, setHudMode] = useState<'size' | 'opacity' | null>(null);
  const chipRef = useRef<{ hex: string; x: number; y: number; started: boolean } | null>(null);

  const beginColorDrop = (hex: string, e: React.PointerEvent) => {
    if (!hex || hex === 'none') return;
    chipRef.current = { hex, x: e.clientX, y: e.clientY, started: false };
  };

  const moveColorDrop = (e: React.PointerEvent) => {
    const c = chipRef.current;
    if (!c || c.started) return;
    if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > 7) {
      c.started = true;
      startColorDrag(c.hex, e.clientX, e.clientY);
    }
  };

  const endColorDrop = (onTap: () => void) => {
    const c = chipRef.current;
    chipRef.current = null;
    if (c && !c.started) onTap();
  };

  return (
    <DraggableBox
      offset={floats.subBar}
      onChange={(p) => setFloatOffset('subBar', p)}
      className="fixed left-[64px] top-1/2 -translate-y-1/2 z-30 flex items-center gap-2.5"
    >
      <div className="flex flex-col items-center gap-2.5 animate-sym-slide-left">
        {/* Top compact ColorDrop swatch pill */}
        <div className="sym-dock w-[34px] rounded-full py-1.5 px-0.5 flex flex-col items-center gap-1.5">
          <div
            title="Drag sliders anywhere"
            className="sym-drag-handle w-6 h-3.5 rounded-full flex items-center justify-center opacity-55 hover:opacity-100"
          >
            <GripHorizontal className="w-3 h-3" />
          </div>
          <button
            onPointerDown={(e) => beginColorDrop(primaryColor, e)}
            onPointerMove={moveColorDrop}
            onPointerUp={() => endColorDrop(() => { setActiveColorTarget('fill'); openPanel('colour'); })}
            onPointerCancel={() => { chipRef.current = null; }}
            title="Fill Colour · Drag to ColorDrop!"
            className={`w-6 h-6 rounded-full border transition hover:scale-105 cursor-grab active:cursor-grabbing touch-none ${
              activeColorTarget === 'fill' ? 'ring-2 ring-[#58EEFF]/50 border-[#58EEFF]' : 'border-black/15'
            }`}
            style={{ backgroundColor: primaryColor === 'none' ? 'transparent' : primaryColor }}
          />
          <button
            onPointerDown={(e) => beginColorDrop(strokeColor, e)}
            onPointerMove={moveColorDrop}
            onPointerUp={() => endColorDrop(() => { setActiveColorTarget('stroke'); openPanel('colour'); })}
            onPointerCancel={() => { chipRef.current = null; }}
            title="Stroke Colour (hollow ring) · Drag to ColorDrop!"
            className={`relative w-6 h-6 rounded-full transition hover:scale-105 cursor-grab active:cursor-grabbing touch-none flex items-center justify-center bg-transparent ${
              activeColorTarget === 'stroke' ? 'ring-2 ring-[#58EEFF]/55' : ''
            }`}
            style={{
              border: strokeColor === 'none' ? '2px dashed rgba(244,63,94,0.85)' : `5px solid ${strokeColor}`,
            }}
          >
            {strokeColor === 'none' && (
              <span className="block w-4 h-[1.5px] bg-rose-500 rotate-45 rounded-full pointer-events-none" />
            )}
          </button>
        </div>

        {/* Procreate Image-2 Stacked Capsule Sliders: Size (top, 1-400pt) + Opacity (bottom) */}
        <div className="flex flex-col items-center gap-0.5">
          <VerticalPillSlider
            value={strokeWidth}
            min={1}
            max={400}
            showAccentDash
            label={`Brush Size (${strokeWidth} pt)`}
            onChange={setStrokeWidth}
            onDragState={(active) => setHudMode(active ? 'size' : null)}
          />
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full sym-dock leading-none">
            {strokeWidth}
          </span>
        </div>

        <div className="flex flex-col items-center gap-0.5">
          <VerticalPillSlider
            value={brushOpacity}
            min={10}
            max={100}
            label={`Opacity (${brushOpacity}%)`}
            onChange={setBrushOpacity}
            onDragState={(active) => setHudMode(active ? 'opacity' : null)}
          />
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full sym-dock leading-none">
            {brushOpacity}%
          </span>
        </div>
      </div>

      {/* Live Procreate Floating Glass Size / Opacity Preview Card */}
      {hudMode && (
        <div className="sym-panel w-[154px] h-[142px] rounded-[26px] p-3.5 flex flex-col items-center justify-between pointer-events-none animate-sym-pop">
          <div className="w-full flex items-center justify-between text-[12px]">
            <span className="font-semibold">{hudMode === 'size' ? 'Size' : 'Opacity'}</span>
            <span className="font-mono text-[#58EEFF]">
              {hudMode === 'size' ? `${strokeWidth} pt` : `${brushOpacity}%`}
            </span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <div
              className="rounded-full transition-all duration-100"
              style={{
                width: `${Math.max(10, Math.min(82, 10 + (strokeWidth / 400) * 72))}px`,
                height: `${Math.max(10, Math.min(82, 10 + (strokeWidth / 400) * 72))}px`,
                backgroundColor: primaryColor === 'none' ? '#58EEFF' : primaryColor,
                opacity: brushOpacity / 100,
              }}
            />
          </div>
        </div>
      )}
    </DraggableBox>
  );
};
