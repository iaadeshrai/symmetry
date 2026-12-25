import React, { useState } from 'react';
import { Copy, Trash2, Layers, ChevronRight, X } from '../icons';
import { useSymmetryStore } from '../../state/useSymmetryStore';

/**
 * Floating Liquid Glass Selection Action Pill (inspired by Procreate / iOS 26 contextual menu)
 * + expandable 3x2 Copy & Paste quick sheet.
 */
export const SelectionBar: React.FC = () => {
  const {
    selectedLayerId,
    clipboard,
    copySelectedLayer,
    cutSelectedLayer,
    pasteClipboardLayer,
    duplicateLayer,
    deleteLayer,
    openPanel,
    showToast,
  } = useSymmetryStore();
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!selectedLayerId && !clipboard) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 pointer-events-none">
      {/* Procreate-style 3x2 Copy & Paste Glass Sheet */}
      {sheetOpen && (
        <div className="pointer-events-auto sym-panel w-[276px] rounded-[24px] p-3.5 space-y-2.5 animate-sym-pop">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[13px] font-semibold">Copy & Paste</span>
            <button
              onClick={() => setSheetOpen(false)}
              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Cut', action: () => { cutSelectedLayer(); setSheetOpen(false); }, disabled: !selectedLayerId },
              { label: 'Copy', action: () => { copySelectedLayer(); setSheetOpen(false); }, disabled: !selectedLayerId },
              { label: 'Paste', action: () => { pasteClipboardLayer(); setSheetOpen(false); }, disabled: !clipboard },
              { label: 'Style', action: () => { openPanel('fx'); setSheetOpen(false); }, disabled: !selectedLayerId },
              { label: 'Duplicate', action: () => { if (selectedLayerId) duplicateLayer(selectedLayerId); setSheetOpen(false); }, disabled: !selectedLayerId },
              { label: 'Delete', action: () => { if (selectedLayerId) deleteLayer(selectedLayerId); setSheetOpen(false); }, disabled: !selectedLayerId, danger: true },
            ].map((item) => (
              <button
                key={item.label}
                disabled={item.disabled}
                onClick={item.action}
                className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium disabled:opacity-35 transition ${
                  item.danger
                    ? 'hover:bg-rose-500/20 text-rose-400'
                    : 'bg-white/[0.06] hover:bg-white/[0.14]'
                }`}
              >
                {item.label === 'Duplicate' ? <Copy className="w-4 h-4" /> : item.label === 'Delete' ? <Trash2 className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              showToast('Drag any color swatch onto a shape or artboard to ColorDrop!');
              setSheetOpen(false);
            }}
            className="w-full h-7 rounded-full bg-[#58EEFF]/20 text-[#58EEFF] text-[10.5px]"
          >
            ColorDrop Tip
          </button>
        </div>
      )}

      {/* Sleek Single-Row Selection Action Pill */}
      <div className="pointer-events-auto sym-dock h-10 rounded-full px-1.5 flex items-center gap-0.5 text-[11.5px] font-medium whitespace-nowrap animate-sym-pop">
        <button
          onClick={() => openPanel('appearance')}
          disabled={!selectedLayerId}
          className="h-7 px-3 rounded-full hover:bg-white/10 disabled:opacity-35 transition"
        >
          Edit style
        </button>
        <div className="w-px h-4 bg-white/15" />
        <button
          onClick={cutSelectedLayer}
          disabled={!selectedLayerId}
          className="h-7 px-2.5 rounded-full hover:bg-white/10 disabled:opacity-35 transition"
        >
          Cut
        </button>
        <div className="w-px h-4 bg-white/15" />
        <button
          onClick={copySelectedLayer}
          disabled={!selectedLayerId}
          className="h-7 px-2.5 rounded-full hover:bg-white/10 disabled:opacity-35 transition"
        >
          Copy
        </button>
        <div className="w-px h-4 bg-white/15" />
        <button
          onClick={pasteClipboardLayer}
          disabled={!clipboard}
          className="h-7 px-2.5 rounded-full hover:bg-white/10 disabled:opacity-35 transition"
        >
          Paste
        </button>
        <button
          onClick={() => setSheetOpen(!sheetOpen)}
          title="More Copy & Paste actions"
          className={`w-7 h-7 rounded-full flex items-center justify-center transition ${sheetOpen ? 'bg-[#58EEFF] text-[#04161c]' : 'hover:bg-white/10'}`}
        >
          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${sheetOpen ? 'rotate-90' : ''}`} />
        </button>
      </div>
    </div>
  );
};
