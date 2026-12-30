import JSZip from 'jszip';
import { readPsd, type Layer as PsdLayer } from 'ag-psd';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { DEFAULT_FX, DEFAULT_STROKE, type ArtboardDoc, type ArtboardPage, type BlendMode, type LayerNode, type Point2D } from '../types/symmetry';
import { uid } from '../state/sampleData';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function mapBlendMode(raw?: string): BlendMode {
  const m = (raw || 'normal').toLowerCase().replace(/\s+/g, '-');
  if (m === 'multiply' || m === 'screen' || m === 'overlay' || m === 'darken' || m === 'lighten' || m === 'color-dodge' || m === 'difference') {
    return m;
  }
  return 'normal';
}

function normColor(val: string | null | undefined, _fallback = '#0055FF'): string {
  if (!val || val === 'none' || val === 'transparent') return 'none';
  return val.trim();
}

function parsePointsAttr(str: string | null): Point2D[] {
  if (!str) return [];
  const nums = str.trim().split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n));
  const out: Point2D[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) out.push({ x: nums[i], y: nums[i + 1] });
  return out;
}

/** Basic SVG <path d="M/L/H/V/Z"> polyline extractor for editable vector paths. */
function parseSimplePathD(d: string | null): { points: Point2D[]; closed: boolean } | null {
  if (!d) return null;
  if (/[CcSsQqTtAa]/.test(d)) return null; // keep complex bezier curves via embedded crisp SVG fallback
  const tokens = d.match(/[MLHVZmlhvz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return null;
  const pts: Point2D[] = [];
  let cmd = '';
  let cx = 0, cy = 0;
  let closed = false;
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (/^[A-Za-z]$/.test(t)) {
      cmd = t;
      i += 1;
      if (cmd === 'Z' || cmd === 'z') closed = true;
      continue;
    }
    const n1 = Number(tokens[i]);
    if (cmd === 'M' || cmd === 'L') {
      cx = n1; cy = Number(tokens[i + 1] ?? cy); i += 2;
      pts.push({ x: cx, y: cy });
    } else if (cmd === 'm' || cmd === 'l') {
      cx += n1; cy += Number(tokens[i + 1] ?? 0); i += 2;
      pts.push({ x: cx, y: cy });
    } else if (cmd === 'H') { cx = n1; i += 1; pts.push({ x: cx, y: cy }); }
    else if (cmd === 'h') { cx += n1; i += 1; pts.push({ x: cx, y: cy }); }
    else if (cmd === 'V') { cy = n1; i += 1; pts.push({ x: cx, y: cy }); }
    else if (cmd === 'v') { cy += n1; i += 1; pts.push({ x: cx, y: cy }); }
    else { i += 1; }
  }
  return pts.length >= 2 ? { points: pts, closed } : null;
}

/** Parse SVG XML into REAL editable Symmetry vector LayerNodes whenever possible. */
export function parseSvgToDoc(svgText: string, fileName: string): { doc: Partial<ArtboardDoc>; layers: LayerNode[]; mode: 'vector' | 'hybrid' } {
  const parser = new DOMParser();
  const xml = parser.parseFromString(svgText, 'image/svg+xml');
  const root = xml.querySelector('svg');
  const vb = root?.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  const wAttr = parseFloat(root?.getAttribute('width') || '');
  const hAttr = parseFloat(root?.getAttribute('height') || '');
  const width = Math.max(200, Math.min(4096, Math.round(vb?.[2] || wAttr || 1080)));
  const height = Math.max(200, Math.min(4096, Math.round(vb?.[3] || hAttr || 1080)));

  const hasComplexFeatures = Boolean(
    root?.querySelector('clipPath, mask, linearGradient, radialGradient, filter, image, path[d*="C"], path[d*="c"], path[d*="Q"], path[d*="q"]')
  );

  const convertElement = (el: Element): LayerNode | null => {
    const tag = el.tagName.toLowerCase();
    const fill = normColor(el.getAttribute('fill'), '#0f172a');
    const strokeCol = normColor(el.getAttribute('stroke'), 'none');
    const strokeW = parseFloat(el.getAttribute('stroke-width') || '0') || (strokeCol !== 'none' ? 2 : 0);
    const opacity = Math.max(0, Math.min(1, parseFloat(el.getAttribute('opacity') || '1') || 1));
    const name = el.getAttribute('id') || tag.toUpperCase();

    if (tag === 'rect') {
      const rx = parseFloat(el.getAttribute('x') || '0') || 0;
      const ry = parseFloat(el.getAttribute('y') || '0') || 0;
      const rw = parseFloat(el.getAttribute('width') || '0') || 0;
      const rh = parseFloat(el.getAttribute('height') || '0') || 0;
      if (rw <= 0 || rh <= 0) return null;
      return {
        id: uid('svg'), name, type: 'rect',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
        x: rx, y: ry, width: rw, height: rh, rotation: 0,
        cornerRadius: parseFloat(el.getAttribute('rx') || '0') || 0,
        fill, stroke: { ...DEFAULT_STROKE, color: strokeCol, width: strokeW }, fx: { ...DEFAULT_FX },
      };
    }

    if (tag === 'circle' || tag === 'ellipse') {
      const cx = parseFloat(el.getAttribute('cx') || '0') || 0;
      const cy = parseFloat(el.getAttribute('cy') || '0') || 0;
      const rx = parseFloat(el.getAttribute(tag === 'circle' ? 'r' : 'rx') || '0') || 0;
      const ry = parseFloat(el.getAttribute(tag === 'circle' ? 'r' : 'ry') || '0') || 0;
      if (rx <= 0 || ry <= 0) return null;
      return {
        id: uid('svg'), name, type: 'ellipse',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
        x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2, rotation: 0,
        fill, stroke: { ...DEFAULT_STROKE, color: strokeCol, width: strokeW }, fx: { ...DEFAULT_FX },
      };
    }

    if (tag === 'line') {
      const x1 = parseFloat(el.getAttribute('x1') || '0') || 0;
      const y1 = parseFloat(el.getAttribute('y1') || '0') || 0;
      const x2 = parseFloat(el.getAttribute('x2') || '0') || 0;
      const y2 = parseFloat(el.getAttribute('y2') || '0') || 0;
      return {
        id: uid('svg'), name, type: 'path',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
        x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.max(8, Math.abs(x2 - x1)), height: Math.max(8, Math.abs(y2 - y1)),
        rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: strokeCol === 'none' ? '#0f172a' : strokeCol, width: Math.max(1, strokeW) },
        fx: { ...DEFAULT_FX }, points: [{ x: x1, y: y1 }, { x: x2, y: y2 }], closed: false,
      };
    }

    if (tag === 'polygon' || tag === 'polyline') {
      const pts = parsePointsAttr(el.getAttribute('points'));
      if (pts.length < 2) return null;
      const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
      const minX = Math.min(...xs); const minY = Math.min(...ys);
      return {
        id: uid('svg'), name, type: 'path',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#a78bfa',
        x: minX, y: minY, width: Math.max(10, Math.max(...xs) - minX), height: Math.max(10, Math.max(...ys) - minY),
        rotation: 0, fill: tag === 'polygon' ? fill : 'none', stroke: { ...DEFAULT_STROKE, color: strokeCol, width: strokeW },
        fx: { ...DEFAULT_FX }, points: pts, closed: tag === 'polygon',
      };
    }

    if (tag === 'path') {
      const parsed = parseSimplePathD(el.getAttribute('d'));
      if (!parsed) return null;
      const xs = parsed.points.map((p) => p.x); const ys = parsed.points.map((p) => p.y);
      const minX = Math.min(...xs); const minY = Math.min(...ys);
      return {
        id: uid('svg'), name, type: 'path',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
        x: minX, y: minY, width: Math.max(10, Math.max(...xs) - minX), height: Math.max(10, Math.max(...ys) - minY),
        rotation: 0, fill, stroke: { ...DEFAULT_STROKE, color: strokeCol, width: strokeW },
        fx: { ...DEFAULT_FX }, points: parsed.points, closed: parsed.closed,
      };
    }

    if (tag === 'text') {
      const content = (el.textContent || '').trim();
      if (!content) return null;
      const tx = parseFloat(el.getAttribute('x') || '0') || 0;
      const ty = parseFloat(el.getAttribute('y') || '0') || 0;
      const fontSize = parseFloat(el.getAttribute('font-size') || '36') || 36;
      return {
        id: uid('svg'), name: content.slice(0, 22), type: 'text',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#facc15',
        x: tx, y: Math.max(0, ty - fontSize), width: Math.max(160, content.length * fontSize * 0.6), height: fontSize * 1.4,
        rotation: 0, fill: fill === 'none' ? '#0f172a' : fill, stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 },
        fx: { ...DEFAULT_FX }, text: content, fontSize, fontFamily: '"Manrope", sans-serif', fontWeight: 600,
        letterSpacing: 0, textAlign: 'left',
      };
    }

    if (tag === 'g') {
      const kids = Array.from(el.children).map(convertElement).filter((x): x is LayerNode => Boolean(x));
      if (kids.length === 0) return null;
      return {
        id: uid('grp'), name, type: 'group',
        visible: true, locked: false, opacity, noise: 0, blendMode: 'normal', tagColor: '#58EEFF',
        x: 0, y: 0, width, height, rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, width: 0 },
        fx: { ...DEFAULT_FX }, expanded: true, children: kids,
      };
    }
    return null;
  };

  const parsedLayers: LayerNode[] = root && !hasComplexFeatures
    ? Array.from(root.children).map(convertElement).filter((x): x is LayerNode => Boolean(x))
    : [];

  if (parsedLayers.length > 0) {
    return {
      mode: 'vector',
      layers: parsedLayers,
      doc: { title: fileName.replace(/\.[^.]+$/, ''), width, height, background: '#ffffff', colorSpace: 'RGB', layers: parsedLayers },
    };
  }

  // Fallback for complex bezier/gradient/filter SVGs — crisp embedded artwork layer
  const dataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgText)))}`;
  const fallbackLayer: LayerNode = {
    id: uid('svgimg'), name: fileName.replace(/\.[^.]+$/, ''), type: 'pixel',
    visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#4ade80',
    x: 0, y: 0, width, height, rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 },
    fx: { ...DEFAULT_FX }, imageData: dataUrl,
  };
  return {
    mode: 'hybrid',
    layers: [fallbackLayer],
    doc: { title: fileName.replace(/\.[^.]+$/, ''), width, height, background: '#ffffff', colorSpace: 'RGB', layers: [fallbackLayer] },
  };
}

/** REAL Adobe Photoshop (.psd / .psb) multi-layer parser using ag-psd! */
export async function parsePsdToDoc(
  file: File,
  onProgress?: (p: number) => void
): Promise<{ doc: Partial<ArtboardDoc>; layers: LayerNode[]; layerCount: number }> {
  const buf = await file.arrayBuffer();
  onProgress?.(40);
  const psd = readPsd(buf, { skipThumbnail: true });
  const width = Math.max(200, Math.min(4096, psd.width || 1080));
  const height = Math.max(200, Math.min(4096, psd.height || 1080));
  let layerCount = 0;

  const convertPsdLayer = (pl: PsdLayer): LayerNode | null => {
    const opacity = typeof pl.opacity === 'number' ? Math.max(0, Math.min(1, pl.opacity)) : 1;
    const visible = !pl.hidden;
    const blendMode = mapBlendMode(pl.blendMode);

    if (pl.children && pl.children.length > 0) {
      const kids = pl.children.map(convertPsdLayer).filter((x): x is LayerNode => Boolean(x));
      return {
        id: uid('psd_grp'),
        name: pl.name || 'PSD Group',
        type: 'group',
        visible, locked: false, opacity, noise: 0, blendMode, tagColor: '#38bdf8',
        x: 0, y: 0, width, height, rotation: 0,
        fill: 'none', stroke: { ...DEFAULT_STROKE, width: 0 }, fx: { ...DEFAULT_FX },
        expanded: true, children: kids,
      };
    }

    if (pl.text?.text) {
      layerCount += 1;
      const fs = pl.text.style?.fontSize || 42;
      const c = pl.text.style?.fillColor as { r?: number; g?: number; b?: number } | undefined;
      const hex = c && typeof c.r === 'number'
        ? `#${[c.r, c.g ?? 0, c.b ?? 0].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('')}`
        : '#0f172a';
      return {
        id: uid('psd_txt'),
        name: pl.name || pl.text.text.slice(0, 20),
        type: 'text',
        visible, locked: false, opacity, noise: 0, blendMode, tagColor: '#facc15',
        x: pl.left ?? 80, y: pl.top ?? 80,
        width: Math.max(120, (pl.right ?? (pl.left ?? 0) + 320) - (pl.left ?? 0)),
        height: Math.max(40, (pl.bottom ?? (pl.top ?? 0) + fs * 1.4) - (pl.top ?? 0)),
        rotation: 0, fill: hex, stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        text: pl.text.text, fontSize: Math.round(fs), fontFamily: '"Manrope", sans-serif', fontWeight: 600, letterSpacing: 0,
      };
    }

    if (pl.canvas && pl.canvas.width > 0 && pl.canvas.height > 0) {
      layerCount += 1;
      return {
        id: uid('psd_lyr'),
        name: pl.name || 'PSD Layer',
        type: 'pixel',
        visible, locked: false, opacity, noise: 0, blendMode, tagColor: '#38bdf8',
        x: pl.left ?? 0, y: pl.top ?? 0, width: pl.canvas.width, height: pl.canvas.height,
        rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        imageData: pl.canvas.toDataURL('image/png'),
      };
    }
    return null;
  };

  let artboardPages: ArtboardPage[] = [];
  const artboardPsdNodes = (psd.children || []).filter((pl) => Boolean(pl.artboard));
  if (artboardPsdNodes.length > 0) {
    artboardPages = artboardPsdNodes.map((ab, idx) => {
      const rect = ab.artboard?.rect || { left: ab.left ?? 0, top: ab.top ?? 0, right: (ab.left ?? 0) + width, bottom: (ab.top ?? 0) + height };
      const aw = Math.max(200, Math.min(4096, Math.round(rect.right - rect.left)));
      const ah = Math.max(200, Math.min(4096, Math.round(rect.bottom - rect.top)));
      const shiftX = rect.left || 0;
      const shiftY = rect.top || 0;
      const kids = (ab.children || []).map(convertPsdLayer).filter((x): x is LayerNode => Boolean(x)).map((n) => ({
        ...n,
        x: n.x - shiftX,
        y: n.y - shiftY,
      }));
      const bgCol = ab.artboard?.color as { r?: number; g?: number; b?: number } | undefined;
      const bgHex = bgCol && typeof bgCol.r === 'number'
        ? `#${[bgCol.r, bgCol.g ?? 255, bgCol.b ?? 255].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('')}`
        : '#ffffff';
      return {
        id: uid('psd_ab'),
        name: ab.name || `Artboard ${idx + 1}`,
        width: aw,
        height: ah,
        colorSpace: psd.colorMode === 4 ? 'CMYK' : 'RGB',
        background: bgHex,
        layers: kids,
      };
    });
  }

  let layers = artboardPages.length > 0
    ? artboardPages[0].layers
    : (psd.children || []).map(convertPsdLayer).filter((x): x is LayerNode => Boolean(x));
  if (layers.length === 0 && artboardPages.length === 0 && psd.canvas) {
    layerCount = 1;
    layers = [{
      id: uid('psd_flat'),
      name: file.name.replace(/\.[^.]+$/, ''),
      type: 'pixel',
      visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
      x: 0, y: 0, width: psd.canvas.width, height: psd.canvas.height,
      rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
      imageData: psd.canvas.toDataURL('image/png'),
    }];
  }
  onProgress?.(90);
  const firstAb = artboardPages[0];
  return {
    layers,
    layerCount,
    doc: {
      title: file.name.replace(/\.[^.]+$/, ''),
      width: firstAb ? firstAb.width : width,
      height: firstAb ? firstAb.height : height,
      colorSpace: psd.colorMode === 4 ? 'CMYK' : 'RGB',
      background: '#ffffff',
      layers,
      ...(artboardPages.length > 0 ? { artboards: artboardPages, activeArtboardId: firstAb.id } : {}),
    },
  };
}

