import React from 'react';
import { Copy, DeviceTablet, Plus, Trash2, Sparkles } from '../icons';
import { IPAD_DEVICE_PRESETS } from '../../types/units';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const CreatePanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    addArtboardPage,
    duplicateActiveArtboardPage,
    switchArtboardPage,
    deleteArtboardPage,
    assignMasterPageToActive,
    openPanel,
    setNewDocOpen,
  } = useSymmetryStore();

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const boards = doc.artboards && doc.artboards.length > 0
    ? doc.artboards
    : [{ id: `${doc.id}_ab1`, name: 'Artboard 1', width: doc.width, height: doc.height, colorSpace: doc.colorSpace, background: doc.background, layers: doc.layers }];
  const activeId = doc.activeArtboardId || boards[0].id;
  const activeBoard = boards.find((b) => b.id === activeId) || boards[0];
  const masters = doc.masterPages || [];

  return (
    <div className="space-y-3">
      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => setNewDocOpen(true)}
          className="h-9 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <Plus className="w-3.5 h-3.5" /> New File
        </button>
        <button
          onClick={duplicateActiveArtboardPage}
          className="h-9 rounded-full bg-white/[0.08] hover:bg-[#58EEFF] hover:!text-white text-[11px] font-medium flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <Copy className="w-3.5 h-3.5" /> Duplicate Screen
        </button>
      </div>

      {/* iPad & Tablet Device Presets */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#58EEFF]">
          <DeviceTablet className="w-3.5 h-3.5" /> iPad & Tablet Presets
        </div>
        <div className="space-y-1">
          {IPAD_DEVICE_PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() =>
                addArtboardPage({
                  name: p.label,
                  width: p.w,
                  height: p.h,
                  colorSpace: p.colorSpace,
                  background: '#ffffff',
                })
              }
              className="w-full h-8 px-2.5 rounded-full bg-white/[0.06] hover:bg-[#58EEFF] hover:!text-white flex items-center justify-between text-[11px] transition"
            >
              <span>{p.label}</span>
              <span className="text-[9.5px] font-mono opacity-75">{p.w}×{p.h}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Screens / Pages in Active Document */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#8b95a5]">
          <span>Screens ({boards.length})</span>
          <button
            onClick={() => openPanel('masterPages')}
            className="text-[#58EEFF] hover:opacity-80 flex items-center gap-1 normal-case"
          >
            <Sparkles className="w-3 h-3" /> Masters
          </button>
        </div>
        <div className="space-y-1 max-h-40 overflow-y-auto sym-scroll pr-0.5">
          {boards.map((b, idx) => {
            const isAct = b.id === activeId;
            return (
              <div
                key={b.id}
                onClick={() => switchArtboardPage(b.id)}
                className={`h-8 px-2.5 rounded-full flex items-center justify-between gap-2 text-[10.5px] cursor-pointer transition ${
                  isAct ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.05] hover:bg-white/[0.12]'
                }`}
              >
                <span className="truncate">{idx + 1}. {b.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[9px] font-mono opacity-75">{b.colorSpace}</span>
                  {boards.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteArtboardPage(b.id);
                      }}
                      className="w-5 h-5 rounded-full hover:bg-black/20 flex items-center justify-center"
                      title="Delete screen"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Master Page Quick Assignment */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-[#8b95a5]">Active Screen Master Page</span>
        <select
          value={activeBoard.masterPageId || ''}
          onChange={(e) => assignMasterPageToActive(e.target.value || undefined)}
          className="w-full h-8 px-2.5 rounded-full bg-black/15 text-[11px] outline-none"
        >
          <option value="">None (Blank Canvas)</option>
          {masters.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
};
