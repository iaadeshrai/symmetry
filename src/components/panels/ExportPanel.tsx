import React, { useRef, useState } from 'react';
import { Download, Upload, FileJson, FileCode2, FileText, Image as ImageIcon, Layers, SlidersHorizontal } from '../icons';
import { IMPORT_ACCEPT_LIST, type ExportConfig, type ImportMode } from '../../types/io';
import { detectFormatFromFile, validateImportFile } from '../../io/capabilities';
import { runExportJob } from '../../io/adapters';
import { uid } from '../../state/sampleData';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const ExportPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    showToast,
    setPendingImport,
    setExportModalOpen,
    exportSlices,
  } = useSymmetryStore();
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [busy, setBusy] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('place-embedded');
  const fileRef = useRef<HTMLInputElement>(null);

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const triggerImportPicker = (mode: ImportMode) => {
    setImportMode(mode);
    window.setTimeout(() => fileRef.current?.click(), 0);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      mode: importMode,
      pdfMode: 'interpret',
      pdfCompatible,
      status: 'preflight',
      progress: 0,
      warnings,
      createdAt: Date.now(),
    });
  };

  const quickExport = async (format: ExportConfig['format']) => {
    setBusy(true);
    try {
      const cfg: ExportConfig = {
        format,
        scope: 'artboard',
        scale,
        dpi: format === 'pdf' ? 300 : 150,
        colorSpace: doc.colorSpace === 'CMYK' ? 'CMYK' : 'sRGB',
        includeBleed: format === 'pdf',
        cropMarks: format === 'pdf',
        textHandling: 'editable',
        resampling: 'bicubic',
        quality: 0.92,
      };
      const filename = await runExportJob(doc, cfg);
      showToast(`Exported ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : `${format.toUpperCase()} export failed`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileRef}
        type="file"
        accept={IMPORT_ACCEPT_LIST}
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Open / Place Embedded / Place Linked Import Hub */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Import File</span>
          <span className="text-[9px] font-mono text-[#8b95a5]">AF · AI · PSD · PDF · CAD</span>
        </div>
        <button
          onClick={() => triggerImportPicker('open')}
          className="w-full h-8 px-3 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Upload className="w-3.5 h-3.5" /> Open File (New Project)
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => triggerImportPicker('place-embedded')}
            className="h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[10.5px] transition"
          >
            Place Embedded
          </button>
          <button
            onClick={() => triggerImportPicker('place-linked')}
            className="h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[10.5px] transition"
          >
            Place Linked
          </button>
        </div>
      </div>

      {/* Full Export Studio & Batch Slices Launcher */}
      <button
        onClick={() => setExportModalOpen(true)}
        className="w-full h-9 px-3 rounded-full bg-white/[0.10] hover:bg-[#58EEFF] hover:!text-white text-[11px] font-medium flex items-center justify-center gap-1.5 transition active:scale-95"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" /> Export Studio & Slices ({exportSlices.length})
      </button>

      {/* Active Document Summary */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-0.5">
        <div className="text-[11px] font-medium truncate">{doc.title}</div>
        <div className="text-[9.5px] font-mono text-[#8b95a5]">
          {doc.width}×{doc.height}px · {doc.colorSpace} · {doc.layers.length} layers
        </div>
      </div>

      {/* Quick Exports */}
      <div className="space-y-1.5">
        <div className="text-[10px] uppercase tracking-wider text-[#8b95a5] px-0.5">Quick Export</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button disabled={busy} onClick={() => quickExport('af')} className="h-8 px-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[10.5px] flex items-center justify-between transition">
            <span className="flex items-center gap-1.5"><FileJson className="w-3.5 h-3.5 text-[#58EEFF]" /> .AF</span>
            <Download className="w-3 h-3 opacity-70" />
          </button>
          <button disabled={busy} onClick={() => quickExport('svg')} className="h-8 px-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[10.5px] flex items-center justify-between transition">
            <span className="flex items-center gap-1.5"><FileCode2 className="w-3.5 h-3.5 text-[#38bdf8]" /> SVG</span>
            <Download className="w-3 h-3 opacity-70" />
          </button>
          <button disabled={busy} onClick={() => quickExport('pdf')} className="h-8 px-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[10.5px] flex items-center justify-between transition">
            <span className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-rose-400" /> PDF</span>
            <Download className="w-3 h-3 opacity-70" />
          </button>
          <button disabled={busy} onClick={() => quickExport('png')} className="h-8 px-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[10.5px] flex items-center justify-between transition">
            <span className="flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5 text-emerald-400" /> PNG</span>
            <Download className="w-3 h-3 opacity-70" />
          </button>
        </div>

        <div className="flex items-center justify-between px-1 pt-0.5 text-[10px]">
          <span className="text-[#8b95a5]">Quick Scale</span>
          <div className="flex gap-1">
            {([1, 2, 3] as const).map((s) => (
              <button
                key={s}
                onClick={() => setScale(s)}
                className={`px-2 h-5 rounded-full font-mono text-[9.5px] ${scale === s ? 'bg-[#58EEFF] text-white' : 'bg-black/15 text-[#8b95a5]'}`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1 pt-0.5">
          {(['jpg', 'webp', 'tiff', 'eps'] as const).map((fmt) => (
            <button
              key={fmt}
              disabled={busy}
              onClick={() => quickExport(fmt)}
              className="h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-[9.5px] uppercase font-mono transition"
            >
              {fmt}
            </button>
          ))}
        </div>

        <button
          disabled={busy}
          onClick={() => quickExport('psd')}
          className="w-full h-7 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 text-[10px] flex items-center justify-center gap-1.5 transition"
        >
          <Layers className="w-3 h-3" /> Export Flattened PSD (8BPS)
        </button>
      </div>
    </div>
  );
};
