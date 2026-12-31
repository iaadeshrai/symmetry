import React, { useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  TableIcon,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
} from '../icons';
import { DEFAULT_FX, DEFAULT_STROKE, type ArtboardDoc, type ArtboardPage } from '../../types/symmetry';
import { serializeDocToSvg } from '../../canvas/svgHelpers';
import { uid } from '../../state/sampleData';
import { useSymmetryStore } from '../../state/useSymmetryStore';

type NumStyle = '1,2,3' | 'i,ii,iii' | 'A,B,C';

interface PageSection {
  id: string;
  name: string;
  startPage: number;
  style: NumStyle;
}

const formatPageNum = (idx: number, style: NumStyle) => {
  const n = idx + 1;
  if (style === 'A,B,C') return String.fromCharCode(64 + ((n - 1) % 26) + 1);
  if (style === 'i,ii,iii') {
    const romans = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
    return romans[idx] || String(n);
  }
  return String(n);
};

/** Full live SVG artboard preview (renders EVERY path, shape, gradient, star, text, curved text, photo, FX & rotation!) */
const PageThumbnail: React.FC<{ doc: ArtboardDoc; page: ArtboardPage }> = ({ doc, page }) => {
  const previewDoc: ArtboardDoc = {
    ...doc,
    id: `thumb_${page.id}`,
    width: Math.max(1, page.width),
    height: Math.max(1, page.height),
    background: page.background || '#ffffff',
    layers: page.layers || [],
  };
  const svgStr = serializeDocToSvg(previewDoc);
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;

  return (
    <div
      className="w-full h-[108px] rounded-[10px] border border-black/15 overflow-hidden flex items-center justify-center p-1"
      style={{ backgroundColor: page.background ? 'rgba(15,23,42,0.06)' : '#f1f5f9' }}
    >
      <img
        src={src}
        alt={page.name || 'Page preview'}
        className="w-full h-full object-contain rounded-[6px] block bg-white shadow-sm"
      />
    </div>
  );
};

