import React, { useRef, useState } from 'react';
import {
  FolderOpen,
  Plus,
  Settings,
  HelpCircle,
  Menu,
  Copy,
  Trash2,
  Download,
  Play,
  BookOpen,
  Sparkles,
  FileJson,
  CheckCircle2,
  Sun,
  Moon,
  UserCircle,
} from '../icons';
import { UI_LABELS } from '../../i18n/labels';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DOC_TEMPLATES, LEARN_LESSONS, uid } from '../../state/sampleData';
import { IMPORT_ACCEPT_LIST } from '../../types/io';
import { detectFormatFromFile, validateImportFile } from '../../io/capabilities';
import { serializeDocToSvg } from '../../canvas/svgHelpers';
import { exportAsJson, exportAsSvg } from '../../canvas/exportUtils';
import { SymmetryMark } from './SymmetryMark';
import { NewDocModal } from './NewDocModal';

export const HomeView: React.FC = () => {
  const {
    docs,
    homeTab,
    setHomeTab,
    language,
    theme,
    toggleTheme,
    openDocument,
    duplicateDocument,
    deleteDocument,
    createDocument,
    setPendingImport,
    setNewDocOpen,
    setHelpOpen,
    setSettingsOpen,
    setProfileOpen,
    showToast,
  } = useSymmetryStore();
  const labels = UI_LABELS[language];

  const [menuDocId, setMenuDocId] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const { format, extension } = detectFormatFromFile(file.name);
    const { warnings, pdfCompatible } = await validateImportFile(file, format);
    setPendingImport({
      id: uid('imp'),
      file,
      fileName: file.name,
      fileSize: file.size,
      extension,
      format,
      mode: 'open',
      pdfMode: 'interpret',
      pdfCompatible,
      status: 'preflight',
      progress: 0,
      warnings,
      createdAt: Date.now(),
    });
  };

  return (
    <div
      className="relative w-full h-full bg-[var(--sym-bg)] text-[var(--sym-text)] flex flex-col overflow-hidden transition-colors duration-300"
      onClick={() => {
        setMenuDocId(null);
        setStatusOpen(false);
      }}
    >
      {/* Pure single solid color background */}

      {/* Hidden multi-format file importer */}
      <input
        ref={fileRef}
        type="file"
        accept={IMPORT_ACCEPT_LIST}
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Top Navigation Bar matching Screenshot 1 */}
      <header className="relative z-20 flex items-center justify-between px-5 sm:px-7 pt-5 pb-3 safe-top">
        {/* Left: Symmetry Brand Mark */}
        <button
          onClick={() => setHomeTab('docs')}
          className="flex items-center gap-2.5 group"
          title="Symmetry Studio"
        >
          <SymmetryMark size={34} className="shadow-[0_6px_18px_rgba(88,238,255,0.35)] transition group-hover:scale-105" />
          <span className="text-[17px] font-semibold tracking-tight text-[var(--sym-text)] hidden sm:inline">
            Symmetry
          </span>
        </button>

        {/* Center: Pill Segmented Switcher */}
        <nav className="sym-dock h-11 rounded-full p-1 flex items-center gap-0.5">
          {(
            [
              { id: 'docs', label: labels.openDocs },
              { id: 'learn', label: labels.learn },
              { id: 'templates', label: labels.myTemplates },
            ] as const
          ).map((t) => {
            const active = homeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setHomeTab(t.id)}
                className={`h-9 px-4 sm:px-5 rounded-full text-[12.5px] font-medium transition-all duration-200 whitespace-nowrap ${
                  active
                    ? 'bg-[#58EEFF] text-white shadow-[0_4px_14px_rgba(88,238,255,0.4)]'
                    : 'text-[#9aa5b5] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Account/Billing + Day/Night + Folder / Open + Primary Plus Button */}
        <div className="sym-dock h-11 rounded-full p-1 flex items-center gap-1">
          <button
            onClick={() => setProfileOpen(true)}
            title={labels.profile}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#c9d2df] hover:text-[#58EEFF] hover:bg-white/10 transition active:scale-95"
          >
            <UserCircle className="w-[18px] h-[18px]" />
          </button>
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Day (Light)' : 'Switch to Night (Dark)'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#c9d2df] hover:text-[#58EEFF] hover:bg-white/10 transition active:scale-95"
          >
            {theme === 'dark' ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            title="Import Symmetry JSON"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#c9d2df] hover:text-white hover:bg-white/10 transition active:scale-95"
          >
            <FolderOpen className="w-[18px] h-[18px]" />
          </button>
          <button
            onClick={() => setNewDocOpen(true)}
            title="New Artboard"
            className="w-9 h-9 rounded-full bg-[#58EEFF] hover:bg-[#7bf3ff] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(88,238,255,0.45)] transition active:scale-90"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Grid */}
      <main className="relative z-10 flex-1 overflow-y-auto sym-scroll px-5 sm:px-7 pt-3 pb-24">
        {homeTab === 'docs' && (
          docs.length === 0 ? (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-4 animate-sym-pop">
              <SymmetryMark size={52} />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight">Clean Workspace</h2>
                <p className="text-xs text-[#8b95a5] max-w-xs">
                  Create a new artboard (px, in, cm, mm, ft) or open any AF, PSD, PDF, AI, SVG, DOCX, XLSX or image file.
                </p>
              </div>
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  onClick={() => setNewDocOpen(true)}
                  className="h-10 px-5 rounded-full bg-[#58EEFF] text-white text-xs font-medium flex items-center gap-1.5 shadow-[0_6px_18px_var(--sym-primary-glow)] active:scale-95 transition"
                >
                  <Plus className="w-4 h-4" /> New Artboard
                </button>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="h-10 px-5 rounded-full sym-dock text-xs font-medium flex items-center gap-1.5 active:scale-95 transition"
                >
                  <FolderOpen className="w-4 h-4 text-[#58EEFF]" /> Open File
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-[1440px] animate-sym-pop">
            {docs.map((doc) => {
              const svgMarkup = serializeDocToSvg(doc);
              const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
              return (
                <div
                  key={doc.id}
                  onClick={() => openDocument(doc.id)}
                  className="group relative rounded-[20px] overflow-hidden sym-glass-card hover:border-[#58EEFF]/55 transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
                >
                  {/* Card Header Strip (frosted glass) */}
                  <div className="h-9 px-3 flex items-center justify-between gap-2 bg-white/[0.06] backdrop-blur-xl border-b border-white/[0.10]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: doc.accentDot || '#58EEFF' }}
                      />
                      <span className="text-[11.5px] font-medium text-[#e6edf3] truncate">
                        {doc.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right leading-[1.15]">
                        <div className="text-[9px] font-mono text-[#9aa5b5]">
                          {doc.width}×{doc.height}px
                        </div>
                        <div className="text-[8.5px] text-[#7c8797] font-mono">
                          {doc.colorSpace}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuDocId(menuDocId === doc.id ? null : doc.id);
                        }}
                        className="w-6 h-6 rounded-md flex items-center justify-center text-[#9aa5b5] hover:text-white hover:bg-white/10 transition"
                        title="Document Actions"
                      >
                        <Menu className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Live SVG Artboard Thumbnail */}
                  <div className="relative aspect-[16/10] bg-black/25 flex items-center justify-center overflow-hidden p-3">
                    <img
                      src={svgDataUrl}
                      alt={doc.title}
                      className="max-w-full max-h-full object-contain rounded-[4px] shadow-[0_6px_22px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-[#58EEFF]/0 group-hover:bg-[#58EEFF]/[0.03] transition" />
                  </div>

                  {/* Context Menu */}
                  {menuDocId === doc.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-9 right-2 z-30 w-44 sym-panel rounded-xl p-1.5 space-y-0.5 animate-sym-pop"
                    >
                      <button
                        onClick={() => { openDocument(doc.id); setMenuDocId(null); }}
                        className="w-full h-8 px-2.5 rounded-lg text-[12px] text-left text-white hover:bg-white/10 flex items-center gap-2"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-[#58EEFF]" /> Open
                      </button>
                      <button
                        onClick={() => { duplicateDocument(doc.id); setMenuDocId(null); }}
                        className="w-full h-8 px-2.5 rounded-lg text-[12px] text-left text-[#d6dce6] hover:bg-white/10 flex items-center gap-2"
                      >
                        <Copy className="w-3.5 h-3.5" /> Duplicate
                      </button>
                      <button
                        onClick={() => { exportAsSvg(doc); setMenuDocId(null); showToast('Exported SVG'); }}
                        className="w-full h-8 px-2.5 rounded-lg text-[12px] text-left text-[#d6dce6] hover:bg-white/10 flex items-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5" /> Export SVG
                      </button>
                      <button
                        onClick={() => { exportAsJson(doc); setMenuDocId(null); showToast('Exported JSON'); }}
                        className="w-full h-8 px-2.5 rounded-lg text-[12px] text-left text-[#d6dce6] hover:bg-white/10 flex items-center gap-2"
                      >
                        <FileJson className="w-3.5 h-3.5" /> Export JSON
                      </button>
                      <div className="h-px bg-white/10 my-1" />
                      <button
                        onClick={() => { deleteDocument(doc.id); setMenuDocId(null); }}
                        className="w-full h-8 px-2.5 rounded-lg text-[12px] text-left text-rose-400 hover:bg-rose-500/15 flex items-center gap-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Subtle Create Card */}
            <button
              onClick={() => setNewDocOpen(true)}
              className="rounded-[16px] border border-dashed border-white/[0.14] hover:border-[#58EEFF]/70 bg-white/[0.02] hover:bg-[#58EEFF]/[0.05] transition-all flex flex-col items-center justify-center gap-2 min-h-[195px] group"
            >
              <div className="w-11 h-11 rounded-full bg-[#58EEFF]/15 group-hover:bg-[#58EEFF] text-[#58EEFF] group-hover:text-white flex items-center justify-center transition">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-[#9aa5b5] group-hover:text-white transition">
                New Artboard
              </span>
            </button>
          </div>
          )
        )}

        {homeTab === 'learn' && (
          <div className="max-w-[1160px] space-y-4 animate-sym-pop">
            <div className="flex items-center gap-2 text-[#9aa5b5] text-xs">
              <BookOpen className="w-4 h-4 text-[#58EEFF]" />
              Guided interactive workflows — tap any lesson to open a practice artboard.
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LEARN_LESSONS.map((lesson) => (
                <div
                  key={lesson.id}
                  onClick={() => {
                    if (docs[0]) {
                      openDocument(docs[0].id);
                      showToast(`Lesson: ${lesson.title}`);
                    }
                  }}
                  className="sym-subcard rounded-[20px] p-5 hover:border-[#58EEFF]/50 transition cursor-pointer group flex items-start gap-4"
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition group-hover:scale-105"
                    style={{ backgroundColor: `${lesson.color}22`, color: lesson.color }}
                  >
                    <Play className="w-5 h-5 fill-current" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{lesson.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.07] text-[#9aa5b5]">
                        {lesson.level}
                      </span>
                    </div>
                    <p className="text-xs text-[#8b95a5] leading-relaxed">{lesson.summary}</p>
                    <div className="text-[10.5px] font-mono text-[#7c8797] pt-1">
                      {lesson.duration} · Interactive Canvas
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {homeTab === 'templates' && (
          <div className="max-w-[1280px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-sym-pop">
            {DOC_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() =>
                  createDocument({
                    title: tpl.name,
                    width: tpl.width,
                    height: tpl.height,
                    background: tpl.background,
                    withCurvedText: tpl.id === 'tpl-badge',
                  })
                }
                className="sym-subcard rounded-[20px] p-4 hover:border-[#58EEFF]/60 transition cursor-pointer group space-y-3"
              >
                <div
                  className="aspect-[16/10] rounded-xl flex items-center justify-center border border-white/10 overflow-hidden relative"
                  style={{ backgroundColor: tpl.background }}
                >
                  <div
                    className="w-16 h-16 rounded-2xl border-2 transition-transform group-hover:scale-110 group-hover:rotate-6"
                    style={{ borderColor: tpl.accent, backgroundColor: `${tpl.accent}22` }}
                  />
                  <span className="absolute bottom-2 right-2 text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-black/55 text-white/85">
                    {tpl.width}×{tpl.height}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{tpl.name}</h3>
                    <p className="text-[11px] text-[#8b95a5]">{tpl.description}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#58EEFF]/15 text-[#58EEFF] shrink-0">
                    {tpl.category}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Bottom Floating Bar: Settings/Help (left) + Status Badge (right) */}
      <div className="fixed bottom-5 left-5 z-20 sym-dock h-10 rounded-full px-1.5 flex items-center gap-0.5 safe-bottom">
        <button
          onClick={() => setSettingsOpen(true)}
          title="Settings"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#9aa5b5] hover:text-white hover:bg-white/10 transition"
        >
          <Settings className="w-4 h-4" />
        </button>
        <button
          onClick={() => setHelpOpen(true)}
          title="Help & Shortcuts"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#9aa5b5] hover:text-white hover:bg-white/10 transition"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      <div className="fixed bottom-5 right-5 z-20 safe-bottom">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setStatusOpen(!statusOpen);
          }}
          title="Workspace Status"
          className="sym-dock w-10 h-10 rounded-full flex items-center justify-center hover:border-[#58EEFF]/60 transition"
        >
          <Sparkles className="w-4 h-4 text-[#58EEFF]" />
        </button>
        {statusOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-12 right-0 w-60 sym-panel rounded-2xl p-3.5 space-y-2 animate-sym-pop"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Local Auto-Save Active
            </div>
            <p className="text-[11px] text-[#8b95a5] leading-relaxed">
              {docs.length} artboard{docs.length === 1 ? '' : 's'} stored safely in browser storage. Export JSON/SVG anytime.
            </p>
          </div>
        )}
      </div>

      <NewDocModal />
    </div>
  );
};
