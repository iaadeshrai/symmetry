import React, { useRef, useState } from 'react';
import {
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignLeftSimple,
  AlignCenter,
  AlignRight,
  AlignRightSimple,
  AlignTop,
  TextAlignJustify,
  ListBullets,
  ListNumbers,
  Italic,
  Underline,
  Strikethrough,
  Plus,
  Spline,
  Upload,
  Trash2,
  ChevronDown,
  ChevronRight,
} from '../icons';
import { DEFAULT_FX, DEFAULT_STROKE, type CustomFont, type TextCase } from '../../types/symmetry';
import { findLayerById, injectGoogleFontLink, registerFontFace, useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

const GOOGLE_FONTS_CATALOG = [
  'Inter', 'Poppins', 'Montserrat', 'Roboto', 'Plus Jakarta Sans', 'Outfit',
  'Sora', 'DM Sans', 'Manrope', 'Space Grotesk', 'Raleway', 'Nunito',
  'Playfair Display', 'Lora', 'Merriweather', 'Instrument Serif', 'Cormorant Garamond', 'Libre Baskerville',
  'Bebas Neue', 'Oswald', 'Archivo Black', 'Syne', 'Righteous', 'Anton',
  'Pacifico', 'Caveat', 'Dancing Script', 'Lobster', 'Fira Code', 'IBM Plex Mono',
];

const FONTS = [
  { label: 'Manrope', val: '"Manrope", sans-serif' },
  { label: 'Space Grotesk', val: '"Space Grotesk", sans-serif' },
  { label: 'Syne Display', val: '"Syne", sans-serif' },
  { label: 'Instrument Serif', val: '"Instrument Serif", Georgia, serif' },
  { label: 'JetBrains Mono', val: '"JetBrains Mono", monospace' },
  { label: 'Georgia Editorial', val: 'Georgia, "Times New Roman", serif' },
  { label: 'System Sans', val: '-apple-system, "Segoe UI", sans-serif' },
  { label: 'Impact Poster', val: 'Impact, "Arial Black", sans-serif' },
];

export const TypographyPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    updateLayer,
    addLayer,
    alignSelectedLayer,
    toggleTextCurve,
    primaryColor,
    customFonts,
    addCustomFont,
    deleteCustomFont,
    showToast,
  } = useSymmetryStore();
  const fontInputRef = useRef<HTMLInputElement>(null);
  const [studioTab, setStudioTab] = useState<'character' | 'paragraph'>('character');
  const [gfOpen, setGfOpen] = useState(false);
  const [gfSearch, setGfSearch] = useState('');
  const [openSec, setOpenSec] = useState<Record<string, boolean>>({
    spacing: true,
    decor: true,
    transform: true,
    bullets: false,
    flow: false,
    typo: false,
  });

  const toggleSec = (k: string) => setOpenSec((s) => ({ ...s, [k]: !s[k] }));
  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
  const isText = layer && (layer.type === 'text' || layer.type === 'textPath');

  const handleImportFont = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
      showToast('Pick a .ttf, .otf, .woff, or .woff2 font file');
      return;
    }
    const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Custom Font';
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const fontObj: CustomFont = { id: uid('fnt'), name: cleanName, family: `"${cleanName}", sans-serif`, dataUrl };
      const ok = await registerFontFace(fontObj);
      if (!ok) {
        showToast(`Could not load font "${cleanName}"`);
        return;
      }
      addCustomFont(fontObj);
      if (isText && layer) {
        updateLayer(layer.id, { fontFamily: fontObj.family }, true, `Font: ${cleanName}`);
      }
      showToast(`Imported font: ${cleanName}`);
    };
    reader.readAsDataURL(file);
  };

  const createText = (kind: 'heading' | 'body' | 'caption' | 'curved') => {
    if (!doc) return;
    const cx = doc.width / 2;
    const cy = doc.height / 2;
    const fill = doc.background === '#ECE9DA' || doc.background === '#eef4f9' || doc.background === '#ffffff' ? '#0d1117' : '#ECE9DA';
    if (kind === 'curved') {
      addLayer(
        {
          id: uid('lyr'), name: 'Curved Badge Text', type: 'textPath',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
          x: cx - 260, y: cy - 260, width: 520, height: 520, rotation: 0,
          fill, stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
          text: 'SYMMETRY STUDIO · 2026', fontSize: 42, fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 700, letterSpacing: 6, arcRadius: 260, arcAngle: 215, textOffset: 50,
        },
        'Add Curved Text',
        true
      );
      return;
    }
    addLayer(
      {
        id: uid('lyr'),
        name: kind === 'heading' ? 'Display Heading' : kind === 'body' ? 'Editorial Copy' : 'Caption Label',
        type: 'text',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#facc15',
        x: cx - 220, y: cy - 45, width: 440, height: 90, rotation: 0,
        fill: kind === 'caption' ? '#58EEFF' : fill,
        stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        text: kind === 'heading' ? 'TYPOGRAPHY' : kind === 'body' ? 'Crafted vector design' : 'ISSUE 01 · SYMMETRY',
        fontSize: kind === 'heading' ? 76 : kind === 'body' ? 38 : 22,
        fontFamily: kind === 'heading' ? '"Syne", sans-serif' : kind === 'body' ? '"Instrument Serif", Georgia, serif' : '"JetBrains Mono", monospace',
        fontWeight: kind === 'heading' ? 800 : 400,
        letterSpacing: kind === 'caption' ? 6 : 1,
        lineHeight: 1.15,
        textAlign: 'center',
      },
      `Add ${kind}`,
      true
    );
  };

  const applyParagraphStyle = (style: 'none' | 'heading' | 'editorial' | 'caption' | 'quote') => {
    if (!layer) return;
    if (style === 'heading') updateLayer(layer.id, { paragraphStyle: style, fontSize: 72, fontWeight: 800, letterSpacing: 2, textCase: 'upper' }, true, 'Style: Heading');
    else if (style === 'editorial') updateLayer(layer.id, { paragraphStyle: style, fontSize: 34, fontWeight: 400, lineHeight: 1.45, fontFamily: '"Instrument Serif", Georgia, serif', textCase: 'none' }, true, 'Style: Editorial');
    else if (style === 'caption') updateLayer(layer.id, { paragraphStyle: style, fontSize: 18, fontWeight: 500, letterSpacing: 6, textCase: 'upper' }, true, 'Style: Caption');
    else if (style === 'quote') updateLayer(layer.id, { paragraphStyle: style, fontSize: 40, italic: true, lineHeight: 1.35 }, true, 'Style: Quote');
    else updateLayer(layer.id, { paragraphStyle: 'none' });
  };

  const SectionHeader: React.FC<{ id: string; title: string }> = ({ id, title }) => (
    <button
      onClick={() => toggleSec(id)}
      className="w-full flex items-center justify-between text-[10.5px] font-medium text-[#cbd5e1] py-1 px-0.5 hover:text-[#58EEFF] transition"
    >
      <span>{title}</span>
      {openSec[id] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
    </button>
  );

  return (
    <div className="space-y-2.5">
      {/* Quick Add Presets */}
      <div className="grid grid-cols-2 gap-1.5">
        <button onClick={() => createText('heading')} className="h-8 rounded-full bg-[#58EEFF] text-white text-[11px] flex items-center justify-center gap-1 active:scale-95 transition">
          <Plus className="w-3.5 h-3.5" /> Heading
        </button>
        <button onClick={() => createText('curved')} className="h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.13] text-[11px] text-white flex items-center justify-center gap-1 transition">
          <Spline className="w-3.5 h-3.5 text-[#58EEFF]" /> Curved Arc
        </button>
        <button onClick={() => createText('body')} className="h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[10.5px] text-[#dce3ed] transition">
          + Editorial
        </button>
        <button onClick={() => createText('caption')} className="h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[10.5px] text-[#dce3ed] transition">
          + Caption
        </button>
      </div>

      {/* Import Custom Font + Google Fonts Browser */}
      <div className="space-y-1.5">
        <input ref={fontInputRef} type="file" accept=".ttf,.otf,.woff,.woff2" onChange={handleImportFont} className="hidden" />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => fontInputRef.current?.click()}
            className="h-8 rounded-full bg-white/[0.08] hover:bg-[#58EEFF]/20 hover:text-[#58EEFF] text-[10px] text-[#dce3ed] flex items-center justify-center gap-1 transition active:scale-95"
          >
            <Upload className="w-3.5 h-3.5" /> Import Font
          </button>
          <button
            onClick={() => setGfOpen((v) => !v)}
            className={`h-8 rounded-full text-[10px] font-medium flex items-center justify-center gap-1 transition active:scale-95 ${
              gfOpen ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.08] hover:bg-[#58EEFF]/20 hover:text-[#58EEFF] text-[#dce3ed]'
            }`}
          >
            G Google Fonts
          </button>
        </div>

        {gfOpen && (
          <div className="sym-subcard rounded-2xl p-2.5 space-y-2 animate-sym-pop">
            <input
              value={gfSearch}
              onChange={(e) => setGfSearch(e.target.value)}
              placeholder="Search Google Fonts (e.g. Poppins, Playfair)..."
              className="w-full h-7 px-2.5 rounded-full bg-black/20 border border-white/10 text-[10px] outline-none focus:border-[#58EEFF]"
            />
            <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto sym-scroll pr-0.5">
              {GOOGLE_FONTS_CATALOG.filter((name) => !gfSearch.trim() || name.toLowerCase().includes(gfSearch.toLowerCase())).map((name) => {
                const family = `"${name}", sans-serif`;
                const added = customFonts.some((f) => f.name.toLowerCase() === name.toLowerCase());
                return (
                  <button
                    key={name}
                    onClick={async () => {
                      injectGoogleFontLink(name);
                      const fontObj: CustomFont = { id: uid('gf'), name, family, dataUrl: `google:${name}` };
                      await registerFontFace(fontObj);
                      addCustomFont(fontObj);
                      if (isText && layer) {
                        updateLayer(layer.id, { fontFamily: family }, true, `Google Font: ${name}`);
                      }
                      showToast(`Loaded Google Font: ${name}`);
                    }}
                    className={`h-7 px-2 rounded-full text-[10px] truncate text-left transition ${
                      added ? 'bg-[#58EEFF] text-white' : 'bg-black/15 hover:bg-[#58EEFF]/25'
                    }`}
                  >
                    {added ? '✓ ' : '+ '}{name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {customFonts.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {customFonts.map((f) => (
              <div key={f.id} className="inline-flex items-center gap-1 h-6 pl-2 pr-1 rounded-full bg-white/[0.07] text-[10px]">
                <button
                  onClick={() => {
                    if (isText && layer) updateLayer(layer.id, { fontFamily: f.family }, true, `Font: ${f.name}`);
                    else showToast(`Select a text layer to apply ${f.name}`);
                  }}
                  style={{ fontFamily: f.family }}
                  className="hover:text-[#58EEFF] max-w-[110px] truncate"
                >
                  {f.name}
                </button>
                <button onClick={() => deleteCustomFont(f.id)} title="Remove imported font" className="w-4 h-4 rounded-full hover:bg-black/25 flex items-center justify-center opacity-70 hover:opacity-100">
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!isText ? (
        <div className="sym-subcard rounded-2xl p-4 text-center text-[11px] text-[#8b95a5]">
          Select any Text or Curved Text layer, or add a preset above to open full Affinity <b>Character</b> & <b>Paragraph</b> studios.
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Editable Text Content */}
          <textarea
            rows={2}
            value={layer.text ?? ''}
            onChange={(e) => updateLayer(layer.id, { text: e.target.value })}
            className="w-full p-2.5 rounded-2xl bg-black/25 border border-white/10 text-xs text-white outline-none focus:border-[#58EEFF] resize-none"
          />

          {/* 6-Way Artboard Alignment + Curve Conversion */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-6 gap-1">
              {(
                [
                  ['left', 'Align Left', <AlignLeftSimple className="w-3.5 h-3.5" />],
                  ['centerX', 'Center Horizontal', <AlignCenterHorizontal className="w-3.5 h-3.5" />],
                  ['right', 'Align Right', <AlignRightSimple className="w-3.5 h-3.5" />],
                  ['top', 'Align Top', <AlignTop className="w-3.5 h-3.5" />],
                  ['centerY', 'Center Vertical', <AlignCenterVertical className="w-3.5 h-3.5" />],
                  ['bottom', 'Align Bottom', <AlignBottom className="w-3.5 h-3.5" />],
                ] as const
              ).map(([dir, title, icon]) => (
                <button
                  key={dir}
                  title={title}
                  onClick={() => alignSelectedLayer(dir)}
                  className="h-7 rounded-full bg-white/[0.06] hover:bg-[#58EEFF] hover:text-white flex items-center justify-center transition"
                >
                  {icon}
                </button>
              ))}
            </div>
            <button
              onClick={() => toggleTextCurve(layer.id)}
              className="w-full h-7 rounded-full bg-white/[0.07] hover:bg-[#58EEFF]/20 hover:text-[#58EEFF] text-[10.5px] flex items-center justify-center gap-1.5 transition"
            >
              <Spline className="w-3.5 h-3.5 text-[#58EEFF]" />
              {layer.type === 'textPath' ? 'Straighten Curved Text' : 'Convert to Curved Arc'}
            </button>
          </div>

          {/* Character / Paragraph Segmented Tabs (Image 2) */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-black/20">
            <button
              onClick={() => setStudioTab('character')}
              className={`h-7 rounded-full text-[11px] font-medium transition ${studioTab === 'character' ? 'bg-[#58EEFF] text-white' : 'text-[#9aa5b5] hover:text-white'}`}
            >
              Character
            </button>
            <button
              onClick={() => setStudioTab('paragraph')}
              className={`h-7 rounded-full text-[11px] font-medium transition ${studioTab === 'paragraph' ? 'bg-[#58EEFF] text-white' : 'text-[#9aa5b5] hover:text-white'}`}
            >
              Paragraph
            </button>
          </div>

          {studioTab === 'character' ? (
            <div className="space-y-2.5">
              {/* Font Family, Weight, Size */}
              <div className="grid grid-cols-3 gap-1.5">
                <select
                  value={layer.fontFamily ?? FONTS[0].val}
                  onChange={(e) => updateLayer(layer.id, { fontFamily: e.target.value }, true, 'Font Family')}
                  className="col-span-2 h-8 px-2 rounded-full bg-black/25 border border-white/10 text-[10.5px] text-white outline-none"
                >
                  {customFonts.length > 0 && (
                    <optgroup label="Imported Fonts" className="bg-[#161d24] text-[#58EEFF]">
                      {customFonts.map((f) => (
                        <option key={f.id} value={f.family} className="bg-[#161d24] text-white">{f.name}</option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Built-in Fonts" className="bg-[#161d24] text-[#8b95a5]">
                    {FONTS.map((f) => (
                      <option key={f.label} value={f.val} className="bg-[#161d24] text-white">{f.label}</option>
                    ))}
                  </optgroup>
                </select>
                <select
                  value={layer.fontWeight ?? 700}
                  onChange={(e) => updateLayer(layer.id, { fontWeight: Number(e.target.value) })}
                  className="h-8 px-2 rounded-full bg-black/25 border border-white/10 text-[10.5px] text-white outline-none"
                >
                  {[300, 400, 500, 600, 700, 800, 900].map((w) => (
                    <option key={w} value={w} className="bg-[#161d24] text-white">{w}</option>
                  ))}
                </select>
              </div>

              <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center gap-2 text-[10.5px]">
                  <span className="text-[#8b95a5] w-14">Size</span>
                  <input type="range" min={10} max={180} value={layer.fontSize ?? 48} onChange={(e) => updateLayer(layer.id, { fontSize: Number(e.target.value) })} className="sym-slider flex-1" />
                  <span className="font-mono w-9 text-right">{layer.fontSize ?? 48}pt</span>
                </div>
                <div className="flex items-center gap-2 text-[10.5px]">
                  <span className="text-[#8b95a5] w-14">Outline</span>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={layer.stroke.width}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      updateLayer(layer.id, {
                        stroke: { ...layer.stroke, width: w, color: w === 0 ? 'none' : layer.stroke.color === 'none' ? primaryColor : layer.stroke.color },
                      });
                    }}
                    className="sym-slider flex-1"
                  />
                  <span className="font-mono w-9 text-right">{layer.stroke.width}px</span>
                </div>
              </div>

              {/* Decorations Accordion (Image 2: Underline / Strikethrough / Double) */}
              <div className="sym-subcard rounded-2xl px-2.5 py-1.5 space-y-2">
                <SectionHeader id="decor" title="Decorations" />
                {openSec.decor && (
                  <div className="space-y-1.5 pb-1">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateLayer(layer.id, { italic: !layer.italic })}
                        title="Italic"
                        className={`flex-1 h-7 rounded-full flex items-center justify-center transition ${layer.italic ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => updateLayer(layer.id, { underline: !layer.underline, underlineStyle: !layer.underline ? 'single' : 'none' })}
                        title="Single Underline"
                        className={`flex-1 h-7 rounded-full flex items-center justify-center transition ${layer.underline && layer.underlineStyle !== 'double' ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                      >
                        <Underline className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => updateLayer(layer.id, { underline: true, underlineStyle: 'double' })}
                        title="Double Underline"
                        className={`flex-1 h-7 rounded-full text-[10px] underline decoration-double transition ${layer.underlineStyle === 'double' ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                      >
                        U₂
                      </button>
                      <button
                        onClick={() => updateLayer(layer.id, { strikethrough: !layer.strikethrough, strikeStyle: !layer.strikethrough ? 'single' : 'none' })}
                        title="Strikethrough"
                        className={`flex-1 h-7 rounded-full flex items-center justify-center transition ${layer.strikethrough ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                      >
                        <Strikethrough className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {([
                        { id: 'none', label: 'Aa' },
                        { id: 'upper', label: 'AA' },
                        { id: 'lower', label: 'aa' },
                        { id: 'title', label: 'Title' },
                      ] as { id: TextCase; label: string }[]).map((c) => (
                        <button
                          key={c.id}
                          onClick={() => updateLayer(layer.id, { textCase: c.id })}
                          className={`h-6 rounded-full text-[10px] transition ${(layer.textCase ?? 'none') === c.id ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Position & Transform Accordion (Image 2: Kerning, Tracking, Baseline, Leading Override, Shear, H/V Scale, Super/Subscript) */}
              <div className="sym-subcard rounded-2xl px-2.5 py-1.5 space-y-2">
                <SectionHeader id="transform" title="Position & Transform" />
                {openSec.transform && (
                  <div className="space-y-2 pb-1 text-[10px]">
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex items-center justify-between h-7 px-2 rounded-full bg-black/15">
                        <span className="text-[#8b95a5]">X</span>
                        <input
                          type="number"
                          value={Math.round(layer.x)}
                          onChange={(e) => updateLayer(layer.id, { x: Number(e.target.value) || 0 })}
                          className="w-14 bg-transparent text-right font-mono outline-none"
                        />
                      </label>
                      <label className="flex items-center justify-between h-7 px-2 rounded-full bg-black/15">
                        <span className="text-[#8b95a5]">Y</span>
                        <input
                          type="number"
                          value={Math.round(layer.y)}
                          onChange={(e) => updateLayer(layer.id, { y: Number(e.target.value) || 0 })}
                          className="w-14 bg-transparent text-right font-mono outline-none"
                        />
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">Rotate ±</span>
                      <input type="range" min={-180} max={180} value={Math.round(layer.rotation)} onChange={(e) => updateLayer(layer.id, { rotation: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{Math.round(layer.rotation)}°</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">Kerning</span>
                      <input type="range" min={-50} max={150} value={layer.kerning ?? 0} onChange={(e) => updateLayer(layer.id, { kerning: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{layer.kerning ?? 0}‰</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">Tracking</span>
                      <input type="range" min={-4} max={32} value={layer.letterSpacing ?? 0} onChange={(e) => updateLayer(layer.id, { letterSpacing: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{layer.letterSpacing ?? 0}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">Baseline</span>
                      <input type="range" min={-40} max={40} value={layer.baselineShift ?? 0} onChange={(e) => updateLayer(layer.id, { baselineShift: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{layer.baselineShift ?? 0}pt</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">Shear</span>
                      <input type="range" min={-35} max={35} value={layer.shearDeg ?? 0} onChange={(e) => updateLayer(layer.id, { shearDeg: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{layer.shearDeg ?? 0}°</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">H-Scale</span>
                      <input type="range" min={50} max={180} value={layer.scaleX ?? 100} onChange={(e) => updateLayer(layer.id, { scaleX: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{layer.scaleX ?? 100}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">V-Scale</span>
                      <input type="range" min={50} max={180} value={layer.scaleY ?? 100} onChange={(e) => updateLayer(layer.id, { scaleY: Number(e.target.value) })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{layer.scaleY ?? 100}%</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 pt-0.5">
                      {([
                        ['none', 'Normal'],
                        ['super', 'X² Super'],
                        ['sub', 'X₂ Sub'],
                      ] as const).map(([m, lbl]) => (
                        <button
                          key={m}
                          onClick={() => updateLayer(layer.id, { scriptMode: m })}
                          className={`h-6 rounded-full text-[9.5px] transition ${(layer.scriptMode ?? 'none') === m ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center justify-between pt-0.5 cursor-pointer">
                      <span className="text-[#8b95a5]">No break</span>
                      <input type="checkbox" checked={Boolean(layer.noBreak)} onChange={(e) => updateLayer(layer.id, { noBreak: e.target.checked })} className="accent-[#58EEFF] w-3.5 h-3.5" />
                    </label>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Paragraph Studio Tab (Image 2) */
            <div className="space-y-2.5">
              {/* Alignment Row */}
              <div className="flex items-center gap-1">
                {(['left', 'center', 'right', 'justify'] as const).map((al) => (
                  <button
                    key={al}
                    title={`Align ${al}`}
                    onClick={() => updateLayer(layer.id, { textAlign: al })}
                    className={`flex-1 h-8 rounded-full flex items-center justify-center transition ${(layer.textAlign ?? 'center') === al ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                  >
                    {al === 'left' ? <AlignLeft className="w-3.5 h-3.5" /> : al === 'center' ? <AlignCenter className="w-3.5 h-3.5" /> : al === 'right' ? <AlignRight className="w-3.5 h-3.5" /> : <TextAlignJustify className="w-3.5 h-3.5" />}
                  </button>
                ))}
                <button
                  title="Bullets"
                  onClick={() => updateLayer(layer.id, { listStyle: layer.listStyle === 'bullet' ? 'none' : 'bullet' })}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition ${layer.listStyle === 'bullet' ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                >
                  <ListBullets className="w-3.5 h-3.5" />
                </button>
                <button
                  title="Numbered List"
                  onClick={() => updateLayer(layer.id, { listStyle: layer.listStyle === 'number' ? 'none' : 'number' })}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition ${layer.listStyle === 'number' ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06] text-[#cbd5e1]'}`}
                >
                  <ListNumbers className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Paragraph Style Preset */}
              <select
                value={layer.paragraphStyle ?? 'none'}
                onChange={(e) => applyParagraphStyle(e.target.value as 'none' | 'heading' | 'editorial' | 'caption' | 'quote')}
                className="w-full h-8 px-3 rounded-full bg-black/25 border border-white/10 text-[11px] text-white outline-none"
              >
                <option value="none" className="bg-[#161d24]">[No Style]</option>
                <option value="heading" className="bg-[#161d24]">Heading Display</option>
                <option value="editorial" className="bg-[#161d24]">Editorial Body</option>
                <option value="caption" className="bg-[#161d24]">Tracked Caption</option>
                <option value="quote" className="bg-[#161d24]">Pull Quote</option>
              </select>

              {/* Spacing Accordion (Image 2) */}
              <div className="sym-subcard rounded-2xl px-2.5 py-1.5 space-y-2">
                <SectionHeader id="spacing" title="Spacing" />
                {openSec.spacing && (
                  <div className="space-y-2 pb-1 text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-16">Leading</span>
                      <input type="range" min={80} max={240} value={Math.round((layer.lineHeight ?? 1.2) * 100)} onChange={(e) => updateLayer(layer.id, { lineHeight: Number(e.target.value) / 100 })} className="sym-slider flex-1" />
                      <span className="font-mono w-9 text-right">{(layer.lineHeight ?? 1.2).toFixed(1)}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex items-center justify-between px-2 h-7 rounded-full bg-black/20">
                        <span className="text-[#8b95a5]">1st Ind</span>
                        <input type="number" value={layer.indentFirst ?? 0} onChange={(e) => updateLayer(layer.id, { indentFirst: Number(e.target.value) || 0 })} className="w-10 bg-transparent text-right font-mono outline-none" />
                      </label>
                      <label className="flex items-center justify-between px-2 h-7 rounded-full bg-black/20">
                        <span className="text-[#8b95a5]">Left</span>
                        <input type="number" value={layer.indentLeft ?? 0} onChange={(e) => updateLayer(layer.id, { indentLeft: Number(e.target.value) || 0 })} className="w-10 bg-transparent text-right font-mono outline-none" />
                      </label>
                      <label className="flex items-center justify-between px-2 h-7 rounded-full bg-black/20">
                        <span className="text-[#8b95a5]">Before</span>
                        <input type="number" value={layer.spaceBefore ?? 0} onChange={(e) => updateLayer(layer.id, { spaceBefore: Number(e.target.value) || 0 })} className="w-10 bg-transparent text-right font-mono outline-none" />
                      </label>
                      <label className="flex items-center justify-between px-2 h-7 rounded-full bg-black/20">
                        <span className="text-[#8b95a5]">After</span>
                        <input type="number" value={layer.spaceAfter ?? 0} onChange={(e) => updateLayer(layer.id, { spaceAfter: Number(e.target.value) || 0 })} className="w-10 bg-transparent text-right font-mono outline-none" />
                      </label>
                    </div>
                    <label className="flex items-center justify-between cursor-pointer pt-0.5">
                      <span className="text-[#8b95a5]">Align to Baseline Grid</span>
                      <input type="checkbox" checked={Boolean(layer.alignBaselineGrid)} onChange={(e) => updateLayer(layer.id, { alignBaselineGrid: e.target.checked })} className="accent-[#58EEFF] w-3.5 h-3.5" />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#8b95a5]">Use modern leading</span>
                      <input type="checkbox" checked={layer.modernLeading ?? true} onChange={(e) => updateLayer(layer.id, { modernLeading: e.target.checked })} className="accent-[#58EEFF] w-3.5 h-3.5" />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#8b95a5]">Space between same styles</span>
                      <input type="checkbox" checked={Boolean(layer.spaceSameStyle)} onChange={(e) => updateLayer(layer.id, { spaceSameStyle: e.target.checked })} className="accent-[#58EEFF] w-3.5 h-3.5" />
                    </label>
                  </div>
                )}
              </div>

              {/* Advanced Collapsible Options (Image 2) */}
              <div className="sym-subcard rounded-2xl px-2.5 py-1.5 space-y-1">
                <SectionHeader id="flow" title="Bullets, Flow & Drop Caps" />
                {openSec.flow && (
                  <div className="space-y-1.5 pb-1 text-[10px]">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#8b95a5]">Hyphenation</span>
                      <input type="checkbox" checked={Boolean(layer.hyphenate)} onChange={(e) => updateLayer(layer.id, { hyphenate: e.target.checked })} className="accent-[#58EEFF] w-3.5 h-3.5" />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#8b95a5]">Drop Cap</span>
                      <input type="checkbox" checked={Boolean(layer.dropCap)} onChange={(e) => updateLayer(layer.id, { dropCap: e.target.checked })} className="accent-[#58EEFF] w-3.5 h-3.5" />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {layer.type === 'textPath' && (
            <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Curved Path Controls</div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Radius</span>
                <input type="range" min={80} max={500} value={layer.arcRadius ?? 280} onChange={(e) => updateLayer(layer.id, { arcRadius: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{layer.arcRadius ?? 280}</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Arc Span</span>
                <input type="range" min={60} max={340} value={layer.arcAngle ?? 210} onChange={(e) => updateLayer(layer.id, { arcAngle: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{layer.arcAngle ?? 210}°</span>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="text-[#8b95a5] w-14">Offset</span>
                <input type="range" min={10} max={90} value={layer.textOffset ?? 50} onChange={(e) => updateLayer(layer.id, { textOffset: Number(e.target.value) })} className="sym-slider flex-1" />
                <span className="font-mono w-8 text-right">{layer.textOffset ?? 50}%</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
