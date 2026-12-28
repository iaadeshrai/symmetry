import React, { useRef } from 'react';
import {
  MousePointer2,
  SelectionPlus,
  Waypoints,
  CornersIn,
  PenTool,
  Square,
  Circle,
  Star,
  Paintbrush,
  Pencil,
  Gradient,
  TableIcon,
  Unite,
  Intersect,
  Eraser,
  Type,
  Spline,
  ImagePlus,
  Ruler,
  Grid3x3,
  Crop,
  ZoomIn,
  Hand,
  Pipette,
  XCircle,
  Trash2,
  GripHorizontal,
  SlidersHorizontal,
  Knife,
  Lasso,
  PaintBucket,
  Bandaids,
  Stamp,
  SunDim,
  Fire,
  DropHalfBottom,
  Aperture,
  Selection,
  Crosshair,
  Wand2,
  CursorClick,
  Scissors,
  Sparkles,
} from '../icons';
import type { StudioMode, ToolId } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DraggableBox } from './DraggableBox';

const MODE_TOOLS: Record<StudioMode, ToolId[]> = {
  create: ['move', 'artboard', 'rect', 'ellipse', 'text', 'placeImage', 'hand', 'zoom'],
  vector: ['move', 'node', 'pointTransform', 'corner', 'contour', 'pen', 'pencil', 'brush', 'knife', 'blend', 'eraser', 'floodFill', 'gradient', 'width', 'transparency', 'rect', 'ellipse', 'star', 'builder', 'textPath', 'eyedropper', 'hand', 'zoom'],
  pixel: ['move', 'crop', 'selBrush', 'marquee', 'lasso', 'brush', 'mixerBrush', 'eraser', 'inpaint', 'cloneStamp', 'patch', 'healing', 'dodge', 'burn', 'sponge', 'meshWarp', 'placeImage', 'eyedropper', 'hand', 'zoom'],
  typography: ['move', 'text', 'textPath', 'table', 'rect', 'measure', 'eyedropper', 'hand', 'zoom'],
  layout: ['move', 'artboard', 'text', 'textPath', 'table', 'placeImage', 'rect', 'ellipse', 'measure', 'perspective', 'crop', 'hand', 'zoom'],
  slice: ['move', 'crop', 'artboard', 'measure', 'hand', 'zoom'],
  aiPro: ['move', 'selBrush', 'marquee', 'lasso', 'placeImage', 'inpaint', 'eyedropper', 'hand', 'zoom'],
};

