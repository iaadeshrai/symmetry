import React, { useState } from 'react';
import {
  Plus,
  Spline,
  Paintbrush,
  Type,
  LayoutGrid,
  Scissors,
  Sparkles,
  Grid3x3,
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeftSimple,
  AlignRightSimple,
  AlignTop,
  Menu,
  Download,
  HelpCircle,
  Undo2,
  Redo2,
  Maximize2,
  Home,
  Sun,
  Moon,
  GripVertical,
  RotateCcw,
  Settings,
  UserCircle,
} from '../icons';
import { motion } from 'framer-motion';
import type { StudioMode } from '../../types/symmetry';
import { UI_LABELS } from '../../i18n/labels';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { SymmetryMark } from '../home/SymmetryMark';
import { DraggableBox } from './DraggableBox';

const MODE_DEFS: { id: StudioMode; icon: React.ReactNode }[] = [
  { id: 'create', icon: <Plus className="w-3.5 h-3.5" /> },
  { id: 'vector', icon: <Spline className="w-3.5 h-3.5" /> },
  { id: 'pixel', icon: <Paintbrush className="w-3.5 h-3.5" /> },
  { id: 'typography', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'layout', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  { id: 'slice', icon: <Scissors className="w-3.5 h-3.5" /> },
  { id: 'aiPro', icon: <Sparkles className="w-3.5 h-3.5" /> },
];

export const TopBar: React.FC = () => {
  const {
    docs,
    activeDocId,
    mode,
    setMode,
    theme,
    language,
    toggleTheme,
    viewport,
    setViewport,
    resetViewport,
    closeToHome,
    undo,
    redo,
    historyIndex,
    history,
    openPanel,
    setHelpOpen,
    setSettingsOpen,
    setProfileOpen,
    setNewDocOpen,
    selectedLayerId,
    alignSelectedLayer,
    floats,
    setFloatOffset,
    resetFloats,
  } = useSymmetryStore();

  const labels = UI_LABELS[language];

  const [menuOpen, setMenuOpen] = useState(false);
  const [alignOpen, setAlignOpen] = useState(false);
  const doc = docs.find((d) => d.id === activeDocId);

  return (
    <header className="fixed top-3 inset-x-3 z-40 flex items-center justify-between gap-2 pointer-events-none safe-top">
      {/* Left: Brand Mark + Draggable Mode Switcher Bar */}
      <DraggableBox
        offset={floats.topBar}
        onChange={(p) => setFloatOffset('topBar', p)}
        className="relative flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 pointer-events-auto"
      >
        <button
          onClick={closeToHome}
          title="Back to Document Hub"
          className="sym-dock w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center hover:border-[#58EEFF]/60 transition active:scale-95"
        >
          <SymmetryMark size={22} />
        </button>

        {/* Main Mode Switcher Pill Bar (scrollable on compact Android phones, zero overflow) */}
        <div className="relative sym-dock h-9 sm:h-10 rounded-full px-1 sm:px-1.5 flex items-center gap-0.5 min-w-0 max-w-full overflow-x-auto sym-scroll">
          <div
            title="Drag top bar anywhere"
            className="sym-drag-handle w-5 h-7 rounded-full flex items-center justify-center text-[#8b95a5] hover:text-[#58EEFF] transition"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>

          {MODE_DEFS.map((m) => {
            const active = mode === m.id;
            return (
              <motion.button
                key={m.id}
                layout
                whileTap={{ scale: 0.94 }}
                onClick={() => setMode(m.id)}
                className={`relative h-7 px-2.5 sm:px-3 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 transition-colors duration-200 whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : 'text-[#aeb8c6] hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="symActiveModePill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#58EEFF] shadow-[0_3px_14px_rgba(0,85,255,0.45)] -z-10"
                  />
                )}
                {m.icon}
                <span className="hidden md:inline">{labels.modes[m.id]}</span>
              </motion.button>
            );
          })}

          <div className="w-px h-4 bg-white/15 mx-1 hidden sm:block" />

          <button
            onClick={undo}
            disabled={historyIndex <= 0}
            title="Undo (Ctrl+Z)"
            className="w-7 h-7 rounded-full hidden sm:flex items-center justify-center text-[#aeb8c6] hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            title="Redo (Ctrl+Shift+Z)"
            className="w-7 h-7 rounded-full hidden sm:flex items-center justify-center text-[#aeb8c6] hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => { setAlignOpen(!alignOpen); setMenuOpen(false); }}
            title="Align Selected Layer"
            disabled={!selectedLayerId}
            className={`w-7 h-7 rounded-full flex items-center justify-center disabled:opacity-35 transition ${
              alignOpen ? 'bg-[#58EEFF] text-white' : 'text-[#9aa5b5] hover:text-white hover:bg-white/10'
            }`}
          >
            <AlignLeftSimple className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setViewport({ showGrid: !viewport.showGrid })}
            title="Toggle Grid Overlay"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
              viewport.showGrid ? 'bg-[#58EEFF]/20 text-[#58EEFF]' : 'text-[#9aa5b5] hover:text-white'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
          </button>

          {/* Attached Day / Night Toggle */}
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Day (Light Glass)' : 'Switch to Night (Dark Glass)'}
            className="h-7 px-2 rounded-full flex items-center gap-1 text-[11px] text-[#cbd5e1] hover:text-[#58EEFF] hover:bg-white/10 transition"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">{theme === 'dark' ? 'Day' : 'Night'}</span>
          </button>

          <button
            onClick={() => { setMenuOpen(!menuOpen); setAlignOpen(false); }}
            title="Document Menu"
            className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[#cbd5e1] hover:text-white hover:bg-white/10 transition"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>

        {/* Main Bar Align Popover (outside overflow-x-auto so it never clips) */}
        {alignOpen && selectedLayerId && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-12 right-12 sym-panel rounded-full p-1.5 flex items-center gap-0.5 animate-sym-pop z-50"
          >
            {(
              [
                ['left', 'Align Left', <AlignLeftSimple className="w-3.5 h-3.5" />],
                ['centerX', 'Align Center H', <AlignCenterHorizontal className="w-3.5 h-3.5" />],
                ['right', 'Align Right', <AlignRightSimple className="w-3.5 h-3.5" />],
                ['top', 'Align Top', <AlignTop className="w-3.5 h-3.5" />],
                ['centerY', 'Align Middle V', <AlignCenterVertical className="w-3.5 h-3.5" />],
                ['bottom', 'Align Bottom', <AlignBottom className="w-3.5 h-3.5" />],
              ] as const
            ).map(([dir, title, icon]) => (
              <button
                key={dir}
                title={title}
                onClick={() => { alignSelectedLayer(dir); setAlignOpen(false); }}
                className="w-7 h-7 rounded-full hover:bg-[#58EEFF] hover:!text-white flex items-center justify-center transition"
              >
                {icon}
              </button>
            ))}
          </div>
        )}

        {/* Dropdown Menu (placed outside overflow-x-auto so it never clips on Android phones) */}
        {menuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-12 left-10 w-56 sym-panel rounded-2xl p-2 space-y-0.5 animate-sym-pop z-50"
          >
            <div className="px-2.5 py-1.5 border-b border-white/[0.10] mb-1">
              <div className="text-[11.5px] font-medium text-white truncate">{doc?.title}</div>
              <div className="text-[9.5px] font-mono text-[#8b95a5]">
                {doc?.width}×{doc?.height}px · {doc?.colorSpace}
              </div>
            </div>
            <button
              onClick={() => { closeToHome(); setMenuOpen(false); }}
              className="w-full h-8 px-2.5 rounded-full text-[12px] text-left text-[#dce3ed] hover:bg-white/10 flex items-center gap-2"
            >
              <Home className="w-3.5 h-3.5 text-[#58EEFF]" /> Document Hub
            </button>
            <button
              onClick={() => { setNewDocOpen(true); setMenuOpen(false); }}
              className="w-full h-8 px-2.5 rounded-full text-[12px] text-left text-[#dce3ed] hover:bg-white/10 flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" /> New Artboard
            </button>
            <button
              onClick={() => { resetViewport(0.56); setMenuOpen(false); }}
              className="w-full h-8 px-2.5 rounded-full text-[12px] text-left text-[#dce3ed] hover:bg-white/10 flex items-center gap-2"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Fit to Screen
            </button>
            <button
              onClick={() => { resetFloats(); setMenuOpen(false); }}
              className="w-full h-8 px-2.5 rounded-full text-[12px] text-left text-[#dce3ed] hover:bg-white/10 flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Tool Positions
            </button>
            <button
              onClick={() => { openPanel('export'); setMenuOpen(false); }}
              className="w-full h-8 px-2.5 rounded-full text-[12px] text-left text-[#dce3ed] hover:bg-white/10 flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5" /> Import / Export
            </button>
          </div>
        )}
      </DraggableBox>

      {/* Right: Account/Billing, Quick Settings (UI Color), Export & Help Pill */}
      <div className="sym-dock h-9 sm:h-10 shrink-0 rounded-full px-1 sm:px-1.5 flex items-center gap-0.5 sm:gap-1 pointer-events-auto">
        <button
          onClick={() => setProfileOpen(true)}
          title={labels.profile}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-[#58EEFF] hover:bg-white/10 transition"
        >
          <UserCircle className="w-4 h-4" />
        </button>
        <button
          onClick={() => setSettingsOpen(true)}
          title={labels.settings}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-[#58EEFF] hover:bg-white/10 transition"
        >
          <Settings className="w-4 h-4" />
        </button>
        <button
          onClick={() => openPanel('export')}
          title="Quick Import / Export"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-[#58EEFF] hover:bg-white/10 transition"
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          onClick={() => setHelpOpen(true)}
          title="Help & Shortcuts"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-white hover:bg-white/10 transition"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
