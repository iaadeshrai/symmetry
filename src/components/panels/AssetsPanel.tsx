import React, { useRef, useState } from 'react';
import { Sparkles, Star, Type, Circle, Square, QrCode, Upload } from '../icons';
import QRCode from 'qrcode';
import { DEFAULT_FX, DEFAULT_STROKE, type LayerNode } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { ColorWheelButton } from './ColorWheelButton';
import { uid } from '../../state/sampleData';

const ICON_PACK_LIBRARY: { name: string; pack: 'UI' | 'Media' | 'Arrow' | 'Badge'; path: string; fill?: boolean }[] = [
  // UI (8)
  { name: 'Home', pack: 'UI', path: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { name: 'Check', pack: 'UI', path: 'M20 6L9 17l-5-5' },
  { name: 'Search', pack: 'UI', path: 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm10 18l-4.35-4.35' },
  { name: 'Bell', pack: 'UI', path: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9zm-4.27 13a2 2 0 0 1-3.46 0' },
  { name: 'Lock', pack: 'UI', path: 'M5 11h14v10H5zM7 11V7a5 5 0 0 1 10 0v4' },
  { name: 'Globe', pack: 'UI', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20' },
  { name: 'Send', pack: 'UI', path: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z' },
  { name: 'Bookmark', pack: 'UI', path: 'M6 3h12v18l-6-4-6 4V3z', fill: true },

  // Media (6)
  { name: 'Camera', pack: 'Media', path: 'M4 8h3l2-2h6l2 2h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  { name: 'Play', pack: 'Media', path: 'M6 4l14 8-14 8V4z', fill: true },
  { name: 'Music', pack: 'Media', path: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' },
  { name: 'Mic', pack: 'Media', path: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3' },
  { name: 'Share', pack: 'Media', path: 'M4 12v8h16v-8M16 6l-4-4-4 4M12 2v13' },
  { name: 'Cloud', pack: 'Media', path: 'M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z' },

  // Badge / Brand (6)
  { name: 'Heart', pack: 'Badge', path: 'M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.5 12 21 12 21z', fill: true },
  { name: 'Bolt', pack: 'Badge', path: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z', fill: true },
  { name: 'Shield', pack: 'Badge', path: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z', fill: true },
  { name: 'Star', pack: 'Badge', path: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z', fill: true },
  { name: 'Crown', pack: 'Badge', path: 'M2 7l5 5 5-7 5 7 5-5-2 12H4L2 7z', fill: true },
  { name: 'Award', pack: 'Badge', path: 'M12 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm-4 11l-1 9 5-3 5 3-1-9' },

  // Arrows (4)
  { name: 'Arrow R', pack: 'Arrow', path: 'M5 12h14M13 6l6 6-6 6' },
  { name: 'Arrow L', pack: 'Arrow', path: 'M19 12H5M11 18l-6-6 6-6' },
  { name: 'Arrow U', pack: 'Arrow', path: 'M12 19V5M6 11l6-6 6 6' },
  { name: 'Refresh', pack: 'Arrow', path: 'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6' },
];

const VECTOR_TEXTURES: { id: string; name: string; svg: (ink: string) => string }[] = [
  {
    id: 'dots',
    name: 'Dot Grid',
    svg: (ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><pattern id="pt" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="3.5" fill="${ink}"/></pattern></defs><rect width="800" height="800" fill="url(#pt)"/></svg>`,
  },
  {
    id: 'hatch',
    name: 'Diagonal Hatch',
    svg: (ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><pattern id="pt" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="28" stroke="${ink}" stroke-width="2.5"/></pattern></defs><rect width="800" height="800" fill="url(#pt)"/></svg>`,
  },
  {
    id: 'cross',
    name: 'Cross Hatch',
    svg: (ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><pattern id="pt" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 0L32 32M32 0L0 32" stroke="${ink}" stroke-width="1.8"/></pattern></defs><rect width="800" height="800" fill="url(#pt)"/></svg>`,
  },
  {
    id: 'grid',
    name: 'Graph Paper',
    svg: (ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><pattern id="pt" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${ink}" stroke-width="1.6"/></pattern></defs><rect width="800" height="800" fill="url(#pt)"/></svg>`,
  },
  {
    id: 'wave',
    name: 'Wave Lines',
    svg: (ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><pattern id="pt" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 20 Q20 0 40 20 T80 20" fill="none" stroke="${ink}" stroke-width="2.5"/></pattern></defs><rect width="800" height="800" fill="url(#pt)"/></svg>`,
  },
  {
    id: 'rings',
    name: 'Iso Rings',
    svg: (ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><pattern id="pt" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="22" fill="none" stroke="${ink}" stroke-width="1.8"/><circle cx="30" cy="30" r="10" fill="none" stroke="${ink}" stroke-width="1.8"/></pattern></defs><rect width="800" height="800" fill="url(#pt)"/></svg>`,
  },
];

export const AssetsPanel: React.FC = () => {
  const { docs, activeDocId, addLayer, showToast } = useSymmetryStore();
  const [qrText, setQrText] = useState('https://symmetry.studio');
  const [qrFg, setQrFg] = useState('#0d1117');
  const [qrBg, setQrBg] = useState('#ECE9DA');
  const [qrMargin, setQrMargin] = useState(2);
  const [qrBusy, setQrBusy] = useState(false);
  const [iconQuery, setIconQuery] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const svgInputRef = useRef<HTMLInputElement>(null);
  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const insertSvgDataUrl = (svgStr: string, label: string) => {
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
    const size = Math.round(Math.min(doc.width, doc.height) * 0.22);
    addLayer(
      {
        id: uid('ico'),
        name: label,
        type: 'pixel',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
        x: Math.round(doc.width / 2 - size / 2),
        y: Math.round(doc.height / 2 - size / 2),
        width: size, height: size, rotation: 0,
        fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        imageData: dataUrl,
      },
      `Insert ${label}`,
      true
    );
    showToast(`Inserted icon: ${label}`);
  };

  const handleSvgFile = (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.svg')) {
      showToast('Drop or select an .svg icon file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => insertSvgDataUrl(String(reader.result || ''), file.name.replace(/\.svg$/i, ''));
    reader.readAsText(file);
  };

  const insertVectorQr = async () => {
    const content = qrText.trim();
    if (!content) return;
    setQrBusy(true);
    try {
      const svgStr = await QRCode.toString(content, {
        type: 'svg',
        margin: qrMargin,
        color: { dark: qrFg, light: qrBg },
      });
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
      const size = Math.round(Math.min(doc.width, doc.height) * 0.28);
      addLayer(
        {
          id: uid('lyr'),
          name: 'Vector QR Code',
          type: 'pixel',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#4ade80',
          x: Math.round(doc.width / 2 - size / 2),
          y: Math.round(doc.height / 2 - size / 2),
          width: size,
          height: size,
          rotation: 0,
          fill: 'none',
          stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 },
          fx: { ...DEFAULT_FX },
          imageData: dataUrl,
        },
        'Insert Vector QR',
        true
      );
      showToast('Inserted scannable Vector QR Code');
    } catch {
      showToast('Could not generate QR code');
    } finally {
      setQrBusy(false);
    }
  };

  const cx = doc.width / 2;
  const cy = doc.height / 2;

  const insertPreset = (kind: string) => {
    let layer: LayerNode | null = null;
    if (kind === 'badgeRing') {
      layer = {
        id: uid('lyr'),
        name: 'Badge Ring',
        type: 'ellipse',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
        x: cx - 220, y: cy - 220, width: 440, height: 440, rotation: 0,
        fill: 'none', stroke: { ...DEFAULT_STROKE, color: '#58EEFF', width: 8 }, fx: { ...DEFAULT_FX },
      };
    } else if (kind === 'spark4') {
      layer = {
        id: uid('lyr'),
        name: '4-Point Spark',
        type: 'star',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
        x: cx - 75, y: cy - 75, width: 150, height: 150, rotation: 0,
        fill: '#ECE9DA', stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' }, fx: { ...DEFAULT_FX },
        starPoints: 4, starInnerRatio: 0.25,
      };
    } else if (kind === 'burst8') {
      layer = {
        id: uid('lyr'),
        name: 'Sunburst Emblem',
        type: 'star',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#facc15',
        x: cx - 120, y: cy - 120, width: 240, height: 240, rotation: 0,
        fill: '#58EEFF', stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' }, fx: { ...DEFAULT_FX },
        starPoints: 8, starInnerRatio: 0.45,
      };
    } else if (kind === 'pillCard') {
      layer = {
        id: uid('lyr'),
        name: 'Rounded Card',
        type: 'rect',
        visible: true, locked: false, opacity: 0.92, noise: 0, blendMode: 'normal', tagColor: '#4ade80',
        x: cx - 200, y: cy - 120, width: 400, height: 240, rotation: 0,
        cornerRadius: 48, fill: '#1c232d', stroke: { ...DEFAULT_STROKE, color: '#ECE9DA', width: 3 }, fx: { ...DEFAULT_FX },
      };
    } else if (kind === 'curvedTitle') {
      layer = {
        id: uid('lyr'),
        name: 'Curved Text Preset',
        type: 'textPath',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
        x: cx - 280, y: cy - 280, width: 560, height: 560, rotation: 0,
        fill: '#ECE9DA', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        text: 'WONDERFULLY CRAFTED',
        fontSize: 44, fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700,
        letterSpacing: 7, arcRadius: 280, arcAngle: 215, textOffset: 50,
      };
    }
    if (layer) {
      addLayer(layer, `Insert ${layer.name}`, true);
      showToast(`Added ${layer.name}`);
    }
  };

  const items = [
    { id: 'badgeRing', label: 'Badge Ring', icon: <Circle className="w-6 h-6 text-[#58EEFF]" /> },
    { id: 'spark4', label: '4-Pt Spark', icon: <Sparkles className="w-6 h-6 text-[#ECE9DA]" /> },
    { id: 'burst8', label: 'Starburst', icon: <Star className="w-6 h-6 text-[#58EEFF]" /> },
    { id: 'pillCard', label: 'Frame Card', icon: <Square className="w-6 h-6 text-[#38bdf8]" /> },
    { id: 'curvedTitle', label: 'Curved Arc', icon: <Type className="w-6 h-6 text-[#4ade80]" /> },
  ];

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-[#8b95a5]">Tap an asset to drop it onto the active artboard.</p>
      <div className="grid grid-cols-2 gap-2">
        {items.map((it) => (
          <button
            key={it.id}
            onClick={() => insertPreset(it.id)}
            className="sym-subcard rounded-2xl p-3 flex flex-col items-center gap-2 hover:border-[#58EEFF]/60 hover:bg-white/[0.08] transition active:scale-95"
          >
            <div className="w-10 h-10 rounded-xl bg-black/30 flex items-center justify-center">
              {it.icon}
            </div>
            <span className="text-[11px] text-[#dce3ed]">{it.label}</span>
          </button>
        ))}
      </div>

      {/* v3.6 Picture Frame Starters (Drop Photo Inside!) */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Picture Frames</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            ['rect', 'Rect Frame'],
            ['ellipse', 'Circle'],
            ['star', 'Star'],
          ] as const).map(([shape, lbl]) => (
            <button
              key={shape}
              onClick={() => {
                const sz = Math.round(Math.min(doc.width, doc.height) * 0.42);
                const placeholderSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#dbeafe"/><stop offset="100%" stop-color="#93c5fd"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/><line x1="0" y1="0" x2="512" y2="512" stroke="#0055FF" stroke-opacity="0.35" stroke-width="6"/><line x1="512" y1="0" x2="0" y2="512" stroke="#0055FF" stroke-opacity="0.35" stroke-width="6"/><circle cx="256" cy="256" r="46" fill="#0055FF" fill-opacity="0.18"/><text x="256" y="264" font-family="sans-serif" font-size="22" font-weight="600" fill="#0f172a" text-anchor="middle">FRAME</text></svg>`;
                addLayer(
                  {
                    id: uid('frm'),
                    name: `Picture Frame (${lbl})`,
                    type: 'pixel',
                    visible: true,
                    locked: false,
                    opacity: 1,
                    noise: 0,
                    blendMode: 'normal',
                    tagColor: '#38bdf8',
                    x: Math.round(doc.width / 2 - sz / 2),
                    y: Math.round(doc.height / 2 - sz / 2),
                    width: sz,
                    height: sz,
                    rotation: 0,
                    cornerRadius: shape === 'rect' ? 32 : 0,
                    clipFrame: shape,
                    fill: 'none',
                    stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' },
                    fx: { ...DEFAULT_FX },
                    imageData: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeholderSvg)}`,
                  },
                  `Add ${lbl}`,
                  true
                );
                showToast(`Added ${lbl} — import photo or clip in Appearance`);
              }}
              className="h-8 rounded-full bg-white/[0.08] hover:bg-[#58EEFF] hover:!text-white text-[10px] font-medium transition active:scale-95"
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* FREE Lossless Vector Textures & Patterns (100% scalable SVG!) */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-semibold">
          <span>Free Vector Textures (SVG)</span>
          <span className="opacity-55 font-mono">6</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {VECTOR_TEXTURES.map((tex) => (
            <button
              key={tex.id}
              type="button"
              onClick={() => {
                const svg = tex.svg('#0f172a');
                const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
                addLayer(
                  {
                    id: uid('tex'),
                    name: `Texture: ${tex.name}`,
                    type: 'pixel',
                    visible: true,
                    locked: false,
                    opacity: 0.25,
                    noise: 0,
                    blendMode: 'multiply',
                    tagColor: '#4ade80',
                    x: 0,
                    y: 0,
                    width: doc.width,
                    height: doc.height,
                    rotation: 0,
                    fill: 'none',
                    stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' },
                    fx: { ...DEFAULT_FX },
                    imageData: dataUrl,
                  },
                  `Texture: ${tex.name}`,
                  true
                );
                showToast(`Added vector texture: ${tex.name}`);
              }}
              className="sym-brush-card rounded-xl p-1.5 flex flex-col items-center gap-1 transition active:scale-95"
            >
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(tex.svg('#0f172a'))}`}
                alt={tex.name}
                className="w-full h-9 rounded-md object-cover bg-white/80"
              />
              <span className="text-[8.5px] font-medium truncate w-full text-center">{tex.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* v3.0 Drag-and-Drop SVG + 24 Free Vector Icons */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#58EEFF]">
          <span>Icon Importer (SVG / Lucide / FA)</span>
        </div>
        <input ref={svgInputRef} type="file" accept=".svg" className="hidden" onChange={(e) => { handleSvgFile(e.target.files?.[0]); e.target.value = ''; }} />
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleSvgFile(e.dataTransfer.files?.[0]); }}
          onClick={() => svgInputRef.current?.click()}
          className={`h-14 rounded-xl border border-dashed flex items-center justify-center gap-2 text-[10.5px] cursor-pointer transition ${
            dragOver ? 'border-[#58EEFF] bg-[#58EEFF]/15 text-[#58EEFF]' : 'border-white/25 hover:border-[#58EEFF]/60 text-[#8b95a5]'
          }`}
        >
          <Upload className="w-3.5 h-3.5" /> Drop .SVG icon or tap to import
        </div>
        <input
          value={iconQuery}
          onChange={(e) => setIconQuery(e.target.value)}
          placeholder="Search Lucide / FontAwesome icons..."
          className="w-full h-7 px-2.5 rounded-full bg-black/15 text-[10.5px] outline-none"
        />
        <div className="grid grid-cols-4 gap-1.5">
          {ICON_PACK_LIBRARY.filter((ic) => ic.name.toLowerCase().includes(iconQuery.toLowerCase())).map((ic) => (
            <button
              key={ic.name}
              title={`${ic.name} (${ic.pack})`}
              onClick={() => {
                const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256"><path d="${ic.path}" ${ic.fill ? 'fill="#0055FF"' : 'fill="none" stroke="#0055FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}/></svg>`;
                insertSvgDataUrl(svg, `${ic.pack} ${ic.name}`);
              }}
              className="h-11 rounded-xl bg-white/[0.06] hover:bg-[#58EEFF]/20 flex flex-col items-center justify-center gap-0.5 transition"
            >
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path d={ic.path} fill={ic.fill ? 'currentColor' : 'none'} stroke={ic.fill ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[8.5px] opacity-75">{ic.pack}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Real Scannable Vector QR Generator */}
      <div className="sym-subcard rounded-2xl p-3 space-y-2">
        <div className="text-[10.5px] uppercase tracking-wider text-[#58EEFF] flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5" /> Vector QR Code
        </div>
        <input
          value={qrText}
          onChange={(e) => setQrText(e.target.value)}
          placeholder="https://..."
          className="w-full h-8 px-2.5 rounded-lg bg-black/35 border border-white/10 text-[11px] text-white outline-none focus:border-[#58EEFF]"
        />
        <div className="grid grid-cols-2 gap-2 text-[10px] text-[#9aa5b5]">
          <div className="flex items-center justify-between px-2 h-7 rounded-lg bg-white/[0.05]">
            <span>Dark</span>
            <ColorWheelButton value={qrFg} onChange={setQrFg} title="QR Foreground Color" className="w-5 h-5 rounded-full border border-white/25 cursor-pointer" />
          </div>
          <div className="flex items-center justify-between px-2 h-7 rounded-lg bg-white/[0.05]">
            <span>Light</span>
            <ColorWheelButton value={qrBg} onChange={setQrBg} title="QR Background Color" className="w-5 h-5 rounded-full border border-white/25 cursor-pointer" />
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="text-[#8b95a5] w-12">Margin</span>
          <input type="range" min={0} max={6} value={qrMargin} onChange={(e) => setQrMargin(Number(e.target.value))} className="sym-slider flex-1" />
          <span className="font-mono text-white w-4 text-right">{qrMargin}</span>
        </div>
        <button
          onClick={insertVectorQr}
          disabled={qrBusy}
          className="w-full h-8 rounded-full bg-[#58EEFF] hover:bg-[#7bf3ff] text-white text-[11px] font-medium transition active:scale-95 disabled:opacity-50"
        >
          {qrBusy ? 'Generating...' : 'Insert Print-Safe QR'}
        </button>
      </div>
    </div>
  );
};
