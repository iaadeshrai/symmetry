import type { ArtboardDoc, LayerNode } from '../types/symmetry';
import type { ExportConfig, ExportSlice, FidelityReport, ValidationWarning } from '../types/io';
import { writePsd, type Layer as PsdLayer } from 'ag-psd';
import { flattenLayers } from '../state/useSymmetryStore';
import { serializeDocToSvg } from '../canvas/svgHelpers';
import { triggerDownload } from '../canvas/exportUtils';

function safeSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'symmetry-design';
}

export interface ScopeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function resolveScopeRect(
  doc: ArtboardDoc,
  config: ExportConfig,
  selectedLayer?: LayerNode | null,
  slice?: ExportSlice
): ScopeRect {
  if (slice) {
    return { x: slice.x, y: slice.y, width: Math.max(16, slice.width), height: Math.max(16, slice.height) };
  }
  if (config.scope === 'selection' && selectedLayer) {
    return {
      x: selectedLayer.x,
      y: selectedLayer.y,
      width: Math.max(16, selectedLayer.width),
      height: Math.max(16, selectedLayer.height),
    };
  }
  return { x: 0, y: 0, width: doc.width, height: doc.height };
}

export function buildFidelityReport(
  doc: ArtboardDoc,
  config: ExportConfig,
  selectedLayer?: LayerNode | null
): FidelityReport {
  const rect = resolveScopeRect(doc, config, selectedLayer);
  const dpiScale = config.dpi / 72;
  const effectiveScale = Math.max(config.scale, config.format === 'pdf' ? 1 : config.scale);
  const outW = Math.round(rect.width * effectiveScale * (config.dpi === 300 && config.scale === 1 ? Math.min(2, dpiScale * 0.5) : 1));
  const outH = Math.round(rect.height * effectiveScale * (config.dpi === 300 && config.scale === 1 ? Math.min(2, dpiScale * 0.5) : 1));
  const allLayers = flattenLayers(doc.layers);
  const rasterizedLayers: string[] = [];
  const unsupportedFeatures: string[] = [];
  const notes: string[] = [];
  const warnings: ValidationWarning[] = [];

  for (const lyr of allLayers) {
    const hasFx = lyr.fx.blurEnabled || lyr.fx.shadowEnabled || lyr.fx.glowEnabled || (lyr.fx.balRed ?? 0) !== 0 || (lyr.fx.balGreen ?? 0) !== 0 || (lyr.fx.balBlue ?? 0) !== 0;
    if (['png', 'jpg', 'webp', 'tiff', 'psd', 'eps'].includes(config.format)) {
      if (lyr.type !== 'group') rasterizedLayers.push(lyr.name);
    } else if (config.format === 'pdf' && hasFx) {
      rasterizedLayers.push(`${lyr.name} (FX)`);
    }
    if (lyr.blendMode !== 'normal' && config.format === 'eps') {
      unsupportedFeatures.push(`${lyr.name}: blend mode "${lyr.blendMode}" flattened in EPS`);
    }
    if (lyr.type === 'textPath' && config.textHandling === 'curves') {
      notes.push(`"${lyr.name}" flagged for curve/outline flattening.`);
    }
  }

  if (config.format === 'psd') {
    notes.push('Exports REAL multi-layer editable Adobe Photoshop .psd via ag-psd (layer names, opacity, visibility, composite preview).');
  }
  if (config.format === 'eps') {
    unsupportedFeatures.push('EPS Level 2 flattens transparencies and embeds color image preview.');
  }
  if (config.format === 'jpg' || config.format === 'eps') {
    notes.push('Alpha transparency is flattened onto artboard background.');
  }
  if (config.colorSpace === 'CMYK') {
    notes.push('CMYK soft-proof color matrix applied (device ICC profile requires server RIP for press calibration).');
  }
  if (config.format === 'af') {
    notes.push('Lossless unified Symmetry/AF package — preserves all artboards, layers, Pantones, and undo metadata.');
  }
  if (config.includeBleed && config.format === 'pdf') {
    notes.push('Includes 3mm (36px) print bleed box.');
  }
  if (config.cropMarks && config.format === 'pdf') {
    notes.push('Vector corner crop marks drawn into PDF media box.');
  }

  const rawPixels = outW * outH;
  const estMap: Record<ExportConfig['format'], number> = {
    af: JSON.stringify(doc).length,
    svg: Math.max(4000, serializeDocToSvg(doc).length),
    pdf: Math.round(rawPixels * 0.28),
    eps: Math.round(rawPixels * 0.55),
    psd: rawPixels * 3 + 64,
    png: Math.round(rawPixels * 0.65),
    jpg: Math.round(rawPixels * 0.16 * config.quality),
    webp: Math.round(rawPixels * 0.11 * config.quality),
    tiff: rawPixels * 4 + 256,
  };

  return {
    format: config.format,
    scope: config.scope,
    outputWidth: outW,
    outputHeight: outH,
    estimatedBytes: Math.max(512, estMap[config.format]),
    rasterizedLayers: rasterizedLayers.slice(0, 12),
    unsupportedFeatures,
    notes,
    warnings,
  };
}

