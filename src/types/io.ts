export type FileFormatId =
  | 'af'
  | 'aftemplate'
  | 'ai'
  | 'psd'
  | 'psb'
  | 'pdf'
  | 'svg'
  | 'eps'
  | 'idml'
  | 'indd'
  | 'docx'
  | 'rtf'
  | 'xlsx'
  | 'png'
  | 'jpg'
  | 'webp'
  | 'gif'
  | 'tiff'
  | 'heic'
  | 'dng'
  | 'dwg'
  | 'dxf';

export type ExportFormatId = 'af' | 'pdf' | 'svg' | 'eps' | 'psd' | 'png' | 'jpg' | 'webp' | 'tiff';

export type ImportMode = 'open' | 'place-embedded' | 'place-linked';

export type PdfImportMode = 'interpret' | 'passthrough';

export type ValidationSeverity = 'info' | 'warning' | 'error';

export type SupportLevel = 'native' | 'partial' | 'adapter' | 'none';

export interface ValidationWarning {
  id: string;
  severity: ValidationSeverity;
  code: string;
  title: string;
  message: string;
  format: FileFormatId;
}

export interface ImportJob {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  extension: string;
  format: FileFormatId | null;
  mode: ImportMode;
  pdfMode: PdfImportMode;
  pdfCompatible?: boolean;
  status: 'preflight' | 'running' | 'completed' | 'cancelled' | 'error';
  progress: number; // 0..100
  warnings: ValidationWarning[];
  error?: string;
  createdAt: number;
}

export type ExportScope = 'document' | 'artboard' | 'selection' | 'slices';

export type ExportResample = 'nearest' | 'bilinear' | 'bicubic' | 'lanczos';

export type TextHandling = 'editable' | 'curves';

export type ExportColorSpace = 'sRGB' | 'CMYK';

export interface ExportSlice {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  format: ExportFormatId;
  scale: 1 | 2 | 3;
  enabled: boolean;
}

export interface ExportConfig {
  format: ExportFormatId;
  scope: ExportScope;
  scale: 1 | 2 | 3;
  dpi: 72 | 150 | 300;
  colorSpace: ExportColorSpace;
  includeBleed: boolean;
  cropMarks: boolean;
  textHandling: TextHandling;
  resampling: ExportResample;
  quality: number; // 0.5..1.0
  pdfMode?: PdfImportMode;
}

export interface FidelityReport {
  format: ExportFormatId;
  scope: ExportScope;
  outputWidth: number;
  outputHeight: number;
  estimatedBytes: number;
  rasterizedLayers: string[];
  unsupportedFeatures: string[];
  notes: string[];
  warnings: ValidationWarning[];
}

export interface FormatCapability {
  id: FileFormatId;
  label: string;
  category: 'native' | 'vector' | 'raster' | 'document' | 'cad';
  extensions: string[];
  mimeTypes: string[];
  importSupport: SupportLevel;
  exportSupport: SupportLevel;
  supportsLayers: boolean;
  supportsVectors: boolean;
  supportsCmyk: boolean;
  notes: string;
}

export type FormatCapabilityMatrix = Record<FileFormatId, FormatCapability>;

export const IMPORT_ACCEPT_LIST =
  '.af,.aftemplate,.ai,.psd,.psb,.pdf,.svg,.eps,.idml,.indd,.docx,.rtf,.xlsx,.png,.jpg,.jpeg,.webp,.gif,.tiff,.heic,.dng,.dwg,.dxf,.json';

export const EXPORT_FORMAT_LIST: { id: ExportFormatId; label: string; ext: string; badge: string }[] = [
  { id: 'af', label: 'Symmetry / AF Project', ext: '.af', badge: 'Lossless' },
  { id: 'pdf', label: 'PDF 1.4 Print', ext: '.pdf', badge: 'Print' },
  { id: 'svg', label: 'Vector SVG', ext: '.svg', badge: 'Vector' },
  { id: 'eps', label: 'EPS Level 2', ext: '.eps', badge: 'Legacy' },
  { id: 'psd', label: 'Adobe PSD', ext: '.psd', badge: 'Flattened' },
  { id: 'png', label: 'PNG Lossless', ext: '.png', badge: 'Alpha' },
  { id: 'jpg', label: 'JPEG Photo', ext: '.jpg', badge: 'Web' },
  { id: 'webp', label: 'WebP Modern', ext: '.webp', badge: 'Small' },
  { id: 'tiff', label: 'TIFF 6.0 Baseline', ext: '.tiff', badge: 'Archive' },
];
