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

export const LayersPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    setSelectedLayer,
    addNewLayerOfType,
    groupSelectedLayer,
    duplicateLayer,
    deleteLayer,
    updateLayer,
    setLayerBlendMode,
    cycleLayerTag,
    moveLayerOrder,
    reorderLayerTopLevel,
  } = useSymmetryStore();

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const selected = findLayerById(doc.layers, selectedLayerId);
  const blendIdx = selected ? Math.max(0, BLEND_MODES.findIndex((b) => b.value === selected.blendMode)) : 0;

  const stepBlend = (delta: number) => {
    if (!selected) return;
    const nextIdx = (blendIdx + delta + BLEND_MODES.length) % BLEND_MODES.length;
    setLayerBlendMode(selected.id, BLEND_MODES[nextIdx].value);
  };

  const renderNode = (node: LayerNode, depth = 0, topLevel = false): React.ReactNode => {
    const active = node.id === selectedLayerId;
    const isGroup = node.type === 'group';
    const isOver = dropId === node.id && dragId !== node.id;

    return (
      <React.Fragment key={node.id}>
        <div
          draggable={topLevel}
          onDragStart={(e) => {
            if (!topLevel) return;
            setDragId(node.id);
            e.dataTransfer.setData('text/plain', node.id);
          }}
          onDragOver={(e) => {
            if (!topLevel || !dragId || dragId === node.id) return;
            e.preventDefault();
            setDropId(node.id);
          }}
          onDragLeave={() => {
            if (dropId === node.id) setDropId(null);
          }}
          onDrop={(e) => {
            if (!topLevel) return;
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
          onClick={() => setSelectedLayer(node.id)}
          className={`relative flex items-center gap-1.5 pr-3 py-1.5 rounded-[10px] cursor-pointer transition-all duration-150 ${
            active
              ? 'bg-[#58EEFF] text-[#04161c] shadow-[0_4px_14px_rgba(88,238,255,0.42)]'
              : 'hover:bg-white/[0.06] text-[#dde4ee]'
          } ${!node.visible ? 'opacity-45' : ''} ${isOver ? 'ring-2 ring-[#58EEFF]' : ''}`}
          style={{ paddingLeft: `${6 + depth * 14}px` }}
        >
          {/* Left drag grip */}
          <span className={`shrink-0 ${active ? 'text-[#04161c]/70' : 'text-[#5b6575]'} ${topLevel ? 'cursor-grab' : 'opacity-30'}`}>
            <GripVertical className="w-3 h-3" />
          </span>

          {/* Expand chevron for groups */}
          {isGroup ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateLayer(node.id, { expanded: !node.expanded });
              }}
              className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${active ? 'text-[#04161c]' : 'text-[#8b95a5] hover:text-white'}`}
            >
              {node.expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-2 shrink-0" />
          )}

          {/* Checkerboard Thumbnail matching screenshots */}
          <div className={`w-7 h-7 rounded-[6px] sym-checker border shrink-0 flex items-center justify-center overflow-hidden ${active ? 'border-[#04161c]/35' : 'border-white/10'}`}>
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

          {/* Lock & Visibility toggles */}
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

          {/* Right-edge clickable Color Tag Stripe (authentic Affinity iPad detail!) */}
          <button
            onClick={(e) => {
              e.stopPropagation();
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
            {[...node.children].reverse().map((child) => renderNode(child, depth + 1, false))}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="flex flex-col h-full gap-2.5">
      {/* Top Action Row: +, Group, Duplicate, Delete */}
      <div className="relative flex items-center justify-between gap-1 px-0.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setAddMenuOpen(!addMenuOpen)}
            title="Add Layer"
            className="w-8 h-8 rounded-full bg-[#58EEFF] hover:bg-[#7bf3ff] text-[#04161c] flex items-center justify-center shadow-[0_3px_10px_rgba(88,238,255,0.35)] transition active:scale-90"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={groupSelectedLayer}
            disabled={!selected}
            title="Group Selected Layer"
            className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[#cbd5e1] flex items-center justify-center disabled:opacity-35 transition"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button
            onClick={() => selected && duplicateLayer(selected.id)}
            disabled={!selected}
            title="Duplicate Layer"
            className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[#cbd5e1] flex items-center justify-center disabled:opacity-35 transition"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={() => selected && deleteLayer(selected.id)}
          disabled={!selected}
          title="Delete Layer"
          className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-[#9aa5b5] hover:text-rose-400 flex items-center justify-center disabled:opacity-35 transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {addMenuOpen && (
          <div className="absolute top-10 left-0 z-30 w-44 sym-panel rounded-xl p-1.5 space-y-0.5 animate-sym-pop">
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
                className="w-full h-7 px-2.5 rounded-lg text-[11.5px] text-left text-[#e6edf3] hover:bg-[#58EEFF]/20 hover:text-white flex items-center gap-2 transition"
              >
                {getLayerGlyph(opt.type)} {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Opacity & Blend Mode Strip (matches Screenshot 3 & 4!) */}
      <div className="sym-subcard rounded-xl p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[#cbd5e1]">
            <span>Opacity</span>
            <span className="font-mono text-white">{selected ? `${Math.round(selected.opacity * 100)}%` : '—'}</span>
          </div>

          <div className="flex items-center gap-0.5 bg-black/30 rounded-lg px-1 h-6 border border-white/[0.08]">
            <button onClick={() => stepBlend(-1)} disabled={!selected} className="p-0.5 text-[#8b95a5] hover:text-white disabled:opacity-30">
              <ChevronLeft className="w-3 h-3" />
            </button>
            <select
              value={selected?.blendMode ?? 'normal'}
              disabled={!selected}
              onChange={(e) => selected && setLayerBlendMode(selected.id, e.target.value as BlendMode)}
              className="bg-transparent text-[10.5px] text-white outline-none appearance-none text-center px-1 cursor-pointer"
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value} className="bg-[#161d24] text-white">
                  {m.label}
                </option>
              ))}
            </select>
            <button onClick={() => stepBlend(1)} disabled={!selected} className="p-0.5 text-[#8b95a5] hover:text-white disabled:opacity-30">
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          disabled={!selected}
          value={selected ? Math.round(selected.opacity * 100) : 100}
          onChange={(e) => selected && updateLayer(selected.id, { opacity: Number(e.target.value) / 100 })}
          className="sym-slider w-full"
        />

        {/* Quick Arrange Row */}
        {selected && (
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
                className="h-6 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-[#cbd5e1] flex items-center justify-center gap-0.5 active:scale-95 transition"
              >
                {btn.icon} {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Nested Layer Tree Stack */}
      <div className="flex-1 min-h-0 overflow-y-auto sym-scroll space-y-0.5 pr-0.5">
        {doc.layers.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#7c8797]">
            No layers yet. Tap <span className="text-[#58EEFF]">+</span> to create one.
          </div>
        ) : (
          [...doc.layers].reverse().map((node) => renderNode(node, 0, true))
        )}
      </div>
    </div>
  );
};
