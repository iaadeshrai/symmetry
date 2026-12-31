import React, { useState } from 'react';
import {
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeftSimple,
  AlignRightSimple,
  AlignTop,
  ChevronDown,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  Magnet,
} from '../icons';
import type { InsertMode } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';

/**
 * Affinity-inspired Liquid Glass Geometry, Arrange, Flip, Align, Insertion & Snapping bar.
 */
export const TopGeometryBar: React.FC = () => {
  const {
    mode,
    selectedLayerId,
    insertMode,
    setInsertMode,
    symmetryGuide,
    setSymmetryGuide,
    applyBooleanOp,
    alignSelectedLayer,
    flipSelectedLayer,
    moveLayerOrder,
    groupSelectedLayer,
    viewport,
    setViewport,
    openPanel,
  } = useSymmetryStore();

  const [menu, setMenu] = useState<'arrange' | 'flip' | 'align' | 'snap' | null>(null);
  const toggleMenu = (m: 'arrange' | 'flip' | 'align' | 'snap') => setMenu((cur) => (cur === m ? null : m));

  const disabledCls = !selectedLayerId ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white/10 active:scale-90';
  const showBooleans = mode === 'vector';
  const showInsertModes = mode === 'vector' || mode === 'layout';

  return (
    <div className="fixed top-[66px] left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-240px)] hidden sm:block pointer-events-auto">
      <div className="sym-glass-frame h-8 rounded-full px-1.5 flex items-center gap-0.5 overflow-x-auto sym-scroll whitespace-nowrap animate-sym-pop">
        {/* 5 Boolean Geometry Operations (Vector mode only) */}
        {showBooleans && (
          <>
            <button
              disabled={!selectedLayerId}
              onClick={() => applyBooleanOp('add')}
              title="Add (Union)"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${disabledCls}`}
            >
              <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 fill-current">
                <path d="M2 2h9v5.1A4.5 4.5 0 0 1 11.5 16a4.5 4.5 0 0 1-4.4-5H2V2z" />
              </svg>
            </button>
            <button
              disabled={!selectedLayerId}
              onClick={() => applyBooleanOp('subtract')}
              title="Subtract"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${disabledCls}`}
            >
              <svg viewBox="0 0 18 18" className="w-3.5 h-3.5">
                <path d="M2 2h9v5a4.5 4.5 0 0 0-4 4H2V2z" className="fill-current" />
                <circle cx="11.5" cy="11.5" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 1.5" />
              </svg>
            </button>
            <button
              disabled={!selectedLayerId}
              onClick={() => applyBooleanOp('intersect')}
              title="Intersect"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${disabledCls}`}
            >
              <svg viewBox="0 0 18 18" className="w-3.5 h-3.5">
                <rect x="2" y="2" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 1.5" />
                <circle cx="11.5" cy="11.5" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 1.5" />
                <path d="M7.3 11A4.2 4.2 0 0 1 11 7.3V11H7.3z" className="fill-current" />
              </svg>
            </button>
            <button
              disabled={!selectedLayerId}
              onClick={() => applyBooleanOp('xor')}
              title="Xor (Exclude)"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${disabledCls}`}
            >
              <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 fill-current">
                <path d="M2 2h9v5a4.5 4.5 0 0 0-4 4H2V2zm9 9h4.5a4.5 4.5 0 0 1-4.5 4.5V11zm0-4a4.5 4.5 0 0 1 4.5 4H11V7zm-4 4h4v4.5A4.5 4.5 0 0 1 7 11z" />
              </svg>
            </button>
            <button
              disabled={!selectedLayerId}
              onClick={() => applyBooleanOp('divide')}
              title="Divide / Ungroup"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition ${disabledCls}`}
            >
              <svg viewBox="0 0 18 18" className="w-3.5 h-3.5">
                <rect x="2" y="2" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="11.5" cy="11.5" r="4.2" className="fill-current" opacity="0.65" stroke="currentColor" strokeWidth="1.1" />
              </svg>
            </button>
            <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />
          </>
        )}

        {/* Arrange / Layer Order */}
        <button
          disabled={!selectedLayerId}
          onClick={() => toggleMenu('arrange')}
          title="Arrange Order & Group"
          className={`w-6 h-6 rounded-full flex items-center justify-center transition ${menu === 'arrange' ? 'sym-active-mint' : `sym-frame-icon ${disabledCls}`}`}
        >
          <Layers className="w-3.5 h-3.5" />
        </button>

        {/* Flip Horizontal / Vertical */}
        <button
          disabled={!selectedLayerId}
          onClick={() => toggleMenu('flip')}
          title="Flip Horizontal / Vertical"
          className={`w-6 h-6 rounded-full flex items-center justify-center transition ${menu === 'flip' ? 'sym-active-mint' : `sym-frame-icon ${disabledCls}`}`}
        >
          <FlipHorizontal2 className="w-3.5 h-3.5" />
        </button>

        {/* Align moved cleanly to the main TopBar — single home, zero duplication! */}

        {/* 3 Insertion Modes (Vector & Layout modes) */}
        {showInsertModes && (
          <>
            <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />
            <div className="flex items-center gap-0.5 px-0.5 py-0.5 rounded-full bg-black/15">
              {(
                [
                  { id: 'behind', title: 'Insert Behind Selection' },
                  { id: 'top', title: 'Insert at Top' },
                  { id: 'inside', title: 'Insert Inside Selection' },
                ] as { id: InsertMode; title: string }[]
              ).map((item) => {
                const active = insertMode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setInsertMode(item.id)}
                    title={item.title}
                    className={`w-6 h-5 rounded-full flex items-center justify-center transition ${
                      active ? 'bg-[#58EEFF] text-white' : 'text-[#aeb8c6] hover:text-white'
                    }`}
                  >
                    {item.id === 'behind' && (
                      <svg viewBox="0 0 16 16" className="w-3 h-3">
                        <rect x="2" y="2" width="7.5" height="7.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <circle cx="10.5" cy="10.5" r="3.2" fill="currentColor" opacity="0.6" />
                      </svg>
                    )}
                    {item.id === 'top' && (
                      <svg viewBox="0 0 16 16" className="w-3 h-3">
                        <rect x="2.5" y="6.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
                        <circle cx="10" cy="5.5" r="3.3" fill="currentColor" />
                      </svg>
                    )}
                    {item.id === 'inside' && (
                      <svg viewBox="0 0 16 16" className="w-3 h-3">
                        <rect x="2" y="2" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3" />
                        <circle cx="9.2" cy="9.2" r="3.2" fill="currentColor" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />

        {/* Magnet Snapping Toggle + Options */}
        <button
          onClick={() => setViewport({ snapEnabled: !viewport.snapEnabled })}
          title="Toggle Magnetic Snapping"
          className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
            viewport.snapEnabled ? 'sym-active-mint' : 'sym-frame-icon hover:bg-white/10'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => toggleMenu('snap')}
          title="Snapping & Guide Options"
          className="w-5 h-6 rounded-full flex items-center justify-center sym-frame-icon transition"
        >
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Contextual Floating Popover outside overflow container so it never clips */}
      {menu === 'arrange' && selectedLayerId && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 sym-panel rounded-2xl p-1.5 flex items-center gap-1 animate-sym-pop z-50">
          {([
            ['front', 'Front'],
            ['up', 'Fwd'],
            ['down', 'Back'],
            ['back', 'Bottom'],
          ] as const).map(([dir, lbl]) => (
            <button
              key={dir}
              onClick={() => { moveLayerOrder(selectedLayerId, dir); setMenu(null); }}
              className="h-7 px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.15] text-[10.5px]"
            >
              {lbl}
            </button>
          ))}
          <button
            onClick={() => { groupSelectedLayer(); setMenu(null); }}
            className="h-7 px-2.5 rounded-full bg-[#58EEFF] text-white text-[10.5px]"
          >
            Group
          </button>
        </div>
      )}

      {menu === 'flip' && selectedLayerId && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 sym-panel rounded-2xl p-1.5 flex items-center gap-1 animate-sym-pop z-50">
          <button
            onClick={() => { flipSelectedLayer('x'); setMenu(null); }}
            className="h-7 px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.15] text-[10.5px] flex items-center gap-1"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
          </button>
          <button
            onClick={() => { flipSelectedLayer('y'); setMenu(null); }}
            className="h-7 px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.15] text-[10.5px] flex items-center gap-1"
          >
            <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
          </button>
        </div>
      )}

      {menu === 'align' && selectedLayerId && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 sym-panel rounded-2xl p-1.5 flex items-center gap-0.5 animate-sym-pop z-50">
          {(
            [
              ['left', 'Align Left', <AlignLeftSimple className="w-3.5 h-3.5" />],
              ['centerX', 'Align Center H', <AlignCenterHorizontal className="w-3.5 h-3.5" />],
              ['right', 'Align Right', <AlignRightSimple className="w-3.5 h-3.5" />],
              ['top', 'Align Top', <AlignTop className="w-3.5 h-3.5" />],
              ['centerY', 'Align Middle V', <AlignCenterVertical className="w-3.5 h-3.5" />],
              ['bottom', 'Align Bottom', <AlignBottom className="w-3.5 h-3.5" />],
            ] as const
          ).map(([dir, title, icon]) => (
            <button
              key={dir}
              title={title}
              onClick={() => { alignSelectedLayer(dir); setMenu(null); }}
              className="w-7 h-7 rounded-full hover:bg-[#58EEFF] hover:text-white flex items-center justify-center transition"
            >
              {icon}
            </button>
          ))}
        </div>
      )}

      {menu === 'snap' && (
        <div className="absolute top-10 right-0 sym-panel w-52 rounded-2xl p-2.5 space-y-2 animate-sym-pop z-50 text-[11px]">
          <div className="space-y-0.5">
            {[
              { label: 'Magnetic Snapping', key: 'snapEnabled' as const },
              { label: 'Show Grid Overlay', key: 'showGrid' as const },
              { label: 'Curved Text Guides', key: 'showGuides' as const },
              { label: 'Print Bleed (3mm)', key: 'showBleed' as const },
            ].map((opt) => (
              <label key={opt.key} className="flex items-center justify-between px-2 py-1 rounded-full hover:bg-black/5 cursor-pointer">
                <span>{opt.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(viewport[opt.key])}
                  onChange={(e) => setViewport({ [opt.key]: e.target.checked })}
                  className="accent-[#58EEFF] w-3.5 h-3.5"
                />
              </label>
            ))}
          </div>

          <div className="border-t border-black/10 pt-2 space-y-1.5">
            <div className="text-[9.5px] uppercase tracking-wider opacity-60 px-1">Symmetry Guide</div>
            <div className="grid grid-cols-4 gap-1">
              {([
                ['none', 'Off'],
                ['vertical', 'V'],
                ['horizontal', 'H'],
                ['quad', '4×'],
              ] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSymmetryGuide(id)}
                  className={`h-6 rounded-full text-[10px] font-medium transition ${
                    symmetryGuide === id ? 'sym-brush-active' : 'sym-brush-cat'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              openPanel('brushes');
              setMenu(null);
            }}
            className="w-full h-7 rounded-full sym-brush-cat text-[10.5px] font-medium transition"
          >
            Open Brushes Library
          </button>
        </div>
      )}
    </div>
  );
};