const TOOLS: { id: ToolId; label: string; icon: React.ReactNode }[] = [
  { id: 'move', label: 'Move / Select', icon: <MousePointer2 className="w-[17px] h-[17px]" /> },
  { id: 'artboard', label: 'Artboard Size & Frame', icon: <SelectionPlus className="w-[16px] h-[16px]" /> },
  { id: 'node', label: 'Node / Vector Edit', icon: <Waypoints className="w-[17px] h-[17px]" /> },
  { id: 'pointTransform', label: 'Point Transform Tool', icon: <Crosshair className="w-[16px] h-[16px]" /> },
  { id: 'corner', label: 'Corner Radius Tool', icon: <CornersIn className="w-[16px] h-[16px]" /> },
  { id: 'contour', label: 'Contour Offset Tool', icon: <Intersect className="w-[16px] h-[16px]" /> },
  { id: 'pen', label: 'Pen Tool', icon: <PenTool className="w-[17px] h-[17px]" /> },
  { id: 'pencil', label: 'Pencil', icon: <Pencil className="w-[16px] h-[16px]" /> },
  { id: 'brush', label: 'Brush / Path Brush', icon: <Paintbrush className="w-[16px] h-[16px]" /> },
  { id: 'knife', label: 'Knife Split Tool', icon: <Knife className="w-[16px] h-[16px]" /> },
  { id: 'blend', label: 'Vector Blend Tool', icon: <Aperture className="w-[16px] h-[16px]" /> },
  { id: 'floodFill', label: 'Vector Flood Fill', icon: <PaintBucket className="w-[16px] h-[16px]" /> },
  { id: 'transparency', label: 'Transparency Tool', icon: <DropHalfBottom className="w-[16px] h-[16px]" /> },
  { id: 'width', label: 'Stroke Width Tool', icon: <SlidersHorizontal className="w-[16px] h-[16px]" /> },
  { id: 'gradient', label: 'Fill / Gradient Tool', icon: <Gradient className="w-[16px] h-[16px]" /> },
  { id: 'selBrush', label: 'Selection Brush / Object', icon: <CursorClick className="w-[16px] h-[16px]" /> },
  { id: 'marquee', label: 'Marquee Selection', icon: <Selection className="w-[16px] h-[16px]" /> },
  { id: 'lasso', label: 'Lasso Selection', icon: <Lasso className="w-[16px] h-[16px]" /> },
  { id: 'mixerBrush', label: 'Mixer Brush', icon: <Sparkles className="w-[16px] h-[16px]" /> },
  { id: 'inpaint', label: 'Inpainting Brush', icon: <Wand2 className="w-[16px] h-[16px]" /> },
  { id: 'cloneStamp', label: 'Clone Stamp', icon: <Stamp className="w-[16px] h-[16px]" /> },
  { id: 'patch', label: 'Patch Tool', icon: <Scissors className="w-[16px] h-[16px]" /> },
  { id: 'healing', label: 'Healing Brush', icon: <Bandaids className="w-[16px] h-[16px]" /> },
  { id: 'dodge', label: 'Dodge (Lighten)', icon: <SunDim className="w-[16px] h-[16px]" /> },
  { id: 'burn', label: 'Burn (Darken)', icon: <Fire className="w-[16px] h-[16px]" /> },
  { id: 'sponge', label: 'Sponge (Saturation)', icon: <DropHalfBottom className="w-[16px] h-[16px]" /> },
  { id: 'meshWarp', label: 'Perspective / Mesh Warp', icon: <Grid3x3 className="w-[16px] h-[16px]" /> },
  { id: 'rect', label: 'Rectangle', icon: <Square className="w-[16px] h-[16px]" /> },
  { id: 'ellipse', label: 'Ellipse', icon: <Circle className="w-[16px] h-[16px]" /> },
  { id: 'star', label: 'Star Tool', icon: <Star className="w-[16px] h-[16px]" /> },
  { id: 'table', label: 'Table Grid Tool', icon: <TableIcon className="w-[16px] h-[16px]" /> },
  { id: 'builder', label: 'Shape Builder (Union)', icon: <Unite className="w-[16px] h-[16px]" /> },
  { id: 'text', label: 'Artistic Text', icon: <Type className="w-[16px] h-[16px]" /> },
  { id: 'textPath', label: 'Text on Path', icon: <Spline className="w-[16px] h-[16px]" /> },
  { id: 'placeImage', label: 'Place Image', icon: <ImagePlus className="w-[16px] h-[16px]" /> },
  { id: 'measure', label: 'Measure / Ruler', icon: <Ruler className="w-[16px] h-[16px]" /> },
  { id: 'eyedropper', label: 'Eyedropper', icon: <Pipette className="w-[16px] h-[16px]" /> },
  { id: 'perspective', label: 'Toggle Grid Overlay', icon: <Grid3x3 className="w-[16px] h-[16px]" /> },
  { id: 'crop', label: 'Crop / Frame', icon: <Crop className="w-[16px] h-[16px]" /> },
  { id: 'eraser', label: 'Eraser', icon: <Eraser className="w-[16px] h-[16px]" /> },
  { id: 'hand', label: 'Pan Canvas', icon: <Hand className="w-[16px] h-[16px]" /> },
  { id: 'zoom', label: 'Zoom', icon: <ZoomIn className="w-[16px] h-[16px]" /> },
];

