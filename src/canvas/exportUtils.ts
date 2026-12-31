import type { ArtboardDoc } from '../types/symmetry';
import { serializeDocToSvg } from './svgHelpers';

function safeSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'symmetry-design';
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAsSvg(doc: ArtboardDoc) {
  const svg = serializeDocToSvg(doc);
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${safeSlug(doc.title)}.svg`);
}

export function exportAsJson(doc: ArtboardDoc) {
  const json = JSON.stringify(doc, null, 2);
  triggerDownload(new Blob([json], { type: 'application/json;charset=utf-8' }), `${safeSlug(doc.title)}.symmetry.json`);
}

export async function exportAsRaster(
  doc: ArtboardDoc,
  format: 'png' | 'jpeg' | 'webp',
  scale = 2
): Promise<void> {
  const svg = serializeDocToSvg(doc);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = url;
  });
  URL.revokeObjectURL(url);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(doc.width * scale);
  canvas.height = Math.round(doc.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  if (format === 'jpeg') {
    ctx.fillStyle = !doc.background || doc.background === 'transparent' ? '#ffffff' : doc.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
  const ext = format === 'jpeg' ? 'jpg' : format;
  await new Promise<void>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          triggerDownload(blob, `${safeSlug(doc.title)}-${scale}x.${ext}`);
          resolve();
        } else {
          reject(new Error(`${format.toUpperCase()} encode failed`));
        }
      },
      mime,
      format === 'png' ? undefined : 0.92
    );
  });
}

export function exportAsPng(doc: ArtboardDoc, scale = 2): Promise<void> {
  return exportAsRaster(doc, 'png', scale);
}

/** Lightweight EPS Level 2 preview wrapper for print compatibility. */
export async function exportAsEps(doc: ArtboardDoc): Promise<void> {
  const svg = serializeDocToSvg(doc);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = url;
  });
  URL.revokeObjectURL(url);

  const w = Math.min(800, doc.width);
  const h = Math.round((doc.height / doc.width) * w);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = doc.background || '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const hexLines: string[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    hexLines.push(
      pixels[i].toString(16).padStart(2, '0') +
      pixels[i + 1].toString(16).padStart(2, '0') +
      pixels[i + 2].toString(16).padStart(2, '0')
    );
  }
  const eps = [
    '%!PS-Adobe-3.0 EPSF-3.0',
    `%%BoundingBox: 0 0 ${w} ${h}`,
    `%%Title: (${doc.title})`,
    '%%Creator: Symmetry Studio',
    '%%EndComments',
    'gsave',
    `${w} ${h} scale`,
    `${w} ${h} 8 [${w} 0 0 -${h} 0 ${h}]`,
    `{currentfile ${w * 3} string readhexstring pop}`,
    'false 3 colorimage',
    hexLines.join('').replace(/(.{72})/g, '$1\n'),
    'grestore',
    'showpage',
    '%%EOF',
  ].join('\n');
  triggerDownload(new Blob([eps], { type: 'application/postscript' }), `${safeSlug(doc.title)}.eps`);
}

/** Pure-TS print-ready PDF 1.4 generator embedding a crisp JPEG raster of the artboard. */
export async function exportAsPdf(doc: ArtboardDoc, includeBleedPx = 36): Promise<void> {
  const svg = serializeDocToSvg(doc);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = url;
  });
  URL.revokeObjectURL(url);

  const scale = 2;
  const fullW = doc.width + includeBleedPx * 2;
  const fullH = doc.height + includeBleedPx * 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(fullW * scale);
  canvas.height = Math.round(fullH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  ctx.fillStyle = doc.background || '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, includeBleedPx * scale, includeBleedPx * scale, doc.width * scale, doc.height * scale);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const binStr = atob(dataUrl.split(',')[1]);
  const jpgBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) jpgBytes[i] = binStr.charCodeAt(i);

  const ptW = Math.round((fullW / 300) * 72 * 100) / 100;
  const ptH = Math.round((fullH / 300) * 72 * 100) / 100;
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const push = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (s: string) => push(enc.encode(s));

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const startObj = (n: number) => { offsets[n] = cursor; pushStr(`${n} 0 obj\n`); };

  startObj(1); pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2); pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  startObj(3); pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
  startObj(4);
  pushStr(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`);
  push(jpgBytes);
  pushStr('\nendstream\nendobj\n');

  const content = `q ${ptW} 0 0 ${ptH} 0 0 cm /Im0 Do Q\n`;
  startObj(5); pushStr(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

  const xrefPos = cursor;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const total = new Uint8Array(cursor);
  let pos = 0;
  for (const c of chunks) { total.set(c, pos); pos += c.length; }
  triggerDownload(new Blob([total], { type: 'application/pdf' }), `${safeSlug(doc.title)}-print.pdf`);
}