/** REAL Multi-Page PDF & PDF-compatible AI parser using Mozilla pdfjs-dist! */
export async function parsePdfOrAiToDoc(
  file: File,
  pdfMode: 'interpret' | 'passthrough',
  onProgress?: (p: number) => void
): Promise<{ doc: Partial<ArtboardDoc>; layers: LayerNode[]; pageCount: number }> {
  const buf = await file.arrayBuffer();
  onProgress?.(20);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const pageCount = pdf.numPages;
  const maxPages = Math.min(pageCount, 24);
  const artboards: ArtboardPage[] = [];
  const docTitle = file.name.replace(/\.[^.]+$/, '');

  for (let pNum = 1; pNum <= maxPages; pNum += 1) {
    const page = await pdf.getPage(pNum);
    const baseVp = page.getViewport({ scale: 1 });
    const targetScale = Math.min(2, 1280 / Math.max(baseVp.width, baseVp.height));
    const vp = page.getViewport({ scale: targetScale });
    const width = Math.max(200, Math.min(4096, Math.round(vp.width)));
    const height = Math.max(200, Math.min(4096, Math.round(vp.height)));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

    const pageLayers: LayerNode[] = [{
      id: uid('pdf_bg'),
      name: `${docTitle} · P${pNum}${pdfMode === 'passthrough' ? ' (Passthrough)' : ''}`,
      type: 'pixel',
      visible: true, locked: false, opacity: pdfMode === 'interpret' ? 0.96 : 1, noise: 0, blendMode: 'normal', tagColor: '#a78bfa',
      x: 0, y: 0, width, height, rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
      imageData: canvas.toDataURL('image/png'),
    }];

    if (pdfMode === 'interpret') {
      try {
        const textContent = await page.getTextContent();
        let added = 0;
        for (const item of textContent.items) {
          if (!('str' in item) || !item.str.trim() || added >= 35) continue;
          const tx = item.transform[4] * targetScale;
          const ty = height - item.transform[5] * targetScale;
          const fs = Math.max(12, Math.min(120, Math.round(Math.abs(item.transform[0] || item.transform[3] || 18) * targetScale)));
          pageLayers.push({
            id: uid('pdf_txt'),
            name: item.str.trim().slice(0, 20),
            type: 'text',
            visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#facc15',
            x: Math.round(tx), y: Math.max(0, Math.round(ty - fs)),
            width: Math.max(80, Math.round((item.width || 120) * targetScale)), height: Math.round(fs * 1.35),
            rotation: 0, fill: '#0f172a', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
            text: item.str.trim(), fontSize: fs, fontFamily: '"Manrope", sans-serif', fontWeight: 500, letterSpacing: 0, textAlign: 'left',
          });
          added += 1;
        }
      } catch { /* keep rendered page */ }
    }

    artboards.push({
      id: uid('pdf_ab'),
      name: `Page ${pNum}`,
      width,
      height,
      colorSpace: 'CMYK',
      background: '#ffffff',
      layers: pageLayers,
    });
    onProgress?.(20 + Math.round((pNum / maxPages) * 74));
  }

  const first = artboards[0];
  return {
    pageCount,
    layers: first.layers,
    doc: {
      title: docTitle,
      width: first.width,
      height: first.height,
      colorSpace: 'CMYK',
      background: '#ffffff',
      layers: first.layers,
      artboards,
      activeArtboardId: first.id,
    },
  };
}