function buildScopedSvg(doc: ArtboardDoc, rect: ScopeRect, config: ExportConfig): string {
  const full = serializeDocToSvg(doc);
  const patched = full
    .replace(/viewBox="[^"]*"/, `viewBox="${rect.x} ${rect.y} ${rect.width} ${rect.height}"`)
    .replace(/width="[^"]*"/, `width="${Math.round(rect.width)}"`)
    .replace(/height="[^"]*"/, `height="${Math.round(rect.height)}"`);
  return patched.replace(
    '<svg ',
    `<svg data-text-handling="${config.textHandling}" data-color-space="${config.colorSpace}" `
  );
}

async function renderSvgToCanvas(
  doc: ArtboardDoc,
  rect: ScopeRect,
  config: ExportConfig,
  bleedPx = 0,
  flattenBg = true,
  signal?: AbortSignal
): Promise<HTMLCanvasElement> {
  if (signal?.aborted) throw new Error('Export cancelled');
  const svg = buildScopedSvg(doc, rect, config);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('SVG rasterization failed'));
    el.src = url;
  });
  URL.revokeObjectURL(url);
  if (signal?.aborted) throw new Error('Export cancelled');

  const fullW = rect.width + bleedPx * 2;
  const fullH = rect.height + bleedPx * 2;
  const scale = config.scale;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(fullW * scale));
  canvas.height = Math.max(1, Math.round(fullH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.imageSmoothingEnabled = config.resampling !== 'nearest';
  ctx.imageSmoothingQuality = config.resampling === 'bilinear' ? 'medium' : 'high';
  if (config.colorSpace === 'CMYK') {
    ctx.filter = 'saturate(0.88) contrast(0.98)';
  }
  if (flattenBg) {
    ctx.fillStyle = doc.background || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, bleedPx * scale, bleedPx * scale, rect.width * scale, rect.height * scale);
  return canvas;
}

/** Encode uncompressed Baseline RGBA TIFF 6.0 binary (little-endian). */
export function encodeTiffFromCanvas(canvas: HTMLCanvasElement): Blob {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  const w = canvas.width;
  const h = canvas.height;
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const headerSize = 8;
  const numEntries = 10;
  const ifdSize = 2 + numEntries * 12 + 4;
  const bpsOffset = headerSize + ifdSize; // 4 shorts = 8 bytes
  const pixelOffset = bpsOffset + 8;
  const out = new Uint8Array(pixelOffset + rgba.length);
  const dv = new DataView(out.buffer);

  // Little-endian TIFF magic 42
  out[0] = 0x49; out[1] = 0x49;
  dv.setUint16(2, 42, true);
  dv.setUint32(4, headerSize, true);

  let pos = headerSize;
  dv.setUint16(pos, numEntries, true); pos += 2;
  const writeEntry = (tag: number, type: number, count: number, value: number) => {
    dv.setUint16(pos, tag, true);
    dv.setUint16(pos + 2, type, true);
    dv.setUint32(pos + 4, count, true);
    if (type === 3 && count === 1) dv.setUint16(pos + 8, value, true);
    else dv.setUint32(pos + 8, value, true);
    pos += 12;
  };
  writeEntry(256, 4, 1, w);             // ImageWidth
  writeEntry(257, 4, 1, h);             // ImageLength
  writeEntry(258, 3, 4, bpsOffset);     // BitsPerSample (8,8,8,8)
  writeEntry(259, 3, 1, 1);             // Compression = None
  writeEntry(262, 3, 1, 2);             // Photometric = RGB
  writeEntry(273, 4, 1, pixelOffset);   // StripOffsets
  writeEntry(277, 3, 1, 4);             // SamplesPerPixel = 4
  writeEntry(278, 4, 1, h);             // RowsPerStrip
  writeEntry(279, 4, 1, rgba.length);   // StripByteCounts
  writeEntry(338, 3, 1, 2);             // ExtraSamples = Unassociated alpha
  dv.setUint32(pos, 0, true);           // Next IFD = 0

  for (let i = 0; i < 4; i += 1) dv.setUint16(bpsOffset + i * 2, 8, true);
  out.set(rgba, pixelOffset);
  return new Blob([out], { type: 'image/tiff' });
}

/** Encode flattened RGB Adobe Photoshop 8BPS binary preview (.psd). */
export function encodeFlattenedPsdFromCanvas(canvas: HTMLCanvasElement): Blob {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  const w = canvas.width;
  const h = canvas.height;
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const planeSize = w * h;
  const headerLen = 26 + 4 + 4 + 4 + 2; // Header + ColorMode + ImageRes + LayerMask + Compression(0)
  const out = new Uint8Array(headerLen + planeSize * 3);
  const dv = new DataView(out.buffer);

  // "8BPS"
  out[0] = 0x38; out[1] = 0x42; out[2] = 0x50; out[3] = 0x53;
  dv.setUint16(4, 1, false);       // Version 1 (PSD)
  dv.setUint16(12, 3, false);      // 3 channels (RGB)
  dv.setUint32(14, h, false);      // Height
  dv.setUint32(18, w, false);      // Width
  dv.setUint16(22, 8, false);      // 8-bit depth
  dv.setUint16(24, 3, false);      // Color Mode 3 = RGB
  // ColorModeLen (0), ImageResLen (0), LayerMaskLen (0) are already 0
  dv.setUint16(38, 0, false);      // Raw uncompressed pixel data

  let rOff = headerLen;
  let gOff = headerLen + planeSize;
  let bOff = headerLen + planeSize * 2;
  for (let i = 0; i < rgba.length; i += 4) {
    out[rOff++] = rgba[i];
    out[gOff++] = rgba[i + 1];
    out[bOff++] = rgba[i + 2];
  }
  return new Blob([out], { type: 'image/vnd.adobe.photoshop' });
}

export async function performExportDownload(
  doc: ArtboardDoc,
  config: ExportConfig,
  selectedLayer?: LayerNode | null,
  slice?: ExportSlice,
  onProgress?: (p: number) => void,
  signal?: AbortSignal
): Promise<string> {
  const baseName = slice ? `${safeSlug(doc.title)}-${safeSlug(slice.name)}` : safeSlug(doc.title);
  const rect = resolveScopeRect(doc, config, selectedLayer, slice);
  onProgress?.(18);
  if (signal?.aborted) throw new Error('Export cancelled');

  if (config.format === 'af') {
    const pkg = {
      schema: 'symmetry.af/1.0',
      exportedAt: new Date().toISOString(),
      colorSpace: config.colorSpace,
      dpi: config.dpi,
      document: doc,
    };
    const filename = `${baseName}.af`;
    triggerDownload(new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/octet-stream' }), filename);
    onProgress?.(100);
    return filename;
  }

  if (config.format === 'svg') {
    const svg = buildScopedSvg(doc, rect, config);
    const filename = `${baseName}.svg`;
    triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), filename);
    onProgress?.(100);
    return filename;
  }

  const bleedPx = config.format === 'pdf' && config.includeBleed ? 36 : 0;
  const flattenBg = config.format === 'jpg' || config.format === 'pdf' || config.format === 'eps' || config.format === 'psd';
  onProgress?.(45);
  const canvas = await renderSvgToCanvas(doc, rect, config, bleedPx, flattenBg, signal);
  onProgress?.(78);

  if (config.format === 'tiff') {
    const filename = `${baseName}-${config.scale}x.tiff`;
    triggerDownload(encodeTiffFromCanvas(canvas), filename);
    onProgress?.(100);
    return filename;
  }

  if (config.format === 'psd') {
    const filename = `${baseName}-${config.scale}x.psd`;
    const children: PsdLayer[] = [];
    for (const lyr of doc.layers) {
      const lCanvas = document.createElement('canvas');
      const lw = Math.max(1, Math.min(canvas.width, Math.round((lyr.width || doc.width) * config.scale)));
      const lh = Math.max(1, Math.min(canvas.height, Math.round((lyr.height || doc.height) * config.scale)));
      lCanvas.width = lw;
      lCanvas.height = lh;
      const lctx = lCanvas.getContext('2d');
      if (lctx && lyr.type !== 'text') {
        lctx.fillStyle = lyr.fill && lyr.fill !== 'none' ? lyr.fill : 'transparent';
        if (lyr.type === 'ellipse') {
          lctx.beginPath();
          lctx.ellipse(lw / 2, lh / 2, lw / 2, lh / 2, 0, 0, Math.PI * 2);
          lctx.fill();
        } else if (lyr.type === 'rect') {
          lctx.fillRect(0, 0, lw, lh);
        }
      }
      children.push({
        name: lyr.name,
        hidden: !lyr.visible,
        opacity: lyr.opacity,
        left: Math.round((lyr.x - rect.x) * config.scale),
        top: Math.round((lyr.y - rect.y) * config.scale),
        ...(lyr.type === 'text' ? { text: { text: lyr.text || '' } } : { canvas: lCanvas }),
      });
    }
    const psdBuf = writePsd({
      width: canvas.width,
      height: canvas.height,
      canvas,
      children: children.length > 0 ? children : undefined,
    });
    triggerDownload(new Blob([psdBuf], { type: 'image/vnd.adobe.photoshop' }), filename);
    onProgress?.(100);
    return filename;
  }

  if (config.format === 'eps') {
    const w = Math.min(800, canvas.width);
    const h = Math.max(1, Math.round((canvas.height / canvas.width) * w));
    const tiny = document.createElement('canvas');
    tiny.width = w; tiny.height = h;
    const tctx = tiny.getContext('2d')!;
    tctx.drawImage(canvas, 0, 0, w, h);
    const px = tctx.getImageData(0, 0, w, h).data;
    const hex: string[] = [];
    for (let i = 0; i < px.length; i += 4) {
      hex.push(px[i].toString(16).padStart(2, '0') + px[i + 1].toString(16).padStart(2, '0') + px[i + 2].toString(16).padStart(2, '0'));
    }
    const eps = [
      '%!PS-Adobe-3.0 EPSF-3.0',
      `%%BoundingBox: 0 0 ${w} ${h}`,
      `%%Title: (${doc.title})`,
      `%%Creator: Symmetry Studio v1.0 (${config.colorSpace})`,
      '%%EndComments',
      'gsave',
      `${w} ${h} scale`,
      `${w} ${h} 8 [${w} 0 0 -${h} 0 ${h}]`,
      `{currentfile ${w * 3} string readhexstring pop}`,
      'false 3 colorimage',
      hex.join('').replace(/(.{72})/g, '$1\n'),
      'grestore',
      'showpage',
      '%%EOF',
    ].join('\n');
    const filename = `${baseName}.eps`;
    triggerDownload(new Blob([eps], { type: 'application/postscript' }), filename);
    onProgress?.(100);
    return filename;
  }

  if (config.format === 'pdf') {
    const dataUrl = canvas.toDataURL('image/jpeg', Math.max(0.7, config.quality));
    const bin = atob(dataUrl.split(',')[1]);
    const jpgBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) jpgBytes[i] = bin.charCodeAt(i);
    const fullW = rect.width + bleedPx * 2;
    const fullH = rect.height + bleedPx * 2;
    const ptW = Math.round((fullW / config.dpi) * 72 * 100) / 100;
    const ptH = Math.round((fullH / config.dpi) * 72 * 100) / 100;
    const bleedPt = Math.round((bleedPx / config.dpi) * 72 * 100) / 100;

    let cropStream = '';
    if (config.cropMarks && bleedPt > 2) {
      const m = Math.min(18, bleedPt * 0.75);
      cropStream = [
        '0.5 w 0 0 0 RG',
        `${bleedPt} 0 m ${bleedPt} ${m} l S`,
        `0 ${bleedPt} m ${m} ${bleedPt} l S`,
        `${ptW - bleedPt} 0 m ${ptW - bleedPt} ${m} l S`,
        `${ptW} ${bleedPt} m ${ptW - m} ${bleedPt} l S`,
        `${bleedPt} ${ptH} m ${bleedPt} ${ptH - m} l S`,
        `0 ${ptH - bleedPt} m ${m} ${ptH - bleedPt} l S`,
        `${ptW - bleedPt} ${ptH} m ${ptW - bleedPt} ${ptH - m} l S`,
        `${ptW} ${ptH - bleedPt} m ${ptW - m} ${ptH - bleedPt} l S`,
      ].join('\n') + '\n';
    }

    const enc = new TextEncoder();
    const chunks: Uint8Array[] = [];
    const offsets: number[] = [0];
    let cursor = 0;
    const push = (b: Uint8Array) => { chunks.push(b); cursor += b.length; };
    const pushStr = (s: string) => push(enc.encode(s));
    const startObj = (n: number) => { offsets[n] = cursor; pushStr(`${n} 0 obj\n`); };

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    startObj(1); pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    startObj(2); pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    startObj(3); pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
    startObj(4);
    pushStr(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`);
    push(jpgBytes);
    pushStr('\nendstream\nendobj\n');
    const content = `q ${ptW} 0 0 ${ptH} 0 0 cm /Im0 Do Q\n${cropStream}`;
    startObj(5); pushStr(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
    const xrefPos = cursor;
    pushStr('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

    const total = new Uint8Array(cursor);
    let pos = 0;
    for (const c of chunks) { total.set(c, pos); pos += c.length; }
    const filename = `${baseName}${config.includeBleed ? '-print' : ''}.pdf`;
    triggerDownload(new Blob([total], { type: 'application/pdf' }), filename);
    onProgress?.(100);
    return filename;
  }

  // PNG / JPG / WEBP
  const mime = config.format === 'png' ? 'image/png' : config.format === 'jpg' ? 'image/jpeg' : 'image/webp';
  const ext = config.format;
  const filename = `${baseName}-${config.scale}x.${ext}`;
  await new Promise<void>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error(`${ext.toUpperCase()} encode failed`));
        triggerDownload(blob, filename);
        resolve();
      },
      mime,
      config.format === 'png' ? undefined : config.quality
    );
  });
  onProgress?.(100);
  return filename;
}
