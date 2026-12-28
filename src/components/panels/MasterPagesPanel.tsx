import React from 'react';
import { Plus, Trash2, TableIcon, LayoutGrid } from '../icons';
import { DEFAULT_FX, DEFAULT_STROKE } from '../../types/symmetry';
import { uid } from '../../state/sampleData';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const MasterPagesPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    addMasterPage,
    updateMasterPage,
    deleteMasterPage,
    assignMasterPageToActive,
    addLayer,
    showToast,
  } = useSymmetryStore();

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const masters = doc.masterPages || [];
  const activePage = (doc.artboards || []).find((a) => a.id === doc.activeArtboardId);
  const appliedMasterId = activePage?.masterPageId;

  const insertVectorTable = (rows: number, cols: number) => {
    const tw = Math.round(doc.width * 0.6);
    const th = Math.round(doc.height * 0.34);
    const ox = Math.round((doc.width - tw) / 2);
    const oy = Math.round((doc.height - th) / 2);
    const cellW = tw / cols;
    const cellH = th / rows;
    const children = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        children.push({
          id: uid('cell'),
          name: `Cell ${r + 1}:${c + 1}`,
          type: 'rect' as const,
          visible: true,
          locked: false,
          opacity: 1,
          noise: 0,
          blendMode: 'normal' as const,
          tagColor: 'none' as const,
          x: Math.round(ox + c * cellW),
          y: Math.round(oy + r * cellH),
          width: Math.round(cellW),
          height: Math.round(cellH),
          rotation: 0,
          fill: r === 0 ? '#0055FF' : 'rgba(255,255,255,0.85)',
          stroke: { ...DEFAULT_STROKE, color: '#0f172a', width: 2 },
          fx: { ...DEFAULT_FX },
        });
      }
    }
    addLayer(
      {
        id: uid('tbl'),
        name: `Table ${rows}×${cols}`,
        type: 'group',
        visible: true,
        locked: false,
        opacity: 1,
        noise: 0,
        blendMode: 'normal',
        tagColor: '#38bdf8',
        x: ox,
        y: oy,
        width: tw,
        height: th,
        rotation: 0,
        fill: 'none',
        stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' },
        fx: { ...DEFAULT_FX },
        expanded: false,
        children,
      },
      `Insert ${rows}×${cols} Table`,
      true
    );
    showToast(`Inserted ${rows}×${cols} editable vector table`);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] uppercase tracking-wider text-[#58EEFF] flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5" /> Master Pages ({masters.length})
        </span>
        <button
          onClick={() => addMasterPage(`Master ${masters.length + 1}`)}
          className="h-7 px-2.5 rounded-full bg-[#58EEFF] text-white text-[10px] font-medium flex items-center gap-1 active:scale-95 transition"
        >
          <Plus className="w-3 h-3" /> Add
        </button>
      </div>

      {masters.length === 0 ? (
        <div className="sym-subcard rounded-2xl p-3 text-center text-[11px] text-[#8b95a5]">
          Create a Master Page for shared headers, footers, margin frames & column guides across multi-page layouts.
        </div>
      ) : (
        <div className="space-y-2">
          {masters.map((m) => {
            const isApplied = appliedMasterId === m.id;
            return (
              <div key={m.id} className="sym-subcard rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <input
                    value={m.name}
                    onChange={(e) => updateMasterPage(m.id, { name: e.target.value })}
                    className="flex-1 h-7 px-2.5 rounded-full bg-black/15 text-[11px] font-medium outline-none"
                  />
                  <button
                    onClick={() => assignMasterPageToActive(isApplied ? undefined : m.id)}
                    className={`h-7 px-2.5 rounded-full text-[10px] font-medium transition ${
                      isApplied ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.08] hover:bg-white/[0.18]'
                    }`}
                  >
                    {isApplied ? 'Applied' : 'Apply'}
                  </button>
                  <button
                    onClick={() => deleteMasterPage(m.id)}
                    className="w-7 h-7 rounded-full hover:bg-rose-500/20 text-[#9aa5b5] hover:text-rose-400 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <label className="flex items-center gap-1.5 px-2 h-7 rounded-full bg-black/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m.showHeader}
                      onChange={(e) => updateMasterPage(m.id, { showHeader: e.target.checked })}
                      className="accent-[#58EEFF]"
                    />
                    Header
                  </label>
                  <label className="flex items-center gap-1.5 px-2 h-7 rounded-full bg-black/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m.showFooter}
                      onChange={(e) => updateMasterPage(m.id, { showFooter: e.target.checked })}
                      className="accent-[#58EEFF]"
                    />
                    Footer
                  </label>
                </div>
                {m.showHeader && (
                  <input
                    value={m.headerText}
                    onChange={(e) => updateMasterPage(m.id, { headerText: e.target.value })}
                    placeholder="Header text..."
                    className="w-full h-7 px-2.5 rounded-full bg-black/15 text-[10.5px] outline-none"
                  />
                )}
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#8b95a5]">Columns</span>
                  <div className="flex gap-1">
                    {[0, 2, 3, 4].map((cols) => (
                      <button
                        key={cols}
                        onClick={() => updateMasterPage(m.id, { showColumns: cols })}
                        className={`w-7 h-6 rounded-full font-mono text-[9.5px] ${m.showColumns === cols ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
                      >
                        {cols === 0 ? 'Off' : cols}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tables Builder */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#58EEFF]">
          <TableIcon className="w-3.5 h-3.5" /> Quick Vector Tables
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {([[2, 2], [3, 3], [4, 4]] as const).map(([r, c]) => (
            <button
              key={`${r}x${c}`}
              onClick={() => insertVectorTable(r, c)}
              className="h-8 rounded-full bg-white/[0.08] hover:bg-[#58EEFF] hover:!text-white text-[10.5px] font-mono transition active:scale-95"
            >
              {r}×{c}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
