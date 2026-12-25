import React, { useRef, useState } from 'react';
import { useSymmetryStore } from '../../state/useSymmetryStore';

/** Draggable Touch / Modifier Ring matching the bottom-left circular puck in screenshots */
export const TouchRing: React.FC = () => {
  const { shiftLocked, toggleShiftLock } = useSymmetryStore();
  const [pos, setPos] = useState({ x: 124, y: 0 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  return (
    <button
      title="Modifier Touch Ring (tap to lock Shift / proportional constrain, drag to move)"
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
      className={`fixed bottom-8 z-30 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 cursor-grab active:cursor-grabbing touch-none ${
        shiftLocked
          ? 'bg-[#58EEFF]/70 backdrop-blur-[16px] border-[0.2px] border-white/80 shadow-[0_10px_28px_var(--sym-primary-glow),inset_1.5px_1.5px_1px_rgba(255,255,255,0.85),inset_-2px_-3px_10px_rgba(0,0,0,0.22)] scale-105 text-[#04161c]'
          : 'sym-touch-ring-idle bg-white/[0.10] backdrop-blur-[15px] saturate-200 border-[0.2px] border-white/45 shadow-[0_10px_26px_rgba(0,0,0,0.28),inset_1.5px_1.5px_1px_rgba(255,255,255,0.65),inset_-2.5px_-3.5px_10px_rgba(0,0,0,0.25),inset_2px_-1px_4px_rgba(88,238,255,0.22),inset_-2px_1px_4px_rgba(255,140,105,0.14)] text-white/80'
      }`}
      style={{
        left: `${pos.x}px`,
        transform: `translateY(${pos.y}px)`,
      }}
    >
      <span className={`text-[10px] font-mono tracking-wider ${shiftLocked ? 'text-white' : ''}`}>
        {shiftLocked ? '⇧' : '◎'}
      </span>
    </button>
  );
};
