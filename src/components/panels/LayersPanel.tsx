import React, { useState } from 'react';
import {
  Plus,
  FolderPlus,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  GripVertical,
  Square,
  Circle,
  Star,
  Spline,
  Type,
  Image as ImageIcon,
  Folder,
  ChevronsUp,
  ArrowUp,
  ArrowDown,
  ChevronsDown,
  SelectionPlus,
  Sliders,
} from '../icons';
import { BLEND_MODES, type BlendMode, type LayerNode } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';

function getLayerGlyph(type: LayerNode['type']) {
  switch (type) {
    case 'group': return <Folder className="w-3.5 h-3.5 text-[#58EEFF]" />;
    case 'rect': return <Square className="w-3.5 h-3.5 text-[#38bdf8]" />;
    case 'ellipse': return <Circle className="w-3.5 h-3.5 text-[#4ade80]" />;
    case 'star': return <Star className="w-3.5 h-3.5 text-[#facc15]" />;
    case 'path': return <Spline className="w-3.5 h-3.5 text-[#a78bfa]" />;
    case 'text': return <Type className="w-3.5 h-3.5 text-[#ECE9DA]" />;
    case 'textPath': return <Type className="w-3.5 h-3.5 text-[#58EEFF]" />;
    case 'pixel': return <ImageIcon className="w-3.5 h-3.5 text-pink-400" />;
  }
}

const BOARD_SWATCHES = ['#ffffff', '#ECE9DA', '#eef4f9', '#0d1117', '#151b23', '#94FF9B'];