export const MasterPagesPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    addArtboardPage,
    duplicateActiveArtboardPage,
    switchArtboardPage,
    requestDeleteArtboard,
    updateArtboardPageMeta,
    addMasterPage,
    updateMasterPage,
    deleteMasterPage,
    assignMasterPageToActive,
    addLayer,
    showToast,
  } = useSymmetryStore();

  const [manageOpen, setManageOpen] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [mastersOpen, setMastersOpen] = useState(false);
  const [sections, setSections] = useState<PageSection[]>([
    { id: 'sec_1', name: 'Main Spread', startPage: 1, style: '1,2,3' },
  ]);

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const boards: ArtboardPage[] =
    doc.artboards && doc.artboards.length > 0
      ? doc.artboards
      : [
          {
            id: doc.activeArtboardId || 'ab_default',
            name: doc.title || 'Page 1',
            width: doc.width,
            height: doc.height,
            colorSpace: doc.colorSpace,
            background: doc.background,
            layers: doc.layers,
          },
        ];

  const activeId = doc.activeArtboardId || boards[0].id;
  const activeIdx = Math.max(0, boards.findIndex((b) => b.id === activeId));
  const activePage = boards[activeIdx] || boards[0];
  const masters = doc.masterPages || [];
  const appliedMasterId = activePage?.masterPageId;
  const activeStyle = sections[0]?.style || '1,2,3';

  const stepPage = (delta: number) => {
    const nextIdx = (activeIdx + delta + boards.length) % boards.length;
    switchArtboardPage(boards[nextIdx].id);
  };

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
          fill: r === 0 ? '#94FF9B' : 'rgba(255,255,255,0.88)',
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
    <div className="space-y-2.5">
      {/* === Affinity iPad Layout Studio: Pages Header & Spread Actions === */}
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[12.5px] font-semibold tracking-tight flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5" /> Pages ({boards.length})
        </span>
        <button
          type="button"
          onClick={() => setMastersOpen((v) => !v)}
          title="Toggle Master Pages Options"
          className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
            mastersOpen ? 'sym-brush-active' : 'sym-brush-cat'
          }`}
        >
          <Menu className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* `< Pages >` Switcher Pill */}
      <div className="sym-subcard rounded-full h-8 px-1 flex items-center justify-between">
        <button
          type="button"
          onClick={() => stepPage(-1)}
          title="Previous Page"
          className="w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/10 transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="text-[11px] font-semibold">
          Page {formatPageNum(activeIdx, activeStyle)} / {boards.length}
        </span>
        <button
          type="button"
          onClick={() => stepPage(1)}
          title="Next Page"
          className="w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/10 transition"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Action Bar: + Add Page, Duplicate Page, Delete Page */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            addArtboardPage({
              width: activePage.width,
              height: activePage.height,
              background: activePage.background || '#ffffff',
              colorSpace: activePage.colorSpace || 'RGB',
              placement: 'right',
              anchorId: activePage.id,
            });
          }}
          title="Add New Page"
          className="flex-1 h-8 rounded-full sym-brush-active text-[10.5px] font-semibold flex items-center justify-center gap-1 transition active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" /> Page
        </button>
        <button
          type="button"
          onClick={() => duplicateActiveArtboardPage()}
          title="Duplicate Active Page"
          className="w-8 h-8 rounded-full sym-brush-cat flex items-center justify-center transition active:scale-90"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={boards.length <= 1}
          onClick={() => requestDeleteArtboard(activePage.id)}
          title="Delete Active Page"
          className="w-8 h-8 rounded-full sym-brush-cat hover:text-rose-500 flex items-center justify-center disabled:opacity-30 transition active:scale-90"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Visual Live Page Thumbnail List */}
      <div className="space-y-2 max-h-[246px] overflow-y-auto sym-scroll-none pr-0.5">
        {boards.map((page, i) => {
          const isSel = page.id === activeId;
          // Always bind active page thumbnail to LIVE doc.layers & doc.background!
          const livePage: ArtboardPage = isSel
            ? {
                ...page,
                width: doc.width,
                height: doc.height,
                background: doc.background,
                colorSpace: doc.colorSpace,
                layers: doc.layers,
              }
            : page;
          return (
            <button
              key={page.id}
              type="button"
              onClick={() => switchArtboardPage(page.id)}
              style={{ borderRadius: '14px' }}
              className={`w-full p-1.5 text-left transition active:scale-[0.98] space-y-1 ${
                isSel ? 'sym-brush-active !shadow-none' : 'sym-brush-card'
              }`}
            >
              <PageThumbnail doc={doc} page={livePage} />
              <div className="flex items-center justify-between px-1 text-[10px] font-medium">
                <span className="truncate">
                  {page.name || `Page ${formatPageNum(i, activeStyle)}`}
                </span>
                <span className="font-mono opacity-65 shrink-0">
                  {formatPageNum(i, activeStyle)} · {livePage.colorSpace}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Expandable Affinity Rows: Manage Pages › & Sections › */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => setManageOpen((v) => !v)}
          className="w-full h-8 px-3 rounded-full sym-brush-cat flex items-center justify-between text-[11px] font-medium transition"
        >
          <span>Manage Pages</span>
          {manageOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {manageOpen && (
          <div className="sym-subcard rounded-2xl p-2.5 space-y-2 text-[10.5px]">
            <input
              value={activePage.name}
              onChange={(e) => updateArtboardPageMeta(activePage.id, { name: e.target.value })}
              placeholder="Page title"
              className="w-full h-7 px-2.5 rounded-full bg-black/10 outline-none text-[11px]"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex items-center gap-1 px-2 h-7 rounded-full bg-black/10">
                <span className="opacity-60">W</span>
                <input
                  type="number"
                  value={activePage.width}
                  onChange={(e) => updateArtboardPageMeta(activePage.id, { width: Math.max(100, Number(e.target.value) || 800) })}
                  className="bg-transparent outline-none w-full font-mono text-[10.5px]"
                />
              </label>
              <label className="flex items-center gap-1 px-2 h-7 rounded-full bg-black/10">
                <span className="opacity-60">H</span>
                <input
                  type="number"
                  value={activePage.height}
                  onChange={(e) => updateArtboardPageMeta(activePage.id, { height: Math.max(100, Number(e.target.value) || 600) })}
                  className="bg-transparent outline-none w-full font-mono text-[10.5px]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['RGB', 'CMYK'] as const).map((cs) => (
                <button
                  key={cs}
                  type="button"
                  onClick={() => updateArtboardPageMeta(activePage.id, { colorSpace: cs })}
                  className={`h-6 rounded-full font-mono text-[10px] transition ${
                    activePage.colorSpace === cs ? 'sym-brush-active' : 'sym-brush-cat'
                  }`}
                >
                  {cs}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setSectionsOpen((v) => !v)}
          className="w-full h-8 px-3 rounded-full sym-brush-cat flex items-center justify-between text-[11px] font-medium transition"
        >
          <span>Sections</span>
          {sectionsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {sectionsOpen && (
          <div className="sym-subcard rounded-2xl p-2.5 space-y-2 text-[10.5px]">
            <input
              value={sections[0]?.name || ''}
              onChange={(e) =>
                setSections((prev) => [{ ...prev[0], name: e.target.value }, ...prev.slice(1)])
              }
              placeholder="Section name"
              className="w-full h-7 px-2.5 rounded-full bg-black/10 outline-none text-[11px]"
            />
            <div className="flex items-center justify-between gap-1">
              <span className="opacity-65 text-[10px]">Numbering</span>
              <div className="flex gap-1">
                {(['1,2,3', 'i,ii,iii', 'A,B,C'] as NumStyle[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setSections((prev) => [{ ...prev[0], style: st }, ...prev.slice(1)]);
                      showToast(`Page numbering: ${st}`);
                    }}
                    className={`h-6 px-2 rounded-full font-mono text-[9.5px] transition ${
                      activeStyle === st ? 'sym-brush-active' : 'sym-brush-cat'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Master Pages (toggled cleanly via menu button OR always expandable) */}
      {(mastersOpen || masters.length > 0) && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] uppercase tracking-wider font-semibold opacity-70">
              Master Pages ({masters.length})
            </span>
            <button
              type="button"
              onClick={() => addMasterPage(`Master ${masters.length + 1}`)}
              className="h-6 px-2 rounded-full sym-brush-active text-[9.5px] font-semibold flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
          {masters.map((m) => {
            const isApplied = appliedMasterId === m.id;
            return (
              <div key={m.id} className="sym-subcard rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <input
                    value={m.name}
                    onChange={(e) => updateMasterPage(m.id, { name: e.target.value })}
                    className="flex-1 h-7 px-2.5 rounded-full bg-black/10 text-[11px] font-medium outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => assignMasterPageToActive(isApplied ? undefined : m.id)}
                    className={`h-7 px-2.5 rounded-full text-[10px] font-medium transition ${
                      isApplied ? 'sym-brush-active' : 'sym-brush-cat'
                    }`}
                  >
                    {isApplied ? 'Applied' : 'Apply'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMasterPage(m.id)}
                    className="w-7 h-7 rounded-full hover:bg-rose-500/20 hover:text-rose-500 flex items-center justify-center"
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
                <div className="flex items-center justify-between text-[10px]">
                  <span className="opacity-65">Columns</span>
                  <div className="flex gap-1">
                    {[0, 2, 3, 4].map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => updateMasterPage(m.id, { showColumns: cols })}
                        className={`w-7 h-6 rounded-full font-mono text-[9.5px] ${
                          m.showColumns === cols ? 'sym-brush-active' : 'sym-brush-cat'
                        }`}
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

      {/* Quick Vector Tables */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold opacity-75">
          <TableIcon className="w-3.5 h-3.5" /> Quick Tables
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {([[2, 2], [3, 3], [4, 4]] as const).map(([r, c]) => (
            <button
              key={`${r}x${c}`}
              type="button"
              onClick={() => insertVectorTable(r, c)}
              className="h-7 rounded-full sym-brush-cat text-[10.5px] font-mono transition active:scale-95"
            >
              {r}×{c}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
