import type { ArtboardDoc, LayerNode } from '../types/symmetry';

export function starPolygonPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  points = 5,
  innerRatio = 0.42
): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const verts: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const scale = i % 2 === 0 ? 1 : innerRatio;
    const px = cx + Math.cos(angle) * rx * scale;
    const py = cy + Math.sin(angle) * ry * scale;
    verts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return verts.join(' ');
}

export function smoothPathD(points: { x: number; y: number }[], closed = false): string {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}${closed ? ' Z' : ''}`;
  }
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2;
    const yc = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)} ${xc.toFixed(2)} ${yc.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  if (closed) d += ' Z';
  return d;
}

export function arcPathD(cx: number, cy: number, radius: number, spanDeg = 210): string {
  const halfRad = (Math.min(350, Math.max(40, spanDeg)) / 2) * (Math.PI / 180);
  const startAngle = -Math.PI / 2 - halfRad;
  const endAngle = -Math.PI / 2 + halfRad;
  const sx = cx + Math.cos(startAngle) * radius;
  const sy = cy + Math.sin(startAngle) * radius;
  const ex = cx + Math.cos(endAngle) * radius;
  const ey = cy + Math.sin(endAngle) * radius;
  const largeArc = spanDeg > 180 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

export function getLayerTransform(layer: LayerNode): string {
  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;
  const parts: string[] = [];
  if (layer.rotation) {
    parts.push(`rotate(${layer.rotation} ${cx} ${cy})`);
  }
  if (layer.flipX || layer.flipY) {
    const sx = layer.flipX ? -1 : 1;
    const sy = layer.flipY ? -1 : 1;
    parts.push(`translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`);
  }
  if (layer.skewX || layer.skewY) {
    const kx = layer.skewX ?? 0;
    const ky = layer.skewY ?? 0;
    parts.push(`translate(${cx} ${cy}) skewX(${kx}) skewY(${ky}) translate(${-cx} ${-cy})`);
  }
  return parts.join(' ');
}

export function getLayerBounds(layer: LayerNode): { x: number; y: number; width: number; height: number } {
  if (layer.type === 'path' && layer.points && layer.points.length > 0) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of layer.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      x: minX,
      y: minY,
      width: Math.max(16, maxX - minX),
      height: Math.max(16, maxY - minY),
    };
  }
  return { x: layer.x, y: layer.y, width: layer.width, height: layer.height };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function applyTextCase(text: string, mode?: 'none' | 'upper' | 'lower' | 'title'): string {
  if (!mode || mode === 'none') return text;
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  return text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

export function buildFxFilterList(fx: LayerNode['fx'], noise = 0, includeNoiseId?: string): string[] {
  const parts: string[] = [];
  if (fx.shadowEnabled) {
    parts.push(`drop-shadow(${fx.shadowX}px ${fx.shadowY}px ${fx.shadowBlur}px ${fx.shadowColor})`);
  }
  if (fx.glowEnabled) {
    parts.push(`drop-shadow(0 0 ${fx.glowBlur}px ${fx.glowColor})`);
  }
  if (fx.blurEnabled) {
    parts.push(`blur(${fx.blurRadius}px)`);
  }
  if (fx.brightness !== undefined && fx.brightness !== 100) parts.push(`brightness(${fx.brightness}%)`);
  if (fx.contrast !== undefined && fx.contrast !== 100) parts.push(`contrast(${fx.contrast}%)`);
  if (fx.saturate !== undefined && fx.saturate !== 100) parts.push(`saturate(${fx.saturate}%)`);
  if (fx.hueRotate !== undefined && fx.hueRotate !== 0) parts.push(`hue-rotate(${fx.hueRotate}deg)`);
  if (fx.sepia && fx.sepia > 0) parts.push(`sepia(${fx.sepia}%)`);
  if (fx.grayscale && fx.grayscale > 0) parts.push(`grayscale(${fx.grayscale}%)`);
  if (fx.invert && fx.invert > 0) parts.push(`invert(${fx.invert}%)`);
  if (includeNoiseId && noise > 0.01) parts.push(`url(#${includeNoiseId})`);
  return parts;
}

