import React, { useEffect, useRef } from 'react';
import { clamp } from '../../types/color';

type HsvColor = { h: number; s: number; v: number };

/** Fong's analytical Elliptical Grid mapping: Square [-1..1] <-> Unit Disc (r <= 1) */
export function squareToDisc(u: number, v: number): { dx: number; dy: number } {
  const dx = u * Math.sqrt(Math.max(0, 1 - (v * v) / 2));
  const dy = v * Math.sqrt(Math.max(0, 1 - (u * u) / 2));
  return { dx, dy };
}

export function discToSquare(dx: number, dy: number): { u: number; v: number } {
  const r = Math.hypot(dx, dy);
  if (r > 1) {
    dx /= r;
    dy /= r;
  }
  const u2 = dx * dx;
  const v2 = dy * dy;
  const s2 = 2 * Math.SQRT2;
  const u =
    0.5 * Math.sqrt(Math.max(0, 2 + u2 - v2 + s2 * dx)) -
    0.5 * Math.sqrt(Math.max(0, 2 + u2 - v2 - s2 * dx));
  const v =
    0.5 * Math.sqrt(Math.max(0, 2 - u2 + v2 + s2 * dy)) -
    0.5 * Math.sqrt(Math.max(0, 2 - u2 + v2 - s2 * dy));
  return { u: clamp(u, -1, 1), v: clamp(v, -1, 1) };
}

function hsvToRgbBytes(h: number, s: number, v: number): [number, number, number] {
  const c = v * s;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0, g1 = 0, b1 = 0;
  if (hp < 1) { r1 = c; g1 = x; }
  else if (hp < 2) { r1 = x; g1 = c; }
  else if (hp < 3) { g1 = c; b1 = x; }
  else if (hp < 4) { g1 = x; b1 = c; }
  else if (hp < 5) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }
  const m = v - c;
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

interface SvDiscCanvasProps {
  hue: number;
  hsv: HsvColor;
  size?: number;
  safeHex: string;
  onChange: (next: HsvColor, commit: boolean) => void;
}

/**
 * Pixel-accurate Circular Saturation/Value Disc using Fong's Elliptical Square<->Disc mapping.
 * Ensures top-left rim reaches TRUE #FFFFFF (S=0%, V=100%), top-right reaches TRUE pure Hue (S=100%, V=100%),
 * and bottom rim reaches TRUE #000000 (V=0%) with ZERO clipped corners!
 */
export const SvDiscCanvas: React.FC<SvDiscCanvasProps> = ({
  hue,
  hsv,
  size = 124,
  safeHex,
  onChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size / 2;

    for (let py = 0; py < size; py++) {
      const dy = (py + 0.5 - half) / half;
      for (let px = 0; px < size; px++) {
        const dx = (px + 0.5 - half) / half;
        const dist = Math.hypot(dx, dy);
        const idx = (py * size + px) * 4;
        if (dist > 1.008) {
          data[idx + 3] = 0;
          continue;
        }
        const { u, v } = discToSquare(dx, dy);
        const s = clamp((u + 1) / 2, 0, 1);
        const val = clamp((1 - v) / 2, 0, 1);
        const [r, g, b] = hsvToRgbBytes(hue, s, val);
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        // Soft anti-aliased edge
        const alpha = dist > 0.992 ? Math.max(0, 1 - (dist - 0.992) / 0.016) : 1;
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [hue, size]);

  const pickAt = (e: React.PointerEvent, commit: boolean) => {
    const el = canvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let dx = (e.clientX - rect.left) / (rect.width / 2) - 1;
    let dy = (e.clientY - rect.top) / (rect.height / 2) - 1;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      dx /= dist;
      dy /= dist;
    }
    const { u, v } = discToSquare(dx, dy);
    const s = clamp((u + 1) / 2, 0, 1);
    const val = clamp((1 - v) / 2, 0, 1);
    // Snap cleanly to pure white/black near exact extreme corners for effortless precision
    const finalS = s < 0.03 ? 0 : s > 0.97 ? 1 : s;
    const finalV = val > 0.97 ? 1 : val < 0.03 ? 0 : val;
    onChange({ h: hue, s: finalS, v: finalV }, commit);
  };

  // Compute exact thumb position on the disc from current HSV
  const u = hsv.s * 2 - 1;
  const v = (1 - hsv.v) * 2 - 1;
  const { dx, dy } = squareToDisc(u, v);
  const knobLeft = `${(dx * 0.5 + 0.5) * 100}%`;
  const knobTop = `${(dy * 0.5 + 0.5) * 100}%`;

  return (
    <div
      className="absolute rounded-full cursor-crosshair select-none touch-none shadow-inner border border-black/15"
      style={{ width: size, height: size }}
    >
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        onPointerDown={(e) => {
          e.stopPropagation();
          draggingRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pickAt(e, false);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) pickAt(e, false);
        }}
        onPointerUp={(e) => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          pickAt(e, true);
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="w-full h-full rounded-full block"
      />
      <span
        className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white shadow-[0_1px_5px_rgba(0,0,0,0.65)] pointer-events-none"
        style={{ left: knobLeft, top: knobTop, backgroundColor: safeHex }}
      />
    </div>
  );
};
