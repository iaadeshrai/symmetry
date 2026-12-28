import React, { useState } from 'react';
import { Download, Scissors, Trash2, SlidersHorizontal, CheckCircle2 } from '../icons';
import { runBatchSlicesExport, runExportJob } from '../../io/adapters';
import type { ExportFormatId } from '../../types/io';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const SlicePanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    exportSlices,
    convertArtboardsToSlices,
    updateExportSlice,
    deleteExportSlice,
    setExportModalOpen,
    showToast,
  } = useSymmetryStore();

  const [busy, setBusy] = useState(false);
  const [dpiTarget, setDpiTarget] = useState<72 | 150 | 300>(300);

  const doc = docs.find((d) => d.id === activeDocId);
  if (!doc) return null;

  const runBatch = async () => {
    if (exportSlices.length === 0) {
      showToast('Tap "Auto-Convert Artboards" first');
      return;
    }
    setBusy(true);
    try {
      const count = await runBatchSlicesExport(doc, exportSlices, {
        format: 'png',
        scope: 'slices',
        scale: 2,
        dpi: dpiTarget,
        colorSpace: doc.colorSpace === 'CMYK' ? 'CMYK' : 'sRGB',
        includeBleed: false,
        cropMarks: false,
        textHandling: 'editable',
        resampling: 'lanczos',
        quality: 0.96,
      });
      showToast(`Exported ${count} slice file${count === 1 ? '' : 's'}`);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Batch export failed');
    } finally {
      setBusy(false);
    }
  };

  const quickHighDpi = async (format: ExportFormatId) => {
    setBusy(true);
    try {
      const name = await runExportJob(doc, {
        format,
        scope: 'artboard',
        scale: dpiTarget >= 300 ? 3 : 2,
        dpi: dpiTarget,
        colorSpace: format === 'pdf' && doc.colorSpace === 'CMYK' ? 'CMYK' : 'sRGB',
        includeBleed: format === 'pdf',
        cropMarks: format === 'pdf',
        textHandling: format === 'psd' ? 'curves' : 'editable',
        resampling: 'lanczos',
        quality: 0.96,
      });
      showToast(`Exported lossless ${name} (${dpiTarget} DPI)`);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        onClick={convertArtboardsToSlices}
        className="w-full h-9 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 active:scale-95 transition"
      >
        <Scissors className="w-3.5 h-3.5" /> Auto-Convert Artboards to Slices
      </button>

      {/* High-DPI Lossless Export Presets */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#8b95a5]">
          <span>Lossless High-DPI</span>
          <div className="flex gap-1">
            {([72, 150, 300] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDpiTarget(d)}
                className={`px-2 h-5 rounded-full font-mono text-[9.5px] ${dpiTarget === d ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['pdf', 'svg', 'psd'] as const).map((fmt) => (
            <button
              key={fmt}
              disabled={busy}
              onClick={() => quickHighDpi(fmt)}
              className="h-8 rounded-full bg-white/[0.08] hover:bg-[#58EEFF] hover:!text-white text-[10.5px] uppercase font-mono transition"
            >
              {fmt}
            </button>
          ))}
        </div>
        <div className="text-[9.5px] text-[#8b95a5]">
          Note: PSD exports layers with rasterized text for Adobe Photoshop compatibility.
        </div>
      </div>

      {/* Slice List */}
      <div className="space-y-1.5 max-h-52 overflow-y-auto sym-scroll pr-0.5">
        {exportSlices.length === 0 ? (
          <div className="sym-subcard rounded-2xl p-3 text-center text-[11px] text-[#8b95a5]">
            No slices yet. Convert artboards or open full Export Studio.
          </div>
        ) : (
          exportSlices.map((s) => (
            <div key={s.id} className="sym-subcard rounded-2xl p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-medium truncate">{s.name}</span>
                <button
                  onClick={() => deleteExportSlice(s.id)}
                  className="w-6 h-6 rounded-full hover:bg-rose-500/20 text-[#9aa5b5] hover:text-rose-400 flex items-center justify-center"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={s.format}
                  onChange={(e) => updateExportSlice(s.id, { format: e.target.value as ExportFormatId })}
                  className="h-7 px-2 rounded-full bg-black/15 text-[10px] uppercase font-mono outline-none"
                >
                  <option value="png">PNG</option>
                  <option value="svg">SVG</option>
                  <option value="pdf">PDF</option>
                  <option value="jpg">JPG</option>
                  <option value="webp">WEBP</option>
                  <option value="psd">PSD</option>
                </select>
                <div className="flex gap-1">
                  {([1, 2, 3] as const).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => updateExportSlice(s.id, { scale: sc })}
                      className={`flex-1 h-7 rounded-full text-[9.5px] font-mono ${s.scale === sc ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
                    >
                      {sc}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          disabled={busy || exportSlices.length === 0}
          onClick={runBatch}
          className="h-8 rounded-full bg-[#58EEFF] text-white text-[10.5px] font-medium flex items-center justify-center gap-1 disabled:opacity-40 transition"
        >
          <Download className="w-3.5 h-3.5" /> Export Batch
        </button>
        <button
          onClick={() => setExportModalOpen(true)}
          className="h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-[10.5px] flex items-center justify-center gap-1 transition"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" /> Full Modal
        </button>
      </div>
      <div className="flex items-center gap-1.5 text-[9.5px] text-emerald-500">
        <CheckCircle2 className="w-3 h-3" /> Native .AF / .AFTEMPLATE / PDF / SVG / PSD supported
      </div>
    </div>
  );
};