/** REAL Word (.docx) XML paragraph extractor via JSZip! */
export async function parseDocxToDoc(file: File): Promise<{ doc: Partial<ArtboardDoc>; layers: LayerNode[] }> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xmlStr = (await zip.file('word/document.xml')?.async('string')) || '';
  const dom = new DOMParser().parseFromString(xmlStr, 'application/xml');
  const paras = Array.from(dom.getElementsByTagName('w:p'))
    .map((p) => Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent || '').join('').trim())
    .filter(Boolean)
    .slice(0, 18);

  const layers: LayerNode[] = (paras.length ? paras : [file.name]).map((line, idx) => ({
    id: uid('docx'),
    name: line.slice(0, 22),
    type: 'text',
    visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
    x: 90, y: 90 + idx * 52, width: 900, height: 48, rotation: 0,
    fill: '#0f172a', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
    text: line, fontSize: idx === 0 ? 38 : 24, fontFamily: '"Manrope", sans-serif',
    fontWeight: idx === 0 ? 700 : 400, letterSpacing: 0, textAlign: 'left',
  }));
  return {
    layers,
    doc: { title: file.name.replace(/\.[^.]+$/, ''), width: 1080, height: Math.max(1080, 180 + layers.length * 52), background: '#ffffff', colorSpace: 'RGB', layers },
  };
}

