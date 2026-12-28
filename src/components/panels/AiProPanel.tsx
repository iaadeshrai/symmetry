import React, { useState } from 'react';
import { Sparkles, Wand2, Maximize2, ImagePlus } from '../icons';
import { DEFAULT_FX, DEFAULT_STROKE } from '../../types/symmetry';
import { findLayerById, useSymmetryStore } from '../../state/useSymmetryStore';
import { uid } from '../../state/sampleData';

export const AiProPanel: React.FC = () => {
  const {
    docs,
    activeDocId,
    selectedLayerId,
    updateLayer,
    addLayer,
    primaryColor,
    showToast,
  } = useSymmetryStore();

  const [prompt, setPrompt] = useState('Soft futuristic cyan glass horizon');
  const [tolerance, setTolerance] = useState(32);
  const [upscale, setUpscale] = useState<2 | 4>(2);
  const [busy, setBusy] = useState(false);

  const doc = docs.find((d) => d.id === activeDocId);
  const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;

  if (!doc) return null;

  const runGenerativeFill = () => {
    setBusy(true);
    window.setTimeout(() => {
      const p = prompt.toLowerCase();
      const palettes: [string, string][] = p.includes('sunset') || p.includes('warm') || p.includes('fire')
        ? [['#ff6b35', '#3b0764']]
        : p.includes('forest') || p.includes('green') || p.includes('nature')
          ? [['#10b981', '#064e3b']]
          : p.includes('gold') || p.includes('lux')
            ? [['#f59e0b', '#1c1917']]
            : [[primaryColor === 'none' ? '#0055FF' : primaryColor, '#58EEFF']];
      const [from, to] = palettes[0];
      if (layer && layer.type !== 'pixel') {
        updateLayer(layer.id, { fillGradient: { angle: 135, from, to } }, true, 'AI Generative Fill');
        showToast('Applied procedural Generative Fill (local preview)');
      } else {
        addLayer(
          {
            id: uid('ai'),
            name: `GenFill: ${prompt.slice(0, 18)}`,
            type: 'rect',
            visible: true,
            locked: false,
            opacity: 0.92,
            noise: 0,
            blendMode: 'normal',
            tagColor: '#a78bfa',
            x: Math.round(doc.width * 0.15),
            y: Math.round(doc.height * 0.15),
            width: Math.round(doc.width * 0.7),
            height: Math.round(doc.height * 0.7),
            rotation: 0,
            cornerRadius: 36,
            fill: from,
            fillGradient: { angle: 135, from, to },
            stroke: { ...DEFAULT_STROKE, width: 0, color: 'none' },
            fx: { ...DEFAULT_FX, blurEnabled: false },
          },
          'AI Generative Fill',
          true
        );
        showToast('Generated fill layer (local preview engine)');
      }
      setBusy(false);
    }, 280);
  };

  const runRemoveBg = async () => {
    if (!layer || !layer.imageData) {
      showToast('Select an imported photo/image layer first');
      return;
    }
    setBusy(true);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const el = new Image();
        el.onload = () => res(el);
        el.onerror = rej;
        el.src = layer.imageData!;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 512;
      canvas.height = img.naturalHeight || 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = data.data;
      // Sample top-left corner pixel as background key color
      const br = d[0];
      const bg = d[1];
      const bb = d[2];
      const thr = tolerance * 2.4;
      let removed = 0;
      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb);
        if (dist < thr) {
          d[i + 3] = 0;
          removed++;
        } else if (dist < thr * 1.35) {
          const fade = (dist - thr) / (thr * 0.35);
          d[i + 3] = Math.round(d[i + 3] * fade);
        }
      }
      ctx.putImageData(data, 0, 0);
      updateLayer(layer.id, { imageData: canvas.toDataURL('image/png') }, true, 'AI Remove BG');
      showToast(`Removed background (${Math.round((removed / (canvas.width * canvas.height)) * 100)}% cleared)`);
    } catch {
      showToast('Could not process image pixels');
    } finally {
      setBusy(false);
    }
  };

  const runSuperResolve = async () => {
    if (!layer || !layer.imageData) {
      showToast('Select an imported photo/image layer first');
      return;
    }
    setBusy(true);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const el = new Image();
        el.onload = () => res(el);
        el.onerror = rej;
        el.src = layer.imageData!;
      });
      const srcW = img.naturalWidth || 512;
      const srcH = img.naturalHeight || 512;
      const dstW = Math.min(4096, srcW * upscale);
      const dstH = Math.min(4096, srcH * upscale);
      const canvas = document.createElement('canvas');
      canvas.width = dstW;
      canvas.height = dstH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = 'contrast(1.06) saturate(1.05)';
      ctx.drawImage(img, 0, 0, dstW, dstH);
      updateLayer(
        layer.id,
        { imageData: canvas.toDataURL('image/png'), fx: { ...layer.fx, sharpen: Math.min(100, (layer.fx.sharpen || 0) + 18) } },
        true,
        `Super Resolve ${upscale}x`
      );
      showToast(`Upscaled ${srcW}×${srcH} → ${dstW}×${dstH}px`);
    } catch {
      showToast('Super Resolve failed on this layer');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="sym-subcard rounded-2xl p-2 text-[10px] text-[#8b95a5] flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[#58EEFF] shrink-0" />
        <span>
          <strong className="font-medium text-[var(--sym-text)]">Local Preview Engine</strong> · Runs offline on-device. Remove BG & Super Resolve process real pixels!
        </span>
      </div>

      {/* Generative Fill */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-[#58EEFF] flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5" /> Generative Fill
        </div>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="Describe mood or palette (e.g. warm sunset, forest, gold)..."
          className="w-full p-2 rounded-xl bg-black/15 text-[11px] outline-none resize-none"
        />
        <button
          disabled={busy}
          onClick={runGenerativeFill}
          className="w-full h-8 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium active:scale-95 transition disabled:opacity-50"
        >
          {busy ? 'Working…' : 'Generate Procedural Fill'}
        </button>
      </div>

      {/* Remove Background */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-[#58EEFF] flex items-center gap-1.5">
          <ImagePlus className="w-3.5 h-3.5" /> Remove Background
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="text-[#8b95a5] w-16">Tolerance</span>
          <input
            type="range"
            min={8}
            max={90}
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
            className="sym-slider flex-1"
          />
          <span className="font-mono w-7 text-right">{tolerance}</span>
        </div>
        <button
          disabled={busy}
          onClick={runRemoveBg}
          className="w-full h-8 rounded-full bg-white/[0.10] hover:bg-[#58EEFF] hover:!text-white text-[11px] font-medium transition disabled:opacity-50"
        >
          Remove BG (Corner Chroma Key)
        </button>
      </div>

      {/* Super Resolve */}
      <div className="sym-subcard rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#58EEFF]">
          <span className="flex items-center gap-1.5"><Maximize2 className="w-3.5 h-3.5" /> Super Resolve</span>
          <div className="flex gap-1">
            {([2, 4] as const).map((m) => (
              <button
                key={m}
                onClick={() => setUpscale(m)}
                className={`px-2 h-5 rounded-full font-mono text-[9.5px] ${upscale === m ? 'bg-[#58EEFF] text-white' : 'bg-black/15'}`}
              >
                {m}×
              </button>
            ))}
          </div>
        </div>
        <button
          disabled={busy}
          onClick={runSuperResolve}
          className="w-full h-8 rounded-full bg-white/[0.10] hover:bg-[#58EEFF] hover:!text-white text-[11px] font-medium transition disabled:opacity-50"
        >
          Upscale Image Layer ({upscale}× Bicubic + Edge)
        </button>
      </div>
    </div>
  );
};
