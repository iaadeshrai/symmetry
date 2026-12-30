import type {
  FileFormatId,
  FormatCapabilityMatrix,
  ValidationWarning,
} from '../types/io';

export const FORMAT_CAPABILITY_MATRIX: FormatCapabilityMatrix = {
  af: {
    id: 'af', label: 'Symmetry / AF Document', category: 'native',
    extensions: ['.af'], mimeTypes: ['application/octet-stream', 'application/json'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: true, supportsVectors: true, supportsCmyk: true,
    notes: 'Native unified lossless project package (artboards, layers, swatches, pantones).',
  },
  aftemplate: {
    id: 'aftemplate', label: 'AF Template', category: 'native',
    extensions: ['.aftemplate'], mimeTypes: ['application/octet-stream', 'application/json'],
    importSupport: 'native', exportSupport: 'none',
    supportsLayers: true, supportsVectors: true, supportsCmyk: true,
    notes: 'Opens as a fresh editable copy without overwriting template.',
  },
  ai: {
    id: 'ai', label: 'Adobe Illustrator', category: 'vector',
    extensions: ['.ai'], mimeTypes: ['application/postscript', 'application/pdf'],
    importSupport: 'adapter', exportSupport: 'none',
    supportsLayers: true, supportsVectors: true, supportsCmyk: true,
    notes: 'Requires PDF-compatible stream for vector parsing or server/WASM AI adapter.',
  },
  psd: {
    id: 'psd', label: 'Adobe Photoshop', category: 'raster',
    extensions: ['.psd'], mimeTypes: ['image/vnd.adobe.photoshop'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: true, supportsVectors: false, supportsCmyk: true,
    notes: 'Real multi-layer PSD import & export powered by ag-psd (names, groups, text, opacity, pixels).',
  },
  psb: {
    id: 'psb', label: 'Photoshop Large Doc', category: 'raster',
    extensions: ['.psb'], mimeTypes: ['image/vnd.adobe.photoshop'],
    importSupport: 'partial', exportSupport: 'none',
    supportsLayers: true, supportsVectors: false, supportsCmyk: true,
    notes: 'Decodes layers via ag-psd within browser memory limits.',
  },
  pdf: {
    id: 'pdf', label: 'PDF Document', category: 'document',
    extensions: ['.pdf'], mimeTypes: ['application/pdf'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: true, supportsVectors: true, supportsCmyk: true,
    notes: 'Real pdf.js rendering + editable text extraction (Interpret) or exact Passthrough; Print PDF 1.4 export.',
  },
  svg: {
    id: 'svg', label: 'Scalable Vector SVG', category: 'vector',
    extensions: ['.svg'], mimeTypes: ['image/svg+xml'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: true, supportsVectors: true, supportsCmyk: false,
    notes: 'Full lossless vector import/export in sRGB.',
  },
  eps: {
    id: 'eps', label: 'Encapsulated PostScript', category: 'vector',
    extensions: ['.eps'], mimeTypes: ['application/postscript'],
    importSupport: 'adapter', exportSupport: 'native',
    supportsLayers: false, supportsVectors: true, supportsCmyk: true,
    notes: 'Legacy PostScript format; transparencies may flatten and fonts outline.',
  },
  idml: {
    id: 'idml', label: 'InDesign Markup', category: 'document',
    extensions: ['.idml'], mimeTypes: ['application/vnd.adobe.indesign-idml-package'],
    importSupport: 'adapter', exportSupport: 'none',
    supportsLayers: true, supportsVectors: true, supportsCmyk: true,
    notes: 'XML layout package; plug in server/WASM IDML parser adapter.',
  },
  indd: {
    id: 'indd', label: 'Adobe InDesign', category: 'document',
    extensions: ['.indd'], mimeTypes: ['application/x-indesign'],
    importSupport: 'adapter', exportSupport: 'none',
    supportsLayers: true, supportsVectors: true, supportsCmyk: true,
    notes: 'Proprietary binary; export as IDML or PDF for full fidelity.',
  },
  docx: {
    id: 'docx', label: 'Microsoft Word', category: 'document',
    extensions: ['.docx'], mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    importSupport: 'native', exportSupport: 'none',
    supportsLayers: true, supportsVectors: false, supportsCmyk: false,
    notes: 'Unzips word/document.xml into real editable paragraph text layers.',
  },
  rtf: {
    id: 'rtf', label: 'Rich Text Format', category: 'document',
    extensions: ['.rtf'], mimeTypes: ['application/rtf', 'text/rtf'],
    importSupport: 'native', exportSupport: 'none',
    supportsLayers: true, supportsVectors: false, supportsCmyk: false,
    notes: 'Strips RTF control tags and imports plain editable text layer.',
  },
  xlsx: {
    id: 'xlsx', label: 'Microsoft Excel', category: 'document',
    extensions: ['.xlsx'], mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    importSupport: 'native', exportSupport: 'none',
    supportsLayers: true, supportsVectors: false, supportsCmyk: false,
    notes: 'Unzips sheet1.xml & sharedStrings.xml into editable cell text layers.',
  },
  png: {
    id: 'png', label: 'PNG Image', category: 'raster',
    extensions: ['.png'], mimeTypes: ['image/png'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: false, supportsVectors: false, supportsCmyk: false,
    notes: 'Lossless raster with full alpha transparency.',
  },
  jpg: {
    id: 'jpg', label: 'JPEG Image', category: 'raster',
    extensions: ['.jpg', '.jpeg'], mimeTypes: ['image/jpeg'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: false, supportsVectors: false, supportsCmyk: false,
    notes: 'Compressed raster; flattens transparency onto artboard background.',
  },
  webp: {
    id: 'webp', label: 'WebP Image', category: 'raster',
    extensions: ['.webp'], mimeTypes: ['image/webp'],
    importSupport: 'native', exportSupport: 'native',
    supportsLayers: false, supportsVectors: false, supportsCmyk: false,
    notes: 'Modern compact web raster supporting transparency.',
  },
  gif: {
    id: 'gif', label: 'GIF Image', category: 'raster',
    extensions: ['.gif'], mimeTypes: ['image/gif'],
    importSupport: 'native', exportSupport: 'none',
    supportsLayers: false, supportsVectors: false, supportsCmyk: false,
    notes: 'Imports first static frame as raster layer.',
  },
  tiff: {
    id: 'tiff', label: 'TIFF 6.0 Image', category: 'raster',
    extensions: ['.tiff', '.tif'], mimeTypes: ['image/tiff'],
    importSupport: 'partial', exportSupport: 'native',
    supportsLayers: false, supportsVectors: false, supportsCmyk: true,
    notes: 'Exports uncompressed Baseline RGB TIFF 6.0 binary (.tiff).',
  },
  heic: {
    id: 'heic', label: 'HEIC Photo', category: 'raster',
    extensions: ['.heic'], mimeTypes: ['image/heic'],
    importSupport: 'partial', exportSupport: 'none',
    supportsLayers: false, supportsVectors: false, supportsCmyk: false,
    notes: 'Browser decode support varies; fallback adapter ready for Android/Web.',
  },
  dng: {
    id: 'dng', label: 'Adobe DNG RAW', category: 'raster',
    extensions: ['.dng'], mimeTypes: ['image/x-adobe-dng'],
    importSupport: 'adapter', exportSupport: 'none',
    supportsLayers: false, supportsVectors: false, supportsCmyk: false,
    notes: 'RAW negative requires LibRaw WASM / server decode adapter.',
  },
  dwg: {
    id: 'dwg', label: 'AutoCAD DWG', category: 'cad',
    extensions: ['.dwg'], mimeTypes: ['application/acad'],
    importSupport: 'adapter', exportSupport: 'none',
    supportsLayers: true, supportsVectors: true, supportsCmyk: false,
    notes: 'Binary CAD drawing; plug in LibreDWG WASM or backend converter.',
  },
  dxf: {
    id: 'dxf', label: 'AutoCAD DXF', category: 'cad',
    extensions: ['.dxf'], mimeTypes: ['application/dxf'],
    importSupport: 'partial', exportSupport: 'none',
    supportsLayers: true, supportsVectors: true, supportsCmyk: false,
    notes: 'ASCII CAD format; parses basic LINE entities directly or uses adapter.',
  },
};

export function detectFormatFromFile(fileName: string): { format: FileFormatId | null; extension: string } {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.symmetry.json') || lower.endsWith('.json')) {
    return { format: 'af', extension: lower.endsWith('.json') ? '.json' : '.symmetry.json' };
  }
  const dotIdx = lower.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lower.slice(dotIdx) : '';
  const all = Object.values(FORMAT_CAPABILITY_MATRIX);
  for (const cap of all) {
    if (cap.extensions.includes(ext)) {
      return { format: cap.id, extension: ext };
    }
  }
  return { format: null, extension: ext };
}

export async function inspectFileHeaderText(file: File, byteCount = 2048): Promise<string> {
  try {
    const slice = file.slice(0, byteCount);
    const buf = await slice.arrayBuffer();
    return new TextDecoder('latin1').decode(buf);
  } catch {
    return '';
  }
}

export async function validateImportFile(
  file: File,
  format: FileFormatId | null
): Promise<{ warnings: ValidationWarning[]; pdfCompatible?: boolean }> {
  const warnings: ValidationWarning[] = [];
  if (!format) {
    warnings.push({
      id: 'unknown-ext',
      severity: 'error',
      code: 'UNSUPPORTED_FORMAT',
      title: 'Unsupported Extension',
      message: `"${file.name}" is not in the supported format list.`,
      format: 'af',
    });
    return { warnings };
  }

  const header = await inspectFileHeaderText(file, 4096);
  let pdfCompatible: boolean | undefined;

  if (format === 'af' || format === 'aftemplate') {
    const trimmed = header.replace(/^\uFEFF/, '').trimStart();
    if (trimmed.length > 0 && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      warnings.push({
        id: 'af-binary-detected',
        severity: 'warning',
        code: 'AF_BINARY_CONTAINER',
        title: 'Binary Serif/Canva Affinity .af File',
        message: 'Symmetry will extract the embedded full-resolution composite preview image offline. For fully editable vector & text layers, export this file as SVG, PDF, or PSD from Affinity.',
        format,
      });
    }
  }

  if (format === 'ai') {
    pdfCompatible = header.includes('%PDF-');
    if (!pdfCompatible) {
      warnings.push({
        id: 'ai-no-pdf',
        severity: 'warning',
        code: 'AI_NOT_PDF_COMPATIBLE',
        title: 'AI File Not PDF-Compatible',
        message: 'This .ai file does not contain a PDF-compatible stream. Re-save from Illustrator with "Create PDF Compatible File" checked, or plug in a backend AI parser adapter.',
        format: 'ai',
      });
    } else {
      warnings.push({
        id: 'ai-pdf-ok',
        severity: 'info',
        code: 'AI_PDF_COMPATIBLE',
        title: 'PDF-Compatible AI Detected',
        message: 'Embedded PDF stream found — placed as vector reference until server/WASM curve parser is enabled.',
        format: 'ai',
      });
    }
  }

  if (format === 'psd' || format === 'psb') {
    warnings.push({
      id: 'psd-oneway',
      severity: 'warning',
      code: 'PSD_ONE_WAY_IMPORT',
      title: 'One-Way PSD Import · Fidelity Notice',
      message: 'PSD/PSB import is one-way in web/mobile studio. Layer effects, Smart Objects, adjustment masks, and live text may flatten or differ from Adobe Photoshop.',
      format,
    });
    if (!header.startsWith('8BPS')) {
      warnings.push({
        id: 'psd-header',
        severity: 'warning',
        code: 'PSD_SIGNATURE_MISMATCH',
        title: 'Missing 8BPS Signature',
        message: 'Header does not match standard Adobe Photoshop 8BPS magic bytes — verify the file is not corrupted or renamed.',
        format,
      });
    }
  }

  if (format === 'eps') {
    warnings.push({
      id: 'eps-legacy',
      severity: 'warning',
      code: 'EPS_LEGACY_FLATTEN',
      title: 'Legacy PostScript Flattening',
      message: 'EPS does not support native live transparency or modern OpenType variable features. Gradients/shadows may flatten and fonts may convert to curves.',
      format: 'eps',
    });
  }

  if (format === 'pdf') {
    warnings.push({
      id: 'pdf-mode',
      severity: 'info',
      code: 'PDF_MODE_CHOICE',
      title: 'Choose Interpret vs Passthrough',
      message: 'Use "Interpret" to edit vector/text objects or "Passthrough" to preserve exact print layout fidelity.',
      format: 'pdf',
    });
  }

  if (format === 'idml' || format === 'indd' || format === 'dwg' || format === 'dng') {
    warnings.push({
      id: `${format}-adapter`,
      severity: 'info',
      code: 'ADAPTER_READY_IMPORT',
      title: `${format.toUpperCase()} Converter Adapter Required`,
      message: FORMAT_CAPABILITY_MATRIX[format].notes,
      format,
    });
  }

  if (format === 'docx' || format === 'xlsx') {
    warnings.push({
      id: `${format}-office`,
      severity: 'info',
      code: 'OFFICE_DOC_PREVIEW',
      title: `${format.toUpperCase()} Structured Placement`,
      message: 'Imports as an editable structured card/reference layer ready for an OOXML WASM/backend adapter.',
      format,
    });
  }

  if (file.size > 50 * 1024 * 1024) {
    warnings.push({
      id: 'large-file',
      severity: 'warning',
      code: 'LARGE_FILE_SIZE',
      title: 'Large File (>50 MB)',
      message: 'High-memory file may slow down mobile WebViews. Prefer Linked placement on tablets.',
      format,
    });
  }

  return { warnings, pdfCompatible };
}