export const LayersPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    setSelectedLayer,
    addNewLayerOfType,
    addArtboardPage,
    switchArtboardPage,
    selectLayerOnArtboard,
    updateArtboardPageMeta,
    requestDeleteLayer,
    requestDeleteArtboard,
    openPanel,
    groupSelectedLayer,
    duplicateLayer,
    updateLayer,
    setLayerBlendMode,
    cycleLayerTag,
    moveLayerOrder,
    reorderLayerTopLevel,
  } = useSymmetryStore();

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [collapsedBoards, setCollapsedBoards] = useState<Record<string, boolean>>({});

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const activeAbId = doc.activeArtboardId || doc.artboards?.[0]?.id || `${doc.id}_ab1`;
  const boards = (doc.artboards && doc.artboards.length > 0
    ? doc.artboards
    : [{ id: `${doc.id}_ab1`, name: 'Artboard 1', width: doc.width, height: doc.height, colorSpace: doc.colorSpace, background: doc.background, layers: doc.layers }]
  ).map((ab) =>
    ab.id === activeAbId
      ? { ...ab, width: doc.width, height: doc.height, background: doc.background, colorSpace: doc.colorSpace, layers: doc.layers }
      : ab
  );
  const activeBoard = boards.find((b) => b.id === activeAbId) || boards[0];

  const selected = findLayerById(doc.layers, selectedLayerId);
  const blendIdx = selected ? Math.max(0, BLEND_MODES.findIndex((b) => b.value === selected.blendMode)) : 0;

  const stepBlend = (delta: number) => {
    if (!selected) return;
    const nextIdx = (blendIdx + delta + BLEND_MODES.length) % BLEND_MODES.length;
    setLayerBlendMode(selected.id, BLEND_MODES[nextIdx].value);
  };

  const toggleBoardExpanded = (id: string) => {
    setCollapsedBoards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQuickAddArtboard = () => {
    addArtboardPage({
      name: `Artboard ${boards.length + 1}`,
      width: activeBoard.width,
      height: activeBoard.height,
      background: activeBoard.background,
      colorSpace: activeBoard.colorSpace,
      insertAfterId: activeBoard.id,
    });
  };

  const renderNode = (
    node: LayerNode,
    boardId: string,
    isActiveBoard: boolean,
    depth = 0,
    topLevel = false
  ): React.ReactNode => {
    const active = isActiveBoard && node.id === selectedLayerId;
    const isGroup = node.type === 'group';
    const isOver = isActiveBoard && dropId === node.id && dragId !== node.id;

    return (
      <React.Fragment key={node.id}>
        <div
          draggable={isActiveBoard && topLevel}
          onDragStart={(e) => {
            if (!isActiveBoard || !topLevel) return;
            setDragId(node.id);
            e.dataTransfer.setData('text/plain', node.id);
          }}
          onDragOver={(e) => {
            if (!isActiveBoard || !topLevel || !dragId || dragId === node.id) return;
            e.preventDefault();
            setDropId(node.id);
          }}
          onDragLeave={() => {
            if (dropId === node.id) setDropId(null);
          }}
          onDrop={(e) => {
            if (!isActiveBoard || !topLevel) return;
            e.preventDefault();
            const from = dragId || e.dataTransfer.getData('text/plain');
            if (from && from !== node.id) reorderLayerTopLevel(from, node.id);
            setDragId(null);
            setDropId(null);
          }}
          onDragEnd={() => {
            setDragId(null);
            setDropId(null);
          }}
          onClick={() => selectLayerOnArtboard(boardId, node.id)}
          className={`relative flex items-center gap-1.5 pr-3 py-1.5 rounded-[10px] cursor-pointer transition-all duration-150 ${
            active
              ? 'bg-[#58EEFF] text-[#04161c] shadow-[0_4px_14px_var(--sym-primary-glow)]'
              : 'hover:bg-white/[0.06] text-[#dde4ee]'
          } ${!node.visible ? 'opacity-45' : ''} ${isOver ? 'ring-2 ring-[#58EEFF]' : ''}`}
          style={{ paddingLeft: `${8 + depth * 12}px` }}
        >
          {/* Left drag grip */}
          <span className={`shrink-0 ${active ? 'text-[#04161c]/70' : 'text-[#5b6575]'} ${isActiveBoard && topLevel ? 'cursor-grab' : 'opacity-30'}`}>
            <GripVertical className="w-3 h-3" />
          </span>

          {/* Expand chevron for groups */}
          {isGroup ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!isActiveBoard) switchArtboardPage(boardId);
                updateLayer(node.id, { expanded: !node.expanded });
              }}
              className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${active ? 'text-[#04161c]' : 'text-[#8b95a5] hover:text-white'}`}
            >
              {node.expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-1.5 shrink-0" />
          )}

          {/* Checkerboard Thumbnail */}
          <div className={`w-6 h-6 rounded-[6px] sym-checker border shrink-0 flex items-center justify-center overflow-hidden ${active ? 'border-[#04161c]/35' : 'border-white/10'}`}>
            {node.imageData ? (
              <img src={node.imageData} alt="" className="w-full h-full object-cover" />
            ) : (
              getLayerGlyph(node.type)
            )}
          </div>

          {/* Label */}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium truncate leading-tight">
              {node.name}
            </div>
            <div className={`text-[9px] capitalize leading-tight ${active ? 'text-[#04161c]/75' : 'text-[#7c8797]'}`}>
              {node.type === 'textPath' ? 'curved text' : node.type}
              {node.opacity < 1 ? ` · ${Math.round(node.opacity * 100)}%` : ''}
            </div>
          </div>

          {/* Lock & Visibility toggles (for active board directly; inactive switches first) */}
          {isActiveBoard && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayer(node.id, { locked: !node.locked });
                }}
                title={node.locked ? 'Unlock' : 'Lock'}
                className={`p-1 rounded-full transition ${
                  node.locked
                    ? active ? 'text-[#04161c]' : 'text-amber-400'
                    : active ? 'text-[#04161c]/65 hover:text-[#04161c]' : 'text-[#6c7686] hover:text-white'
                }`}
              >
                {node.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3 opacity-60" />}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayer(node.id, { visible: !node.visible });
                }}
                title={node.visible ? 'Hide Layer' : 'Show Layer'}
                className={`p-1 rounded-full transition ${active ? 'text-[#04161c]' : 'text-[#9aa5b5] hover:text-white'}`}
              >
                {node.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            </>
          )}

          {/* Right-edge clickable Color Tag Stripe */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!isActiveBoard) switchArtboardPage(boardId);
              cycleLayerTag(node.id);
            }}
            title="Cycle Layer Color Tag"
            className="absolute right-0 top-1 bottom-1 w-[4px] rounded-l-full transition hover:w-[6px]"
            style={{
              backgroundColor: node.tagColor === 'none' ? 'rgba(255,255,255,0.08)' : node.tagColor,
            }}
          />
        </div>

        {/* Nested Children */}
        {isGroup && node.expanded && node.children && node.children.length > 0 && (
          <div className="space-y-0.5">
            {[...node.children].reverse().map((child) => renderNode(child, boardId, isActiveBoard, depth + 1, false))}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="flex flex-col h-full gap-2.5">
      {/* Top Action Row: + Layer, + Artboard, Group, Duplicate, Delete (with Confirm Popup!) */}
      <div className="relative flex items-center justify-between gap-1 px-0.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setAddMenuOpen(!addMenuOpen)}
            title="Add Layer or Artboard"
            className="w-8 h-8 rounded-full bg-[#58EEFF] text-[#04161c] flex items-center justify-center shadow-[0_3px_10px_var(--sym-primary-glow)] transition active:scale-90"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={handleQuickAddArtboard}
            title="Add New Artboard Page"
            className="h-8 px-2 rounded-full bg-white/[0.08] hover:bg-[#58EEFF] hover:!text-[#04161c] text-[10px] font-medium flex items-center gap-1 transition active:scale-95"
          >
            <SelectionPlus className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            onClick={groupSelectedLayer}
            disabled={!selected}
            title="Group Selected Layer"
            className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center disabled:opacity-35 transition"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => selected && duplicateLayer(selected.id)}
            disabled={!selected}
            title="Duplicate Layer"
            className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center disabled:opacity-35 transition"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => {
            if (selected) requestDeleteLayer(selected.id);
            else requestDeleteArtboard(activeBoard.id);
          }}
          disabled={!selected && boards.length <= 1}
          title={selected ? 'Delete Selected Layer' : 'Delete Active Artboard'}
          className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-rose-500/20 text-[#9aa5b5] hover:text-rose-400 flex items-center justify-center disabled:opacity-35 transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {addMenuOpen && (
          <div className="absolute top-10 left-0 z-30 w-48 sym-panel rounded-2xl p-1.5 space-y-0.5 animate-sym-pop">
            <button
              onClick={() => {
                handleQuickAddArtboard();
                setAddMenuOpen(false);
              }}
              className="w-full h-7 px-2.5 rounded-lg text-[11.5px] font-medium text-left bg-[#58EEFF]/20 hover:bg-[#58EEFF]/35 flex items-center gap-2 transition"
            >
              <SelectionPlus className="w-3.5 h-3.5 text-[#58EEFF]" /> New Artboard Page
            </button>
            <div className="my-1 border-t border-white/10" />
            {(
              [
                { type: 'group', label: 'New Group' },
                { type: 'rect', label: 'Rectangle' },
                { type: 'ellipse', label: 'Circle / Ellipse' },
                { type: 'star', label: 'Star Emblem' },
                { type: 'path', label: 'Vector Path' },
                { type: 'text', label: 'Artistic Text' },
                { type: 'textPath', label: 'Curved Text on Path' },
                { type: 'pixel', label: 'Pixel Layer' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.type}
                onClick={() => {
                  addNewLayerOfType(opt.type);
                  setAddMenuOpen(false);
                }}
                className="w-full h-7 px-2.5 rounded-lg text-[11.5px] text-left hover:bg-[#58EEFF]/20 flex items-center gap-2 transition"
              >
                {getLayerGlyph(opt.type)} {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Contextual Top Strip: Layer Opacity/Blend OR Quick Artboard Customize */}
      {selected ? (
        <div className="sym-subcard rounded-xl p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#cbd5e1]">
              <span>Opacity</span>
              <span className="font-mono">{Math.round(selected.opacity * 100)}%</span>
            </div>

            <div className="flex items-center gap-0.5 bg-black/25 rounded-lg px-1 h-6 border border-white/[0.08]">
              <button onClick={() => stepBlend(-1)} className="p-0.5 text-[#8b95a5] hover:text-white">
                <ChevronLeft className="w-3 h-3" />
              </button>
              <select
                value={selected.blendMode}
                onChange={(e) => setLayerBlendMode(selected.id, e.target.value as BlendMode)}
                className="bg-transparent text-[10.5px] outline-none appearance-none text-center px-1 cursor-pointer"
              >
                {BLEND_MODES.map((m) => (
                  <option key={m.value} value={m.value} className="bg-[#161d24] text-white">
                    {m.label}
                  </option>
                ))}
              </select>
              <button onClick={() => stepBlend(1)} className="p-0.5 text-[#8b95a5] hover:text-white">
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(selected.opacity * 100)}
            onChange={(e) => updateLayer(selected.id, { opacity: Number(e.target.value) / 100 })}
            className="sym-slider w-full"
          />

          <div className="grid grid-cols-4 gap-1 pt-0.5">
            {(
              [
                { dir: 'front', icon: <ChevronsUp className="w-3.5 h-3.5" />, label: 'Front' },
                { dir: 'up', icon: <ArrowUp className="w-3 h-3" />, label: 'Up' },
                { dir: 'down', icon: <ArrowDown className="w-3 h-3" />, label: 'Down' },
                { dir: 'back', icon: <ChevronsDown className="w-3.5 h-3.5" />, label: 'Back' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.dir}
                onClick={() => moveLayerOrder(selected.id, btn.dir)}
                className="h-6 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10px] flex items-center justify-center gap-0.5 active:scale-95 transition"
              >
                {btn.icon} {btn.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Quick Artboard Customize Strip when an Artboard is selected */
        <div className="sym-subcard rounded-xl p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[#58EEFF] font-medium">
              Selected Artboard
            </span>
            <button
              onClick={() => openPanel('appearance')}
              className="text-[10px] text-[#58EEFF] hover:opacity-80 flex items-center gap-1"
            >
              <Sliders className="w-3 h-3" /> Size & Units
            </button>
          </div>
          <input
            value={activeBoard.name}
            onChange={(e) => updateArtboardPageMeta(activeBoard.id, { name: e.target.value })}
            className="w-full h-7 px-2.5 rounded-full bg-black/15 text-[11px] font-medium outline-none"
          />
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              {BOARD_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  onClick={() => updateArtboardPageMeta(activeBoard.id, { background: hex })}
                  className={`w-5 h-5 rounded-full border transition ${
                    activeBoard.background.toLowerCase() === hex.toLowerCase() ? 'border-[#58EEFF] scale-110' : 'border-black/20'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={`Artboard BG ${hex}`}
                />
              ))}
              <label className="w-5 h-5 rounded-full overflow-hidden border border-white/30 cursor-pointer relative" title="Custom BG Color">
                <input
                  type="color"
                  value={activeBoard.background}
                  onChange={(e) => updateArtboardPageMeta(activeBoard.id, { background: e.target.value })}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span
                  className="block w-full h-full"
                  style={{ background: 'conic-gradient(#f43f5e,#facc15,#4ade80,#58eeff,#3b82f6,#a78bfa,#f43f5e)' }}
                />
              </label>
            </div>
            <button
              onClick={() =>
                updateArtboardPageMeta(activeBoard.id, {
                  colorSpace: activeBoard.colorSpace === 'RGB' ? 'CMYK' : 'RGB',
                })
              }
              className="h-5 px-2 rounded-full bg-black/15 text-[9.5px] font-mono"
            >
              {activeBoard.colorSpace}
            </button>
          </div>
        </div>
      )}

      {/* Affinity Studio-Style Artboard Layer Containers Tree */}
      <div className="flex-1 min-h-0 overflow-y-auto sym-scroll space-y-2 pr-0.5">
        {boards.map((board, idx) => {
          const isActiveBoard = board.id === activeAbId;
          const isBoardSelected = isActiveBoard && !selectedLayerId;
          const isExpanded = !collapsedBoards[board.id];

          return (
            <div
              key={board.id}
              className={`rounded-2xl border transition-all duration-150 overflow-hidden ${
                isActiveBoard
                  ? 'border-[#58EEFF]/60 bg-white/[0.05]'
                  : 'border-white/[0.08] bg-black/[0.06] opacity-85 hover:opacity-100'
              }`}
            >
              {/* Top-Level Artboard Layer Header */}
              <div
                onClick={() => {
                  switchArtboardPage(board.id);
                  setSelectedLayer(null);
                }}
                className={`flex items-center gap-1.5 px-2 py-2 cursor-pointer transition ${
                  isBoardSelected
                    ? 'bg-[#58EEFF] text-[#04161c]'
                    : isActiveBoard
                      ? 'bg-[#58EEFF]/15 hover:bg-[#58EEFF]/25'
                      : 'hover:bg-white/[0.06]'
                }`}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBoardExpanded(board.id);
                  }}
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                  title={isExpanded ? 'Collapse Artboard Layers' : 'Expand Artboard Layers'}
                >
                  {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </button>

                {/* Live Artboard BG Color Swatch + Frame Icon */}
                <span
                  className="w-6 h-6 rounded-[6px] border border-black/20 flex items-center justify-center shrink-0"
                  style={{ backgroundColor: board.background }}
                >
                  <SelectionPlus
                    className="w-3.5 h-3.5"
                    style={{ color: board.background.toLowerCase() === '#0d1117' || board.background.toLowerCase() === '#151b23' ? '#ffffff' : '#0f172a' }}
                  />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold truncate leading-tight">
                    {board.name || `Artboard ${idx + 1}`}
                  </div>
                  <div className={`text-[9px] font-mono leading-tight ${isBoardSelected ? 'text-[#04161c]/75' : 'text-[#7c8797]'}`}>
                    {board.width}×{board.height} · {board.colorSpace} · {board.layers.length} {board.layers.length === 1 ? 'layer' : 'layers'}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    switchArtboardPage(board.id);
                    setSelectedLayer(null);
                    openPanel('appearance');
                  }}
                  title="Customize Artboard Size & Color"
                  className={`p-1 rounded-full transition ${isBoardSelected ? 'hover:bg-black/15' : 'hover:bg-white/15'}`}
                >
                  <Sliders className="w-3 h-3" />
                </button>

                {boards.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      requestDeleteArtboard(board.id);
                    }}
                    title="Delete Artboard"
                    className={`p-1 rounded-full transition ${isBoardSelected ? 'hover:bg-black/15' : 'hover:bg-rose-500/20 hover:text-rose-400'}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Nested Child Layers Inside This Artboard */}
              {isExpanded && (
                <div className="px-1.5 pb-1.5 pt-1 space-y-0.5 border-t border-white/[0.06]">
                  {board.layers.length === 0 ? (
                    <div className="text-center py-3 text-[10px] text-[#7c8797]">
                      Empty artboard — tap <span className="text-[#58EEFF]">+</span> to add a layer
                    </div>
                  ) : (
                    [...board.layers].reverse().map((node) => renderNode(node, board.id, isActiveBoard, 0, true))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