export function serializeDocToSvg(doc: ArtboardDoc): string {
  const defs: string[] = [];

  const renderNode = (node: LayerNode): string => {
    if (!node.visible) return '';
    const tf = getLayerTransform(node);
    const filterParts = buildFxFilterList(node.fx, node.noise);
    let maskAttr = '';
    if (node.opacityGradient?.enabled) {
      const gid = `opg_${node.id}`;
      const mid = `opm_${node.id}`;
      const rad = (node.opacityGradient.angle * Math.PI) / 180;
      const x2 = Math.round(50 + 50 * Math.cos(rad));
      const y2 = Math.round(50 + 50 * Math.sin(rad));
      defs.push(
        `<linearGradient id="${gid}" x1="0%" y1="0%" x2="${x2}%" y2="${y2}%"><stop offset="0%" stop-color="#fff" stop-opacity="${(node.opacityGradient.startOpacity / 100).toFixed(2)}"/><stop offset="100%" stop-color="#fff" stop-opacity="${(node.opacityGradient.endOpacity / 100).toFixed(2)}"/></linearGradient>`
      );
      defs.push(`<mask id="${mid}"><rect x="-200" y="-200" width="${doc.width + 400}" height="${doc.height + 400}" fill="url(#${gid})"/></mask>`);
      maskAttr = ` mask="url(#${mid})"`;
    }
    const style = `mix-blend-mode:${node.blendMode};${filterParts.length ? `filter:${filterParts.join(' ')};` : ''}`;
    const strokeDash = node.stroke.dashed ? ` stroke-dasharray="${Math.max(6, node.stroke.width * 3)} ${Math.max(6, node.stroke.width * 2.5)}"` : '';
    const strokeAttrs = `stroke="${node.stroke.color}" stroke-width="${node.stroke.width}" stroke-linecap="${node.stroke.cap}" stroke-linejoin="${node.stroke.join}"${strokeDash}`;
    const common = `opacity="${node.opacity}"${maskAttr}${tf ? ` transform="${tf}"` : ''} style="${style}"`;

    let fillVal = node.fill;
    if (node.fillGradient) {
      const g = node.fillGradient;
      const fgid = `fg_${node.id}`;
      const stops: { color: string; offset: number; opacity?: number }[] = (g.stops && g.stops.length >= 2 ? g.stops : [{ color: g.from, offset: 0, opacity: 100 }, { color: g.to, offset: 100, opacity: 100 }])
        .slice()
        .sort((a, b) => a.offset - b.offset);
      const stopsXml = stops
        .map((s) => `<stop offset="${s.offset}%" stop-color="${s.color}" stop-opacity="${((s.opacity ?? 100) / 100).toFixed(2)}"/>`)
        .join('');
      if (g.type === 'radial') {
        defs.push(`<radialGradient id="${fgid}" cx="50%" cy="50%" r="65%">${stopsXml}</radialGradient>`);
      } else {
        const rad = (g.angle * Math.PI) / 180;
        const x1 = Math.round(50 - 50 * Math.cos(rad));
        const y1 = Math.round(50 - 50 * Math.sin(rad));
        const x2 = Math.round(50 + 50 * Math.cos(rad));
        const y2 = Math.round(50 + 50 * Math.sin(rad));
        defs.push(`<linearGradient id="${fgid}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stopsXml}</linearGradient>`);
      }
      fillVal = `url(#${fgid})`;
    }

    if (node.type === 'group') {
      const inner = (node.children || []).map(renderNode).join('\n');
      return `<g id="${node.id}" ${common}>\n${inner}\n</g>`;
    }
    if (node.type === 'rect') {
      return `<rect id="${node.id}" x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="${node.cornerRadius ?? 0}" fill="${fillVal}" ${strokeAttrs} ${common} />`;
    }
    if (node.type === 'ellipse') {
      return `<ellipse id="${node.id}" cx="${node.x + node.width / 2}" cy="${node.y + node.height / 2}" rx="${node.width / 2}" ry="${node.height / 2}" fill="${fillVal}" ${strokeAttrs} ${common} />`;
    }
    if (node.type === 'star') {
      const pts = starPolygonPoints(node.x, node.y, node.width, node.height, node.starPoints ?? 5, node.starInnerRatio ?? 0.44);
      return `<polygon id="${node.id}" points="${pts}" fill="${fillVal}" ${strokeAttrs} ${common} />`;
    }
    if (node.type === 'path' && node.points && node.points.length > 0) {
      return `<path id="${node.id}" d="${smoothPathD(node.points, node.closed)}" fill="${node.fill}" ${strokeAttrs} ${common} />`;
    }
    if (node.type === 'text') {
      const decor = [node.underline ? 'underline' : '', node.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ');
      const anchor = node.textAlign === 'left' ? 'start' : node.textAlign === 'right' ? 'end' : 'middle';
      const tx = node.textAlign === 'left' ? node.x : node.textAlign === 'right' ? node.x + node.width : node.x + node.width / 2;
      return `<text id="${node.id}" x="${tx}" y="${node.y + (node.fontSize ?? 48)}" text-anchor="${anchor}" fill="${node.fill}" stroke="${node.stroke.width > 0 ? node.stroke.color : 'none'}" stroke-width="${node.stroke.width}" font-family="${escapeXml(node.fontFamily || 'sans-serif')}" font-size="${node.fontSize ?? 48}" font-weight="${node.fontWeight ?? 700}" font-style="${node.italic ? 'italic' : 'normal'}" text-decoration="${decor || 'none'}" letter-spacing="${node.letterSpacing ?? 0}" ${common}>${escapeXml(applyTextCase(node.text || '', node.textCase))}</text>`;
    }
    if (node.type === 'textPath') {
      const pid = `exp_arc_${node.id}`;
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      const r = node.arcRadius ?? Math.min(node.width, node.height) / 2;
      defs.push(`<path id="${pid}" d="${arcPathD(cx, cy, r, node.arcAngle ?? 210)}" />`);
      return `<text id="${node.id}" fill="${node.fill}" font-family="${escapeXml(node.fontFamily || 'sans-serif')}" font-size="${node.fontSize ?? 44}" font-weight="${node.fontWeight ?? 700}" font-style="${node.italic ? 'italic' : 'normal'}" letter-spacing="${node.letterSpacing ?? 6}" ${common}><textPath href="#${pid}" startOffset="${node.textOffset ?? 50}%" text-anchor="middle">${escapeXml(applyTextCase(node.text || '', node.textCase))}</textPath></text>`;
    }
    if (node.type === 'pixel' && node.imageData) {
      let clipAttr = '';
      if (node.clipFrame) {
        const cid = `clp_${node.id}`;
        const innerShape = node.clipFrame === 'ellipse'
          ? `<ellipse cx="${node.x + node.width / 2}" cy="${node.y + node.height / 2}" rx="${node.width / 2}" ry="${node.height / 2}"/>`
          : node.clipFrame === 'star'
            ? `<polygon points="${starPolygonPoints(node.x, node.y, node.width, node.height, node.starPoints ?? 5, node.starInnerRatio ?? 0.44)}"/>`
            : `<rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="${node.cornerRadius ?? 28}"/>`;
        defs.push(`<clipPath id="${cid}">${innerShape}</clipPath>`);
        clipAttr = ` clip-path="url(#${cid})" preserveAspectRatio="xMidYMid slice"`;
      }
      return `<image id="${node.id}" href="${node.imageData}" x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}"${clipAttr} ${common} />`;
    }
    return '';
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}">
  <defs>${defs.join('\n')}</defs>${doc.background && doc.background !== 'transparent' ? `\n  <rect width="${doc.width}" height="${doc.height}" fill="${doc.background}" />` : ''}
  ${doc.layers.map(renderNode).join('\n  ')}
</svg>`;
}