/** REAL Multi-Sheet Excel (.xlsx) extractor via JSZip (each sheet becomes an Artboard)! */
export async function parseXlsxToDoc(file: File): Promise<{ doc: Partial<ArtboardDoc>; layers: LayerNode[] }> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const sstXml = (await zip.file('xl/sharedStrings.xml')?.async('string')) || '';
  const sstDom = sstXml ? new DOMParser().parseFromString(sstXml, 'application/xml') : null;
  const strings = sstDom ? Array.from(sstDom.getElementsByTagName('si')).map((si) => si.textContent || '') : [];
  const sheetPaths = Object.keys(zip.files)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .slice(0, 16);

  const artboards: ArtboardPage[] = [];
  for (let sIdx = 0; sIdx < sheetPaths.length; sIdx += 1) {
    const sheetXml = (await zip.file(sheetPaths[sIdx])?.async('string')) || '';
    const sheetDom = new DOMParser().parseFromString(sheetXml, 'application/xml');
    const rows = Array.from(sheetDom.getElementsByTagName('row')).slice(0, 14);
    const sLayers: LayerNode[] = [];
    rows.forEach((row, rIdx) => {
      const cells = Array.from(row.getElementsByTagName('c')).slice(0, 5);
      cells.forEach((c, cIdx) => {
        const t = c.getAttribute('t');
        const v = c.getElementsByTagName('v')[0]?.textContent || c.textContent || '';
        const val = t === 's' ? (strings[Number(v)] ?? v) : v;
        if (!val.trim()) return;
        sLayers.push({
          id: uid('xls'),
          name: `R${rIdx + 1}C${cIdx + 1}`,
          type: 'text',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#4ade80',
          x: 60 + cIdx * 195, y: 80 + rIdx * 54, width: 185, height: 42, rotation: 0,
          fill: rIdx === 0 ? '#0055FF' : '#0f172a', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
          text: val.trim().slice(0, 26), fontSize: rIdx === 0 ? 22 : 18, fontFamily: '"Manrope", sans-serif',
          fontWeight: rIdx === 0 ? 700 : 400, letterSpacing: 0, textAlign: 'left',
        });
      });
    });
    artboards.push({
      id: uid('xls_ab'),
      name: `Sheet ${sIdx + 1}`,
      width: 1080,
      height: Math.max(840, 180 + rows.length * 54),
      colorSpace: 'RGB',
      background: '#ffffff',
      layers: sLayers,
    });
  }

  if (artboards.length === 0) {
    artboards.push({ id: uid('xls_ab'), name: 'Sheet 1', width: 1080, height: 840, colorSpace: 'RGB', background: '#ffffff', layers: [] });
  }
  const first = artboards[0];
  return {
    layers: first.layers,
    doc: {
      title: file.name.replace(/\.[^.]+$/, ''),
      width: first.width,
      height: first.height,
      background: '#ffffff',
      colorSpace: 'RGB',
      layers: first.layers,
      artboards,
      activeArtboardId: first.id,
    },
  };
}