export const LeftToolDock: React.FC = () => {
  const {
    mode,
    activeTool,
    setTool,
    selectedLayerId,
    setSelectedLayer,
    deleteLayer,
    openPanel,
    applyBooleanOp,
    knifeSplitSelectedLayer,
    blendLayersAction,
    updateLayer,
    primaryColor,
    docs,
    activeDocId,
    viewport,
    setViewport,
    importImageLayer,
    showToast,
    floats,
    setFloatOffset,
  } = useSymmetryStore();
  const imgInputRef = useRef<HTMLInputElement>(null);
  const allowedIds = MODE_TOOLS[mode];
  const visibleTools = allowedIds
    .map((id) => TOOLS.find((t) => t.id === id))
    .filter((t): t is (typeof TOOLS)[number] => Boolean(t));

  const handleToolClick = (id: ToolId) => {
    if (id === 'artboard') {
      openPanel('appearance');
      showToast('Edit custom Artboard size in Appearance');
      return;
    }
    if (id === 'placeImage') {
      imgInputRef.current?.click();
      return;
    }
    if (id === 'perspective') {
      setViewport({ showGrid: !viewport.showGrid });
      showToast(viewport.showGrid ? 'Grid hidden' : 'Grid visible');
      return;
    }
    if (id === 'builder') {
      if (selectedLayerId) applyBooleanOp('add');
      else showToast('Select a shape to build/combine geometry');
      return;
    }
    if (id === 'width') {
      openPanel('stroke');
      setTool('width');
      return;
    }
    if (id === 'knife') {
      knifeSplitSelectedLayer();
      return;
    }
    if (id === 'blend') {
      blendLayersAction();
      return;
    }
    if (id === 'floodFill') {
      const doc = docs.find((d) => d.id === activeDocId);
      if (doc && selectedLayerId) {
        updateLayer(selectedLayerId, { fill: primaryColor === 'none' ? '#0055FF' : primaryColor }, true, 'Vector Flood Fill');
        showToast(`Flood filled with ${primaryColor}`);
      } else {
        openPanel('colour');
        showToast('Select a shape or drag ColorDrop to fill');
      }
      return;
    }
    if (id === 'transparency') {
      openPanel('appearance');
      showToast('Adjust Opacity & Blend in Appearance');
      return;
    }
    if (id === 'meshWarp') {
      openPanel('adjust');
      showToast('Tune Perspective / Skew Warp in Adjustments');
      return;
    }
    if (['dodge', 'burn', 'sponge', 'inpaint', 'healing', 'patch', 'cloneStamp'].includes(id)) {
      const doc = docs.find((d) => d.id === activeDocId);
      const lyr = doc?.layers.find((l) => l.id === selectedLayerId);
      if (lyr && id === 'dodge') {
        updateLayer(lyr.id, { fx: { ...lyr.fx, brightness: Math.min(150, (lyr.fx.brightness ?? 100) + 12) } }, true, 'Dodge +12%');
        showToast('Dodge: lightened layer');
      } else if (lyr && id === 'burn') {
        updateLayer(lyr.id, { fx: { ...lyr.fx, brightness: Math.max(50, (lyr.fx.brightness ?? 100) - 12) } }, true, 'Burn -12%');
        showToast('Burn: darkened layer');
      } else if (lyr && id === 'sponge') {
        updateLayer(lyr.id, { fx: { ...lyr.fx, saturate: Math.min(200, (lyr.fx.saturate ?? 100) + 18) } }, true, 'Sponge +18%');
        showToast('Sponge: boosted saturation');
      } else {
        openPanel(id === 'inpaint' ? 'aiPro' : 'adjust');
        showToast(`${TOOLS.find((t) => t.id === id)?.label || id} active`);
      }
      setTool(id);
      return;
    }
    setTool(id);
    if (id === 'corner') showToast('Tap any rectangle to round corners (+12px)');
    if (id === 'contour') showToast('Tap any shape to expand stroke contour');
    if (id === 'gradient') showToast('Tap any shape to apply a linear gradient');
    if (id === 'table') showToast('Click artboard to place a 3×3 vector table');
    if (id === 'measure') showToast('Click two points on canvas to measure distance');
  };

  const onPlaceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new window.Image();
      img.onload = () => importImageLayer(dataUrl, file.name.replace(/\.[^.]+$/, ''), img.naturalWidth, img.naturalHeight);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <DraggableBox
      offset={floats.leftDock}
      onChange={(p) => setFloatOffset('leftDock', p)}
      className="fixed left-3 top-[64px] bottom-3 z-30 flex flex-col"
    >
      <input ref={imgInputRef} type="file" accept="image/*" onChange={onPlaceImage} className="hidden" />
      <aside className="sym-dock w-[46px] h-full rounded-[23px] py-1.5 flex flex-col items-center justify-between animate-sym-slide-left">
        <div
          title="Drag tool dock anywhere"
          className="sym-drag-handle w-8 h-5 rounded-full flex items-center justify-center text-[#8b95a5] hover:text-[#58EEFF] shrink-0"
        >
          <GripHorizontal className="w-3.5 h-3.5" />
        </div>

        <div className="flex flex-col items-center gap-0.5 overflow-y-auto sym-scroll px-1 w-full flex-1 my-1">
          {visibleTools.map((t) => {
            const active = activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleToolClick(t.id)}
                title={t.label}
                className={`w-8 h-8 aspect-square rounded-full flex items-center justify-center shrink-0 transition-all duration-150 active:scale-90 ${
                  active
                    ? 'bg-[#58EEFF] text-[#04161c] shadow-[0_3px_12px_var(--sym-primary-glow)]'
                    : 'text-[#aeb8c6] hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {t.icon}
              </button>
            );
          })}
        </div>

        {/* Bottom Deselect & Trash actions */}
        <div className="flex flex-col items-center gap-1 pt-2 border-t border-white/[0.10] w-full px-1 shrink-0">
          <button
            onClick={() => setSelectedLayer(null)}
            title="Deselect"
            disabled={!selectedLayerId}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#9aa5b5] hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
          >
            <XCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => selectedLayerId && deleteLayer(selectedLayerId)}
            title="Delete Selected Layer"
            disabled={!selectedLayerId}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#9aa5b5] hover:text-rose-400 hover:bg-rose-500/15 disabled:opacity-30 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </DraggableBox>
  );
};
