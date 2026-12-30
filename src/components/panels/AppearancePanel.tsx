import React, { useEffect, useState } from 'react';
import { FlipHorizontal2, FlipVertical2, Sparkles, Plus, Trash2 } from '../icons';
import { ARTBOARD_PRESETS, DOC_UNITS, convertSizeToCanvasPx, type DocUnit } from '../../types/units';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';

const FONTS = [
  { label: 'Space Grotesk', val: '"Space Grotesk", sans-serif' },
  { label: 'Syne Display', val: '"Syne", sans-serif' },
  { label: 'DM Sans', val: '"DM Sans", sans-serif' },
  { label: 'Instrument Serif', val: '"Instrument Serif", Georgia, serif' },
  { label: 'JetBrains Mono', val: '"JetBrains Mono", monospace' },
];

export const AppearancePanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    updateLayer,
    setArtboardBackground,
    resizeArtboard,
    setDocColorSpace,
    addArtboardPage,
    switchArtboardPage,
    updateArtboardPageMeta,
    requestDeleteArtboard,
    setNewDocOpen,
    viewport,
    setViewport,
    showToast,
  } = useSymmetryStore();
  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
  const [boardW, setBoardW] = useState(doc?.width ?? 1080);
  const [boardH, setBoardH] = useState(doc?.height ?? 1080);
  const [abUnit, setAbUnit] = useState<DocUnit>('px');
  const [newAbName, setNewAbName] = useState('');
  const [newAbCs, setNewAbCs] = useState<'RGB' | 'CMYK'>('CMYK');
  const pages = doc?.artboards && doc.artboards.length > 0
    ? doc.artboards
    : doc
      ? [{ id: `${doc.id}_ab1`, name: 'Artboard 1', width: doc.width, height: doc.height, colorSpace: doc.colorSpace, background: doc.background, layers: doc.layers }]
      : [];
  const activeAbId = doc?.activeArtboardId || pages[0]?.id;
  const activePage = pages.find((p) => p.id === activeAbId) || pages[0];

  useEffect(() => {
    if (doc) {
      setBoardW(doc.width);
      setBoardH(doc.height);
    }
  }, [doc?.id, doc?.width, doc?.height]);

  if (!doc) return null;

  const convertSketchToShape = (target: 'ellipse' | 'rect' | 'star') => {
    if (!layer || !layer.points || layer.points.length === 0) return;
    const xs = layer.points.map((p) => p.x);
    const ys = layer.points.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const w = Math.max(24, Math.max(...xs) - minX);
    const h = Math.max(24, Math.max(...ys) - minY);
    updateLayer(
      layer.id,
      {
        type: target,
        x: minX,
        y: minY,
        width: w,
        height: h,
        points: undefined,
        ...(target === 'rect' ? { cornerRadius: 20 } : {}),
        ...(target === 'star' ? { starPoints: 5, starInnerRatio: 0.44 } : {}),
      },
      true,
      `Sketch → ${target}`
    );
    showToast(`Converted stroke to crisp ${target}`);
  };

  if (!layer) {
    return (
      <div className="space-y-3">
        {/* Multiple Artboards in Single File + Color Space (RGB / CMYK) */}
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">Artboards ({pages.length})</span>
            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/25">
              {(['RGB', 'CMYK'] as const).map((cs) => (
                <button
                  key={cs}
                  onClick={() => setDocColorSpace(cs)}
                  className={`h-5 px-2 rounded-full text-[9.5px] font-medium transition ${
                    doc.colorSpace === cs ? 'bg-[#58EEFF] text-white' : 'text-[#9aa5b5] hover:text-white'
                  }`}
                >
                  {cs}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 max-h-36 overflow-y-auto sym-scroll">
            {pages.map((ab) => {
              const active = ab.id === activeAbId;
              return (
                <div
                  key={ab.id}
                  className={`flex items-center gap-1.5 h-8 px-2 rounded-full text-[10.5px] transition ${
                    active ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#dce3ed]'
                  }`}
                >
                  <button
                    onClick={() => switchArtboardPage(ab.id)}
                    className="flex-1 flex items-center justify-between gap-1 text-left min-w-0"
                  >
                    <span className="truncate font-medium">{ab.name}</span>
                    <span className="text-[9px] font-mono opacity-80 shrink-0">{ab.colorSpace} · {ab.width}×{ab.height}</span>
                  </button>
                  {pages.length > 1 && (
                    <button
                      onClick={() => requestDeleteArtboard(ab.id)}
                      title="Delete artboard"
                      className="w-5 h-5 rounded-full hover:bg-black/20 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-1 pt-0.5">
            <input
              value={newAbName}
              onChange={(e) => setNewAbName(e.target.value)}
              placeholder={`Artboard ${pages.length + 1}`}
              className="flex-1 min-w-0 h-7 px-2.5 rounded-full bg-black/25 border border-white/10 text-[10.5px] text-white outline-none focus:border-[#58EEFF]"
            />
            <button
              onClick={() => setNewAbCs((c) => (c === 'RGB' ? 'CMYK' : 'RGB'))}
              title="Toggle new artboard color space"
              className="h-7 px-2 rounded-full bg-white/[0.08] text-[9.5px] font-mono shrink-0"
            >
              {newAbCs}
            </button>
            <button
              onClick={() => {
                const px = convertSizeToCanvasPx(boardW, boardH, abUnit, 300);
                addArtboardPage({
                  name: newAbName.trim() || `Artboard ${pages.length + 1}`,
                  width: px.width,
                  height: px.height,
                  background: newAbCs === 'CMYK' ? '#ffffff' : doc.background,
                  colorSpace: newAbCs,
                });
                setNewAbName('');
              }}
              title="Add Artboard inside this file (using chosen size & unit!)"
              className="h-7 px-2.5 rounded-full bg-[#58EEFF] text-white text-[10px] font-medium flex items-center gap-0.5 shrink-0"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
        </div>

        {activePage && (
          <div className="sym-subcard rounded-2xl p-3 space-y-1.5">
            <div className="text-[10.5px] uppercase tracking-wider text-[#8b95a5]">Active Artboard Name</div>
            <input
              value={activePage.name}
              onChange={(e) => updateArtboardPageMeta(activePage.id, { name: e.target.value })}
              placeholder="Artboard name"
              className="w-full h-8 px-3 rounded-full bg-black/20 border border-white/10 text-xs outline-none focus:border-[#58EEFF]"
            />
          </div>
        )}

        <div className="text-[10.5px] uppercase tracking-wider text-[#8b95a5]">Artboard Background</div>
        <div className="flex items-center gap-2 flex-wrap">
          {['#0d1117', '#151b23', '#eef4f9', '#ECE9DA', '#94FF9B', '#ffffff'].map((hex) => (
            <button
              key={hex}
              onClick={() => setArtboardBackground(hex)}
              className={`w-8 h-8 rounded-full border-2 transition ${
                doc.background.toLowerCase() === hex.toLowerCase() ? 'border-[#58EEFF] scale-110' : 'border-white/20'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
          <label
            title="Pick custom artboard background color"
            className="relative w-8 h-8 rounded-full cursor-pointer overflow-hidden border-2 border-white/30"
            style={{ background: 'conic-gradient(#f43f5e,#facc15,#4ade80,#58eeff,#3b82f6,#a78bfa,#f43f5e)' }}
          >
            <input
              type="color"
              value={doc.background}
              onChange={(e) => setArtboardBackground(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </label>
          <span className="text-[10px] font-mono text-[#8b95a5] uppercase">{doc.background}</span>
        </div>

        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-[10.5px] uppercase tracking-wider text-[#8b95a5]">Artboard Size & Units</div>
            <span className="text-[9px] font-mono text-[#58EEFF] uppercase">{abUnit}</span>
          </div>
          <div className="grid grid-cols-6 gap-0.5 p-0.5 rounded-full bg-black/20">
            {DOC_UNITS.map((u) => (
              <button
                key={u.id}
                onClick={() => setAbUnit(u.id)}
                className={`h-5 rounded-full text-[9px] font-mono transition ${
                  abUnit === u.id ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="h-8 px-2.5 rounded-full bg-black/30 border border-white/10 flex items-center gap-1.5">
              <span className="text-[10px] text-[#8b95a5]">W</span>
              <input
                type="number"
                step="any"
                min={0.5}
                value={boardW}
                onChange={(e) => setBoardW(Number(e.target.value) || 1)}
                className="w-full bg-transparent text-xs font-mono outline-none"
              />
            </label>
            <label className="h-8 px-2.5 rounded-full bg-black/30 border border-white/10 flex items-center gap-1.5">
              <span className="text-[10px] text-[#8b95a5]">H</span>
              <input
                type="number"
                step="any"
                min={0.5}
                value={boardH}
                onChange={(e) => setBoardH(Number(e.target.value) || 1)}
                className="w-full bg-transparent text-xs font-mono outline-none"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1">
            {ARTBOARD_PRESETS.slice(0, 6).map((p) => (
              <button
                key={p.label}
                onClick={() => {
                  const px = convertSizeToCanvasPx(p.w, p.h, p.unit, 300);
                  setAbUnit(p.unit);
                  setBoardW(p.w);
                  setBoardH(p.h);
                  resizeArtboard(px.width, px.height);
                }}
                className="px-2 h-6 rounded-full bg-white/[0.06] hover:bg-[#58EEFF] hover:!text-white text-[9.5px] font-mono transition"
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              const px = convertSizeToCanvasPx(boardW, boardH, abUnit, 300);
              resizeArtboard(px.width, px.height);
            }}
            className="w-full h-8 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium transition active:scale-95"
          >
            Apply Size ({boardW}×{boardH} {abUnit})
          </button>
          <button
            onClick={() => setNewDocOpen(true)}
            className="w-full h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[11px] text-white flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" /> New Custom Artboard
          </button>
        </div>

        <label className="sym-subcard rounded-2xl p-3 flex items-center justify-between cursor-pointer">
          <div>
            <div className="text-xs font-medium text-white">Print Bleed & Safe Zone</div>
            <div className="text-[10px] text-[#8b95a5]">3mm bleed box + 5% inner margin</div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(viewport.showBleed)}
            onChange={(e) => setViewport({ showBleed: e.target.checked })}
            className="accent-[#58EEFF] w-4 h-4"
          />
        </label>

        <p className="text-[11px] text-[#7c8797]">Select any layer to adjust geometry, rotation, star points, or curved text settings.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { k: 'x', label: 'X', v: Math.round(layer.x) },
            { k: 'y', label: 'Y', v: Math.round(layer.y) },
            { k: 'width', label: 'W', v: Math.round(layer.width) },
            { k: 'height', label: 'H', v: Math.round(layer.height) },
          ] as const
        ).map((f) => (
          <label key={f.k} className="h-8 px-2.5 rounded-lg bg-black/30 border border-white/10 flex items-center gap-2">
            <span className="text-[10px] text-[#8b95a5] w-3">{f.label}</span>
            <input
              type="number"
              value={f.v}
              onChange={(e) => updateLayer(layer.id, { [f.k]: Math.max(f.k === 'width' || f.k === 'height' ? 12 : -5000, Number(e.target.value) || 0) })}
              className="w-full bg-transparent text-xs font-mono text-white outline-none"
            />
          </label>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10.5px]">
          <span className="text-[#9aa5b5]">Rotation</span>
          <span className="font-mono text-white">{Math.round(layer.rotation)}°</span>
        </div>
        <input
          type="range"
          min={-180}
          max={180}
          value={Math.round(layer.rotation)}
          onChange={(e) => updateLayer(layer.id, { rotation: Number(e.target.value) })}
          className="sym-slider w-full"
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => updateLayer(layer.id, { flipX: !layer.flipX }, true, 'Flip H')}
          className={`h-8 rounded-lg text-[11px] flex items-center justify-center gap-1.5 transition ${
            layer.flipX ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'
          }`}
        >
          <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
        </button>
        <button
          onClick={() => updateLayer(layer.id, { flipY: !layer.flipY }, true, 'Flip V')}
          className={`h-8 rounded-lg text-[11px] flex items-center justify-center gap-1.5 transition ${
            layer.flipY ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'
          }`}
        >
          <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
        </button>
      </div>

      {layer.type === 'path' && layer.points && layer.points.length > 2 && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2">
          <div className="text-[10.5px] uppercase tracking-wider text-[#58EEFF] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Sketch to Shapes
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button onClick={() => convertSketchToShape('ellipse')} className="h-7 rounded-lg bg-white/[0.07] hover:bg-[#58EEFF] text-[10.5px] text-white transition">Circle</button>
            <button onClick={() => convertSketchToShape('rect')} className="h-7 rounded-lg bg-white/[0.07] hover:bg-[#58EEFF] text-[10.5px] text-white transition">Rect</button>
            <button onClick={() => convertSketchToShape('star')} className="h-7 rounded-lg bg-white/[0.07] hover:bg-[#58EEFF] text-[10.5px] text-white transition">Star</button>
          </div>
        </div>
      )}

      {(layer.type === 'rect' || layer.type === 'pixel' || layer.type === 'star') && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-[#9aa5b5]">Corner Radius (R)</span>
            <span className="font-mono text-white">{layer.cornerRadius ?? 0}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={180}
            value={layer.cornerRadius ?? 0}
            onChange={(e) => {
              const r = Number(e.target.value);
              updateLayer(
                layer.id,
                layer.type === 'star'
                  ? { cornerRadius: r, stroke: { ...layer.stroke, join: 'round', cap: 'round' } }
                  : { cornerRadius: r }
              );
            }}
            className="sym-slider w-full"
          />
          {layer.type === 'pixel' && (
            <div className="space-y-1 pt-1">
              <div className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Picture Frame Clip</div>
              <div className="grid grid-cols-4 gap-1">
                {([
                  [undefined, 'None'],
                  ['rect', 'Rect'],
                  ['ellipse', 'Circle'],
                  ['star', 'Star'],
                ] as const).map(([val, lbl]) => (
                  <button
                    key={lbl}
                    onClick={() => updateLayer(layer.id, { clipFrame: val, ...(val === 'rect' && !layer.cornerRadius ? { cornerRadius: 28 } : {}) }, true, `Frame: ${lbl}`)}
                    className={`h-7 rounded-full text-[10px] transition ${
                      layer.clipFrame === val ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.08]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* v4.1 Multi-Stop Linear & Radial Gradient Fill Studio */}
      {(layer.type === 'rect' || layer.type === 'ellipse' || layer.type === 'star') && (() => {
        const g = layer.fillGradient;
        const stops = g
          ? (g.stops && g.stops.length >= 2 ? g.stops : [{ color: g.from, offset: 0 }, { color: g.to, offset: 100 }])
          : [{ color: '#94FF9B', offset: 0 }, { color: '#0055FF', offset: 100 }];
        const gType = g?.type ?? 'linear';
        const gAngle = g?.angle ?? 135;
        const cssPreview = gType === 'radial'
          ? `radial-gradient(circle, ${stops.slice().sort((a, b) => a.offset - b.offset).map((s) => `${s.color} ${s.offset}%`).join(', ')})`
          : `linear-gradient(${gAngle}deg, ${stops.slice().sort((a, b) => a.offset - b.offset).map((s) => `${s.color} ${s.offset}%`).join(', ')})`;

        const saveGrad = (next: { type: 'linear' | 'radial'; angle: number; stops: { color: string; offset: number }[] }) => {
          const sorted = next.stops.slice().sort((a, b) => a.offset - b.offset);
          updateLayer(layer.id, {
            fillGradient: {
              type: next.type,
              angle: next.angle,
              from: sorted[0]?.color || '#94FF9B',
              to: sorted[sorted.length - 1]?.color || '#0055FF',
              stops: next.stops,
            },
          });
        };

        return (
          <div className="sym-subcard rounded-2xl p-3 space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">Shape Gradient Fill</span>
              <input
                type="checkbox"
                checked={Boolean(g)}
                onChange={(e) => {
                  if (e.target.checked) {
                    saveGrad({ type: 'linear', angle: 135, stops });
                  } else {
                    updateLayer(layer.id, { fillGradient: undefined }, true, 'Remove Gradient');
                  }
                }}
                className="accent-[#58EEFF] w-4 h-4"
              />
            </label>

            {g && (
              <div className="space-y-2 text-[10px]">
                {/* Live Gradient Preview Bar */}
                <div className="w-full h-7 rounded-full border border-white/25" style={{ background: cssPreview }} />

                {/* Linear vs Radial */}
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-full bg-black/15">
                  {(['linear', 'radial'] as const).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => saveGrad({ type: tp, angle: gAngle, stops })}
                      className={`h-6 rounded-full capitalize text-[10px] transition ${
                        gType === tp ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5]'
                      }`}
                    >
                      {tp}
                    </button>
                  ))}
                </div>

                {/* Angle ± (Linear only) */}
                {gType === 'linear' && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-12">Angle ±</span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={gAngle}
                        onChange={(e) => saveGrad({ type: gType, angle: Number(e.target.value), stops })}
                        className="sym-slider flex-1"
                      />
                      <span className="font-mono w-9 text-right">{gAngle}°</span>
                    </div>
                    <div className="flex gap-1">
                      {[0, 45, 90, 135, 180].map((ang) => (
                        <button
                          key={ang}
                          type="button"
                          onClick={() => saveGrad({ type: gType, angle: ang, stops })}
                          className={`flex-1 h-5 rounded-full font-mono text-[9px] ${gAngle === ang ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
                        >
                          {ang}°
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Multiple Color Stops (2..8) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8b95a5]">Color Stops ({stops.length})</span>
                    {stops.length < 8 && (
                      <button
                        type="button"
                        onClick={() => {
                          const midColor = '#58EEFF';
                          saveGrad({ type: gType, angle: gAngle, stops: [...stops, { color: midColor, offset: 50 }] });
                        }}
                        className="h-5 px-2 rounded-full bg-[#58EEFF] text-white text-[9.5px] font-medium flex items-center gap-0.5"
                      >
                        <Plus className="w-2.5 h-2.5" /> Add Stop
                      </button>
                    )}
                  </div>
                  {stops.map((st, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={st.color}
                        onChange={(e) => {
                          const nextStops = stops.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item));
                          saveGrad({ type: gType, angle: gAngle, stops: nextStops });
                        }}
                        className="w-6 h-6 rounded-full bg-transparent border-0 cursor-pointer shrink-0"
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={st.offset}
                        onChange={(e) => {
                          const nextStops = stops.map((item, i) => (i === idx ? { ...item, offset: Number(e.target.value) } : item));
                          saveGrad({ type: gType, angle: gAngle, stops: nextStops });
                        }}
                        className="sym-slider flex-1"
                      />
                      <span className="font-mono text-[9.5px] w-7 text-right">{st.offset}%</span>
                      {stops.length > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextStops = stops.filter((_, i) => i !== idx);
                            saveGrad({ type: gType, angle: gAngle, stops: nextStops });
                          }}
                          className="w-5 h-5 rounded-full hover:bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* 1-Tap Multi-Color Presets */}
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  {([
                    { lbl: 'Mint', stops: [{ color: '#94FF9B', offset: 0 }, { color: '#00C2FF', offset: 100 }] },
                    { lbl: 'Sunset', stops: [{ color: '#FF6B35', offset: 0 }, { color: '#FF2E93', offset: 52 }, { color: '#4A00E0', offset: 100 }] },
                    { lbl: 'Ocean', stops: [{ color: '#0055FF', offset: 0 }, { color: '#58EEFF', offset: 50 }, { color: '#94FF9B', offset: 100 }] },
                    { lbl: 'Gold', stops: [{ color: '#FDE047', offset: 0 }, { color: '#F97316', offset: 100 }] },
                    { lbl: 'Cyber', stops: [{ color: '#EC4899', offset: 0 }, { color: '#8B5CF6', offset: 50 }, { color: '#06B6D4', offset: 100 }] },
                    { lbl: 'Mono', stops: [{ color: '#FFFFFF', offset: 0 }, { color: '#0F172A', offset: 100 }] },
                  ]).map((pre) => (
                    <button
                      key={pre.lbl}
                      type="button"
                      onClick={() => saveGrad({ type: gType, angle: gAngle, stops: pre.stops })}
                      className="h-6 rounded-full text-[9.5px] font-medium bg-black/15 hover:bg-black/25 flex items-center justify-center gap-1"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40"
                        style={{ background: `linear-gradient(135deg, ${pre.stops.map((s) => s.color).join(', ')})` }}
                      />
                      {pre.lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* v3.6 Transparency Gradient Mode (SVG Linear Alpha Mask) */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">Transparency Gradient</span>
          <input
            type="checkbox"
            checked={Boolean(layer.opacityGradient?.enabled)}
            onChange={(e) =>
              updateLayer(layer.id, {
                opacityGradient: {
                  enabled: e.target.checked,
                  angle: layer.opacityGradient?.angle ?? 90,
                  startOpacity: layer.opacityGradient?.startOpacity ?? 100,
                  endOpacity: layer.opacityGradient?.endOpacity ?? 0,
                },
              })
            }
            className="accent-[#58EEFF] w-4 h-4"
          />
        </label>
        {layer.opacityGradient?.enabled && (
          <div className="space-y-1.5 text-[10px]">
            <div className="flex items-center gap-2">
              <span className="text-[#8b95a5] w-12">Angle ±</span>
              <input
                type="range"
                min={-180}
                max={180}
                value={layer.opacityGradient.angle}
                onChange={(e) => updateLayer(layer.id, { opacityGradient: { ...layer.opacityGradient!, angle: Number(e.target.value) } })}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-9 text-right">{layer.opacityGradient.angle}°</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8b95a5] w-12">Start</span>
              <input
                type="range"
                min={0}
                max={100}
                value={layer.opacityGradient.startOpacity}
                onChange={(e) => updateLayer(layer.id, { opacityGradient: { ...layer.opacityGradient!, startOpacity: Number(e.target.value) } })}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-9 text-right">{layer.opacityGradient.startOpacity}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8b95a5] w-12">End</span>
              <input
                type="range"
                min={0}
                max={100}
                value={layer.opacityGradient.endOpacity}
                onChange={(e) => updateLayer(layer.id, { opacityGradient: { ...layer.opacityGradient!, endOpacity: Number(e.target.value) } })}
                className="sym-slider flex-1"
              />
              <span className="font-mono w-9 text-right">{layer.opacityGradient.endOpacity}%</span>
            </div>
          </div>
        )}
      </div>

      {layer.type === 'star' && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-[#9aa5b5]">Star Points</span>
            <span className="font-mono text-white">{layer.starPoints ?? 5}</span>
          </div>
          <input
            type="range"
            min={3}
            max={16}
            value={layer.starPoints ?? 5}
            onChange={(e) => updateLayer(layer.id, { starPoints: Number(e.target.value) })}
            className="sym-slider w-full"
          />
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-[#9aa5b5]">Inner Ratio</span>
            <span className="font-mono text-white">{Math.round((layer.starInnerRatio ?? 0.44) * 100)}%</span>
          </div>
          <input
            type="range"
            min={15}
            max={85}
            value={Math.round((layer.starInnerRatio ?? 0.44) * 100)}
            onChange={(e) => updateLayer(layer.id, { starInnerRatio: Number(e.target.value) / 100 })}
            className="sym-slider w-full"
          />
        </div>
      )}

      {(layer.type === 'text' || layer.type === 'textPath') && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">
            {layer.type === 'textPath' ? 'Curved Text on Path' : 'Typography'}
          </div>
          <input
            value={layer.text ?? ''}
            onChange={(e) => updateLayer(layer.id, { text: e.target.value })}
            className="w-full h-8 px-2.5 rounded-lg bg-black/35 border border-white/10 text-xs text-white outline-none focus:border-[#58EEFF]"
          />
          <select
            value={layer.fontFamily ?? FONTS[0].val}
            onChange={(e) => updateLayer(layer.id, { fontFamily: e.target.value }, true, 'Change Font')}
            className="w-full h-8 px-2 rounded-lg bg-black/35 border border-white/10 text-xs text-white outline-none"
          >
            {FONTS.map((f) => (
              <option key={f.label} value={f.val} className="bg-[#161d24] text-white">
                {f.label}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-14">Size</span>
            <input type="range" min={14} max={140} value={layer.fontSize ?? 48} onChange={(e) => updateLayer(layer.id, { fontSize: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono text-white w-7 text-right">{layer.fontSize ?? 48}</span>
          </div>
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-14">Tracking</span>
            <input type="range" min={-2} max={24} value={layer.letterSpacing ?? 2} onChange={(e) => updateLayer(layer.id, { letterSpacing: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono text-white w-7 text-right">{layer.letterSpacing ?? 2}</span>
          </div>

          {layer.type === 'textPath' && (
            <>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Radius</span>
                <input type="range" min={80} max={500} value={layer.arcRadius ?? 280} onChange={(e) => updateLayer(layer.id, { arcRadius: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono text-white w-7 text-right">{layer.arcRadius ?? 280}</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Arc Span</span>
                <input type="range" min={60} max={340} value={layer.arcAngle ?? 210} onChange={(e) => updateLayer(layer.id, { arcAngle: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono text-white w-7 text-right">{layer.arcAngle ?? 210}°</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Offset</span>
                <input type="range" min={10} max={90} value={layer.textOffset ?? 50} onChange={(e) => updateLayer(layer.id, { textOffset: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono text-white w-7 text-right">{layer.textOffset ?? 50}%</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
