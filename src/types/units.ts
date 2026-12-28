export type DocUnit = 'px' | 'in' | 'cm' | 'mm' | 'ft' | 'pt';

export const DOC_UNITS: { id: DocUnit; label: string }[] = [
  { id: 'px', label: 'px' },
  { id: 'in', label: 'in' },
  { id: 'cm', label: 'cm' },
  { id: 'mm', label: 'mm' },
  { id: 'ft', label: 'ft' },
  { id: 'pt', label: 'pt' },
];

export interface SizePreset {
  label: string;
  w: number; // in unit
  h: number; // in unit
  unit: DocUnit;
  colorSpace: 'RGB' | 'CMYK';
}

export const ARTBOARD_PRESETS: SizePreset[] = [
  { label: 'iPad Pro 13"', w: 2752, h: 2064, unit: 'px', colorSpace: 'RGB' },
  { label: 'iPad Pro 11"', w: 2420, h: 1668, unit: 'px', colorSpace: 'RGB' },
  { label: 'iPad Air 11"', w: 2360, h: 1640, unit: 'px', colorSpace: 'RGB' },
  { label: 'iPad Mini 8.3"', w: 2266, h: 1488, unit: 'px', colorSpace: 'RGB' },
  { label: 'Xiaomi Pad 5', w: 2560, h: 1600, unit: 'px', colorSpace: 'RGB' },
  { label: 'PPT 16:9', w: 1920, h: 1080, unit: 'px', colorSpace: 'RGB' },
  { label: 'PPT 4:3', w: 1440, h: 1080, unit: 'px', colorSpace: 'RGB' },
  { label: 'Square Post', w: 1080, h: 1080, unit: 'px', colorSpace: 'RGB' },
  { label: 'Story 9:16', w: 1080, h: 1920, unit: 'px', colorSpace: 'RGB' },
  { label: 'A4 Print', w: 210, h: 297, unit: 'mm', colorSpace: 'CMYK' },
  { label: 'US Letter', w: 8.5, h: 11, unit: 'in', colorSpace: 'CMYK' },
  { label: 'Card 3.5×2"', w: 3.5, h: 2, unit: 'in', colorSpace: 'CMYK' },
  { label: 'Banner 4×2ft', w: 4, h: 2, unit: 'ft', colorSpace: 'CMYK' },
];

export const IPAD_DEVICE_PRESETS: SizePreset[] = ARTBOARD_PRESETS.slice(0, 5);

/** Convert a physical/screen measurement into clamped internal canvas pixels. */
export function toPixels(value: number, unit: DocUnit, dpi = 300): number {
  const v = Number.isFinite(value) && value > 0 ? value : 1;
  let px = v;
  switch (unit) {
    case 'px': px = v; break;
    case 'in': px = v * dpi; break;
    case 'cm': px = (v / 2.54) * dpi; break;
    case 'mm': px = (v / 25.4) * dpi; break;
    case 'ft': px = v * 12 * dpi; break;
    case 'pt': px = (v / 72) * dpi; break;
  }
  // Keep canvas safely inside browser/WebView GPU memory limits (200..4096 px)
  // while preserving aspect ratio callers can clamp via clampArtboardDims().
  return Math.round(px);
}

/** Convert internal canvas pixels back into a display unit. */
export function fromPixels(px: number, unit: DocUnit, dpi = 300): number {
  let val = px;
  switch (unit) {
    case 'px': val = px; break;
    case 'in': val = px / dpi; break;
    case 'cm': val = (px / dpi) * 2.54; break;
    case 'mm': val = (px / dpi) * 25.4; break;
    case 'ft': val = px / (dpi * 12); break;
    case 'pt': val = (px / dpi) * 72; break;
  }
  return unit === 'px' ? Math.round(val) : Math.round(val * 100) / 100;
}

/** Convert width/height in any unit to GPU-safe px while preserving exact aspect ratio! */
export function convertSizeToCanvasPx(
  w: number,
  h: number,
  unit: DocUnit,
  dpi = 300
): { width: number; height: number } {
  let rw = Math.max(1, toPixels(w, unit, dpi));
  let rh = Math.max(1, toPixels(h, unit, dpi));
  const maxDim = Math.max(rw, rh);
  if (maxDim > 4096) {
    const scale = 4096 / maxDim;
    rw = Math.round(rw * scale);
    rh = Math.round(rh * scale);
  }
  const minDim = Math.min(rw, rh);
  if (minDim < 200) {
    const scale = 200 / minDim;
    rw = Math.round(rw * scale);
    rh = Math.round(rh * scale);
  }
  return {
    width: Math.max(200, Math.min(4096, rw)),
    height: Math.max(200, Math.min(4096, rh)),
  };
}
