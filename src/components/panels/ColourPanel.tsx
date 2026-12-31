import React, { useEffect, useRef, useState } from 'react';
import { Pipette, Plus, Ban, ArrowLeftRight, Trash2 } from '../icons';
import { clamp, cmykToHex, hexToCmyk, hexToHsv, hsvToHex, isValidHex } from '../../types/color';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { GradientEditor } from './GradientEditor';
import { SvDiscCanvas } from './SvDiscCanvas';

type ColorSubTab = 'disc' | 'classic' | 'grad' | 'harmony' | 'values' | 'palettes';

export const ColourPanel: React.FC<{ initialMode?: 'wheel' | 'swatches' }> = ({ initialMode = 'wheel' }) => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    updateLayer,
    primaryColor,
    strokeColor,
    activeColorTarget,
    setActiveColorTarget,
    applyColor,
    swapFillStroke,
    brushOpacity,
    setBrushOpacity,
    noiseAmount,
    setNoiseAmount,
    recentColours,
    clearRecentColours,
    addSwatch,
    globalPantones,
    addGlobalPantone,
    updateGlobalPantone,
    deleteGlobalPantone,
    setDocColorSpace,
    setAccentColor,
    startColorDrag,
    setTool,
    showToast,
  } = useSymmetryStore();

  const [tab, setTab] = useState<ColorSubTab>(initialMode === 'swatches' ? 'palettes' : 'disc');
  const [valMode, setValMode] = useState<'RGB' | 'CMYK'>('RGB');
  const [pmsQuery, setPmsQuery] = useState('');
  const [newPmsName, setNewPmsName] = useState('');
  const currentHex = activeColorTarget === 'fill' ? primaryColor : strokeColor;
  const [hsv, setHsv] = useState(() => hexToHsv(currentHex));
  const [hexDraft, setHexDraft] = useState(currentHex);
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<'hue' | 'sv' | null>(null);
  const chipDragRef = useRef<{ hex: string; x: number; y: number; started: boolean } | null>(null);

  const doc = docs.find((d) => d.id === activeDocId);

  useEffect(() => {
    // Don't snap/fight HSV state while actively dragging the Hue ring or SV disc
    if (draggingRef.current) return;
    setHsv((prev) => {
      const parsed = hexToHsv(currentHex);
      // Preserve current hue when picking pure white/black/gray
      if (parsed.s < 0.01 || parsed.v < 0.01) {
        return { ...parsed, h: prev.h };
      }
      return parsed;
    });
    setHexDraft(currentHex === 'none' ? '#58EEFF' : currentHex);
  }, [currentHex]);

  // Draw crisp Procreate-style Hue ring
  useEffect(() => {
    const canvas = wheelRef.current;
    if (!canvas || (tab !== 'disc' && tab !== 'classic')) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 4;
    const innerR = outerR - 22;
    ctx.clearRect(0, 0, size, size);

    for (let deg = 0; deg < 360; deg += 1) {
      const a0 = ((deg - 0.6) * Math.PI) / 180;
      const a1 = ((deg + 1.1) * Math.PI) / 180;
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
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }, [hsv.h, tab]);

  const updateHueFromEvent = (e: React.PointerEvent, commit = false) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const next = { ...hsv, h: deg };
    setHsv(next);
    const hex = hsvToHex(next);
    setHexDraft(hex);
    applyColor(hex, undefined, commit);
  };

  const updateSvFromEvent = (e: React.PointerEvent, commit = false) => {
    const box = svRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    let relX = (e.clientX - rect.left) / rect.width;
    let relY = (e.clientY - rect.top) / rect.height;
    if (tab === 'disc') {
      // Clamp pointer inside the circular Disc so thumb never clips outside!
      const dx = relX - 0.5;
      const dy = relY - 0.5;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) {
        relX = 0.5 + (dx / dist) * 0.5;
        relY = 0.5 + (dy / dist) * 0.5;
      }
    }
    const s = clamp(relX, 0, 1);
    const v = clamp(1 - relY, 0, 1);
    const next = { ...hsv, s, v };
    setHsv(next);
    const hex = hsvToHex(next);
    setHexDraft(hex);
    applyColor(hex, undefined, commit);
  };

  const beginChipDrag = (hex: string, e: React.PointerEvent) => {
    if (!hex || hex === 'none') return;
    chipDragRef.current = { hex, x: e.clientX, y: e.clientY, started: false };
  };

  const moveChipDrag = (e: React.PointerEvent) => {
    const c = chipDragRef.current;
    if (!c || c.started) return;
    if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > 7) {
      c.started = true;
      startColorDrag(c.hex, e.clientX, e.clientY);
    }
  };

  const endChipDrag = (onTap: () => void) => {
    const c = chipDragRef.current;
    chipDragRef.current = null;
    if (c && !c.started) onTap();
  };

  // Auto-harmony colors from current hue
  const harmonies = [
    { label: 'Comp', colors: [hsvToHex(hsv), hsvToHex({ ...hsv, h: (hsv.h + 180) % 360 })] },
    { label: 'Triadic', colors: [hsvToHex(hsv), hsvToHex({ ...hsv, h: (hsv.h + 120) % 360 }), hsvToHex({ ...hsv, h: (hsv.h + 240) % 360 })] },
    { label: 'Analog', colors: [hsvToHex({ ...hsv, h: (hsv.h + 330) % 360 }), hsvToHex(hsv), hsvToHex({ ...hsv, h: (hsv.h + 30) % 360 })] },
  ];

  const rVal = currentHex !== 'none' && /^#[0-9a-fA-F]{6}$/.test(currentHex) ? parseInt(currentHex.slice(1, 3), 16) : 88;
  const gVal = currentHex !== 'none' && /^#[0-9a-fA-F]{6}$/.test(currentHex) ? parseInt(currentHex.slice(3, 5), 16) : 238;
  const bVal = currentHex !== 'none' && /^#[0-9a-fA-F]{6}$/.test(currentHex) ? parseInt(currentHex.slice(5, 7), 16) : 255;
  const cmyk = hexToCmyk(currentHex);

  const setRgb = (r: number, g: number, b: number) => {
    const hex = `#${[r, g, b].map((n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
    applyColor(hex);
  };

  const setCmykVal = (c: number, m: number, y: number, k: number) => {
    applyColor(cmykToHex(c, m, y, k));
  };

  return (
    <div className="space-y-3">
      {/* Top Dual ColorDrop Pill Chips + Tools (matches Procreate Colors header!) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onPointerDown={(e) => beginChipDrag(primaryColor, e)}
            onPointerMove={moveChipDrag}
            onPointerUp={() => endChipDrag(() => setActiveColorTarget('fill'))}
            onPointerCancel={() => { chipDragRef.current = null; }}
            title="Fill Colour · Drag onto any shape/artboard to ColorDrop!"
            className={`w-10 h-6 rounded-full border transition cursor-grab active:cursor-grabbing touch-none ${
              activeColorTarget === 'fill' ? 'border-[#58EEFF] ring-2 ring-[#58EEFF]/40 scale-105' : 'border-white/50'
            }`}
            style={{ backgroundColor: primaryColor === 'none' ? 'transparent' : primaryColor }}
          >
            {primaryColor === 'none' && <Ban className="w-3.5 h-3.5 text-rose-400 m-auto" />}
          </button>
          <button
            onPointerDown={(e) => beginChipDrag(strokeColor, e)}
            onPointerMove={moveChipDrag}
            onPointerUp={() => endChipDrag(() => setActiveColorTarget('stroke'))}
            onPointerCancel={() => { chipDragRef.current = null; }}
            title="Stroke Colour (hollow ring) · Drag onto canvas to ColorDrop!"
            className={`relative w-6 h-6 rounded-full transition cursor-grab active:cursor-grabbing touch-none flex items-center justify-center bg-transparent ${
              activeColorTarget === 'stroke' ? 'ring-2 ring-[#58EEFF]/55 scale-105' : ''
            }`}
            style={{
              border: strokeColor === 'none' ? '2px dashed rgba(244,63,94,0.85)' : `5px solid ${strokeColor}`,
            }}
          >
            {strokeColor === 'none' && <Ban className="w-3 h-3 text-rose-500 m-auto" />}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              applyColor('none', activeColorTarget, true);
              showToast(`Removed ${activeColorTarget} colour (empty)`);
            }}
            title={`Remove ${activeColorTarget} colour (Empty / Transparent)`}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
              currentHex === 'none' ? 'bg-rose-500/25 text-rose-400' : 'bg-white/[0.08] hover:bg-rose-500/20 hover:text-rose-400'
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
          </button>
          <button onClick={swapFillStroke} title="Swap Fill & Stroke" className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center transition">
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setTool('eyedropper'); showToast('Tap canvas to sample colour'); }} title="Eyedropper" className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-[#58EEFF]/25 hover:text-[#58EEFF] flex items-center justify-center transition">
            <Pipette className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => addSwatch(currentHex)} title="Add colour to History & Palette" className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-[#58EEFF]/25 hover:text-[#58EEFF] flex items-center justify-center transition">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Figma-Style Interactive Gradient Tab directly inside Colour Panel */}
      {tab === 'grad' && (() => {
        const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
        if (!layer || !['rect', 'ellipse', 'star'].includes(layer.type)) {
          return (
            <div className="sym-subcard rounded-2xl p-4 text-center space-y-1.5 text-[11px] text-[#7c8797]">
              <div className="font-medium text-[#58EEFF]">Gradient Fill Editor</div>
              <p>Select any Rectangle, Circle, or Star shape on the canvas to edit its live gradient stops, opacity & presets.</p>
            </div>
          );
        }
        const g = layer.fillGradient;
        const gradVal = g
          ? {
              type: (g.type ?? 'linear') as 'linear' | 'radial',
              angle: g.angle ?? 90,
              from: g.from,
              to: g.to,
              stops: g.stops && g.stops.length >= 2 ? g.stops : [{ color: g.from, offset: 0, opacity: 100 }, { color: g.to, offset: 100, opacity: 100 }],
            }
          : {
              type: 'linear' as const,
              angle: 90,
              from: '#FFFFFF',
              to: '#999999',
              stops: [{ color: '#FFFFFF', offset: 0, opacity: 100 }, { color: '#999999', offset: 100, opacity: 100 }],
            };
        return (
          <div className="sym-subcard rounded-2xl p-2.5">
            <GradientEditor
              value={gradVal}
              onChange={(next) => updateLayer(layer.id, { fillGradient: next })}
            />
          </div>
        );
      })()}

      {/* Main Content Area by 6 Tabs */}
      {(tab === 'disc' || tab === 'classic') && (
        <div className="relative w-[202px] h-[202px] mx-auto flex items-center justify-center">
          <canvas
            ref={wheelRef}
            width={202}
            height={202}
            onPointerDown={(e) => {
              draggingRef.current = 'hue';
              e.currentTarget.setPointerCapture(e.pointerId);
              updateHueFromEvent(e, false);
            }}
            onPointerMove={(e) => { if (draggingRef.current === 'hue') updateHueFromEvent(e, false); }}
            onPointerUp={(e) => {
              if (draggingRef.current === 'hue') updateHueFromEvent(e, true);
              draggingRef.current = null;
            }}
            onPointerCancel={() => { draggingRef.current = null; }}
            className="w-full h-full cursor-crosshair touch-none"
          />
          {tab === 'disc' ? (
            <SvDiscCanvas
              hue={hsv.h}
              hsv={hsv}
              size={128}
              safeHex={hsvToHex(hsv)}
              onChange={(next, commit) => {
                setHsv(next);
                const hex = hsvToHex(next);
                setHexDraft(hex);
                applyColor(hex, undefined, commit);
              }}
            />
          ) : (() => {
            const boxPx = 100;
            const tx = hsv.s;
            const ty = 1 - hsv.v;
            return (
              <div
                ref={svRef}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  draggingRef.current = 'sv';
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateSvFromEvent(e, false);
                }}
                onPointerMove={(e) => { if (draggingRef.current === 'sv') updateSvFromEvent(e, false); }}
                onPointerUp={(e) => {
                  if (draggingRef.current === 'sv') updateSvFromEvent(e, true);
                  draggingRef.current = null;
                }}
                onPointerCancel={() => { draggingRef.current = null; }}
                className="absolute cursor-crosshair touch-none"
                style={{ width: `${boxPx}px`, height: `${boxPx}px` }}
              >
                {/* Clipped gradient disc / square */}
                <div
                  className="absolute inset-0 overflow-hidden border border-white/40 shadow-inner pointer-events-none rounded-xl"
                  style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
                </div>
                {/* Unclipped selection thumb — always a perfect full circle! */}
                <div
                  className="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.45)] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
                  style={{
                    left: `${tx * 100}%`,
                    top: `${ty * 100}%`,
                    backgroundColor: hsvToHex(hsv),
                  }}
                />
              </div>
            );
          })()}
        </div>
      )}

      {tab === 'harmony' && (
        <div className="sym-subcard rounded-2xl p-3 space-y-3">
          {harmonies.map((h) => (
            <div key={h.label} className="space-y-1">
              <div className="text-[10px] text-[#8b95a5]">{h.label}</div>
              <div className="flex gap-1.5">
                {h.colors.map((c, idx) => (
                  <button
                    key={`${h.label}-${idx}`}
                    onPointerDown={(e) => beginChipDrag(c, e)}
                    onPointerMove={moveChipDrag}
                    onPointerUp={() => endChipDrag(() => applyColor(c))}
                    title={`${c} · Drag to ColorDrop`}
                    className="flex-1 h-9 rounded-full border border-white/25 cursor-grab active:cursor-grabbing transition hover:scale-105"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'values' && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          {/* RGB / CMYK Live Mode Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-full bg-black/20 flex-1">
              {(['RGB', 'CMYK'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setValMode(m);
                    setDocColorSpace(m);
                  }}
                  className={`h-6 rounded-full text-[10px] font-medium transition ${
                    valMode === m ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <span className="text-[9.5px] font-mono text-[#8b95a5]">{doc?.colorSpace || 'RGB'}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-[#8b95a5] w-8">HEX</span>
            <input
              value={hexDraft}
              onChange={(e) => {
                setHexDraft(e.target.value);
                if (isValidHex(e.target.value)) {
                  const norm = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
                  applyColor(norm.toUpperCase());
                }
              }}
              className="flex-1 h-7 px-2.5 rounded-full bg-black/25 border border-white/15 text-[11px] font-mono outline-none focus:border-[#58EEFF]"
            />
            <button
              onClick={() => {
                if (currentHex !== 'none' && isValidHex(currentHex)) {
                  const full = currentHex.length === 4 ? `#${currentHex[1]}${currentHex[1]}${currentHex[2]}${currentHex[2]}${currentHex[3]}${currentHex[3]}` : currentHex;
                  setAccentColor(full);
                  showToast(`UI primary color set to ${full}`);
                }
              }}
              className="h-7 px-2.5 rounded-full bg-[#58EEFF] text-white text-[10px] font-medium shrink-0"
            >
              Set UI
            </button>
          </div>

          {valMode === 'RGB' ? (
            <>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-rose-400 w-5">R</span>
                <input type="range" min={0} max={255} value={rVal} onChange={(e) => setRgb(Number(e.target.value), gVal, bVal)} className="sym-slider flex-1" />
                <span className="font-mono w-7 text-right">{rVal}</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-emerald-400 w-5">G</span>
                <input type="range" min={0} max={255} value={gVal} onChange={(e) => setRgb(rVal, Number(e.target.value), bVal)} className="sym-slider flex-1" />
                <span className="font-mono w-7 text-right">{gVal}</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-sky-400 w-5">B</span>
                <input type="range" min={0} max={255} value={bVal} onChange={(e) => setRgb(rVal, gVal, Number(e.target.value))} className="sym-slider flex-1" />
                <span className="font-mono w-7 text-right">{bVal}</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-cyan-400 w-5">C</span>
                <input type="range" min={0} max={100} value={cmyk.c} onChange={(e) => setCmykVal(Number(e.target.value), cmyk.m, cmyk.y, cmyk.k)} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{cmyk.c}%</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-pink-400 w-5">M</span>
                <input type="range" min={0} max={100} value={cmyk.m} onChange={(e) => setCmykVal(cmyk.c, Number(e.target.value), cmyk.y, cmyk.k)} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{cmyk.m}%</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-amber-400 w-5">Y</span>
                <input type="range" min={0} max={100} value={cmyk.y} onChange={(e) => setCmykVal(cmyk.c, cmyk.m, Number(e.target.value), cmyk.k)} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{cmyk.y}%</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#9aa5b5] w-5">K</span>
                <input type="range" min={0} max={100} value={cmyk.k} onChange={(e) => setCmykVal(cmyk.c, cmyk.m, cmyk.y, Number(e.target.value))} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{cmyk.k}%</span>
              </div>
            </>
          )}

          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-10">Opacity</span>
            <input type="range" min={0} max={100} value={brushOpacity} onChange={(e) => setBrushOpacity(Number(e.target.value))} className="sym-slider flex-1" />
            <span className="font-mono w-8 text-right">{brushOpacity}%</span>
          </div>
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-10">Noise</span>
            <input type="range" min={0} max={100} value={noiseAmount} onChange={(e) => setNoiseAmount(Number(e.target.value))} className="sym-slider flex-1" />
            <span className="font-mono w-8 text-right">{noiseAmount}%</span>
          </div>
        </div>
      )}

      {tab === 'palettes' && (
        <div className="space-y-2.5">
          <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
            <div className="text-[10px] uppercase tracking-wider text-[#8b95a5]">Document Palette · Drag to ColorDrop</div>
            <div className="grid grid-cols-6 gap-1.5">
              {(doc?.swatches || []).map((hex) => (
                <button
                  key={hex}
                  onPointerDown={(e) => beginChipDrag(hex, e)}
                  onPointerMove={moveChipDrag}
                  onPointerUp={() => endChipDrag(() => applyColor(hex))}
                  title={`${hex} · Drag onto canvas`}
                  className={`aspect-square rounded-full border transition hover:scale-110 cursor-grab active:cursor-grabbing ${
                    currentHex.toLowerCase() === hex.toLowerCase() ? 'border-[#58EEFF] ring-2 ring-[#58EEFF]/45' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Global Pantone Spot Color Library */}
          <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Global Pantone ({globalPantones.length})</span>
              <span className="text-[9px] text-[#8b95a5]">Spot · Syncs All Boards</span>
            </div>

            <input
              value={pmsQuery}
              onChange={(e) => setPmsQuery(e.target.value)}
              placeholder="Search PMS code (e.g. 485, 300)..."
              className="w-full h-7 px-2.5 rounded-full bg-black/25 border border-white/10 text-[10px] outline-none focus:border-[#58EEFF]"
            />

            <div className="flex items-center gap-1">
              <input
                value={newPmsName}
                onChange={(e) => setNewPmsName(e.target.value)}
                placeholder="PMS Name"
                className="flex-1 min-w-0 h-6 px-2 rounded-full bg-black/25 border border-white/10 text-[9.5px] outline-none"
              />
              <button
                onClick={() => {
                  if (currentHex === 'none') return;
                  addGlobalPantone(newPmsName.trim() || `PMS Spot ${currentHex}`, currentHex);
                  setNewPmsName('');
                }}
                className="h-6 px-2.5 rounded-full bg-[#58EEFF] text-white text-[9.5px] font-medium shrink-0"
              >
                + Global
              </button>
            </div>

            <div className="space-y-1 max-h-40 overflow-y-auto sym-scroll pr-0.5">
              {globalPantones
                .filter((p) => !pmsQuery.trim() || p.code.toLowerCase().includes(pmsQuery.toLowerCase()) || p.hex.toLowerCase().includes(pmsQuery.toLowerCase()))
                .map((p) => {
                  const pmCmyk = hexToCmyk(p.hex);
                  return (
                    <div key={p.id} className="flex items-center gap-1.5 h-7 px-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] transition">
                      <button
                        onPointerDown={(e) => beginChipDrag(p.hex, e)}
                        onPointerMove={moveChipDrag}
                        onPointerUp={() => endChipDrag(() => applyColor(p.hex))}
                        title={`Drag ${p.code} (${p.hex}) to ColorDrop`}
                        className="w-5 h-5 rounded-full border border-white/40 shrink-0 cursor-grab"
                        style={{ backgroundColor: p.hex }}
                      />
                      <button
                        onClick={() => applyColor(p.hex)}
                        className="flex-1 text-left min-w-0 leading-tight"
                      >
                        <div className="text-[9.5px] font-medium truncate">{p.code}</div>
                        <div className="text-[8px] font-mono text-[#8b95a5]">C{pmCmyk.c} M{pmCmyk.m} Y{pmCmyk.y} K{pmCmyk.k}</div>
                      </button>
                      <button
                        onClick={() => currentHex !== 'none' && updateGlobalPantone(p.id, currentHex)}
                        title={`Sync ${p.code} to current color across all artboards`}
                        className="text-[8.5px] px-1.5 h-4 rounded-full bg-[#58EEFF]/20 text-[#58EEFF] hover:bg-[#58EEFF] hover:!text-white shrink-0 transition"
                      >
                        Sync
                      </button>
                      {p.isCustom && (
                        <button
                          onClick={() => deleteGlobalPantone(p.id)}
                          title="Delete custom global swatch"
                          className="w-4 h-4 rounded-full hover:bg-black/25 flex items-center justify-center shrink-0 opacity-70"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Procreate Connected History Swatch Strip + Clear */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10.5px] font-medium text-[#8b95a5]">History</span>
          <button
            onClick={clearRecentColours}
            className="px-2 h-5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-[9.5px] transition"
          >
            Clear
          </button>
        </div>
        <div className="h-8 rounded-full overflow-hidden flex border-[var(--sym-stroke-w)] border-white/25 bg-black/15">
          {Array.from({ length: 8 }).map((_, idx) => {
            const hex = recentColours[idx];
            return hex ? (
              <button
                key={`${hex}-${idx}`}
                onPointerDown={(e) => beginChipDrag(hex, e)}
                onPointerMove={moveChipDrag}
                onPointerUp={() => endChipDrag(() => applyColor(hex))}
                title={`${hex} · Tap to apply or drag to ColorDrop`}
                className="flex-1 h-full border-r border-black/10 last:border-r-0 cursor-grab active:cursor-grabbing transition hover:brightness-110"
                style={{ backgroundColor: hex }}
              />
            ) : (
              <div key={idx} className="flex-1 h-full border-r border-white/[0.08] last:border-r-0" />
            );
          })}
        </div>
      </div>

      {/* 6-Tab Bottom Segmented Switcher (incl. Figma-style Gradient Editor!) */}
      <div className="grid grid-cols-6 gap-0.5 p-1 rounded-full bg-black/15 border-[var(--sym-stroke-w)] border-white/20">
        {(
          [
            { id: 'disc', label: 'Disc' },
            { id: 'classic', label: 'Classic' },
            { id: 'grad', label: 'Grad' },
            { id: 'harmony', label: 'Harm' },
            { id: 'values', label: 'Vals' },
            { id: 'palettes', label: 'Pal' },
          ] as { id: ColorSubTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`h-7 rounded-full text-[9.5px] font-medium transition ${
              tab === t.id ? 'bg-[#58EEFF] text-[#04161c]' : 'text-[#8b95a5] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
};