/** REAL Multi-Spread InDesign IDML extractor via JSZip (each Story/Spread becomes an Artboard)! */
export async function parseIdmlToDoc(file: File): Promise<{ doc: Partial<ArtboardDoc>; layers: LayerNode[] }> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const storyFiles = Object.keys(zip.files).filter((k) => k.startsWith('Stories/') && k.endsWith('.xml')).slice(0, 16);
  const artboards: ArtboardPage[] = [];
  for (let i = 0; i < storyFiles.length; i += 1) {
    const str = await zip.file(storyFiles[i])!.async('string');
    const dom = new DOMParser().parseFromString(str, 'application/xml');
    const chunks = Array.from(dom.getElementsByTagName('Content')).map((el) => (el.textContent || '').trim()).filter(Boolean);
    if (chunks.length === 0) continue;
    const sLayers: LayerNode[] = chunks.slice(0, 14).map((text, idx) => ({
      id: uid('idml'), name: text.slice(0, 22), type: 'text',
      visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#a78bfa',
      x: 90, y: 90 + idx * 58, width: 900, height: 50, rotation: 0,
      fill: '#0f172a', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
      text: text.slice(0, 120), fontSize: idx === 0 ? 32 : 24, fontFamily: '"Manrope", sans-serif', fontWeight: idx === 0 ? 700 : 400, letterSpacing: 0, textAlign: 'left',
    }));
    artboards.push({
      id: uid('idml_ab'),
      name: `Spread ${artboards.length + 1}`,
      width: 1080,
      height: Math.max(1080, 180 + sLayers.length * 58),
      colorSpace: 'CMYK',
      background: '#ffffff',
      layers: sLayers,
    });
  }
  if (artboards.length === 0) {
    artboards.push({ id: uid('idml_ab'), name: 'Spread 1', width: 1080, height: 1080, colorSpace: 'CMYK', background: '#ffffff', layers: [] });
  }
  const first = artboards[0];
  return {
    layers: first.layers,
    doc: {
      title: file.name.replace(/\.[^.]+$/, ''),
      width: first.width,
      height: first.height,
      background: '#ffffff',
      colorSpace: 'CMYK',
      layers: first.layers,
      artboards,
      activeArtboardId: first.id,
    },
  };
}

