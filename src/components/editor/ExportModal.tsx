import React, { useMemo, useRef, useState } from 'react';
import { X, Download, Plus, Trash2, CheckCircle2 } from '../icons';
import {
  EXPORT_FORMAT_LIST,
  type ExportConfig,
  type ExportFormatId,
  type ExportResample,
  type ExportScope,
  type TextHandling,
} from '../../types/io';
import { FORMAT_CAPABILITY_MATRIX } from '../../io/capabilities';
import { buildFidelityReport } from '../../io/serializers';
import { runBatchSlicesExport, runExportJob } from '../../io/adapters';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';

export const ExportModal: React.FC = () => {
  const {
    exportModalOpen,
    setExportModalOpen,
    docs,
    activeDocId,
    selectedLayerId,
    exportSlices,
    addExportSlice,
    updateExportSlice,
    deleteExportSlice,
    showToast,
  } = useSymmetryStore();

  const [tab, setTab] = useState<'export' | 'slices' | 'matrix'>('export');
  const [config, setConfig] = useState<ExportConfig>({
    format: 'pdf',
    scope: 'artboard',
    scale: 2,
    dpi: 300,
    colorSpace: 'sRGB',
    includeBleed: true,
    cropMarks: true,
    textHandling: 'editable',
    resampling: 'bicubic',
    quality: 0.92,
  });
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [batchStatus, setBatchStatus] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const doc = docs.find((d) => d.id === activeDocId);
  const selectedLayer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

  const report = useMemo(() => {
    if (!doc) return null;
    return buildFidelityReport(doc, config, selectedLayer);
  }, [doc, config, selectedLayer]);

  if (!exportModalOpen || !doc || !report) return null;

  const kbLabel =
    report.estimatedBytes >= 1024 * 1024
      ? `~${(report.estimatedBytes / (1024 * 1024)).toFixed(2)} MB`
      : `~${Math.round(report.estimatedBytes / 1024)} KB`;

  const cancelJob = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setProgress(0);
    setBatchStatus('');
    showToast('Export cancelled');
  };

  const handleExportSingle = async () => {
    if (config.scope === 'slices') {
      setTab('slices');
      return;
    }
    setBusy(true);
    setProgress(5);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const filename = await runExportJob(doc, config, selectedLayer, setProgress, ctrl.signal);
      showToast(`Exported ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
      setProgress(0);
      abortRef.current = null;
    }
  };

  const handleBatchExport = async () => {
    setBusy(true);
    setProgress(0);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const count = await runBatchSlicesExport(
        doc,
        exportSlices,
        config,
        (done, total, name) => {
          setProgress(Math.round((done / Math.max(1, total)) * 100));
          setBatchStatus(`${done}/${total} · ${name}`);
        },
        ctrl.signal
      );
      showToast(`Batch exported ${count} slice${count === 1 ? '' : 's'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Batch export failed');
    } finally {
      setBusy(false);
      setProgress(0);
      setBatchStatus('');
      abortRef.current = null;
    }
  };

  const addSliceFromSelection = () => {
    if (selectedLayer) {
      addExportSlice({
        name: selectedLayer.name,
        x: Math.round(selectedLayer.x),
        y: Math.round(selectedLayer.y),
        width: Math.max(32, Math.round(selectedLayer.width)),
        height: Math.max(32, Math.round(selectedLayer.height)),
        format: 'png',
        scale: 2,
      });
    } else {
      addExportSlice({
        name: `Slice ${exportSlices.length + 1}`,
        x: 0,
        y: 0,
        width: doc.width,
        height: doc.height,
        format: 'png',
        scale: 2,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-3 sm:p-4 animate-sym-fade"
      onClick={() => !busy && setExportModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sym-panel w-full max-w-2xl max-h-[90vh] rounded-[26px] p-5 flex flex-col gap-3.5 overflow-hidden animate-sym-pop"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Export Studio & Batch Slices</h2>
            <p className="text-[11px] font-mono text-[#8b95a5]">
              {doc.title} · {doc.width}×{doc.height}px · {doc.colorSpace}
            </p>
          </div>
          <button
            onClick={() => (busy ? cancelJob() : setExportModalOpen(false))}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-black/15 shrink-0">
          {(
            [
              ['export', 'Export Settings'],
              ['slices', `Batch / Slices (${exportSlices.length})`],
              ['matrix', 'Format Matrix'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`h-8 rounded-full text-[11px] font-medium transition ${
                tab === id ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto sym-scroll pr-0.5 space-y-3">
          {tab === 'export' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Left Column: Format + Settings */}
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {EXPORT_FORMAT_LIST.map((f) => {
                    const active = config.format === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setConfig((c) => ({ ...c, format: f.id }))}
                        className={`h-11 rounded-2xl flex flex-col items-center justify-center transition ${
                          active
                            ? 'bg-[#58EEFF] text-white shadow-[0_4px_14px_var(--sym-primary-glow)]'
                            : 'bg-white/[0.06] hover:bg-white/[0.12]'
                        }`}
                      >
                        <span className="text-[11px] font-semibold uppercase">{f.id}</span>
                        <span className="text-[8.5px] opacity-80">{f.badge}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="sym-subcard rounded-2xl p-3 space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8b95a5]">Scope</span>
                    <select
                      value={config.scope}
                      onChange={(e) => setConfig((c) => ({ ...c, scope: e.target.value as ExportScope }))}
                      className="h-7 px-2.5 rounded-full bg-black/20 outline-none text-[10.5px]"
                    >
                      <option value="document">Whole Document</option>
                      <option value="artboard">Active Artboard</option>
                      <option value="selection" disabled={!selectedLayer}>Selection {selectedLayer ? `(${selectedLayer.name})` : '(none)'}</option>
                      <option value="slices">Batch Slices</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8b95a5]">Scale</span>
                    <div className="flex gap-1">
                      {([1, 2, 3] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => setConfig((c) => ({ ...c, scale: s }))}
                          className={`px-2.5 h-6 rounded-full text-[10px] font-mono ${config.scale === s ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8b95a5]">DPI</span>
                    <div className="flex gap-1">
                      {([72, 150, 300] as const).map((d) => (
                        <button
                          key={d}
                          onClick={() => setConfig((c) => ({ ...c, dpi: d }))}
                          className={`px-2 h-6 rounded-full text-[10px] font-mono ${config.dpi === d ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8b95a5]">Color Space</span>
                    <div className="flex gap-1">
                      {(['sRGB', 'CMYK'] as const).map((cs) => (
                        <button
                          key={cs}
                          onClick={() => setConfig((c) => ({ ...c, colorSpace: cs }))}
                          className={`px-2.5 h-6 rounded-full text-[10px] font-mono ${config.colorSpace === cs ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
                        >
                          {cs}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8b95a5]">Text</span>
                    <select
                      value={config.textHandling}
                      onChange={(e) => setConfig((c) => ({ ...c, textHandling: e.target.value as TextHandling }))}
                      className="h-7 px-2.5 rounded-full bg-black/20 outline-none text-[10.5px]"
                    >
                      <option value="editable">Editable Text</option>
                      <option value="curves">Convert to Curves</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8b95a5]">Resample</span>
                    <select
                      value={config.resampling}
                      onChange={(e) => setConfig((c) => ({ ...c, resampling: e.target.value as ExportResample }))}
                      className="h-7 px-2.5 rounded-full bg-black/20 outline-none text-[10.5px]"
                    >
                      <option value="nearest">Nearest Neighbor</option>
                      <option value="bilinear">Bilinear</option>
                      <option value="bicubic">Bicubic</option>
                      <option value="lanczos">Lanczos 3</option>
                    </select>
                  </div>

                  {(config.format === 'jpg' || config.format === 'webp' || config.format === 'pdf') && (
                    <div className="flex items-center gap-2">
                      <span className="text-[#8b95a5] w-14">Quality</span>
                      <input
                        type="range"
                        min={50}
                        max={100}
                        value={Math.round(config.quality * 100)}
                        onChange={(e) => setConfig((c) => ({ ...c, quality: Number(e.target.value) / 100 }))}
                        className="sym-slider flex-1"
                      />
                      <span className="font-mono w-8 text-right">{Math.round(config.quality * 100)}%</span>
                    </div>
                  )}

                  {config.format === 'pdf' && (
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-1.5 cursor-pointer text-[10.5px]">
                        <input
                          type="checkbox"
                          checked={config.includeBleed}
                          onChange={(e) => setConfig((c) => ({ ...c, includeBleed: e.target.checked }))}
                          className="accent-[#58EEFF]"
                        />
                        3mm Bleed
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-[10.5px]">
                        <input
                          type="checkbox"
                          checked={config.cropMarks}
                          onChange={(e) => setConfig((c) => ({ ...c, cropMarks: e.target.checked }))}
                          className="accent-[#58EEFF]"
                        />
                        Crop Marks
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Live Fidelity Report */}
              <div className="sym-subcard rounded-2xl p-3.5 space-y-2.5 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#58EEFF]">
                    Fidelity Report
                  </span>
                  <span className="text-[10px] font-mono text-[#8b95a5]">{kbLabel}</span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
                  <div className="rounded-xl bg-black/15 p-2">
                    <div className="text-[9px] text-[#8b95a5]">Output Size</div>
                    <div>{report.outputWidth} × {report.outputHeight}px</div>
                  </div>
                  <div className="rounded-xl bg-black/15 p-2">
                    <div className="text-[9px] text-[#8b95a5]">Rasterized</div>
                    <div>{report.rasterizedLayers.length} layer{report.rasterizedLayers.length === 1 ? '' : 's'}</div>
                  </div>
                </div>

                {report.unsupportedFeatures.length > 0 && (
                  <div className="rounded-xl bg-amber-500/12 p-2.5 space-y-1 text-[10px] text-amber-500">
                    <div className="font-semibold">Fidelity Notices</div>
                    {report.unsupportedFeatures.map((u, i) => (
                      <div key={i}>• {u}</div>
                    ))}
                  </div>
                )}

                {report.notes.length > 0 && (
                  <div className="space-y-1 text-[10px] text-[#8b95a5]">
                    {report.notes.map((n, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-[#58EEFF] shrink-0 mt-0.5" />
                        <span>{n}</span>
                      </div>
                    ))}
                  </div>
                )}

                {report.rasterizedLayers.length > 0 && (
                  <div className="text-[9.5px] text-[#8b95a5]">
                    <span className="font-medium">Flattened:</span> {report.rasterizedLayers.join(', ')}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'slices' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#8b95a5]">Assign different formats & scales to regions</span>
                <button
                  onClick={addSliceFromSelection}
                  className="h-7 px-3 rounded-full bg-[#58EEFF] text-white text-[10.5px] font-medium flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> {selectedLayer ? 'Slice Selection' : 'Add Full Artboard Slice'}
                </button>
              </div>

              <div className="space-y-1.5">
                {exportSlices.length === 0 ? (
                  <div className="sym-subcard rounded-2xl p-6 text-center text-[11px] text-[#8b95a5]">
                    No slices yet. Select any layer or click <b>Add Full Artboard Slice</b> to batch export.
                  </div>
                ) : (
                  exportSlices.map((sl) => (
                    <div key={sl.id} className="sym-subcard rounded-2xl p-2.5 flex flex-wrap items-center gap-2 text-[10.5px]">
                      <input
                        type="checkbox"
                        checked={sl.enabled}
                        onChange={(e) => updateExportSlice(sl.id, { enabled: e.target.checked })}
                        className="accent-[#58EEFF] w-3.5 h-3.5"
                      />
                      <input
                        value={sl.name}
                        onChange={(e) => updateExportSlice(sl.id, { name: e.target.value })}
                        className="flex-1 min-w-[100px] h-7 px-2 rounded-full bg-black/15 outline-none text-[10.5px]"
                      />
                      <span className="text-[9.5px] font-mono text-[#8b95a5]">
                        {sl.width}×{sl.height}
                      </span>
                      <select
                        value={sl.format}
                        onChange={(e) => updateExportSlice(sl.id, { format: e.target.value as ExportFormatId })}
                        className="h-7 px-2 rounded-full bg-black/15 outline-none text-[10px] uppercase"
                      >
                        {EXPORT_FORMAT_LIST.map((f) => (
                          <option key={f.id} value={f.id}>{f.id.toUpperCase()}</option>
                        ))}
                      </select>
                      <select
                        value={sl.scale}
                        onChange={(e) => updateExportSlice(sl.id, { scale: Number(e.target.value) as 1 | 2 | 3 })}
                        className="h-7 px-2 rounded-full bg-black/15 outline-none text-[10px] font-mono"
                      >
                        <option value={1}>1x</option>
                        <option value={2}>2x</option>
                        <option value={3}>3x</option>
                      </select>
                      <button
                        onClick={() => deleteExportSlice(sl.id)}
                        className="w-7 h-7 rounded-full hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'matrix' && (
            <div className="space-y-1">
              <div className="grid grid-cols-12 px-2 py-1 text-[9.5px] uppercase tracking-wider text-[#8b95a5]">
                <span className="col-span-4">Format</span>
                <span className="col-span-2 text-center">Import</span>
                <span className="col-span-2 text-center">Export</span>
                <span className="col-span-4">Notes</span>
              </div>
              {Object.values(FORMAT_CAPABILITY_MATRIX).map((cap) => (
                <div key={cap.id} className="sym-subcard rounded-xl px-2.5 py-1.5 grid grid-cols-12 items-center gap-1 text-[10px]">
                  <span className="col-span-4 font-medium truncate">
                    {cap.id.toUpperCase()} <span className="opacity-60 font-normal">({cap.label})</span>
                  </span>
                  <span className={`col-span-2 text-center text-[9px] uppercase font-mono ${cap.importSupport === 'native' ? 'text-emerald-500' : cap.importSupport === 'partial' ? 'text-amber-500' : 'text-[#8b95a5]'}`}>
                    {cap.importSupport}
                  </span>
                  <span className={`col-span-2 text-center text-[9px] uppercase font-mono ${cap.exportSupport === 'native' ? 'text-emerald-500' : cap.exportSupport === 'partial' ? 'text-amber-500' : 'text-[#8b95a5]'}`}>
                    {cap.exportSupport}
                  </span>
                  <span className="col-span-4 text-[9px] text-[#8b95a5] truncate" title={cap.notes}>
                    {cap.notes}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {busy && (
          <div className="space-y-1 shrink-0">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span>{batchStatus || `Exporting ${config.format.toUpperCase()}...`}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-black/20 overflow-hidden">
              <div className="h-full bg-[#58EEFF] transition-all duration-200" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {/* Footer CTA */}
        <div className="flex items-center justify-between gap-2 pt-1 shrink-0">
          <button
            onClick={() => (busy ? cancelJob() : setExportModalOpen(false))}
            className="h-9 px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium"
          >
            {busy ? 'Cancel Export' : 'Close'}
          </button>
          {tab === 'slices' ? (
            <button
              onClick={handleBatchExport}
              disabled={busy || exportSlices.filter((s) => s.enabled).length === 0}
              className="h-9 px-5 rounded-full bg-[#58EEFF] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export {exportSlices.filter((s) => s.enabled).length} Slices
            </button>
          ) : (
            <button
              onClick={handleExportSingle}
              disabled={busy}
              className="h-9 px-5 rounded-full bg-[#58EEFF] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export {config.format.toUpperCase()} ({kbLabel})
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
