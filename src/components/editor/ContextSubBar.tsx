import React, { useRef, useState } from 'react';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DraggableBox } from './DraggableBox';
import { ColorWheelPopover } from '../panels/ColorWheelButton';

interface PillSliderProps {
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (val: number) => void;
  onDragState: (active: boolean) => void;
}

/** Exact Uploaded Reference Vertical Slider: thin 6px track, live #94FF9B fill, clear circular Liquid Glass lens thumb */
const VerticalPillSlider: React.FC<PillSliderProps> = ({
  value,
  min,
  max,
  label,
  onChange,
  onDragState,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const fillPct = Math.max(0, Math.min(100, pct * 100));
  // 132px track minus 32px circular glass lens thumb = 100px vertical travel
  const thumbTop = (1 - pct) * 100;

  const updateFromClientY = (clientY: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = 1 - (clientY - rect.top - 16) / (rect.height - 32);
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
      {/* Thin 6px track with live #94FF9B vertical fill visible cleanly through the clear glass lens */}
      <span className="sym-pill-track">
        <span className="sym-pill-fill" style={{ height: `${fillPct}%` }} />
      </span>

      {/* Clear Refractive Circular Liquid Glass Lens Thumb */}
      <span className="sym-pill-thumb" style={{ top: `${thumbTop}px` }} />
    </div>
  );
};

export const ContextSubBar: React.FC = () => {
  const {
    primaryColor,
    strokeColor,
    activeColorTarget,
    setActiveColorTarget,
    applyColor,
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
  const [wheelTarget, setWheelTarget] = useState<'fill' | 'stroke' | null>(null);
  const [wheelAnchor, setWheelAnchor] = useState<DOMRect | null>(null);
  const fillOrbRef = useRef<HTMLButtonElement>(null);
  const strokeOrbRef = useRef<HTMLButtonElement>(null);
  const chipRef = useRef<{ hex: string; x: number; y: number; started: boolean } | null>(null);

  const beginColorDrop = (hex: string, e: React.PointerEvent) => {
    chipRef.current = { hex, x: e.clientX, y: e.clientY, started: false };
  };

  const moveColorDrop = (e: React.PointerEvent) => {
    const c = chipRef.current;
    if (!c || c.started || !c.hex || c.hex === 'none') return;
    if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > 7) {
      c.started = true;
      setWheelTarget(null);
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
      className="fixed left-[68px] top-[76px] z-30 flex items-start gap-2.5"
    >
      <div className="flex flex-col items-center gap-2.5 animate-sym-slide-left">
        {/* Capsule 1: Single Rounded Glass Pill holding Fill Orb (#94FF9B) + Thick Black Hollow Stroke Ring */}
        <div className="sym-glass-frame sym-drag-handle rounded-full p-[5px] flex flex-col items-center gap-[5px]">
          <button
            ref={fillOrbRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              beginColorDrop(primaryColor, e);
            }}
            onPointerMove={moveColorDrop}
            onPointerUp={() => endColorDrop(() => {
              setActiveColorTarget('fill');
              setWheelAnchor(fillOrbRef.current?.getBoundingClientRect() ?? null);
              setWheelTarget((t) => (t === 'fill' ? null : 'fill'));
            })}
            onPointerCancel={() => { chipRef.current = null; }}
            title="Fill Color · Tap for Wheel · Drag to ColorDrop!"
            className={`w-[32px] h-[32px] rounded-full transition hover:scale-105 cursor-grab active:cursor-grabbing touch-none ${
              activeColorTarget === 'fill' ? 'ring-2 ring-[#94FF9B]/55' : ''
            }`}
            style={{
              backgroundColor: primaryColor === 'none' ? 'transparent' : primaryColor,
              border: primaryColor === 'none' ? '2px dashed rgba(244,63,94,0.85)' : 'none',
            }}
          />

          <button
            ref={strokeOrbRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              beginColorDrop(strokeColor, e);
            }}
            onPointerMove={moveColorDrop}
            onPointerUp={() => endColorDrop(() => {
              setActiveColorTarget('stroke');
              setWheelAnchor(strokeOrbRef.current?.getBoundingClientRect() ?? null);
              setWheelTarget((t) => (t === 'stroke' ? null : 'stroke'));
            })}
            onPointerCancel={() => { chipRef.current = null; }}
            title="Stroke Color · Tap for Wheel · Drag to ColorDrop!"
            className={`relative w-[32px] h-[32px] rounded-full transition hover:scale-105 cursor-grab active:cursor-grabbing touch-none flex items-center justify-center ${
              activeColorTarget === 'stroke' ? 'ring-2 ring-[#94FF9B]/55' : ''
            }`}
            style={{
              backgroundColor: strokeColor === 'none' ? 'transparent' : strokeColor,
              border: strokeColor === 'none' ? '2px dashed rgba(244,63,94,0.85)' : 'none',
            }}
          >
            {strokeColor === 'none' ? (
              <span className="block w-4 h-[1.5px] bg-rose-500 rotate-45 rounded-full pointer-events-none" />
            ) : (
              <span className="w-[15px] h-[15px] rounded-full bg-white pointer-events-none" />
            )}
          </button>

          <ColorWheelPopover
            open={wheelTarget !== null}
            anchorRect={wheelAnchor}
            value={wheelTarget === 'stroke' ? strokeColor : primaryColor}
            title={wheelTarget === 'stroke' ? 'Stroke Color' : 'Fill Color'}
            onChange={(hex) => applyColor(hex, wheelTarget ?? 'fill')}
            onClose={() => setWheelTarget(null)}
            onClearNone={() => applyColor('none', wheelTarget ?? 'fill', true)}
            onOpenFullPanel={() => openPanel('colour')}
          />
        </div>

        {/* Capsule 2: Single Tall Continuous Glass Pill enclosing BOTH Thin Vertical #94FF9B Sliders */}
        <div className="sym-glass-frame rounded-full py-3.5 px-[2px] flex flex-col items-center gap-4">
          <VerticalPillSlider
            value={strokeWidth}
            min={1}
            max={400}
            label={`Brush Size (${strokeWidth} pt)`}
            onChange={setStrokeWidth}
            onDragState={(active) => setHudMode(active ? 'size' : null)}
          />
          <VerticalPillSlider
            value={brushOpacity}
            min={10}
            max={100}
            label={`Opacity (${brushOpacity}%)`}
            onChange={setBrushOpacity}
            onDragState={(active) => setHudMode(active ? 'opacity' : null)}
          />
        </div>
      </div>

      {/* Live Procreate Floating Glass Size / Opacity Preview Card */}
      {hudMode && (
        <div className="sym-panel w-[150px] h-[138px] mt-24 rounded-[26px] p-3.5 flex flex-col items-center justify-between pointer-events-none animate-sym-pop">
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
                backgroundColor: primaryColor === 'none' ? '#94FF9B' : primaryColor,
                opacity: brushOpacity / 100,
              }}
            />
          </div>
        </div>
      )}
    </DraggableBox>
  );
};
