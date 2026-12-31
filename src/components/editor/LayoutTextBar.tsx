import React, { useRef, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  TextAlignJustify,
  ListBullets,
  ListNumbers,
  Italic,
  Underline,
  Minus,
  Plus,
  Spline,
} from '../icons';
import { findLayerById, injectGoogleFontLink, useSymmetryStore } from '../../state/useSymmetryStore';
import { FREE_GOOGLE_FONTS } from '../../data/fonts';
import { ColorWheelPopover } from '../panels/ColorWheelButton';

const WEIGHTS: { value: number; label: string }[] = [
  { value: 400, label: 'Regular' },
  { value: 500, label: 'Medium' },
  { value: 600, label: 'SemiBold' },
  { value: 700, label: 'Bold' },
  { value: 800, label: 'ExtraBold' },
];

/**
 * Affinity iPad Layout Studio–style Bottom Floating Typography Context Bar
 * (Font, Weight, Size stepper, B/I/U, Text Color Orb, Case, Alignments, Lists, Curve Text).
 */
export const LayoutTextBar: React.FC = () => {
  const {
    mode,
    docs,
    activeDocId,
    selectedLayerId,
    customFonts,
    updateLayer,
    toggleTextCurve,
    openPanel,
    showToast,
  } = useSymmetryStore();

  const [colorOpen, setColorOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const orbRef = useRef<HTMLButtonElement>(null);

  if (mode !== 'layout' && mode !== 'typography') return null;

  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
  const isText = Boolean(layer && (layer.type === 'text' || layer.type === 'textPath'));
  const fonts = [
    ...FREE_GOOGLE_FONTS.map((f) => ({ label: f.name, value: f.family, loadName: f.name })),
    ...customFonts.map((f) => ({ label: f.name, value: f.family, loadName: '' })),
  ];

  const fontSize = Math.round(layer?.fontSize ?? 24);
  const fontFamily = layer?.fontFamily || 'Manrope';
  const fontWeight = layer?.fontWeight ?? 600;
  const textColor = layer?.fill && layer.fill !== 'none' ? layer.fill : '#0d0f12';
  const disabledCls = !isText ? 'opacity-40 cursor-not-allowed' : '';

  const patchText = (patch: Record<string, unknown>) => {
    if (!layer || !isText) {
      showToast('Select a Text layer to apply typography formatting');
      return;
    }
    updateLayer(layer.id, patch);
  };

  const cycleCase = () => {
    if (!layer || !isText) return;
    const order = ['none', 'upper', 'lower', 'title'] as const;
    const cur = layer.textCase || 'none';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    patchText({ textCase: next });
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-132px)] pointer-events-auto">
      <div className="sym-glass-frame h-11 rounded-full px-2 flex items-center gap-1 overflow-x-auto sym-scroll-none whitespace-nowrap animate-sym-pop">
        {/* Font Family Pill */}
        <div className={`sym-blend-pill h-7 rounded-full px-2.5 flex items-center shrink-0 ${disabledCls}`}>
          <select
            disabled={!isText}
            value={fontFamily}
            onChange={(e) => {
              const val = e.target.value;
              const match = FREE_GOOGLE_FONTS.find((f) => f.family === val || f.name === val);
              if (match) injectGoogleFontLink(match.name);
              patchText({ fontFamily: match ? match.family : val });
            }}
            className="bg-transparent text-[11px] font-medium outline-none max-w-[118px] cursor-pointer"
          >
            {fonts.map((f) => (
              <option key={f.label} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>

        {/* Weight Pill */}
        <div className={`sym-blend-pill h-7 rounded-full px-2 flex items-center shrink-0 hidden sm:flex ${disabledCls}`}>
          <select
            disabled={!isText}
            value={fontWeight}
            onChange={(e) => patchText({ fontWeight: Number(e.target.value) })}
            className="bg-transparent text-[10.5px] font-medium outline-none cursor-pointer"
          >
            {WEIGHTS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
        </div>

        {/* Font Size Stepper */}
        <div className={`sym-blend-pill h-7 rounded-full px-1 flex items-center gap-0.5 shrink-0 ${disabledCls}`}>
          <button
            type="button"
            disabled={!isText}
            onClick={() => patchText({ fontSize: Math.max(8, fontSize - 2) })}
            className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 transition"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="text-[10.5px] font-mono min-w-[34px] text-center">{fontSize}pt</span>
          <button
            type="button"
            disabled={!isText}
            onClick={() => patchText({ fontSize: Math.min(240, fontSize + 2) })}
            className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 transition"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <div className="w-px h-4 bg-current opacity-15 mx-0.5 shrink-0" />

        {/* B / I / U */}
        <button
          type="button"
          disabled={!isText}
          onClick={() => patchText({ fontWeight: fontWeight >= 700 ? 400 : 700 })}
          title="Bold"
          className={`w-7 h-7 rounded-full text-[12px] font-extrabold flex items-center justify-center transition shrink-0 ${disabledCls} ${
            fontWeight >= 700 && isText ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
          }`}
        >
          B
        </button>
        <button
          type="button"
          disabled={!isText}
          onClick={() => patchText({ italic: !layer?.italic })}
          title="Italic"
          className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${disabledCls} ${
            layer?.italic && isText ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
          }`}
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={!isText}
          onClick={() => patchText({ underline: !layer?.underline })}
          title="Underline"
          className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${disabledCls} ${
            layer?.underline && isText ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
          }`}
        >
          <Underline className="w-3.5 h-3.5" />
        </button>

        {/* Text Color Orb (uses fixed SvDiscCanvas ColorWheelPopover!) */}
        <button
          ref={orbRef}
          type="button"
          disabled={!isText}
          onClick={() => {
            setAnchor(orbRef.current?.getBoundingClientRect() ?? null);
            setColorOpen((v) => !v);
          }}
          title="Text Color"
          className={`w-6 h-6 rounded-full border-2 border-white shadow shrink-0 mx-0.5 ${disabledCls}`}
          style={{ backgroundColor: textColor }}
        />

        <ColorWheelPopover
          open={colorOpen}
          anchorRect={anchor}
          value={textColor}
          title="Text Color"
          onChange={(hex) => patchText({ fill: hex })}
          onClose={() => setColorOpen(false)}
          onOpenFullPanel={() => openPanel('typography')}
        />

        {/* Text Case */}
        <button
          type="button"
          disabled={!isText}
          onClick={cycleCase}
          title="Cycle Text Case (Aa / AA / aa)"
          className={`h-7 px-2 rounded-full text-[10.5px] font-semibold sym-frame-icon hover:bg-black/5 transition shrink-0 ${disabledCls}`}
        >
          {layer?.textCase === 'upper' ? 'AA' : layer?.textCase === 'lower' ? 'aa' : 'Aa'}
        </button>

        <div className="w-px h-4 bg-current opacity-15 mx-0.5 shrink-0" />

        {/* Paragraph Alignments */}
        {([
          ['left', 'Align Left', <AlignLeft className="w-3.5 h-3.5" />],
          ['center', 'Align Center', <AlignCenter className="w-3.5 h-3.5" />],
          ['right', 'Align Right', <AlignRight className="w-3.5 h-3.5" />],
          ['justify', 'Justify', <TextAlignJustify className="w-3.5 h-3.5" />],
        ] as const).map(([align, label, icon]) => (
          <button
            key={align}
            type="button"
            disabled={!isText}
            title={label}
            onClick={() => patchText({ textAlign: align })}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${disabledCls} ${
              layer?.textAlign === align && isText ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
            }`}
          >
            {icon}
          </button>
        ))}

        <div className="w-px h-4 bg-current opacity-15 mx-0.5 shrink-0 hidden sm:block" />

        {/* Lists & Curve Text */}
        <button
          type="button"
          disabled={!isText}
          title="Bullet List"
          onClick={() => patchText({ listStyle: layer?.listStyle === 'bullet' ? 'none' : 'bullet' })}
          className={`w-7 h-7 rounded-full hidden sm:flex items-center justify-center transition shrink-0 ${disabledCls} ${
            layer?.listStyle === 'bullet' && isText ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
          }`}
        >
          <ListBullets className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={!isText}
          title="Numbered List"
          onClick={() => patchText({ listStyle: layer?.listStyle === 'number' ? 'none' : 'number' })}
          className={`w-7 h-7 rounded-full hidden sm:flex items-center justify-center transition shrink-0 ${disabledCls} ${
            layer?.listStyle === 'number' && isText ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
          }`}
        >
          <ListNumbers className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={!isText}
          title="Toggle Curved Text on Path"
          onClick={() => layer && isText && toggleTextCurve(layer.id)}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${disabledCls} ${
            layer?.type === 'textPath' ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
          }`}
        >
          <Spline className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
