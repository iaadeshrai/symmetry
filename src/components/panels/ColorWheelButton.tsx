import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { hexToHsv, hsvToHex, isValidHex } from '../../types/color';
import { X } from '../icons';
import { SvDiscCanvas } from './SvDiscCanvas';

const QUICK_SWATCHES = ['#FFFFFF', '#0F172A', '#94FF9B', '#0055FF', '#58EEFF', '#F43F5E', '#FACC15'];

interface ColorWheelButtonProps {
  value: string;
  onChange: (hex: string) => void;
  title?: string;
  className?: string;
  rainbow?: boolean;
  swatchStyle?: React.CSSProperties;
}

export interface ColorWheelPopoverProps {
  open: boolean;
  anchorRect: DOMRect | null;
  value: string;
  title?: string;
  onChange: (hex: string) => void;
  onClose: () => void;
  onOpenFullPanel?: () => void;
  onClearNone?: () => void;
}

export const ColorWheelPopover: React.FC<ColorWheelPopoverProps> = ({
  open,
  anchorRect,
  value,
  title = 'Color Picker',
  onChange,
  onClose,
  onOpenFullPanel,
  onClearNone,
}) => {
  const safeVal = /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : '#0055FF';
  const [hsv, setHsv] = useState(() => hexToHsv(safeVal));
  const [hexDraft, setHexDraft] = useState(safeVal);
  const popRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef<'hue' | null>(null);

  useEffect(() => {
    if (draggingRef.current) return;
    setHsv((prev) => {
      const parsed = hexToHsv(safeVal);
      if (parsed.s < 0.01 || parsed.v < 0.01) return { ...parsed, h: prev.h };
      return parsed;
    });
    setHexDraft(safeVal);
  }, [safeVal]);

  useEffect(() => {
    if (!open) return;
    const canvas = wheelRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 4;
    const innerR = outerR - 22;
    ctx.clearRect(0, 0, size, size);

    for (let deg = 0; deg < 360; deg += 1) {
      const a0 = ((deg - 0.8) * Math.PI) / 180;
      const a1 = ((deg + 1.2) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, (outerR + innerR) / 2, a0, a1);
      ctx.lineWidth = outerR - innerR;
      ctx.strokeStyle = `hsl(${deg}, 100%, 50%)`;
      ctx.stroke();
    }

    const hRad = (hsv.h * Math.PI) / 180;
    const midR = (outerR + innerR) / 2;
    const kx = cx + Math.cos(hRad) * midR;
    const ky = cy + Math.sin(hRad) * midR;
    ctx.beginPath();
    ctx.arc(kx, ky, 9, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${hsv.h}, 100%, 50%)`;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }, [hsv.h, open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (popRef.current?.contains(e.target as Node)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const popW = 236;
  const popH = onOpenFullPanel || onClearNone ? 344 : 312;
  let left = 120;
  let top = 120;
  if (anchorRect) {
    left = anchorRect.left - popW - 12;
    if (left < 12) left = Math.min(window.innerWidth - popW - 12, anchorRect.right + 12);
    if (left < 12) left = Math.max(12, Math.round((window.innerWidth - popW) / 2));
    top = Math.max(12, Math.min(window.innerHeight - popH - 12, anchorRect.top - 24));
  }

  const applyHsv = (next: { h: number; s: number; v: number }) => {
    setHsv(next);
    const hex = hsvToHex(next).toUpperCase();
    setHexDraft(hex);
    onChange(hex);
  };

  const updateHue = (e: React.PointerEvent) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    applyHsv({ ...hsv, h: deg });
  };

  return createPortal(
    <div
      ref={popRef}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed z-[90] w-[236px] sym-panel rounded-[26px] p-3.5 space-y-2.5 animate-sym-pop shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
      style={{ left, top }}
    >
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: safeVal }} />
          <span className="text-[11px] font-semibold">{title}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-6 h-6 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div className="relative w-[198px] h-[198px] mx-auto flex items-center justify-center select-none touch-none">
        <canvas
          ref={wheelRef}
          width={198}
          height={198}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const dist = Math.hypot(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2);
            if (dist >= 64) {
              draggingRef.current = 'hue';
              e.currentTarget.setPointerCapture?.(e.pointerId);
              updateHue(e);
            }
          }}
          onPointerMove={(e) => {
            if (draggingRef.current === 'hue') updateHue(e);
          }}
          onPointerUp={() => { draggingRef.current = null; }}
          onPointerCancel={() => { draggingRef.current = null; }}
          className="w-[198px] h-[198px] cursor-pointer"
        />
        <SvDiscCanvas
          hue={hsv.h}
          hsv={hsv}
          size={126}
          safeHex={safeVal}
          onChange={(next) => applyHsv(next)}
        />
      </div>

      <div className="flex items-center gap-1.5">
        <input
          value={hexDraft}
          onChange={(e) => {
            const v = e.target.value.toUpperCase();
            setHexDraft(v);
            if (isValidHex(v)) {
              const norm = v.startsWith('#') ? v : `#${v}`;
              onChange(norm);
              setHsv(hexToHsv(norm));
            }
          }}
          placeholder="#0055FF"
          className="flex-1 h-7 px-2.5 rounded-full bg-black/10 font-mono text-[11px] outline-none uppercase"
        />
        <button
          type="button"
          onClick={onClose}
          className="h-7 px-3 rounded-full bg-[#58EEFF] text-[#06141a] text-[10.5px] font-medium active:scale-95 transition"
        >
          Done
        </button>
      </div>

      <div className="flex items-center justify-between gap-1 pt-0.5">
        {QUICK_SWATCHES.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => {
              setHexDraft(hex);
              setHsv(hexToHsv(hex));
              onChange(hex);
            }}
            title={hex}
            className={`w-5 h-5 rounded-full border transition hover:scale-110 ${
              safeVal === hex ? 'border-[#58EEFF] ring-2 ring-[#58EEFF]/45 scale-110' : 'border-black/20'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>

      {(onClearNone || onOpenFullPanel) && (
        <div className="flex items-center gap-1.5 pt-0.5">
          {onClearNone && (
            <button
              type="button"
              onClick={() => { onClearNone(); onClose(); }}
              className="flex-1 h-7 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-[10px] font-medium transition"
            >
              No Color
            </button>
          )}
          {onOpenFullPanel && (
            <button
              type="button"
              onClick={() => { onOpenFullPanel(); onClose(); }}
              className="flex-1 h-7 rounded-full bg-black/10 hover:bg-black/15 text-[10px] font-medium transition"
            >
              More / Grad
            </button>
          )}
        </div>
      )}
    </div>,
    document.body
  );
};

export const ColorWheelButton: React.FC<ColorWheelButtonProps> = ({
  value,
  onChange,
  title = 'Pick colour',
  className = 'w-6 h-6 rounded-full border border-black/20 shrink-0 cursor-pointer',
  rainbow = false,
  swatchStyle,
}) => {
  const safeVal = /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : '#0055FF';
  const [open, setOpen] = useState(false);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title={title}
        onClick={(e) => {
          e.stopPropagation();
          setAnchorRect(triggerRef.current?.getBoundingClientRect() ?? null);
          setOpen((prev) => !prev);
        }}
        className={className}
        style={
          swatchStyle ??
          (rainbow
            ? { background: 'conic-gradient(#f43f5e,#facc15,#4ade80,#58eeff,#3b82f6,#a78bfa,#f43f5e)' }
            : { backgroundColor: value })
        }
      >
        {rainbow && (
          <span
            className="block w-full h-full rounded-full border-2 border-white/85 scale-[0.62]"
            style={{ backgroundColor: safeVal }}
          />
        )}
      </button>

      <ColorWheelPopover
        open={open}
        anchorRect={anchorRect}
        value={safeVal}
        title="Color Picker"
        onChange={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
