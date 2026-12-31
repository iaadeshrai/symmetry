import React, { useRef, useState } from 'react';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { ArrowFatUp, Target } from '../icons';

/** Draggable Modifier Touch Ring — follows active Glass/Flat theme & UI Primary Color */
export const TouchRing: React.FC = () => {
  const { shiftLocked, toggleShiftLock } = useSymmetryStore();
  const [pos, setPos] = useState({ x: 124, y: 0 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  return (
    <button
      type="button"
      title={
        shiftLocked
          ? 'Shift Lock ON (proportional constrain) — tap to unlock, drag to move'
          : 'Modifier Touch Ring — tap to lock Shift / proportional constrain, drag to move'
      }
      aria-pressed={shiftLocked}
      onPointerDown={(e) => {
        dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d) return;
        const dx = e.clientX - d.sx;
        const dy = e.clientY - d.sy;
        if (Math.hypot(dx, dy) > 4) d.moved = true;
        setPos({ x: d.ox + dx, y: d.oy + dy });
      }}
      onPointerUp={() => {
        const d = dragRef.current;
        dragRef.current = null;
        if (d && !d.moved) {
          toggleShiftLock();
        }
      }}
      className="sym-glass-frame fixed bottom-8 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform duration-150 cursor-grab active:cursor-grabbing active:scale-95 touch-none p-1"
      style={{
        left: `${pos.x}px`,
        transform: `translateY(${pos.y}px)`,
      }}
    >
      <span
        className={`w-full h-full rounded-full flex items-center justify-center transition-colors duration-200 ${
          shiftLocked ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
        }`}
      >
        {shiftLocked ? (
          <ArrowFatUp className="w-[18px] h-[18px]" />
        ) : (
          <Target className="w-[19px] h-[19px]" />
        )}
      </span>
    </button>
  );
};
