import React, { useState } from 'react';
import { Sparkles, Star, Type, Circle, Square, QrCode } from '../icons';
import QRCode from 'qrcode';
import { DEFAULT_FX, DEFAULT_STROKE, type LayerNode } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

export const AssetsPanel: React.FC = () => {
  const { docs, activeDocId, addLayer, showToast } = useSymmetryStore();
  const [qrText, setQrText] = useState('https://symmetry.studio');
  const [qrFg, setQrFg] = useState('#0d1117');
  const [qrBg, setQrBg] = useState('#ECE9DA');
  const [qrMargin, setQrMargin] = useState(2);
  const [qrBusy, setQrBusy] = useState(false);
  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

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
          <label className="flex items-center justify-between px-2 h-7 rounded-lg bg-white/[0.05]">
            <span>Dark</span>
            <input type="color" value={qrFg} onChange={(e) => setQrFg(e.target.value)} className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer" />
          </label>
          <label className="flex items-center justify-between px-2 h-7 rounded-lg bg-white/[0.05]">
            <span>Light</span>
            <input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer" />
          </label>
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
