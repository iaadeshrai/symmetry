import React, { useState } from 'react';
import { Copy, DeviceTablet, Plus, Trash2, Sparkles } from '../icons';
import { DOC_UNITS, IPAD_DEVICE_PRESETS, convertSizeToCanvasPx, type DocUnit } from '../../types/units';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const CreatePanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    addArtboardPage,
    resizeArtboard,
    setDocColorSpace,
    duplicateActiveArtboardPage,
    switchArtboardPage,
    requestDeleteArtboard,
    assignMasterPageToActive,
    openPanel,
    setNewDocOpen,
    showToast,
  } = useSymmetryStore();

  const [customName, setCustomName] = useState('');
  const [unit, setUnit] = useState<DocUnit>('px');
  const [dpi, setDpi] = useState<72 | 150 | 300>(300);
  const [customW, setCustomW] = useState(1920);
  const [customH, setCustomH] = useState(1080);
  const [customCs, setCustomCs] = useState<'RGB' | 'CMYK'>('RGB');

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const boards = doc.artboards && doc.artboards.length > 0
    ? doc.artboards
    : [{ id: `${doc.id}_ab1`, name: 'Artboard 1', width: doc.width, height: doc.height, colorSpace: doc.colorSpace, background: doc.background, layers: doc.layers }];
  const activeId = doc.activeArtboardId || boards[0].id;
  const activeBoard = boards.find((b) => b.id === activeId) || boards[0];
  const masters = doc.masterPages || [];

  const pxOut = convertSizeToCanvasPx(customW, customH, unit, dpi);

  const handleAddCustomPage = () => {
    addArtboardPage({
      name: customName.trim() || `Page ${boards.length + 1} (${customW}×${customH}${unit})`,
      width: pxOut.width,
      height: pxOut.height,
      colorSpace: customCs,
      background: '#ffffff',
    });
    setCustomName('');
  };

  const handleResizeActivePage = () => {
    resizeArtboard(pxOut.width, pxOut.height);
    setDocColorSpace(customCs);
    showToast(`Resized page to ${pxOut.width}×${pxOut.height}px (${customCs})`);
  };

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

      {/* Custom Page Size Selector & Resizer */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#58EEFF]">
          <span>Custom Page Size</span>
          <span className="font-mono text-[#8b95a5] normal-case">{pxOut.width}×{pxOut.height}px</span>
        </div>

        <input
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="Custom page name (optional)"
          className="w-full h-7 px-2.5 rounded-full bg-black/15 text-[10.5px] outline-none"
        />

        <div className="grid grid-cols-6 gap-0.5 p-0.5 rounded-full bg-black/15">
          {DOC_UNITS.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setUnit(u.id)}
              className={`h-6 rounded-full text-[9.5px] font-mono transition ${
                unit === u.id ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5]'
              }`}
            >
              {u.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center justify-between h-7 px-2.5 rounded-full bg-black/15 text-[10px]">
            <span className="text-[#8b95a5]">W</span>
            <input
              type="number"
              step="any"
              min={0.5}
              value={customW}
              onChange={(e) => setCustomW(Number(e.target.value) || 1)}
              className="w-16 bg-transparent text-right font-mono outline-none"
            />
          </label>
          <label className="flex items-center justify-between h-7 px-2.5 rounded-full bg-black/15 text-[10px]">
            <span className="text-[#8b95a5]">H</span>
            <input
              type="number"
              step="any"
              min={0.5}
              value={customH}
              onChange={(e) => setCustomH(Number(e.target.value) || 1)}
              className="w-16 bg-transparent text-right font-mono outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={dpi}
            onChange={(e) => setDpi(Number(e.target.value) as 72 | 150 | 300)}
            className="h-7 px-2.5 rounded-full bg-black/15 text-[10px] font-mono outline-none"
          >
            <option value={72}>72 DPI</option>
            <option value={150}>150 DPI</option>
            <option value={300}>300 DPI</option>
          </select>
          <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-full bg-black/15">
            {(['RGB', 'CMYK'] as const).map((cs) => (
              <button
                key={cs}
                type="button"
                onClick={() => setCustomCs(cs)}
                className={`h-6 rounded-full text-[9.5px] font-mono transition ${
                  customCs === cs ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5]'
                }`}
              >
                {cs}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={handleAddCustomPage}
            className="h-7 rounded-full bg-[#58EEFF] text-white text-[10.5px] font-medium active:scale-95 transition"
          >
            + Add Page
          </button>
          <button
            onClick={handleResizeActivePage}
            className="h-7 rounded-full bg-white/[0.10] hover:bg-[#58EEFF] hover:!text-white text-[10.5px] font-medium active:scale-95 transition"
          >
            Resize Active
          </button>
        </div>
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
                  <span className="text-[9px] font-mono opacity-75">{b.width}×{b.height}</span>
                  {boards.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        requestDeleteArtboard(b.id);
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
