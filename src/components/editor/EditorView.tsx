import React from 'react';
import { ArtboardCanvas } from '../../canvas/ArtboardCanvas';
import { TopBar } from './TopBar';
import { TopGeometryBar } from './TopGeometryBar';
import { LeftToolDock } from './LeftToolDock';
import { ContextSubBar } from './ContextSubBar';
import { TouchRing } from './TouchRing';
import { RightInspectorDock } from './RightInspectorDock';
import { FloatingDrawer } from './FloatingDrawer';
import { SelectionBar } from './SelectionBar';
import { ColorDropOverlay } from './ColorDropOverlay';
import { NewDocModal } from '../home/NewDocModal';
import { Maximize2 } from '../icons';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const EditorView: React.FC = () => {
  const fullscreenUi = useSymmetryStore((s) => s.fullscreenUi);
  const toggleFullscreenUi = useSymmetryStore((s) => s.toggleFullscreenUi);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--sym-canvas-desk)] transition-colors duration-300">
      <ArtboardCanvas />
      {!fullscreenUi ? (
        <>
          <TopBar />
          <TopGeometryBar />
          <LeftToolDock />
          <ContextSubBar />
          <TouchRing />
          <SelectionBar />
          <FloatingDrawer />
          <RightInspectorDock />
        </>
      ) : (
        <button
          onClick={toggleFullscreenUi}
          title="Exit Full Screen (or 4-finger tap / press F)"
          className="sym-dock fixed top-3 right-3 z-40 h-9 px-3.5 rounded-full flex items-center gap-2 text-[11px] font-medium text-[#dce3ed] hover:text-[#58EEFF] transition active:scale-95 animate-sym-pop"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#58EEFF]" />
          <span>Exit Full Screen</span>
        </button>
      )}
      <ColorDropOverlay />
      <NewDocModal />
    </div>
  );
};