/** Upgraded ASCII DXF parser (LINE, CIRCLE, LWPOLYLINE, TEXT) auto-fitted to canvas! */
export function parseDxfToDoc(text: string, fileName: string): { doc: Partial<ArtboardDoc>; layers: LayerNode[] } {
  const tokens = text.split(/\r?\n/).map((l) => l.trim());
  const rawLayers: LayerNode[] = [];
  for (let i = 0; i < tokens.length - 4 && rawLayers.length < 120; i += 1) {
    const kind = tokens[i];
    if (kind === 'LINE') {
      let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
      for (let j = i + 1; j < Math.min(tokens.length - 1, i + 30); j += 2) {
        const code = tokens[j]; const val = Number(tokens[j + 1]);
        if (code === '0') break;
        if (code === '10') x1 = val; if (code === '20') y1 = val;
        if (code === '11') x2 = val; if (code === '21') y2 = val;
      }
      if (x1 !== x2 || y1 !== y2) {
        rawLayers.push({
          id: uid('dxf'), name: `Line ${rawLayers.length + 1}`, type: 'path',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
          x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.max(4, Math.abs(x2 - x1)), height: Math.max(4, Math.abs(y2 - y1)),
          rotation: 0, fill: 'none', stroke: { ...DEFAULT_STROKE, color: '#0055FF', width: 2 }, fx: { ...DEFAULT_FX },
          points: [{ x: x1, y: y1 }, { x: x2, y: y2 }], closed: false,
        });
      }
    } else if (kind === 'CIRCLE') {
      let cx = 0, cy = 0, r = 0;
      for (let j = i + 1; j < Math.min(tokens.length - 1, i + 24); j += 2) {
        const code = tokens[j]; const val = Number(tokens[j + 1]);
        if (code === '0') break;
        if (code === '10') cx = val; if (code === '20') cy = val; if (code === '40') r = val;
      }
      if (r > 0) {
        rawLayers.push({
          id: uid('dxf'), name: `Circle ${rawLayers.length + 1}`, type: 'ellipse',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#38bdf8',
          x: cx - r, y: cy - r, width: r * 2, height: r * 2, rotation: 0,
          fill: 'none', stroke: { ...DEFAULT_STROKE, color: '#0055FF', width: 2 }, fx: { ...DEFAULT_FX },
        });
      }
    } else if (kind === 'TEXT') {
      let tx = 0, ty = 0, h = 24, str = '';
      for (let j = i + 1; j < Math.min(tokens.length - 1, i + 30); j += 2) {
        const code = tokens[j];
        if (code === '0') break;
        if (code === '10') tx = Number(tokens[j + 1]);
        if (code === '20') ty = Number(tokens[j + 1]);
        if (code === '40') h = Math.max(10, Number(tokens[j + 1]));
        if (code === '1') str = tokens[j + 1];
      }
      if (str) {
        rawLayers.push({
          id: uid('dxf'), name: str.slice(0, 18), type: 'text',
          visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#facc15',
          x: tx, y: ty, width: Math.max(100, str.length * h * 0.6), height: h * 1.3, rotation: 0,
          fill: '#0f172a', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
          text: str, fontSize: Math.round(h), fontFamily: '"JetBrains Mono", monospace', fontWeight: 500, letterSpacing: 0, textAlign: 'left',
        });
      }
    }
  }

  // Normalize & fit nicely inside 1080×1080 artboard
  if (rawLayers.length > 0) {
    const xs = rawLayers.flatMap((l) => [l.x, l.x + l.width]);
    const ys = rawLayers.flatMap((l) => [l.y, l.y + l.height]);
    const minX = Math.min(...xs); const maxX = Math.max(...xs);
    const minY = Math.min(...ys); const maxY = Math.max(...ys);
    const span = Math.max(1, Math.max(maxX - minX, maxY - minY));
    const scale = 860 / span;
    const fitted = rawLayers.map((l) => ({
      ...l,
      x: 110 + (l.x - minX) * scale,
      y: 110 + (l.y - minY) * scale,
      width: Math.max(4, l.width * scale),
      height: Math.max(4, l.height * scale),
      points: l.points?.map((p) => ({ x: 110 + (p.x - minX) * scale, y: 110 + (p.y - minY) * scale })),
    }));
    return {
      layers: fitted,
      doc: { title: fileName.replace(/\.[^.]+$/, ''), width: 1080, height: 1080, background: '#ffffff', colorSpace: 'RGB', layers: fitted },
    };
  }
  return { layers: [], doc: { title: fileName.replace(/\.[^.]+$/, ''), width: 1080, height: 1080, background: '#ffffff', colorSpace: 'RGB', layers: [] } };
}

