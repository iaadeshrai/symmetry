import React, { useRef } from 'react';
import type { Point2D } from '../../types/symmetry';

interface DraggableBoxProps {
  offset: Point2D;
  onChange: (next: Point2D) => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Pointer-Event draggable wrapper for floating glass toolbars/docks/panels.
 * Drag starts ONLY from an element with class `.sym-drag-handle` and ignores interactive controls.
 */
export const DraggableBox: React.FC<DraggableBoxProps> = ({
  offset,
  onChange,
  className = '',
  style,
  children,
}) => {
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.sym-drag-handle')) return;
    if (target.closest('button, input, select, textarea, a')) return;
    e.stopPropagation();
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    onChange({
      x: d.ox + (e.clientX - d.sx),
      y: d.oy + (e.clientY - d.sy),
    });
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className={className}
      style={{
        ...style,
        transform: `${style?.transform ? style.transform + ' ' : ''}translate(${offset.x}px, ${offset.y}px)`,
      }}
    >
      {children}
    </div>
  );
};
