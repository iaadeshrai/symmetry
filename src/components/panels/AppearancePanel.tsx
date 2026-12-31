import React, { useEffect, useState } from 'react';
import {
  FlipHorizontal2,
  FlipVertical2,
  Sparkles,
  Plus,
  Minus,
  Trash2,
  AlignLeftSimple,
  AlignCenterHorizontal,
  AlignRightSimple,
  AlignTop,
  AlignCenterVertical,
  AlignBottom,
  Redo2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Droplets,
} from '../icons';
import { ARTBOARD_PRESETS, DOC_UNITS, convertSizeToCanvasPx, type DocUnit } from '../../types/units';
import { BLEND_MODES, type BlendMode } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { GradientEditor } from './GradientEditor';
import { ColorWheelButton } from './ColorWheelButton';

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
    alignSelectedLayer,
    setArtboardBackground,
    resizeArtboard,
    setDocColorSpace,
    addArtboardPage,
    switchArtboardPage,
    updateArtboardPageMeta,
    requestDeleteArtboard,
    setNewDocOpen,
    openPanel,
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
  const [lockRatio, setLockRatio] = useState(false);
  const [fillExpanded, setFillExpanded] = useState(false);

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

  /* ── ARTBOARD PROPERTIES (No Layer Selected) ── */
  if (!layer) {
    return (
      <div className="space-y-3">
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">Artboards ({pages.length})</span>
            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/20">
              {(['RGB', 'CMYK'] as const).map((cs) => (
                <button
                  key={cs}
                  onClick={() => setDocColorSpace(cs)}
                  className={`h-5 px-2 rounded-full text-[9.5px] font-medium transition ${
                    doc.colorSpace === cs ? 'bg-[#58EEFF] text-[#06141a]' : 'text-[#9aa5b5] hover:text-white'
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
                    active ? 'bg-[#58EEFF] text-[#06141a]' : 'bg-white/[0.06] hover:bg-white/[0.12]'
                  }`}
                >
                  <button
                    onClick={() => switchArtboardPage(ab.id)}
                    className="flex-1 flex items-center justify-between gap-1 text-left min-w-0"
                  >
                    <span className="truncate font-medium">{ab.name}</span>
                    <span className="text-[9px] font-mono opacity-75 shrink-0">{ab.colorSpace} · {ab.width}×{ab.height}</span>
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
              placeholder={`New artboard`}
              className="flex-1 min-w-0 h-7 px-2.5 rounded-full bg-black/15 text-[10.5px] outline-none"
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
                  name: newAbName.trim() || undefined,
                  width: px.width,
                  height: px.height,
                  background: newAbCs === 'CMYK' ? '#ffffff' : doc.background,
                  colorSpace: newAbCs,
                  placement: 'right',
                  anchorId: activeAbId,
                });
                setNewAbName('');
              }}
              className="h-7 px-2.5 rounded-full bg-[#58EEFF] text-[#06141a] text-[10px] font-medium flex items-center gap-0.5 shrink-0"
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
              className="w-full h-8 px-3 rounded-full bg-black/15 text-xs outline-none"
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
          <ColorWheelButton
            value={doc.background}
            onChange={setArtboardBackground}
            rainbow
            title="Pick custom artboard background color"
            className="w-8 h-8 rounded-full cursor-pointer border-2 border-white/30 shrink-0"
          />
          <span className="text-[10px] font-mono text-[#8b95a5] uppercase">{doc.background}</span>
        </div>

        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-[10.5px] uppercase tracking-wider text-[#8b95a5]">Artboard Size & Units</div>
            <span className="text-[9px] font-mono text-[#58EEFF] uppercase">{abUnit}</span>
          </div>
          <div className="grid grid-cols-6 gap-0.5 p-0.5 rounded-full bg-black/15">
            {DOC_UNITS.map((u) => (
              <button
                key={u.id}
                onClick={() => setAbUnit(u.id)}
                className={`h-5 rounded-full text-[9px] font-mono transition ${
                  abUnit === u.id ? 'bg-[#58EEFF] text-[#06141a]' : 'text-[#8b95a5]'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="h-8 px-2.5 rounded-full bg-black/15 flex items-center gap-1.5">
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
            <label className="h-8 px-2.5 rounded-full bg-black/15 flex items-center gap-1.5">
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
                className="px-2 h-6 rounded-full bg-white/[0.06] hover:bg-[#58EEFF] hover:!text-[#06141a] text-[9.5px] font-mono transition"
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
            className="w-full h-8 rounded-full bg-[#58EEFF] text-[#06141a] text-[11px] font-medium transition active:scale-95"
          >
            Apply Size ({boardW}×{boardH} {abUnit})
          </button>
          <button
            onClick={() => setNewDocOpen(true)}
            className="w-full h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[11px] flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" /> New Custom Artboard
          </button>
        </div>

        <label className="sym-subcard rounded-2xl p-3 flex items-center justify-between cursor-pointer">
          <div>
            <div className="text-xs font-medium">Print Bleed & Safe Zone</div>
            <div className="text-[10px] text-[#8b95a5]">3mm bleed box + 5% inner margin</div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(viewport.showBleed)}
            onChange={(e) => setViewport({ showBleed: e.target.checked })}
            className="accent-[#58EEFF] w-4 h-4"
          />
        </label>
      </div>
    );
  }

  /* ── FIGMA-STYLE PROPERTIES INSPECTOR (Layer Selected) ── */
  const hasStroke = layer.stroke.width > 0 && layer.stroke.color !== 'none';
  const hasFill = Boolean(layer.fillGradient) || (layer.fill && layer.fill !== 'none');
  const hasEffects = Boolean(layer.fx.shadowEnabled || layer.fx.glowEnabled || layer.fx.blurEnabled);
  const canGradient = layer.type === 'rect' || layer.type === 'ellipse' || layer.type === 'star';

  const gradVal = layer.fillGradient
    ? {
        type: (layer.fillGradient.type ?? 'linear') as 'linear' | 'radial',
        angle: layer.fillGradient.angle ?? 90,
        from: layer.fillGradient.from,
        to: layer.fillGradient.to,
        stops:
          layer.fillGradient.stops && layer.fillGradient.stops.length >= 2
            ? layer.fillGradient.stops
            : [{ color: layer.fillGradient.from, offset: 0, opacity: 100 }, { color: layer.fillGradient.to, offset: 100, opacity: 100 }],
      }
    : {
        type: 'linear' as const,
        angle: 90,
        from: layer.fill !== 'none' ? layer.fill : '#FFFFFF',
        to: '#999999',
        stops: [
          { color: layer.fill !== 'none' ? layer.fill : '#FFFFFF', offset: 0, opacity: 100 },
          { color: '#999999', offset: 100, opacity: 100 },
        ],
      };

  const fillChipBg = layer.fillGradient
    ? layer.fillGradient.type === 'radial'
      ? `radial-gradient(circle, ${(layer.fillGradient.stops ?? [{ color: layer.fillGradient.from, offset: 0 }, { color: layer.fillGradient.to, offset: 100 }]).slice().sort((a, b) => a.offset - b.offset).map((s) => `${s.color} ${s.offset}%`).join(', ')})`
      : `linear-gradient(${layer.fillGradient.angle ?? 90}deg, ${(layer.fillGradient.stops ?? [{ color: layer.fillGradient.from, offset: 0 }, { color: layer.fillGradient.to, offset: 100 }]).slice().sort((a, b) => a.offset - b.offset).map((s) => `${s.color} ${s.offset}%`).join(', ')})`
    : layer.fill;

  const setW = (nextW: number) => {
    const w = Math.max(12, nextW);
    if (lockRatio && layer.width > 0) {
      const ratio = layer.height / layer.width;
      updateLayer(layer.id, { width: w, height: Math.max(12, Math.round(w * ratio)) });
    } else {
      updateLayer(layer.id, { width: w });
    }
  };

  const setH = (nextH: number) => {
    const h = Math.max(12, nextH);
    if (lockRatio && layer.height > 0) {
      const ratio = layer.width / layer.height;
      updateLayer(layer.id, { height: h, width: Math.max(12, Math.round(h * ratio)) });
    } else {
      updateLayer(layer.id, { height: h });
    }
  };

  return (
    <div className="space-y-3 text-[11px]">
      {/* 1. POSITION */}
      <div className="space-y-2 pb-2.5 border-b border-black/10">
        <div className="text-[11px] font-semibold">Position</div>

        {/* 6 Align Buttons */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/[0.06] flex-1 justify-around">
            <button onClick={() => alignSelectedLayer('left')} title="Align Left" className="w-7 h-6 rounded hover:bg-black/10 flex items-center justify-center"><AlignLeftSimple className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelectedLayer('centerX')} title="Align Center Horizontal" className="w-7 h-6 rounded hover:bg-black/10 flex items-center justify-center"><AlignCenterHorizontal className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelectedLayer('right')} title="Align Right" className="w-7 h-6 rounded hover:bg-black/10 flex items-center justify-center"><AlignRightSimple className="w-3.5 h-3.5" /></button>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/[0.06] flex-1 justify-around">
            <button onClick={() => alignSelectedLayer('top')} title="Align Top" className="w-7 h-6 rounded hover:bg-black/10 flex items-center justify-center"><AlignTop className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelectedLayer('centerY')} title="Align Center Vertical" className="w-7 h-6 rounded hover:bg-black/10 flex items-center justify-center"><AlignCenterVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelectedLayer('bottom')} title="Align Bottom" className="w-7 h-6 rounded hover:bg-black/10 flex items-center justify-center"><AlignBottom className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        {/* X & Y */}
        <div className="grid grid-cols-2 gap-1.5">
          <label className="h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-2">
            <span className="text-[10px] text-[#8b95a5] w-3">X</span>
            <input
              type="number"
              value={Math.round(layer.x)}
              onChange={(e) => updateLayer(layer.id, { x: Number(e.target.value) || 0 })}
              className="w-full bg-transparent text-[11px] font-mono outline-none"
            />
          </label>
          <label className="h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-2">
            <span className="text-[10px] text-[#8b95a5] w-3">Y</span>
            <input
              type="number"
              value={Math.round(layer.y)}
              onChange={(e) => updateLayer(layer.id, { y: Number(e.target.value) || 0 })}
              className="w-full bg-transparent text-[11px] font-mono outline-none"
            />
          </label>
        </div>

        {/* Angle + Rotate 90 + Flip H + Flip V */}
        <div className="grid grid-cols-2 gap-1.5">
          <label className="h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-1.5">
            <span className="text-[10px] text-[#8b95a5]">∠</span>
            <input
              type="number"
              min={-360}
              max={360}
              value={Math.round(layer.rotation)}
              onChange={(e) => updateLayer(layer.id, { rotation: Number(e.target.value) || 0 })}
              className="w-full bg-transparent text-[11px] font-mono outline-none"
            />
            <span className="text-[10px] text-[#8b95a5]">°</span>
          </label>
          <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-black/[0.06]">
            <button
              onClick={() => updateLayer(layer.id, { rotation: ((Math.round(layer.rotation) + 90 + 180) % 360) - 180 }, true, 'Rotate +90°')}
              title="Rotate +90°"
              className="h-6 rounded hover:bg-black/10 flex items-center justify-center"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => updateLayer(layer.id, { flipX: !layer.flipX }, true, 'Flip H')}
              title="Flip Horizontal"
              className={`h-6 rounded flex items-center justify-center ${layer.flipX ? 'bg-[#58EEFF] text-[#06141a]' : 'hover:bg-black/10'}`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => updateLayer(layer.id, { flipY: !layer.flipY }, true, 'Flip V')}
              title="Flip Vertical"
              className={`h-6 rounded flex items-center justify-center ${layer.flipY ? 'bg-[#58EEFF] text-[#06141a]' : 'hover:bg-black/10'}`}
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. LAYOUT */}
      <div className="space-y-2 pb-2.5 border-b border-black/10">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">Layout</span>
          <button
            onClick={() => setLockRatio((v) => !v)}
            title={lockRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
              lockRatio ? 'bg-[#58EEFF] text-[#06141a]' : 'hover:bg-black/10 text-[#8b95a5]'
            }`}
          >
            {lockRatio ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <label className="h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-2">
            <span className="text-[10px] text-[#8b95a5] w-3">W</span>
            <input
              type="number"
              min={12}
              value={Math.round(layer.width)}
              onChange={(e) => setW(Number(e.target.value) || 12)}
              className="w-full bg-transparent text-[11px] font-mono outline-none"
            />
          </label>
          <label className="h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-2">
            <span className="text-[10px] text-[#8b95a5] w-3">H</span>
            <input
              type="number"
              min={12}
              value={Math.round(layer.height)}
              onChange={(e) => setH(Number(e.target.value) || 12)}
              className="w-full bg-transparent text-[11px] font-mono outline-none"
            />
          </label>
        </div>

        {(layer.type === 'rect' || layer.type === 'pixel' || layer.type === 'star') && (
          <div className="flex items-center justify-between gap-2">
            <label className="flex-1 h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-2">
              <span className="text-[10px] text-[#8b95a5]">R</span>
              <input
                type="number"
                min={0}
                max={180}
                value={layer.cornerRadius ?? 0}
                onChange={(e) => {
                  const r = Math.max(0, Math.min(180, Number(e.target.value) || 0));
                  updateLayer(
                    layer.id,
                    layer.type === 'star'
                      ? { cornerRadius: r, stroke: { ...layer.stroke, join: 'round', cap: 'round' } }
                      : { cornerRadius: r }
                  );
                }}
                className="w-full bg-transparent text-[11px] font-mono outline-none"
              />
            </label>
            {layer.type === 'pixel' && (
              <label className="flex items-center gap-1.5 text-[10.5px] cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={Boolean(layer.clipFrame)}
                  onChange={(e) =>
                    updateLayer(layer.id, { clipFrame: e.target.checked ? 'rect' : undefined, cornerRadius: layer.cornerRadius ?? 20 }, true, 'Clip content')
                  }
                  className="accent-[#58EEFF] w-3.5 h-3.5"
                />
                <span>Clip content</span>
              </label>
            )}
          </div>
        )}
      </div>

      {/* 3. APPEARANCE */}
      <div className="space-y-2 pb-2.5 border-b border-black/10">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">Appearance</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
              title={layer.visible ? 'Hide layer' : 'Show layer'}
              className="w-6 h-6 rounded-lg hover:bg-black/10 flex items-center justify-center"
            >
              {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-50" />}
            </button>
            <Droplets className="w-3.5 h-3.5 text-[#8b95a5]" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <label className="h-7 px-2.5 rounded-lg bg-black/[0.06] flex items-center gap-1.5">
            <span className="text-[10px] text-[#8b95a5]">Op</span>
            <input
              type="number"
              min={0}
              max={100}
              value={Math.round(layer.opacity * 100)}
              onChange={(e) => updateLayer(layer.id, { opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) / 100 })}
              className="w-full bg-transparent text-[11px] font-mono outline-none"
            />
            <span className="text-[9.5px] text-[#8b95a5]">%</span>
          </label>
          <select
            value={layer.blendMode}
            onChange={(e) => updateLayer(layer.id, { blendMode: e.target.value as BlendMode }, true, `Blend ${e.target.value}`)}
            className="h-7 px-2 rounded-lg bg-black/[0.06] text-[10.5px] outline-none cursor-pointer"
          >
            {BLEND_MODES.map((m) => (
              <option key={m.value} value={m.value} className="bg-[#161d24] text-white">{m.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. FILL (Solid / Linear / Radial + Inline Figma Gradient Editor!) */}
      <div className="space-y-2 pb-2.5 border-b border-black/10">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">Fill</span>
          <button
            onClick={() => {
              if (!hasFill) {
                updateLayer(layer.id, { fill: '#94FF9B' }, true, 'Add Fill');
              } else if (canGradient) {
                updateLayer(layer.id, { fillGradient: gradVal }, true, 'Enable Gradient');
                setFillExpanded(true);
              }
            }}
            title={hasFill ? 'Switch to Gradient Fill' : 'Add Fill'}
            className="w-6 h-6 rounded-full hover:bg-black/10 flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {hasFill && (
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              <div className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-black/[0.06] flex items-center gap-2">
                {layer.fillGradient ? (
                  <button
                    type="button"
                    onClick={() => setFillExpanded((v) => !v)}
                    className="w-5 h-5 rounded-[5px] border border-black/20 shrink-0"
                    style={{ background: fillChipBg }}
                  />
                ) : (
                  <ColorWheelButton
                    value={layer.fill === 'none' ? '#94FF9B' : layer.fill}
                    onChange={(hex) => updateLayer(layer.id, { fill: hex })}
                    title="Pick fill colour"
                    className="w-5 h-5 rounded-[5px] border border-black/20 shrink-0 cursor-pointer"
                  />
                )}
                <button
                  type="button"
                  onClick={() => canGradient && setFillExpanded((v) => !v)}
                  className="flex-1 text-left text-[11px] font-medium truncate"
                >
                  {layer.fillGradient ? (layer.fillGradient.type === 'radial' ? 'Radial' : 'Linear') : layer.fill.toUpperCase()}
                </button>
                <span className="font-mono text-[10px] text-[#8b95a5] shrink-0">{Math.round(layer.opacity * 100)}%</span>
              </div>
              <button
                onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                className="w-6 h-6 rounded-full hover:bg-black/10 flex items-center justify-center shrink-0"
                title="Toggle visibility"
              >
                {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-50" />}
              </button>
              <button
                onClick={() => {
                  updateLayer(layer.id, { fill: 'none', fillGradient: undefined }, true, 'Remove Fill');
                  setFillExpanded(false);
                }}
                className="w-6 h-6 rounded-full hover:bg-rose-500/20 hover:text-rose-500 flex items-center justify-center shrink-0"
                title="Remove fill"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>

            {canGradient && fillExpanded && (
              <div className="sym-subcard rounded-2xl p-2.5">
                <GradientEditor
                  value={gradVal}
                  onChange={(next) => updateLayer(layer.id, { fillGradient: next })}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. STROKE */}
      <div className="space-y-2 pb-2.5 border-b border-black/10">
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-semibold ${!hasStroke ? 'opacity-55' : ''}`}>Stroke</span>
          <button
            onClick={() =>
              updateLayer(
                layer.id,
                hasStroke
                  ? { stroke: { ...layer.stroke, width: 0, color: 'none' } }
                  : { stroke: { ...layer.stroke, width: Math.max(2, layer.stroke.width || 2), color: layer.stroke.color === 'none' ? '#0f172a' : layer.stroke.color } },
                true,
                hasStroke ? 'Remove Stroke' : 'Add Stroke'
              )
            }
            className="w-6 h-6 rounded-full hover:bg-black/10 flex items-center justify-center"
            title={hasStroke ? 'Remove stroke' : 'Add stroke'}
          >
            {hasStroke ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        </div>

        {hasStroke && (
          <div className="flex items-center gap-1.5">
            <div className="flex-1 h-8 px-2 rounded-lg bg-black/[0.06] flex items-center gap-2">
              <ColorWheelButton
                value={layer.stroke.color === 'none' ? '#0f172a' : layer.stroke.color}
                onChange={(hex) => updateLayer(layer.id, { stroke: { ...layer.stroke, color: hex } })}
                title="Pick stroke colour"
                className="w-5 h-5 rounded-[5px] border border-black/20 shrink-0 cursor-pointer"
              />
              <span className="font-mono text-[10.5px] flex-1 truncate">{layer.stroke.color.toUpperCase()}</span>
            </div>
            <label className="w-16 h-8 px-2 rounded-lg bg-black/[0.06] flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={400}
                value={layer.stroke.width}
                onChange={(e) => updateLayer(layer.id, { stroke: { ...layer.stroke, width: Math.max(0, Math.min(400, Number(e.target.value) || 0)) } })}
                className="w-full bg-transparent text-[11px] font-mono outline-none text-right"
              />
              <span className="text-[9px] text-[#8b95a5]">pt</span>
            </label>
          </div>
        )}
      </div>

      {/* 6. EFFECTS */}
      <div className="space-y-2 pb-1">
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-semibold ${!hasEffects ? 'opacity-55' : ''}`}>Effects</span>
          <button
            onClick={() =>
              updateLayer(
                layer.id,
                hasEffects
                  ? { fx: { ...layer.fx, shadowEnabled: false, glowEnabled: false, blurEnabled: false } }
                  : { fx: { ...layer.fx, shadowEnabled: true, shadowBlur: 18, shadowY: 8 } },
                true,
                hasEffects ? 'Clear Effects' : 'Add Drop Shadow'
              )
            }
            className="w-6 h-6 rounded-full hover:bg-black/10 flex items-center justify-center"
            title={hasEffects ? 'Clear effects' : 'Add drop shadow'}
          >
            {hasEffects ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        </div>

        {hasEffects && (
          <div className="flex items-center justify-between h-8 px-2.5 rounded-lg bg-black/[0.06] text-[10.5px]">
            <span>
              {[layer.fx.shadowEnabled && 'Shadow', layer.fx.glowEnabled && 'Glow', layer.fx.blurEnabled && 'Blur']
                .filter(Boolean)
                .join(' · ')}
            </span>
            <button onClick={() => openPanel('fx')} className="text-[#58EEFF] font-medium">Edit FX</button>
          </div>
        )}
      </div>

      {/* Extra Layer-Specific Power Tools */}
      {layer.type === 'path' && layer.points && layer.points.length > 2 && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2">
          <div className="text-[10.5px] uppercase tracking-wider text-[#58EEFF] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Sketch to Shapes
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button onClick={() => convertSketchToShape('ellipse')} className="h-7 rounded-lg bg-white/[0.07] hover:bg-[#58EEFF] text-[10.5px] transition">Circle</button>
            <button onClick={() => convertSketchToShape('rect')} className="h-7 rounded-lg bg-white/[0.07] hover:bg-[#58EEFF] text-[10.5px] transition">Rect</button>
            <button onClick={() => convertSketchToShape('star')} className="h-7 rounded-lg bg-white/[0.07] hover:bg-[#58EEFF] text-[10.5px] transition">Star</button>
          </div>
        </div>
      )}

      {layer.type === 'pixel' && (
        <div className="sym-subcard rounded-2xl p-3 space-y-1.5">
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
                  layer.clipFrame === val ? 'bg-[#58EEFF] text-[#06141a]' : 'bg-black/[0.06]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Transparency Gradient */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Transparency Gradient</span>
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
              <input type="range" min={-180} max={180} value={layer.opacityGradient.angle} onChange={(e) => updateLayer(layer.id, { opacityGradient: { ...layer.opacityGradient!, angle: Number(e.target.value) } })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{layer.opacityGradient.angle}°</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8b95a5] w-12">Start</span>
              <input type="range" min={0} max={100} value={layer.opacityGradient.startOpacity} onChange={(e) => updateLayer(layer.id, { opacityGradient: { ...layer.opacityGradient!, startOpacity: Number(e.target.value) } })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{layer.opacityGradient.startOpacity}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8b95a5] w-12">End</span>
              <input type="range" min={0} max={100} value={layer.opacityGradient.endOpacity} onChange={(e) => updateLayer(layer.id, { opacityGradient: { ...layer.opacityGradient!, endOpacity: Number(e.target.value) } })} className="sym-slider flex-1" />
              <span className="font-mono w-9 text-right">{layer.opacityGradient.endOpacity}%</span>
            </div>
          </div>
        )}
      </div>

      {layer.type === 'star' && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-[#9aa5b5]">Star Points</span>
            <span className="font-mono">{layer.starPoints ?? 5}</span>
          </div>
          <input type="range" min={3} max={16} value={layer.starPoints ?? 5} onChange={(e) => updateLayer(layer.id, { starPoints: Number(e.target.value) })} className="sym-slider w-full" />
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-[#9aa5b5]">Inner Ratio</span>
            <span className="font-mono">{Math.round((layer.starInnerRatio ?? 0.44) * 100)}%</span>
          </div>
          <input type="range" min={15} max={85} value={Math.round((layer.starInnerRatio ?? 0.44) * 100)} onChange={(e) => updateLayer(layer.id, { starInnerRatio: Number(e.target.value) / 100 })} className="sym-slider w-full" />
        </div>
      )}

      {(layer.type === 'text' || layer.type === 'textPath') && (
        <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
          <div className="text-[10.5px] uppercase tracking-wider text-[#58EEFF]">
            {layer.type === 'textPath' ? 'Curved Text on Path' : 'Typography'}
          </div>
          <input value={layer.text ?? ''} onChange={(e) => updateLayer(layer.id, { text: e.target.value })} className="w-full h-8 px-2.5 rounded-lg bg-black/[0.07] text-xs outline-none" />
          <select value={layer.fontFamily ?? FONTS[0].val} onChange={(e) => updateLayer(layer.id, { fontFamily: e.target.value }, true, 'Change Font')} className="w-full h-8 px-2 rounded-lg bg-black/[0.07] text-xs outline-none">
            {FONTS.map((f) => (
              <option key={f.label} value={f.val} className="bg-[#161d24] text-white">{f.label}</option>
            ))}
          </select>
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-14">Size</span>
            <input type="range" min={14} max={140} value={layer.fontSize ?? 48} onChange={(e) => updateLayer(layer.id, { fontSize: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono w-7 text-right">{layer.fontSize ?? 48}</span>
          </div>
          <div className="flex items-center gap-2 text-[10.5px]">
            <span className="text-[#8b95a5] w-14">Tracking</span>
            <input type="range" min={-2} max={24} value={layer.letterSpacing ?? 2} onChange={(e) => updateLayer(layer.id, { letterSpacing: Number(e.target.value) })} className="sym-slider flex-1" />
            <span className="font-mono w-7 text-right">{layer.letterSpacing ?? 2}</span>
          </div>
          {layer.type === 'textPath' && (
            <>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Radius</span>
                <input type="range" min={80} max={500} value={layer.arcRadius ?? 280} onChange={(e) => updateLayer(layer.id, { arcRadius: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-7 text-right">{layer.arcRadius ?? 280}</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Arc Span</span>
                <input type="range" min={60} max={340} value={layer.arcAngle ?? 210} onChange={(e) => updateLayer(layer.id, { arcAngle: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-7 text-right">{layer.arcAngle ?? 210}°</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Offset</span>
                <input type="range" min={10} max={90} value={layer.textOffset ?? 50} onChange={(e) => updateLayer(layer.id, { textOffset: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-7 text-right">{layer.textOffset ?? 50}%</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
