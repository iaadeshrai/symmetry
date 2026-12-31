import React, { useState } from 'react';
import { X, Plus, Sparkles } from '../icons';
import { ARTBOARD_PRESETS, DOC_UNITS, convertSizeToCanvasPx, type DocUnit } from '../../types/units';
import { useSymmetryStore } from '../../state/useSymmetryStore';

const BG_SWATCHES = ['transparent', '#ffffff', '#eef4f9', '#ECE9DA', '#0d1117', '#151b23'];

export const NewDocModal: React.FC = () => {
  const { newDocOpen, setNewDocOpen, createDocument } = useSymmetryStore();
  const [title, setTitle] = useState('Untitled Symmetry');
  const [unit, setUnit] = useState<DocUnit>('px');
  const [width, setWidth] = useState(1920);
  const [height, setHeight] = useState(1080);
  const [dpi, setDpi] = useState<72 | 150 | 300>(300);
  const [initialBoards, setInitialBoards] = useState(1);
  const [background, setBackground] = useState('#ffffff');
  const [colorSpace, setColorSpace] = useState<'RGB' | 'CMYK'>('RGB');
  const [withCurvedText, setWithCurvedText] = useState(false);

  if (!newDocOpen) return null;

  const pxPreview = convertSizeToCanvasPx(width, height, unit, dpi);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    createDocument({
      title,
      width: pxPreview.width,
      height: pxPreview.height,
      background,
      colorSpace,
      initialBoards,
      withCurvedText,
    });
    setTitle('Untitled Symmetry');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4 animate-sym-fade"
      onClick={() => setNewDocOpen(false)}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="sym-panel w-full max-w-md max-h-[90vh] overflow-y-auto sym-scroll rounded-[26px] p-5 space-y-3.5 animate-sym-pop"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">New Artboard / PPT Deck</h2>
            <p className="text-[11px] text-[#8b95a5]">Choose units (px, in, cm, mm, ft, pt), RGB/CMYK & slide count</p>
          </div>
          <button
            type="button"
            onClick={() => setNewDocOpen(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-[10.5px] text-[#8b95a5] uppercase tracking-wider">Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3.5 rounded-full bg-black/15 border border-white/10 text-xs outline-none focus:border-[#58EEFF]"
            placeholder="Project / Presentation title"
          />
        </label>

        {/* Unit Selector (px, in, cm, mm, ft, pt) */}
        <div className="flex items-center justify-between gap-2">
          <div className="grid grid-cols-6 gap-0.5 p-0.5 rounded-full bg-black/15 flex-1">
            {DOC_UNITS.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnit(u.id)}
                className={`h-6 rounded-full text-[10px] font-mono transition ${
                  unit === u.id ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
          <select
            value={dpi}
            onChange={(e) => setDpi(Number(e.target.value) as 72 | 150 | 300)}
            className="h-7 px-2 rounded-full bg-black/15 text-[10px] font-mono outline-none"
          >
            <option value={72}>72 DPI</option>
            <option value={150}>150 DPI</option>
            <option value={300}>300 DPI</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block space-y-1">
            <span className="text-[10px] text-[#8b95a5] uppercase tracking-wider">Width ({unit})</span>
            <input
              type="number"
              step="any"
              min={0.5}
              value={width}
              onChange={(e) => setWidth(Number(e.target.value) || 1)}
              className="w-full h-9 px-3 rounded-full bg-black/15 border border-white/10 text-xs font-mono outline-none focus:border-[#58EEFF]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] text-[#8b95a5] uppercase tracking-wider">Height ({unit})</span>
            <input
              type="number"
              step="any"
              min={0.5}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value) || 1)}
              className="w-full h-9 px-3 rounded-full bg-black/15 border border-white/10 text-xs font-mono outline-none focus:border-[#58EEFF]"
            />
          </label>
        </div>
        <div className="text-[10px] font-mono text-[#8b95a5] text-right -mt-2">
          Canvas Output: {pxPreview.width} × {pxPreview.height} px
        </div>

        {/* Presets (PPT 16:9, PPT 4:3, A4, Letter, Card, Banner 4x2ft, Social) */}
        <div className="flex flex-wrap gap-1">
          {ARTBOARD_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setUnit(p.unit);
                setWidth(p.w);
                setHeight(p.h);
                setColorSpace(p.colorSpace);
                if (p.colorSpace === 'CMYK') setBackground('#ffffff');
              }}
              className="px-2.5 h-6 rounded-full text-[10px] bg-white/[0.08] hover:bg-[#58EEFF] hover:!text-white transition"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Initial Artboards / Slides Count (e.g. PPT deck!) */}
        <div className="flex items-center justify-between gap-2 sym-subcard rounded-2xl px-3 py-2 text-[11px]">
          <span className="text-[#8b95a5]">Artboards / Slides in file</span>
          <div className="flex items-center gap-1">
            {[1, 3, 5, 10].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setInitialBoards(cnt)}
                className={`w-7 h-6 rounded-full text-[10px] font-mono ${initialBoards === cnt ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
              >
                {cnt}
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={20}
              value={initialBoards}
              onChange={(e) => setInitialBoards(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-10 h-6 px-1.5 rounded-full bg-black/15 text-center font-mono text-[10px] outline-none"
            />
          </div>
        </div>

        {/* Document Color Space: RGB vs CMYK */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-black/15">
          {([
            { id: 'RGB', label: 'RGB · Digital / PPT' },
            { id: 'CMYK', label: 'CMYK · Print Proof' },
          ] as const).map((cs) => (
            <button
              key={cs.id}
              type="button"
              onClick={() => setColorSpace(cs.id)}
              className={`h-8 rounded-full text-[10.5px] font-medium transition ${
                colorSpace === cs.id ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
              }`}
            >
              {cs.label}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <span className="text-[10px] text-[#8b95a5] uppercase tracking-wider">Background</span>
          <div className="flex items-center gap-2">
            {BG_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setBackground(hex)}
                className={`w-7 h-7 rounded-full border-2 transition ${
                  hex === 'transparent' ? 'sym-checker' : ''
                } ${
                  background === hex ? 'border-[var(--sym-primary)] scale-110' : 'border-black/15 hover:scale-105'
                }`}
                style={hex === 'transparent' ? undefined : { backgroundColor: hex }}
                title={hex === 'transparent' ? 'Transparent Background (PNG/SVG)' : hex}
              />
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/[0.06] cursor-pointer text-[11px]">
          <input
            type="checkbox"
            checked={withCurvedText}
            onChange={(e) => setWithCurvedText(e.target.checked)}
            className="accent-[#58EEFF] w-3.5 h-3.5"
          />
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#58EEFF]" />
            Include Curved Text Starter
          </span>
        </label>

        <button
          type="submit"
          className="w-full h-10 rounded-full bg-[#58EEFF] text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-[0_6px_20px_var(--sym-primary-glow)] active:scale-[0.98] transition"
        >
          <Plus className="w-4 h-4" /> Create {initialBoards > 1 ? `${initialBoards} Slides / Artboards` : 'Artboard'}
        </button>
      </form>
    </div>
  );
};
