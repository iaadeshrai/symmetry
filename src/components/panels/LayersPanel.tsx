import React, { useRef, useState } from 'react';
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
  Pencil,
  LayoutGrid,
} from '../icons';
import { BLEND_MODES, type BlendMode, type LayerNode } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { ColorWheelButton } from './ColorWheelButton';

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

/** Real mini SVG preview thumbnail for EVERY shape, stroke, text, image, and group inside Layers */
const LayerMiniThumb: React.FC<{ node: LayerNode; mini?: boolean }> = ({ node, mini = false }) => {
  if (node.imageData) {
    return <img src={node.imageData} alt="" className="w-full h-full object-cover" />;
  }

  const fillCol = node.fillGradient?.from || (node.fill && node.fill !== 'none' ? node.fill : 'none');
  const strokeCol = node.stroke?.color && node.stroke.color !== 'none' && (node.stroke.width ?? 0) > 0
    ? node.stroke.color
    : fillCol === 'none'
    ? '#8b95a5'
    : 'none';
  const strokeW = strokeCol !== 'none' ? Math.max(2, Math.min(4, (node.stroke?.width ?? 2) * 0.45)) : 0;

  if (node.type === 'rect') {
    const r = Math.min(6, Math.round((node.cornerRadius ?? 0) * 0.2));
    return (
      <svg viewBox="0 0 28 28" className="w-full h-full p-[3px]">
        <rect
          x="4"
          y="6"
          width="20"
          height="16"
          rx={r}
          fill={fillCol === 'none' ? 'transparent' : fillCol}
          stroke={strokeCol === 'none' ? 'none' : strokeCol}
          strokeWidth={strokeW || 1.5}
        />
      </svg>
    );
  }

  if (node.type === 'ellipse') {
    return (
      <svg viewBox="0 0 28 28" className="w-full h-full p-[3px]">
        <ellipse
          cx="14"
          cy="14"
          rx="10"
          ry="8.5"
          fill={fillCol === 'none' ? 'transparent' : fillCol}
          stroke={strokeCol === 'none' ? 'none' : strokeCol}
          strokeWidth={strokeW || 1.5}
        />
      </svg>
    );
  }

  if (node.type === 'star') {
    const pts = Math.max(3, Math.min(12, node.starPoints ?? 5));
    const innerR = Math.max(0.2, Math.min(0.85, node.starInnerRatio ?? 0.45)) * 10.5;
    const outerR = 10.5;
    const coords: string[] = [];
    for (let i = 0; i < pts * 2; i++) {
      const ang = (i * Math.PI) / pts - Math.PI / 2;
      const rad = i % 2 === 0 ? outerR : innerR;
      coords.push(`${(14 + Math.cos(ang) * rad).toFixed(1)},${(14 + Math.sin(ang) * rad).toFixed(1)}`);
    }
    return (
      <svg viewBox="0 0 28 28" className="w-full h-full p-[2px]">
        <polygon
          points={coords.join(' ')}
          fill={fillCol === 'none' ? 'transparent' : fillCol}
          stroke={strokeCol === 'none' ? 'none' : strokeCol}
          strokeWidth={strokeW || 1.5}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (node.type === 'path' && node.points && node.points.length >= 2) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of node.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const w = Math.max(10, maxX - minX);
    const h = Math.max(10, maxY - minY);
    const pad = Math.max(w, h) * 0.16;
    const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(w + pad * 2).toFixed(1)} ${(h + pad * 2).toFixed(1)}`;
    const d = node.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + (node.closed ? ' Z' : '');
    const visStroke = Math.max((Math.max(w, h) + pad * 2) * 0.11, node.stroke?.width ?? 2);
    return (
      <svg viewBox={vb} preserveAspectRatio="xMidYMid meet" className="w-full h-full p-[2px]">
        <path
          d={d}
          fill={node.closed && fillCol !== 'none' ? fillCol : 'none'}
          stroke={node.stroke?.color && node.stroke.color !== 'none' ? node.stroke.color : (fillCol !== 'none' ? fillCol : '#94FF9B')}
          strokeWidth={visStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (node.type === 'text' || node.type === 'textPath') {
    return (
      <div
        className="w-full h-full flex items-center justify-center font-bold leading-none select-none"
        style={{
          color: fillCol !== 'none' ? fillCol : '#1a1a1a',
          fontFamily: node.fontFamily || 'Manrope, sans-serif',
          fontSize: mini ? '8px' : '12px',
          textShadow: fillCol.toLowerCase() === '#ffffff' ? '0 0 2px rgba(0,0,0,0.55)' : undefined,
        }}
      >
        {node.type === 'textPath' ? '⌒' : 'T'}
      </div>
    );
  }

  if (node.type === 'group' && node.children && node.children.length > 0 && !mini) {
    const kids = node.children.slice(0, 4);
    return (
      <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[1px] p-[2px]">
        {kids.map((c) => (
          <div key={c.id} className="w-full h-full flex items-center justify-center overflow-hidden rounded-[2px] bg-black/5">
            <LayerMiniThumb node={c} mini />
          </div>
        ))}
      </div>
    );
  }

  return getLayerGlyph(node.type);
};

const BOARD_SWATCHES = ['transparent', '#ffffff', '#ECE9DA', '#eef4f9', '#0d1117', '#94FF9B'];

export const LayersPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    selectedLayerIds,
    setSelectedLayer,
    addNewLayerOfType,
    addArtboardPage,
    switchArtboardPage,
    selectLayerOnArtboard,
    updateArtboardPageMeta,
    reorderArtboard,
    requestDeleteSelectedLayers,
    requestDeleteArtboard,
    openPanel,
    groupSelectedLayer,
    groupLayers,
    duplicateSelectedLayers,
    updateLayer,
    setLayerBlendMode,
    cycleLayerTag,
    moveLayerOrder,
    reorderLayerTopLevel,
  } = useSymmetryStore();

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const [gridRows, setGridRows] = useState(2);
  const [gridCols, setGridCols] = useState(2);
  const [gridGap, setGridGap] = useState(140);
  const [gridTransparent, setGridTransparent] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [dragBoardId, setDragBoardId] = useState<string | null>(null);
  const [dropBoardId, setDropBoardId] = useState<string | null>(null);
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editingBoardName, setEditingBoardName] = useState('');
  const [collapsedBoards, setCollapsedBoards] = useState<Record<string, boolean>>({});
  const [layerQuery, setLayerQuery] = useState('');
  const [layerFilter, setLayerFilter] = useState<'all' | 'vector' | 'text' | 'pixel'>('all');
  const pinchRef = useRef<{
    startDist: number;
    firstId: string | null;
    secondId: string | null;
    fired: boolean;
  } | null>(null);

  const flattenVisibleLayerIds = (list: LayerNode[]): string[] => {
    const ids: string[] = [];
    for (const n of [...list].reverse()) {
      ids.push(n.id);
      if (n.type === 'group' && n.expanded && n.children?.length) {
        ids.push(...flattenVisibleLayerIds(n.children));
      }
    }
    return ids;
  };

  const handleTreeTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 2) return;
    const t0 = e.touches[0];
    const t1 = e.touches[1];
    const el0 = document.elementFromPoint(t0.clientX, t0.clientY)?.closest('[data-layer-id]') as HTMLElement | null;
    const el1 = document.elementFromPoint(t1.clientX, t1.clientY)?.closest('[data-layer-id]') as HTMLElement | null;
    pinchRef.current = {
      startDist: Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY),
      firstId: el0?.dataset.layerId ?? null,
      secondId: el1?.dataset.layerId ?? null,
      fired: false,
    };
  };

  const handleTreeTouchMove = (e: React.TouchEvent, activeLayers: LayerNode[]) => {
    const p = pinchRef.current;
    if (!p || p.fired || e.touches.length !== 2) return;
    const t0 = e.touches[0];
    const t1 = e.touches[1];
    const curDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
    if (p.startDist - curDist > 24 && curDist < p.startDist * 0.68) {
      p.fired = true;
      let idsToGroup: string[] = [];
      if (p.firstId && p.secondId && p.firstId !== p.secondId) {
        const order = flattenVisibleLayerIds(activeLayers);
        const i0 = order.indexOf(p.firstId);
        const i1 = order.indexOf(p.secondId);
        if (i0 >= 0 && i1 >= 0) {
          const [start, end] = i0 < i1 ? [i0, i1] : [i1, i0];
          idsToGroup = order.slice(start, end + 1);
        }
      }
      if (idsToGroup.length < 2 && selectedLayerIds.length >= 2) {
        idsToGroup = selectedLayerIds;
      }
      if (idsToGroup.length >= 2) {
        groupLayers(idsToGroup, `Pinch Group (${idsToGroup.length} layers)`);
      }
    }
  };

  const handleTreeTouchEnd = () => {
    pinchRef.current = null;
  };

  const matchesFilter = (node: LayerNode): boolean => {
    const q = layerQuery.trim().toLowerCase();
    const matchName = !q || node.name.toLowerCase().includes(q) || node.type.toLowerCase().includes(q);
    const matchType =
      layerFilter === 'all'
        ? true
        : layerFilter === 'vector'
        ? ['path', 'rect', 'ellipse', 'star', 'group'].includes(node.type)
        : layerFilter === 'text'
        ? ['text', 'textPath'].includes(node.type)
        : node.type === 'pixel';
    if (matchName && matchType) return true;
    if (node.children?.length) return node.children.some(matchesFilter);
    return false;
  };

  const commitBoardRename = (boardId: string) => {
    const trimmed = editingBoardName.trim();
    if (trimmed) updateArtboardPageMeta(boardId, { name: trimmed });
    setEditingBoardId(null);
    setEditingBoardName('');
  };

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

  const toggleBoardExpanded = (id: string) => {
    setCollapsedBoards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQuickAddArtboard = () => {
    addArtboardPage({
      width: activeBoard.width,
      height: activeBoard.height,
      background: activeBoard.background,
      colorSpace: activeBoard.colorSpace,
      insertAfterId: activeBoard.id,
      placement: 'right',
      anchorId: activeBoard.id,
    });
  };

  const handleCreateArtboardGrid = () => {
    const baseW = activeBoard.width;
    const baseH = activeBoard.height;
    const bg = gridTransparent ? 'transparent' : activeBoard.background;
    const stepX = baseW + gridGap;
    const stepY = baseH + gridGap;
    const existingMaxX = boards.reduce((m, b) => Math.max(m, (b.posX ?? 0) + b.width), 0);
    const startX = boards.length > 0 ? existingMaxX + gridGap : 0;
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        addArtboardPage({
          name: `Grid R${r + 1}C${c + 1}`,
          width: baseW,
          height: baseH,
          background: bg,
          colorSpace: activeBoard.colorSpace,
          posX: startX + c * stepX,
          posY: r * stepY,
        });
      }
    }
    setGridOpen(false);
  };

  const renderNode = (
    node: LayerNode,
    boardId: string,
    isActiveBoard: boolean,
    depth = 0,
    topLevel = false
  ): React.ReactNode => {
    const active = isActiveBoard && (selectedLayerIds.includes(node.id) || node.id === selectedLayerId);
    const isGroup = node.type === 'group';
    const isOver = isActiveBoard && dropId === node.id && dragId !== node.id;

    return (
      <React.Fragment key={node.id}>
        <div
          data-layer-id={node.id}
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
          onClick={(e) => selectLayerOnArtboard(boardId, node.id, e.shiftKey)}
          className={`relative flex items-center gap-1.5 pr-2.5 py-1.5 rounded-[10px] cursor-pointer transition-all duration-150 ${
            active
              ? 'text-[#1a1a1a]'
              : 'hover:bg-black/5'
          } ${!node.visible ? 'opacity-45' : ''} ${isOver ? 'ring-2 ring-[var(--sym-primary)]' : ''}`}
          style={{
            paddingLeft: `${6 + depth * 10}px`,
            ...(active ? { backgroundColor: 'var(--sym-primary)' } : {}),
          }}
        >
          {/* Left drag grip */}
          <span className={`shrink-0 ${active ? 'text-[#1a1a1a]/65' : 'opacity-40'} ${isActiveBoard && topLevel ? 'cursor-grab' : 'opacity-25'}`}>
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
              className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${active ? 'text-[#1a1a1a]' : 'opacity-70 hover:opacity-100'}`}
            >
              {node.expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-1 shrink-0" />
          )}

          {/* Live Shape / Stroke / Image / Text / Group Mini Preview Thumbnail */}
          <div className={`w-7 h-7 rounded-[7px] sym-checker border shrink-0 flex items-center justify-center overflow-hidden ${active ? 'border-[#1a1a1a]/25' : 'border-black/15'}`}>
            <LayerMiniThumb node={node} />
          </div>

          {/* Label */}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium truncate leading-tight">
              {node.name}
            </div>
            <div className={`text-[9px] capitalize leading-tight truncate ${active ? 'text-[#1a1a1a]/75' : 'opacity-60'}`}>
              {node.type === 'textPath' ? 'curved text' : node.type}
              {node.opacity < 1 ? ` · ${Math.round(node.opacity * 100)}%` : ''}
            </div>
          </div>

          {/* Lock & Visibility toggles — ALWAYS visible on every Artboard row! */}
          <div className="flex items-center shrink-0 gap-0.5 mr-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!isActiveBoard) switchArtboardPage(boardId);
                updateLayer(node.id, { locked: !node.locked });
              }}
              title={node.locked ? 'Unlock' : 'Lock'}
              className={`p-1 rounded-full transition ${
                node.locked
                  ? active ? 'text-[#1a1a1a]' : 'text-amber-500'
                  : active ? 'text-[#1a1a1a]/70 hover:text-[#1a1a1a]' : 'opacity-50 hover:opacity-100'
              }`}
            >
              {node.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!isActiveBoard) switchArtboardPage(boardId);
                updateLayer(node.id, { visible: !node.visible });
              }}
              title={node.visible ? 'Hide Layer' : 'Show Layer'}
              className={`p-1 rounded-full transition ${active ? 'text-[#1a1a1a]' : 'opacity-70 hover:opacity-100'}`}
            >
              {node.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>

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
    <div className="flex flex-col gap-2">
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
            className="h-8 px-2 rounded-full bg-black/10 hover:bg-[var(--sym-primary)] hover:!text-[#1a1a1a] text-[10px] font-medium flex items-center gap-1 transition active:scale-95"
          >
            <SelectionPlus className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            onClick={() => { setGridOpen((v) => !v); setAddMenuOpen(false); }}
            title="Create Table Grid of Artboards (Rows × Columns)"
            className={`h-8 px-2 rounded-full text-[10px] font-medium flex items-center gap-1 transition active:scale-95 ${
              gridOpen ? 'sym-brush-active' : 'bg-black/10 hover:bg-black/15'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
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
            onClick={duplicateSelectedLayers}
            disabled={!selected && selectedLayerIds.length === 0}
            title={selectedLayerIds.length > 1 ? `Duplicate ${selectedLayerIds.length} Layers` : 'Duplicate Layer'}
            className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center disabled:opacity-35 transition"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => {
            if (selected || selectedLayerIds.length > 0) requestDeleteSelectedLayers();
            else requestDeleteArtboard(activeBoard.id);
          }}
          disabled={!selected && selectedLayerIds.length === 0 && boards.length <= 1}
          title={selectedLayerIds.length > 1 ? `Delete ${selectedLayerIds.length} Layers` : selected ? 'Delete Selected Layer' : 'Delete Active Artboard'}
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

      {/* Contextual Top Strip: Multi-Select Badge OR Layer Opacity/Blend OR Quick Artboard Customize */}
      {selected ? (
        <div className="sym-subcard rounded-xl p-2.5 space-y-2">
          {selectedLayerIds.length > 1 && (
            <div className="flex items-center justify-between text-[10px] px-2 py-1 rounded-full bg-[#58EEFF]/20 text-[#58EEFF] font-medium">
              <span>{selectedLayerIds.length} layers selected</span>
              <span className="opacity-75">Shift+click</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#cbd5e1]">
              <span>Opacity</span>
              <span className="font-mono">{Math.round(selected.opacity * 100)}%</span>
            </div>

            <div className="sym-blend-pill relative flex items-center rounded-full h-7 px-3 shrink-0">
              <select
                value={selected.blendMode}
                onChange={(e) => setLayerBlendMode(selected.id, e.target.value as BlendMode)}
                className="bg-transparent text-[10.5px] font-medium leading-none outline-none cursor-pointer"
              >
                {BLEND_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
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
            placeholder="Artboard name"
            className="w-full h-7 px-2.5 rounded-full bg-black/15 text-[11px] font-medium outline-none"
          />
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              {BOARD_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  onClick={() => updateArtboardPageMeta(activeBoard.id, { background: hex })}
                  className={`w-5 h-5 rounded-full border transition ${hex === 'transparent' ? 'sym-checker' : ''} ${
                    activeBoard.background.toLowerCase() === hex.toLowerCase() ? 'border-[var(--sym-primary)] scale-110' : 'border-black/20'
                  }`}
                  style={hex === 'transparent' ? undefined : { backgroundColor: hex }}
                  title={hex === 'transparent' ? 'Transparent Background' : `Artboard BG ${hex}`}
                />
              ))}
              <ColorWheelButton
                value={activeBoard.background}
                onChange={(hex) => updateArtboardPageMeta(activeBoard.id, { background: hex })}
                rainbow
                title="Custom Artboard BG Color"
                className="w-5 h-5 rounded-full border border-white/30 cursor-pointer shrink-0"
              />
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

      {/* Table-Grid Multi-Artboard Creator Popover (Rows × Columns + Transparent) */}
      {gridOpen && (
        <div className="sym-subcard rounded-2xl p-2.5 space-y-2 text-[10.5px] animate-sym-pop">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Artboard Table Grid</span>
            <span className="font-mono text-[9.5px] opacity-65">{gridRows}×{gridCols} = {gridRows * gridCols} boards</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <label className="space-y-0.5">
              <span className="text-[9px] opacity-60">Rows</span>
              <input
                type="number"
                min={1}
                max={6}
                value={gridRows}
                onChange={(e) => setGridRows(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                className="w-full h-7 px-2 rounded-full bg-black/10 font-mono text-center outline-none"
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[9px] opacity-60">Cols</span>
              <input
                type="number"
                min={1}
                max={6}
                value={gridCols}
                onChange={(e) => setGridCols(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                className="w-full h-7 px-2 rounded-full bg-black/10 font-mono text-center outline-none"
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[9px] opacity-60">Gap px</span>
              <input
                type="number"
                min={0}
                max={800}
                value={gridGap}
                onChange={(e) => setGridGap(Math.max(0, Math.min(800, Number(e.target.value) || 0)))}
                className="w-full h-7 px-2 rounded-full bg-black/10 font-mono text-center outline-none"
              />
            </label>
          </div>
          <label className="flex items-center justify-between px-1 cursor-pointer">
            <span className="text-[10px]">Transparent Background (PNG/SVG)</span>
            <input
              type="checkbox"
              checked={gridTransparent}
              onChange={(e) => setGridTransparent(e.target.checked)}
              style={{ accentColor: 'var(--sym-primary)' }}
              className="w-3.5 h-3.5"
            />
          </label>
          <button
            type="button"
            onClick={handleCreateArtboardGrid}
            className="w-full h-7 rounded-full sym-brush-active text-[10.5px] font-semibold transition active:scale-95"
          >
            Add {gridRows}×{gridCols} Artboard Grid
          </button>
        </div>
      )}

      {/* Affinity Search & Layer Type Filter Bar (for heavy real-time vector files) */}
      <div className="space-y-1.5 pb-1 shrink-0">
        <input
          value={layerQuery}
          onChange={(e) => setLayerQuery(e.target.value)}
          placeholder="Search layers..."
          className="w-full h-7 px-3 rounded-full bg-black/10 text-[10.5px] outline-none placeholder:opacity-55"
        />
        <div className="grid grid-cols-4 gap-1">
          {([
            ['all', 'All'],
            ['vector', 'Vec'],
            ['text', 'Txt'],
            ['pixel', 'Img'],
          ] as const).map(([f, lbl]) => (
            <button
              key={f}
              type="button"
              onClick={() => setLayerFilter(f)}
              className={`h-6 rounded-full text-[9.5px] font-medium transition ${
                layerFilter === f ? 'sym-brush-active' : 'sym-brush-cat'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Affinity Studio-Style Artboard Layer Containers Tree — supports 2-finger pinch to group! */}
      <div
        className="min-h-[180px] space-y-2 pb-2"
        onTouchStart={handleTreeTouchStart}
        onTouchMove={(e) => handleTreeTouchMove(e, doc.layers)}
        onTouchEnd={handleTreeTouchEnd}
        onTouchCancel={handleTreeTouchEnd}
      >
        {boards.map((board, idx) => {
          const isActiveBoard = board.id === activeAbId;
          const isBoardSelected = isActiveBoard && !selectedLayerId;
          const isExpanded = !collapsedBoards[board.id];

          const isBoardOver = dropBoardId === board.id && dragBoardId !== board.id;
          const isEditingThis = editingBoardId === board.id;

          return (
            <div
              key={board.id}
              draggable={!isEditingThis}
              onDragStart={(e) => {
                if (dragId) return;
                setDragBoardId(board.id);
                e.dataTransfer.setData('text/sym-board', board.id);
              }}
              onDragOver={(e) => {
                if (!dragBoardId || dragBoardId === board.id) return;
                e.preventDefault();
                setDropBoardId(board.id);
              }}
              onDragLeave={() => {
                if (dropBoardId === board.id) setDropBoardId(null);
              }}
              onDrop={(e) => {
                if (!dragBoardId) return;
                e.preventDefault();
                const from = dragBoardId || e.dataTransfer.getData('text/sym-board');
                if (from && from !== board.id) reorderArtboard(from, board.id);
                setDragBoardId(null);
                setDropBoardId(null);
              }}
              onDragEnd={() => {
                setDragBoardId(null);
                setDropBoardId(null);
              }}
              className={`rounded-2xl border transition-all duration-150 overflow-hidden ${
                isActiveBoard
                  ? 'border-[var(--sym-primary)] bg-black/[0.03]'
                  : 'border-black/[0.10] bg-black/[0.03] hover:opacity-100'
              } ${isBoardOver ? 'ring-2 ring-[var(--sym-primary)]' : ''}`}
            >
              {/* Top-Level Artboard Layer Header */}
              <div
                onClick={() => {
                  switchArtboardPage(board.id);
                  setSelectedLayer(null);
                }}
                className={`flex items-center gap-1 px-1.5 py-2 cursor-pointer transition ${
                  isBoardSelected
                    ? 'bg-[#58EEFF] text-[#04161c]'
                    : isActiveBoard
                      ? 'bg-[#58EEFF]/15 hover:bg-[#58EEFF]/25'
                      : 'hover:bg-white/[0.06]'
                }`}
              >
                <span
                  title="Drag to reorder artboard"
                  className="shrink-0 opacity-45 hover:opacity-90 cursor-grab"
                  onClick={(e) => e.stopPropagation()}
                >
                  <GripVertical className="w-3 h-3" />
                </span>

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

                <div className="min-w-0 flex-1 pl-0.5">
                  {isEditingThis ? (
                    <input
                      autoFocus
                      value={editingBoardName}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditingBoardName(e.target.value)}
                      onBlur={() => commitBoardRename(board.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitBoardRename(board.id);
                        if (e.key === 'Escape') {
                          setEditingBoardId(null);
                          setEditingBoardName('');
                        }
                      }}
                      className="w-full h-5 px-1.5 rounded bg-black/15 text-[11px] font-semibold outline-none"
                    />
                  ) : (
                    <div
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingBoardId(board.id);
                        setEditingBoardName(board.name || `Artboard ${idx + 1}`);
                      }}
                      title="Double-click or tap pencil to rename"
                      className="text-[11px] font-semibold truncate leading-tight"
                    >
                      {board.name || `Artboard ${idx + 1}`}
                    </div>
                  )}
                  <div className={`text-[8.5px] font-mono leading-tight whitespace-nowrap truncate ${isBoardSelected ? 'text-[#04161c]/75' : 'text-[#7c8797]'}`}>
                    {board.width}×{board.height} · {board.colorSpace}
                  </div>
                </div>

                {/* Hold & Drag to reorder · Rename + Customize + Delete */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingBoardId(board.id);
                      setEditingBoardName(board.name || `Artboard ${idx + 1}`);
                    }}
                    title="Rename Artboard"
                    className={`p-1 rounded-full transition ${isBoardSelected ? 'hover:bg-black/15' : 'hover:bg-white/15'}`}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>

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
              </div>

              {/* Nested Child Layers Inside This Artboard */}
              {isExpanded && (
                <div className="px-1.5 pb-1.5 pt-1 space-y-0.5 border-t border-white/[0.06]">
                  {board.layers.length === 0 ? (
                    <div className="text-center py-3 text-[10px] text-[#7c8797]">
                      Empty artboard — tap <span className="text-[#58EEFF]">+</span> to add a layer
                    </div>
                  ) : (
                    [...board.layers]
                      .reverse()
                      .filter(matchesFilter)
                      .map((node) => renderNode(node, board.id, isActiveBoard, 0, true))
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
