import type { ArtboardDoc, LayerNode } from '../types/symmetry';
import { DEFAULT_FX, DEFAULT_STROKE } from '../types/symmetry';
import type { ExportConfig, ExportSlice, FileFormatId, ImportJob } from '../types/io';
import { uid } from '../state/sampleData';
import { performExportDownload } from './serializers';
import {
  parseDocxToDoc,
  parseDxfToDoc,
  parseEpsToDoc,
  parseIdmlToDoc,
  parsePdfOrAiToDoc,
  parsePsdToDoc,
  parseSvgToDoc,
  parseTiffToDoc,
  parseXlsxToDoc,
} from './parsers';

export interface ImportAdapterResult {
  doc?: Partial<ArtboardDoc>;
  layers?: LayerNode[];
  note?: string;
}

export type ImportAdapter = (
  file: File,
  job: ImportJob,
  onProgress: (p: number) => void,
  signal: AbortSignal
) => Promise<ImportAdapterResult>;

const importAdapters = new Map<FileFormatId, ImportAdapter>();

export function registerImportAdapter(format: FileFormatId, adapter: ImportAdapter) {
  importAdapters.set(format, adapter);
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('Failed to read text file'));
    r.readAsText(file);
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('Failed to read binary file'));
    r.readAsDataURL(file);
  });
}

