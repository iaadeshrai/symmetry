import React, { useRef, useState } from 'react';
import { X, Upload, CheckCircle2, XCircle } from '../icons';
import type { ImportMode, PdfImportMode } from '../../types/io';
import { FORMAT_CAPABILITY_MATRIX } from '../../io/capabilities';
import { runImportJob } from '../../io/adapters';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const ImportPreflightModal: React.FC = () => {
  const {
    pendingImport,
    setPendingImport,
    updatePendingImport,
    createDocumentFromImport,
    addLayer,
    showToast,
  } = useSymmetryStore();
  const abortRef = useRef<AbortController | null>(null);
  const [running, setRunning] = useState(false);

  if (!pendingImport) return null;

  const cap = pendingImport.format ? FORMAT_CAPABILITY_MATRIX[pendingImport.format] : null;
  const hasError = pendingImport.warnings.some((w) => w.severity === 'error');

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
    setPendingImport(null);
    showToast('Import cancelled');
  };

  const handleConfirm = async () => {
    if (!pendingImport.format || hasError) return;
    setRunning(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    updatePendingImport({ status: 'running', progress: 10 });
    try {
      const res = await runImportJob(
        pendingImport,
        (p) => updatePendingImport({ progress: p }),
        ctrl.signal
      );
      if (pendingImport.mode === 'open' && res.doc) {
        createDocumentFromImport(res.doc, pendingImport.fileName.replace(/\.[^.]+$/, ''));
      } else if (res.layers && res.layers.length > 0) {
        res.layers.forEach((lyr, i) => {
          addLayer(lyr, `Place ${pendingImport.fileName}`, i === res.layers!.length - 1);
        });
      }
      showToast(res.note || `Imported ${pendingImport.fileName}`);
      setPendingImport(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Import failed';
      updatePendingImport({ status: 'error', error: msg });
      showToast(msg);
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const sizeLabel =
    pendingImport.fileSize >= 1024 * 1024
      ? `${(pendingImport.fileSize / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(pendingImport.fileSize / 1024))} KB`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4 animate-sym-fade"
      onClick={() => !running && setPendingImport(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sym-panel w-full max-w-md rounded-[26px] p-5 space-y-3.5 animate-sym-pop max-h-[88vh] overflow-y-auto sym-scroll"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#58EEFF] shrink-0" />
              <h2 className="text-sm font-semibold truncate">Import Preflight</h2>
            </div>
            <p className="text-[11px] font-mono text-[#8b95a5] truncate mt-0.5">
              {pendingImport.fileName} · {sizeLabel}
            </p>
          </div>
          <button
            onClick={handleCancel}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Capability Summary Pill */}
        {cap && (
          <div className="sym-subcard rounded-2xl p-2.5 flex items-center justify-between text-[11px]">
            <span className="font-medium">{cap.label}</span>
            <span className="px-2 py-0.5 rounded-full text-[9.5px] uppercase font-mono font-semibold bg-[#58EEFF] text-[#06141a]">
              {cap.importSupport}
            </span>
          </div>
        )}

        {/* Import Mode (Open vs Place Embedded vs Place Linked) */}
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase tracking-wider text-[#8b95a5]">Import Action</span>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-black/15">
            {(
              [
                ['open', 'Open File'],
                ['place-embedded', 'Embed Layer'],
                ['place-linked', 'Link Layer'],
              ] as [ImportMode, string][]
            ).map(([m, lbl]) => (
              <button
                key={m}
                disabled={running}
                onClick={() => updatePendingImport({ mode: m })}
                className={`h-7 rounded-full text-[10.5px] font-medium transition ${
                  pendingImport.mode === m ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* PDF Mode Selector: Interpret vs Passthrough */}
        {pendingImport.format === 'pdf' && (
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[#8b95a5]">PDF Handling Mode</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-black/15">
              {(
                [
                  ['interpret', 'Interpret (Editable)'],
                  ['passthrough', 'Passthrough (Exact)'],
                ] as [PdfImportMode, string][]
              ).map(([pm, lbl]) => (
                <button
                  key={pm}
                  disabled={running}
                  onClick={() => updatePendingImport({ pdfMode: pm })}
                  className={`h-8 rounded-full text-[10.5px] font-medium transition ${
                    pendingImport.pdfMode === pm ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5] hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Validation Warnings */}
        {pendingImport.warnings.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[#8b95a5]">Validation & Fidelity Checks</span>
            {pendingImport.warnings.map((w) => (
              <div
                key={w.id}
                className={`rounded-2xl p-2.5 text-[10.5px] leading-relaxed flex items-start gap-2 ${
                  w.severity === 'error'
                    ? 'bg-rose-500/15 text-rose-400'
                    : w.severity === 'warning'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-[#58EEFF]/12 text-[#8b95a5]'
                }`}
              >
                {w.severity === 'error' ? (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-[11px]">{w.title}</div>
                  <div className="opacity-90">{w.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Progress Bar */}
        {running && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span>Importing {pendingImport.fileName}...</span>
              <span>{pendingImport.progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full bg-[#58EEFF] transition-all duration-200"
                style={{ width: `${pendingImport.progress}%` }}
              />
            </div>
          </div>
        )}

        {pendingImport.error && (
          <div className="rounded-2xl p-2.5 bg-rose-500/20 text-rose-700 text-[11px] font-medium">
            {pendingImport.error}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleCancel}
            className="flex-1 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium transition"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={running || hasError}
            className="flex-1 h-9 rounded-full bg-[#58EEFF] text-white text-xs font-medium disabled:opacity-40 transition active:scale-95"
          >
            {running ? 'Importing...' : pendingImport.mode === 'open' ? 'Open File' : 'Place Layer'}
          </button>
        </div>
      </div>
    </div>
  );
};
