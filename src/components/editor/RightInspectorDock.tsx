import React from 'react';
import {
  Palette,
  SwatchBook,
  Layers,
  Sparkles,
  SlidersHorizontal,
  Boxes,
  History,
  Download,
  HelpCircle,
  Minus,
  Type,
  Paintbrush,
  Image as ImageIcon,
  Plus,
  Scissors,
  LayoutGrid,
  GripHorizontal,
} from '../icons';
import type { PanelId, StudioMode } from '../../types/symmetry';
import { UI_LABELS } from '../../i18n/labels';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DraggableBox } from './DraggableBox';

const MODE_PANELS: Record<StudioMode, PanelId[]> = {
  create: ['create', 'masterPages', 'layers', 'appearance', 'swatches', 'assets', 'export'],
  vector: ['layers', 'swatches', 'stroke', 'appearance', 'fx', 'assets', 'brushes', 'history', 'export'],
  pixel: ['layers', 'adjust', 'brushes', 'fx', 'swatches', 'history', 'export'],
  typography: ['typography', 'layers', 'swatches', 'appearance', 'fx', 'history', 'export'],
  layout: ['masterPages', 'typography', 'layers', 'appearance', 'assets', 'swatches', 'export'],
  slice: ['slice', 'export', 'layers', 'appearance', 'history'],
  aiPro: ['aiPro', 'layers', 'adjust', 'fx', 'assets', 'export'],
};

const ITEMS: { id: PanelId; labelKey: PanelId; icon: React.ReactNode }[] = [
  { id: 'create', labelKey: 'create', icon: <Plus className="w-[16px] h-[16px]" /> },
  { id: 'masterPages', labelKey: 'masterPages', icon: <LayoutGrid className="w-[16px] h-[16px]" /> },
  { id: 'layers', labelKey: 'layers', icon: <Layers className="w-[17px] h-[17px]" /> },
  { id: 'swatches', labelKey: 'swatches', icon: <SwatchBook className="w-[16px] h-[16px]" /> },
  { id: 'typography', labelKey: 'typography', icon: <Type className="w-[16px] h-[16px]" /> },
  { id: 'brushes', labelKey: 'brushes', icon: <Paintbrush className="w-[16px] h-[16px]" /> },
  { id: 'adjust', labelKey: 'adjust', icon: <ImageIcon className="w-[16px] h-[16px]" /> },
  { id: 'stroke', labelKey: 'stroke', icon: <Minus className="w-[17px] h-[17px]" /> },
  { id: 'appearance', labelKey: 'appearance', icon: <SlidersHorizontal className="w-[16px] h-[16px]" /> },
  { id: 'fx', labelKey: 'fx', icon: <Sparkles className="w-[16px] h-[16px]" /> },
  { id: 'assets', labelKey: 'assets', icon: <Boxes className="w-[16px] h-[16px]" /> },
  { id: 'slice', labelKey: 'slice', icon: <Scissors className="w-[16px] h-[16px]" /> },
  { id: 'aiPro', labelKey: 'aiPro', icon: <Sparkles className="w-[16px] h-[16px]" /> },
  { id: 'history', labelKey: 'history', icon: <History className="w-[16px] h-[16px]" /> },
  { id: 'export', labelKey: 'export', icon: <Download className="w-[16px] h-[16px]" /> },
];

export const RightInspectorDock: React.FC = () => {
  const { mode, language, drawer, togglePanel, primaryColor, startColorDrag, setHelpOpen, floats, setFloatOffset } = useSymmetryStore();
  const labels = UI_LABELS[language].panels;
  const dragStartRef = React.useRef<{ x: number; y: number; started: boolean } | null>(null);
  const visibleItems = MODE_PANELS[mode]
    .map((id) => ITEMS.find((item) => item.id === id))
    .filter((item): item is (typeof ITEMS)[number] => Boolean(item));

  return (
    <DraggableBox
      offset={floats.rightDock}
      onChange={(p) => setFloatOffset('rightDock', p)}
      className="fixed right-3 top-[64px] bottom-3 z-30 flex flex-col"
    >
      <aside className="sym-dock w-[46px] h-full rounded-[23px] py-1.5 px-1 flex flex-col items-center justify-between animate-sym-slide-right">
        <div
          title="Drag inspector dock anywhere"
          className="sym-drag-handle w-8 h-5 rounded-full flex items-center justify-center text-[#8b95a5] hover:text-[#58EEFF] shrink-0"
        >
          <GripHorizontal className="w-3.5 h-3.5" />
        </div>

        <div className="flex flex-col items-center gap-0.5 overflow-y-auto sym-scroll w-full flex-1 my-1">
          {/* Top Procreate ColorDrop Swatch Orb (tap = open Colors, drag onto canvas = ColorDrop!) */}
          <button
            onPointerDown={(e) => {
              dragStartRef.current = { x: e.clientX, y: e.clientY, started: false };
            }}
            onPointerMove={(e) => {
              const s = dragStartRef.current;
              if (!s || s.started) return;
              if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8 && primaryColor !== 'none') {
                s.started = true;
                startColorDrag(primaryColor, e.clientX, e.clientY);
              }
            }}
            onPointerUp={() => {
              const s = dragStartRef.current;
              dragStartRef.current = null;
              if (s && !s.started) {
                togglePanel('colour');
              }
            }}
            onPointerCancel={() => { dragStartRef.current = null; }}
            title="Tap for Colors · Drag onto any shape or artboard to ColorDrop!"
            className={`w-8 h-8 rounded-full border-2 shrink-0 transition active:scale-90 flex items-center justify-center mb-1 cursor-grab active:cursor-grabbing touch-none ${
              drawer.open && drawer.activePanel === 'colour'
                ? 'border-[#58EEFF] ring-2 ring-[#58EEFF]/40'
                : 'border-white/75'
            }`}
            style={{
              backgroundColor: primaryColor === 'none' ? '#1c232d' : primaryColor,
              boxShadow: 'inset 1.5px 1.5px 2px rgba(255,255,255,0.55), inset -2px -2px 5px rgba(0,0,0,0.28)',
            }}
          >
            {primaryColor === 'none' && <Palette className="w-4 h-4 text-white/70" />}
          </button>

          {visibleItems.map((item) => {
            const active = drawer.open && drawer.activePanel === item.id;
            return (
              <button
                key={item.id}
                onClick={() => togglePanel(item.id)}
                title={labels[item.labelKey]}
                className={`w-8 h-8 aspect-square rounded-full flex items-center justify-center shrink-0 transition-all duration-150 active:scale-90 ${
                  active
                    ? 'bg-[#58EEFF] text-[#04161c] shadow-[0_3px_12px_var(--sym-primary-glow)]'
                    : 'text-[#aeb8c6] hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {item.icon}
              </button>
            );
          })}
        </div>

        <div className="pt-1.5 border-t border-white/[0.10] w-full flex flex-col items-center shrink-0">
          <button
            onClick={() => setHelpOpen(true)}
            title="Help"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#9aa5b5] hover:text-white hover:bg-white/10 transition"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </DraggableBox>
  );
};