function loadImageDims(dataUrl: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 800 });
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function stripRtfTags(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
    .replace(/\\[a-z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .trim()
    .slice(0, 480);
}

function buildReferenceCardSvg(label: string, subtitle: string, accent = '#0055FF'): string {
  const safeL = label.replace(/[<>&]/g, '');
  const safeS = subtitle.replace(/[<>&]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <rect width="640" height="420" rx="28" fill="#eef1f6" stroke="${accent}" stroke-width="4" stroke-dasharray="14 10"/>
    <rect x="28" y="28" width="170" height="36" rx="18" fill="${accent}"/>
    <text x="113" y="51" font-family="sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle">${safeS}</text>
    <text x="320" y="205" font-family="sans-serif" font-size="24" font-weight="600" fill="#0f172a" text-anchor="middle">${safeL}</text>
    <text x="320" y="242" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">Binary format requires server/WASM converter adapter for deep edit</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}

export async function runImportJob(
  job: ImportJob,
  onProgress: (p: number) => void,
  signal: AbortSignal
): Promise<ImportAdapterResult> {
  if (!job.format) throw new Error('Unsupported file format');
  onProgress(12);
  if (signal.aborted) throw new Error('Import cancelled');

  // 1. Custom registered backend / WASM adapter overrides built-in parser
  const custom = importAdapters.get(job.format);
  if (custom) {
    return custom(job.file, job, onProgress, signal);
  }

  // 2. Native .af / .aftemplate / .json project packages
  if (job.format === 'af' || job.format === 'aftemplate') {
    const text = await readAsText(job.file);
    onProgress(55);
    if (signal.aborted) throw new Error('Import cancelled');
    const parsed = JSON.parse(text);
    const doc = parsed.document && parsed.schema ? (parsed.document as Partial<ArtboardDoc>) : (parsed as Partial<ArtboardDoc>);
    if (!doc.width || !doc.height || !Array.isArray(doc.layers)) {
      throw new Error('Invalid Symmetry / AF JSON package structure');
    }
    onProgress(100);
    return {
      doc: { ...doc, title: job.format === 'aftemplate' ? `${doc.title || 'Template'} Copy` : doc.title },
      layers: doc.layers as LayerNode[],
      note: `Opened ${doc.layers.length} editable layers from ${job.format.toUpperCase()}.`,
    };
  }

  // 3. REAL Editable SVG Parser (shapes, lines, polygons, text, groups!)
  if (job.format === 'svg') {
    const text = await readAsText(job.file);
    onProgress(60);
    if (signal.aborted) throw new Error('Import cancelled');
    const parsed = parseSvgToDoc(text, job.fileName);
    onProgress(100);
    return {
      doc: parsed.doc,
      layers: parsed.layers,
      note:
        parsed.mode === 'vector'
          ? `Imported ${parsed.layers.length} editable vector layers from SVG!`
          : 'Imported SVG artwork layer (preserved complex gradients/curves).',
    };
  }

  // 4. REAL Adobe Photoshop (.psd / .psb) Multi-Layer Parser via ag-psd!
  if (job.format === 'psd' || job.format === 'psb') {
    try {
      const parsed = await parsePsdToDoc(job.file, onProgress);
      if (signal.aborted) throw new Error('Import cancelled');
      onProgress(100);
      return {
        doc: parsed.doc,
        layers: parsed.layers,
        note: `Opened PSD with ${parsed.layerCount} editable layers!`,
      };
    } catch {
      // Graceful fallback if PSB exceeds memory or has unsupported compression
    }
  }

  // 5. REAL PDF & PDF-Compatible AI Parser via pdfjs-dist!
  if (job.format === 'pdf' || (job.format === 'ai' && job.pdfCompatible !== false)) {
    try {
      const parsed = await parsePdfOrAiToDoc(job.file, job.pdfMode, onProgress);
      if (signal.aborted) throw new Error('Import cancelled');
      onProgress(100);
      return {
        doc: parsed.doc,
        layers: parsed.layers,
        note:
          job.pdfMode === 'interpret'
            ? `Opened ${job.format.toUpperCase()} (${parsed.pageCount}p) with ${parsed.layers.length - 1} editable text layers!`
            : `Opened ${job.format.toUpperCase()} (${parsed.pageCount}p) in Passthrough mode.`,
      };
    } catch {
      // Non-PDF .ai or corrupted PDF falls through gracefully
    }
  }

  // 6. REAL Raster Images (+ browser-supported HEIC decode attempt!)
  if (['png', 'jpg', 'webp', 'gif', 'heic'].includes(job.format)) {
    const dataUrl = await readAsDataUrl(job.file);
    onProgress(55);
    const dims = await loadImageDims(dataUrl);
    if (dims) {
      if (signal.aborted) throw new Error('Import cancelled');
      const name = job.fileName.replace(/\.[^.]+$/, '');
      const layer: LayerNode = {
        id: uid('imp'),
        name: `${job.mode === 'place-linked' ? '🔗 ' : ''}${name}`,
        type: 'pixel',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#4ade80',
        x: 0, y: 0, width: Math.min(4096, dims.width), height: Math.min(4096, dims.height),
        rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        imageData: dataUrl,
      };
      onProgress(100);
      return {
        doc: { title: name, width: Math.max(200, Math.min(4096, dims.width)), height: Math.max(200, Math.min(4096, dims.height)), background: '#ffffff', colorSpace: 'RGB', layers: [layer] },
        layers: [layer],
        note: `Opened ${job.format.toUpperCase()} (${dims.width}×${dims.height}px) for full photo editing.`,
      };
    }
  }

  // 7. REAL Uncompressed Baseline TIFF 6.0 Decoder
  if (job.format === 'tiff') {
    onProgress(45);
    const parsed = await parseTiffToDoc(job.file);
    if (parsed) {
      onProgress(100);
      return { ...parsed, note: 'Decoded TIFF 6.0 into editable photo layer!' };
    }
  }

  // 8. REAL EPS Level 2 ASCII-hex colorimage Decoder
  if (job.format === 'eps') {
    onProgress(45);
    const text = await readAsText(job.file);
    const parsed = parseEpsToDoc(text, job.fileName);
    if (parsed) {
      onProgress(100);
      return { ...parsed, note: 'Decoded EPS artwork into editable layer!' };
    }
  }

  // 9. REAL Office / Editorial XML Extractors via JSZip (.docx, .xlsx, .idml)
  if (job.format === 'docx') {
    onProgress(55);
    const parsed = await parseDocxToDoc(job.file);
    onProgress(100);
    return { ...parsed, note: `Extracted ${parsed.layers.length} editable paragraphs from DOCX!` };
  }
  if (job.format === 'xlsx') {
    onProgress(55);
    const parsed = await parseXlsxToDoc(job.file);
    onProgress(100);
    return { ...parsed, note: `Extracted ${parsed.layers.length} editable cells from XLSX!` };
  }
  if (job.format === 'idml') {
    onProgress(55);
    const parsed = await parseIdmlToDoc(job.file);
    onProgress(100);
    return { ...parsed, note: `Extracted ${parsed.layers.length} editable stories from IDML!` };
  }

  // 10. Plain RTF text import
  if (job.format === 'rtf') {
    const raw = await readAsText(job.file);
    onProgress(65);
    const text = stripRtfTags(raw) || job.fileName;
    const layer: LayerNode = {
      id: uid('rtf'), name: job.fileName.replace(/\.[^.]+$/, ''), type: 'text',
      visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#facc15',
      x: 90, y: 120, width: 900, height: 180, rotation: 0,
      fill: '#0f172a', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
      text, fontSize: 30, fontFamily: '"Manrope", sans-serif', fontWeight: 500, letterSpacing: 0, lineHeight: 1.35, textAlign: 'left',
    };
    onProgress(100);
    return {
      doc: { title: job.fileName.replace(/\.[^.]+$/, ''), width: 1080, height: 1080, background: '#ffffff', colorSpace: 'RGB', layers: [layer] },
      layers: [layer],
      note: 'Extracted editable text from RTF!',
    };
  }

  // 11. Upgraded ASCII DXF CAD parser (LINE, CIRCLE, TEXT)
  if (job.format === 'dxf') {
    const raw = await readAsText(job.file);
    onProgress(65);
    const parsed = parseDxfToDoc(raw, job.fileName);
    onProgress(100);
    if (parsed.layers.length > 0) {
      return { ...parsed, note: `Parsed ${parsed.layers.length} editable CAD vector objects from DXF!` };
    }
  }

  // 12. Fallback Reference Card for strictly proprietary/unparsed binaries (e.g. non-PDF .ai, .indd, .dwg, .dng)
  onProgress(80);
  const badge = `${job.format.toUpperCase()}${job.mode === 'place-linked' ? ' · LINKED' : ''}`;
  const cardUrl = buildReferenceCardSvg(job.fileName, badge, job.format === 'ai' ? '#FF9A00' : '#0055FF');
  const layer: LayerNode = {
    id: uid('ref'),
    name: `${job.mode === 'place-linked' ? '🔗 ' : ''}${job.fileName}`,
    type: 'pixel',
    visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
    x: 220, y: 300, width: 640, height: 420, rotation: 0,
    fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
    imageData: cardUrl,
  };
  onProgress(100);
  return {
    doc: { title: job.fileName.replace(/\.[^.]+$/, ''), width: 1080, height: 1080, background: '#ffffff', colorSpace: 'RGB', layers: [layer] },
    layers: [layer],
    note: `Placed ${badge} reference (plug in native WASM/server codec for binary decode).`,
  };
}

export async function runExportJob(
  doc: ArtboardDoc,
  config: ExportConfig,
  selectedLayer?: LayerNode | null,
  onProgress?: (p: number) => void,
  signal?: AbortSignal
): Promise<string> {
  return performExportDownload(doc, config, selectedLayer, undefined, onProgress, signal);
}

export async function runBatchSlicesExport(
  doc: ArtboardDoc,
  slices: ExportSlice[],
  baseConfig: ExportConfig,
  onProgress?: (done: number, total: number, currentName: string) => void,
  signal?: AbortSignal
): Promise<number> {
  const active = slices.filter((s) => s.enabled);
  if (active.length === 0) throw new Error('No enabled slices to export');
  let done = 0;
  for (const sl of active) {
    if (signal?.aborted) throw new Error('Batch export cancelled');
    onProgress?.(done, active.length, sl.name);
    await performExportDownload(
      doc,
      { ...baseConfig, format: sl.format, scale: sl.scale, scope: 'slices' },
      null,
      sl,
      undefined,
      signal
    );
    done += 1;
    onProgress?.(done, active.length, sl.name);
    await new Promise((r) => setTimeout(r, 120));
  }
  return done;
}