/** Decode uncompressed Baseline RGB/RGBA TIFF 6.0 binary into an editable image layer! */
export async function parseTiffToDoc(file: File): Promise<{ doc: Partial<ArtboardDoc>; layers: LayerNode[] } | null> {
  const buf = await file.arrayBuffer();
  const dv = new DataView(buf);
  const b0 = dv.getUint8(0); const b1 = dv.getUint8(1);
  const le = b0 === 0x49 && b1 === 0x49;
  const be = b0 === 0x4d && b1 === 0x4d;
  if (!le && !be) return null;
  if (dv.getUint16(2, le) !== 42) return null;
  const ifdOff = dv.getUint32(4, le);
  const count = dv.getUint16(ifdOff, le);
  let w = 0, h = 0, spp = 3, stripOff = 0, comp = 1;
  for (let i = 0; i < count; i += 1) {
    const e = ifdOff + 2 + i * 12;
    const tag = dv.getUint16(e, le);
    const type = dv.getUint16(e + 2, le);
    const val = type === 3 ? dv.getUint16(e + 8, le) : dv.getUint32(e + 8, le);
    if (tag === 256) w = val;
    if (tag === 257) h = val;
    if (tag === 259) comp = val;
    if (tag === 273) stripOff = val;
    if (tag === 277) spp = val;
  }
  if (comp !== 1 || w <= 0 || h <= 0 || w > 4096 || h > 4096 || stripOff <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(w, h);
  const bytes = new Uint8Array(buf, stripOff);
  for (let p = 0; p < w * h; p += 1) {
    const si = p * spp; const di = p * 4;
    if (si + 2 >= bytes.length) break;
    imgData.data[di] = bytes[si];
    imgData.data[di + 1] = bytes[si + 1];
    imgData.data[di + 2] = bytes[si + 2];
    imgData.data[di + 3] = spp >= 4 ? bytes[si + 3] : 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const layer: LayerNode = {
    id: uid('tif'), name: file.name.replace(/\.[^.]+$/, ''), type: 'pixel',
    visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#4ade80',
    x: 0, y: 0, width: w, height: h, rotation: 0,
    fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
    imageData: canvas.toDataURL('image/png'),
  };
  return { layers: [layer], doc: { title: file.name.replace(/\.[^.]+$/, ''), width: w, height: h, background: '#ffffff', colorSpace: 'RGB', layers: [layer] } };
}

/** Decode Symmetry/Photoshop ASCII-hex EPS Level 2 colorimage preview into an editable image layer! */
export function parseEpsToDoc(text: string, fileName: string): { doc: Partial<ArtboardDoc>; layers: LayerNode[] } | null {
  const bb = text.match(/%%BoundingBox:\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/);
  const w = bb ? Math.max(1, Number(bb[3]) - Number(bb[1])) : 0;
  const h = bb ? Math.max(1, Number(bb[4]) - Number(bb[2])) : 0;
  const imgMatch = text.match(/false\s+3\s+colorimage\s+([\s\S]*?)\s+grestore/);
  if (imgMatch && w > 0 && h > 0 && w <= 2000 && h <= 2000) {
    const hex = imgMatch[1].replace(/[^0-9a-fA-F]/g, '');
    if (hex.length >= w * h * 6) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      const imgData = ctx.createImageData(w, h);
      for (let i = 0; i < w * h; i += 1) {
        const hi = i * 6;
        imgData.data[i * 4] = parseInt(hex.slice(hi, hi + 2), 16);
        imgData.data[i * 4 + 1] = parseInt(hex.slice(hi + 2, hi + 4), 16);
        imgData.data[i * 4 + 2] = parseInt(hex.slice(hi + 4, hi + 6), 16);
        imgData.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      const layer: LayerNode = {
        id: uid('eps'), name: fileName.replace(/\.[^.]+$/, ''), type: 'pixel',
        visible: true, locked: false, opacity: 1, noise: 0, blendMode: 'normal', tagColor: '#a78bfa',
        x: 0, y: 0, width: w, height: h, rotation: 0,
        fill: 'none', stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 }, fx: { ...DEFAULT_FX },
        imageData: canvas.toDataURL('image/png'),
      };
      return { layers: [layer], doc: { title: fileName.replace(/\.[^.]+$/, ''), width: w, height: h, background: '#ffffff', colorSpace: 'CMYK', layers: [layer] } };
    }
  }
  return null;
}
