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

  // 2. Native .af / .aftemplate / .json project packages (Symmetry JSON OR binary Serif/Canva .af!)
  if (job.format === 'af' || job.format === 'aftemplate') {
    const buf = await job.file.arrayBuffer();
    if (signal.aborted) throw new Error('Import cancelled');
    const bytes = new Uint8Array(buf);
    onProgress(35);

    // Detect whether file is UTF-8 JSON (skipping optional BOM & whitespace)
    let start = 0;
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) start = 3;
    while (start < Math.min(bytes.length, 64) && (bytes[start] === 0x20 || bytes[start] === 0x09 || bytes[start] === 0x0a || bytes[start] === 0x0d)) {
      start++;
    }
    const looksLikeJson = bytes[start] === 0x7b /* { */ || bytes[start] === 0x5b /* [ */;

    if (looksLikeJson) {
      const text = new TextDecoder('utf-8').decode(bytes.subarray(start));
      onProgress(65);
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

    // Binary Serif / Canva Affinity .af container: extract the largest embedded PNG/JPEG preview!
    onProgress(55);
    const extractLargestEmbeddedImage = (): { blob: Blob; mime: string } | null => {
      let bestStart = -1;
      let bestEnd = -1;
      let bestMime = '';
      const updateBest = (s: number, e: number, mime: string) => {
        if (e - s > 2048 && (bestStart === -1 || e - s > bestEnd - bestStart)) {
          bestStart = s;
          bestEnd = e;
          bestMime = mime;
        }
      };

      // Scan for embedded PNG streams (89 50 4E 47 0D 0A 1A 0A ... IEND AE 42 60 82)
      for (let i = 0; i < bytes.length - 16; i++) {
        if (
          bytes[i] === 0x89 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x4e && bytes[i + 3] === 0x47 &&
          bytes[i + 4] === 0x0d && bytes[i + 5] === 0x0a && bytes[i + 6] === 0x1a && bytes[i + 7] === 0x0a
        ) {
          for (let j = i + 24; j < bytes.length - 8; j++) {
            if (
              bytes[j] === 0x49 && bytes[j + 1] === 0x45 && bytes[j + 2] === 0x4e && bytes[j + 3] === 0x44 &&
              bytes[j + 4] === 0xae && bytes[j + 5] === 0x42 && bytes[j + 6] === 0x60 && bytes[j + 7] === 0x82
            ) {
              updateBest(i, j + 8, 'image/png');
              i = j + 8;
              break;
            }
          }
        }
      }

      // If no PNG preview found, scan for embedded JPEG streams (FF D8 FF ... FF D9)
      if (bestStart === -1) {
        for (let i = 0; i < bytes.length - 1024; i++) {
          if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) {
            for (let j = Math.min(bytes.length - 2, i + 4_500_000); j > i + 2048; j--) {
              if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) {
                updateBest(i, j + 2, 'image/jpeg');
                break;
              }
            }
            if (bestStart !== -1) break;
          }
        }
      }

      if (bestStart === -1) return null;
      return { blob: new Blob([bytes.subarray(bestStart, bestEnd)], { type: bestMime }), mime: bestMime };
    };

    const embedded = extractLargestEmbeddedImage();
    onProgress(82);

    let dataUrl = '';
    let imgW = 1920;
    let imgH = 1080;
    if (embedded) {
      dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(embedded.blob);
      });
      const dims = await loadImageDims(dataUrl);
      if (dims) {
        imgW = Math.max(400, Math.min(4096, dims.width));
        imgH = Math.max(400, Math.min(4096, dims.height));
      }
    }

    const baseName = job.fileName.replace(/\.[^.]+$/, '');
    if (!dataUrl) {
      dataUrl = buildReferenceCardSvg(
        baseName,
        'BINARY AFFINITY .AF',
        '#0055FF'
      );
      imgW = 1280;
      imgH = 840;
    }

    const layer: LayerNode = {
      id: uid('afimg'),
      name: embedded ? `${baseName} (Affinity Preview)` : `${baseName} (Binary .af Reference)`,
      type: 'pixel',
      visible: true,
      locked: false,
      opacity: 1,
      noise: 0,
      blendMode: 'normal',
      tagColor: '#58EEFF',
      x: 0,
      y: 0,
      width: imgW,
      height: imgH,
      rotation: 0,
      fill: 'none',
      stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' },
      fx: { ...DEFAULT_FX },
      imageData: dataUrl,
    };

    onProgress(100);
    return {
      doc: {
        title: baseName,
        width: imgW,
        height: imgH,
        colorSpace: 'RGB',
        background: '#ffffff',
        layers: [layer],
      },
      layers: [layer],
      note: embedded
        ? `Opened binary Affinity .af preview (${imgW}×${imgH}px). Export as SVG/PDF/PSD from Affinity for editable text & vector layers.`
        : 'Proprietary binary Affinity .af file opened as reference card — export SVG/PDF/PSD from Affinity for editable layers.',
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
