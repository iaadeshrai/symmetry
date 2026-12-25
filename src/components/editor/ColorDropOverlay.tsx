import React, { useEffect } from 'react';
import { useSymmetryStore } from '../../state/useSymmetryStore';

/**
 * Procreate-style ColorDrop overlay:
 * While dragging any colour swatch onto the canvas, renders a glossy liquid glass colour orb
 * under the pointer and hit-tests the SVG layer (or artboard background) on release.
 */
export const ColorDropOverlay: React.FC = () => {
  const { colorDrag, moveColorDrag, dropColorOnTarget, cancelColorDrag } = useSymmetryStore();

  useEffect(() => {
    if (!colorDrag) return;

    const onMove = (e: PointerEvent) => {
      moveColorDrag(e.clientX, e.clientY);
    };

    const onUp = (e: PointerEvent) => {
      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      let hitLayerId: string | null = null;
      let hitArtboard = false;

      for (const el of elements) {
        if (el.getAttribute('data-sym-drop-orb') === 'true') continue;
        const lyrNode = el.closest('[data-sym-layer-id]');
        if (lyrNode) {
          hitLayerId = lyrNode.getAttribute('data-sym-layer-id');
          break;
        }
        if (el.closest('[data-sym-artboard="true"]')) {
          hitArtboard = true;
          break;
        }
      }

      if (hitLayerId || hitArtboard) {
        dropColorOnTarget(hitLayerId, hitArtboard);
      } else {
        cancelColorDrag();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', cancelColorDrag);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', cancelColorDrag);
    };
  }, [colorDrag, moveColorDrag, dropColorOnTarget, cancelColorDrag]);

  if (!colorDrag) return null;

  return (
    <div
      data-sym-drop-orb="true"
      className="fixed z-[100] pointer-events-none -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
      style={{ left: `${colorDrag.x}px`, top: `${colorDrag.y}px` }}
    >
      <div
        className="w-12 h-12 rounded-full border-2 border-white/90"
        style={{
          backgroundColor: colorDrag.hex,
          boxShadow: `0 10px 28px rgba(0,0,0,0.45), 0 0 0 3px ${colorDrag.hex}44, inset 2px 2px 4px rgba(255,255,255,0.65), inset -3px -4px 8px rgba(0,0,0,0.25)`,
        }}
      />
      <span className="sym-dock px-2 py-0.5 rounded-full text-[9.5px] font-mono">
        Drop {colorDrag.hex}
      </span>
    </div>
  );
};
