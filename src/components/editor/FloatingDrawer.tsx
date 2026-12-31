import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, GripHorizontal } from '../icons';
import type { PanelId } from '../../types/symmetry';
import { UI_LABELS } from '../../i18n/labels';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DraggableBox } from './DraggableBox';
import { CreatePanel } from '../panels/CreatePanel';
import { MasterPagesPanel } from '../panels/MasterPagesPanel';
import { SlicePanel } from '../panels/SlicePanel';
import { LayersPanel } from '../panels/LayersPanel';
import { ColourPanel } from '../panels/ColourPanel';
import { FxPanel } from '../panels/FxPanel';
import { StrokePanel } from '../panels/StrokePanel';
import { AppearancePanel } from '../panels/AppearancePanel';
import { TypographyPanel } from '../panels/TypographyPanel';
import { BrushPanel } from '../panels/BrushPanel';
import { AdjustmentsPanel } from '../panels/AdjustmentsPanel';
import { AssetsPanel } from '../panels/AssetsPanel';
import { HistoryPanel } from '../panels/HistoryPanel';
import { ExportPanel } from '../panels/ExportPanel';

export const FloatingDrawer: React.FC = () => {
  const { drawer, closeDrawer, floats, setFloatOffset, language } = useSymmetryStore();
  const labels = UI_LABELS[language].panels;

  const renderBody = (panel: PanelId) => {
    switch (panel) {
      case 'create': return <CreatePanel />;
      case 'masterPages': return <MasterPagesPanel />;
      case 'slice': return <SlicePanel />;
      case 'layers': return <LayersPanel />;
      case 'colour': return <ColourPanel initialMode="wheel" />;
      case 'swatches': return <ColourPanel initialMode="swatches" />;
      case 'typography': return <TypographyPanel />;
      case 'brushes': return <BrushPanel />;
      case 'adjust': return <AdjustmentsPanel />;
      case 'fx': return <FxPanel />;
      case 'stroke': return <StrokePanel />;
      case 'appearance': return <AppearancePanel />;
      case 'assets': return <AssetsPanel />;
      case 'history': return <HistoryPanel />;
      case 'export': return <ExportPanel />;
    }
  };

  return (
    <AnimatePresence>
      {drawer.open && (
        <DraggableBox
          offset={floats.drawer}
          onChange={(p) => setFloatOffset('drawer', p)}
          className={`fixed right-[70px] top-[76px] z-35 ${
            drawer.activePanel === 'brushes'
              ? 'w-[348px]'
              : drawer.activePanel === 'adjust'
              ? 'w-[324px]'
              : drawer.activePanel === 'layers'
              ? 'w-[300px]'
              : 'w-[274px]'
          } max-w-[calc(100vw-130px)] max-h-[calc(100vh-124px)] flex transition-[width] duration-200`}
        >
          <motion.section
            key={drawer.activePanel}
            initial={{ opacity: 0, x: 18, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="sym-panel w-full max-h-[calc(100vh-124px)] rounded-[26px] flex flex-col overflow-hidden"
          >
            {/* Draggable 6-Dot Header */}
            <div className="sym-drag-handle pt-1.5 pb-1.5 px-3.5 border-b border-white/[0.10] shrink-0 select-none">
              <div className="w-full flex items-center justify-center text-[#8b95a5] hover:text-[#58EEFF] mb-0.5">
                <GripHorizontal className="w-4 h-4" />
              </div>
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold text-white tracking-tight">
                  {drawer.activePanel === 'appearance' ? 'Properties' : labels[drawer.activePanel]}
                </h3>
                <button
                  onClick={closeDrawer}
                  title="Close Panel"
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#9aa5b5] hover:text-white hover:bg-white/10 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto sym-scroll p-3">
              {renderBody(drawer.activePanel)}
            </div>
          </motion.section>
        </DraggableBox>
      )}
    </AnimatePresence>
  );
};
