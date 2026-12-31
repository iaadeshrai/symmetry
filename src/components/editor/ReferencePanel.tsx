import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Pipette, Minus, Plus, Maximize2, GripHorizontal } from '../icons';
import { serializeDocToSvg } from '../../canvas/svgHelpers';
import { useSymmetryStore } from '../../state/useSymmetryStore';

/**
 * Minimal Floating Reference & Navigator Panel (opens on demand ONLY).
 * - Draggable header + bottom-right corner resize handle
 * - Reference Tab: import any image, zoom (50–400%), pan, click-to-pick exact pixel color
 * - Navigator Tab: live SVG overview of active artboard + zoom controls + fit
 */
export const ReferencePanel: React.FC = () => {
  const {
    refPanelOpen,
    setRefPanelOpen,
    docs,
    activeDocId,
    viewport,
    setViewport,
    resetViewport,
    applyColor,
    showToast,
  } = useSymmetryStore();

  const [tab, setTab] = useState<'ref' | 'nav'>('ref');
  const [pos, setPos] = useState({ x: 88, y: 92 });
  const [size, setSize] = useState({ w: 248, h: 288 });
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [refZoom, setRefZoom] = useState(1);
  const [refPan, setRefPan] = useState({ x: 0, y: 0 });
  const [pickerOn, setPickerOn] = useState(true);
  const [pickedHex, setPickedHex] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{ kind: 'move' | 'resize' | 'pan'; sx: number; sy: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (d.kind === 'move') {
        setPos({
          x: Math.max(8, Math.min(window.innerWidth - 100, d.ox + dx)),
          y: Math.max(8, Math.min(window.innerHeight - 60, d.oy + dy)),
        });
      } else if (d.kind === 'resize') {
        setSize({
          w: Math.max(190, Math.min(480, d.ox + dx)),
          h: Math.max(200, Math.min(540, d.oy + dy)),
        });
      } else if (d.kind === 'pan') {
        setRefPan({ x: d.ox + dx, y: d.oy + dy });
      }
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (!refPanelOpen) return null;

  const doc = docs.find((d) => d.id === activeDocId);
  const navSvgUrl = doc
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serializeDocToSvg(doc))}`
    : null;

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImgUrl(String(reader.result || ''));
      setRefZoom(1);
      setRefPan({ x: 0, y: 0 });
      setTab('ref');
    };
    reader.readAsDataURL(file);
  };

  const pickPixelFromImage = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!pickerOn || !imgRef.current) return;
    const el = imgRef.current;
    const rect = el.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    if (rx < 0 || rx > 1 || ry < 0 || ry > 1) return;

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, el.naturalWidth);
    canvas.height = Math.max(1, el.naturalHeight);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(el, 0, 0);
    const px = Math.min(canvas.width - 1, Math.max(0, Math.floor(rx * canvas.width)));
    const py = Math.min(canvas.height - 1, Math.max(0, Math.floor(ry * canvas.height)));
    const [r, g, b] = ctx.getImageData(px, py, 1, 1).data;
    const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    setPickedHex(hex);
    applyColor(hex);
    showToast(`Picked ${hex} from Reference`);
  };

  return (
    <div
      style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
      className="fixed z-40 sym-panel rounded-[20px] flex flex-col overflow-hidden animate-sym-pop select-none"
    >
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />

      {/* Draggable Minimal Header */}
      <div
        onPointerDown={(e) => {
          dragRef.current = { kind: 'move', sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
        }}
        className="h-9 px-2.5 flex items-center justify-between gap-1 border-b border-black/10 cursor-grab active:cursor-grabbing shrink-0"
      >
        <div className="flex items-center gap-1">
          <GripHorizontal className="w-3.5 h-3.5 opacity-45 mr-0.5" />
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setTab('ref')}
            className={`h-6 px-2.5 rounded-full text-[10px] font-semibold transition ${
              tab === 'ref' ? 'sym-brush-active' : 'opacity-65 hover:opacity-100'
            }`}
          >
            Ref
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setTab('nav')}
            className={`h-6 px-2.5 rounded-full text-[10px] font-semibold transition ${
              tab === 'nav' ? 'sym-brush-active' : 'opacity-65 hover:opacity-100'
            }`}
          >
            Nav
          </button>
        </div>

        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setRefPanelOpen(false)}
          title="Close Reference & Navigator"
          className="w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/10 transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body */}
      {tab === 'ref' ? (
        <div className="flex-1 min-h-0 flex flex-col p-2 gap-1.5">
          <div
            onWheel={(e) => {
              if (!imgUrl) return;
              e.preventDefault();
              setRefZoom((z) => Math.max(0.5, Math.min(4, +(z + (e.deltaY < 0 ? 0.15 : -0.15)).toFixed(2))));
            }}
            onPointerDown={(e) => {
              if (!imgUrl || pickerOn) return;
              dragRef.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: refPan.x, oy: refPan.y };
            }}
            className={`relative flex-1 min-h-0 rounded-xl overflow-hidden sym-checker border border-black/10 flex items-center justify-center ${
              imgUrl ? (pickerOn ? 'cursor-crosshair' : 'cursor-grab') : ''
            }`}
          >
            {imgUrl ? (
              <img
                ref={imgRef}
                src={imgUrl}
                alt="Reference"
                draggable={false}
                onClick={pickPixelFromImage}
                className="max-w-full max-h-full object-contain transition-transform duration-75"
                style={{ transform: `translate(${refPan.x}px, ${refPan.y}px) scale(${refZoom})` }}
              />
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex flex-col items-center gap-1.5 text-[10.5px] opacity-75 hover:opacity-100 p-4"
              >
                <Upload className="w-5 h-5" />
                <span>Load Reference Image</span>
              </button>
            )}
          </div>

          {/* Minimal Footer Controls */}
          <div className="flex items-center justify-between gap-1 shrink-0 text-[10px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Replace Reference Image"
                className="w-6 h-6 rounded-full sym-brush-cat flex items-center justify-center"
              >
                <Upload className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setPickerOn((v) => !v)}
                title={pickerOn ? 'Eyedropper ON (click image to pick color)' : 'Pan Mode ON'}
                className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                  pickerOn ? 'sym-brush-active' : 'sym-brush-cat'
                }`}
              >
                <Pipette className="w-3 h-3" />
              </button>
              {pickedHex && (
                <span
                  className="h-5 px-1.5 rounded-full bg-black/10 font-mono text-[9px] flex items-center gap-1"
                  title="Last picked color"
                >
                  <span className="w-2.5 h-2.5 rounded-full border border-black/20" style={{ backgroundColor: pickedHex }} />
                  {pickedHex}
                </span>
              )}
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setRefZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                className="w-6 h-6 rounded-full sym-brush-cat flex items-center justify-center"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-mono w-8 text-center text-[9.5px]">{Math.round(refZoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setRefZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                className="w-6 h-6 rounded-full sym-brush-cat flex items-center justify-center"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col p-2 gap-1.5">
          <div
            onClick={() => setViewport({ panX: 0, panY: 0 })}
            title="Click to center active artboard"
            className="flex-1 min-h-0 rounded-xl sym-checker border border-black/10 flex items-center justify-center p-2 cursor-pointer overflow-hidden"
          >
            {navSvgUrl ? (
              <img src={navSvgUrl} alt="Navigator" className="max-w-full max-h-full object-contain rounded-[3px] shadow-sm" />
            ) : (
              <span className="text-[10px] opacity-60">No active artboard</span>
            )}
          </div>
          <div className="flex items-center justify-between gap-1 shrink-0 text-[10px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewport({ zoom: Math.max(0.05, +(viewport.zoom * 0.8).toFixed(2)) })}
                className="w-6 h-6 rounded-full sym-brush-cat flex items-center justify-center"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-mono w-10 text-center">{Math.round(viewport.zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setViewport({ zoom: Math.min(100, +(viewport.zoom * 1.25).toFixed(2)) })}
                className="w-6 h-6 rounded-full sym-brush-cat flex items-center justify-center"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => resetViewport(0.56)}
              className="h-6 px-2 rounded-full sym-brush-active text-[9.5px] font-semibold flex items-center gap-1"
            >
              <Maximize2 className="w-3 h-3" /> Fit
            </button>
          </div>
        </div>
      )}

      {/* Corner Resize Handle */}
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          dragRef.current = { kind: 'resize', sx: e.clientX, sy: e.clientY, ox: size.w, oy: size.h };
        }}
        title="Drag to resize panel"
        className="absolute bottom-0.5 right-0.5 w-4 h-4 cursor-nwse-resize flex items-end justify-end p-0.5 opacity-45 hover:opacity-100"
      >
        <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 stroke-current" strokeWidth="1.5" fill="none">
          <path d="M9 3L3 9M9 7L7 9" />
        </svg>
      </div>
    </div>
  );
};
