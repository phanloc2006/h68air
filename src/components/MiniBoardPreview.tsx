import React, { useMemo } from 'react';
import { HERO68_KEYS } from '../data/hero68Layout';
import { RgbColor } from '../types';

interface MiniBoardPreviewProps {
  colors: Record<string, RgbColor>;
  sideHex?: string;
  sideGradient?: string;
  badge?: string;
}

// Single shared offscreen canvas + LRU cache so 64 + 55 cards NEVER allocate 120 GPU canvas contexts!
let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;
const dataUrlCache = new WeakMap<Record<string, RgbColor>, string>();

function renderThumbnailDataUrl(colors: Record<string, RgbColor>): string {
  const cached = dataUrlCache.get(colors);
  if (cached) return cached;

  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
    sharedCanvas.width = 220;
    sharedCanvas.height = 74;
    sharedCtx = sharedCanvas.getContext('2d');
  }
  const ctx = sharedCtx;
  if (!ctx || !sharedCanvas) return '';

  const W = 220;
  const H = 74;
  ctx.fillStyle = '#0a0b0e';
  ctx.fillRect(0, 0, W, H);

  const padX = 6;
  const padTop = 10;
  const uw = (W - padX * 2) / 16;
  const uh = (H - padTop - 6) / 5;

  for (let i = 0; i < HERO68_KEYS.length; i++) {
    const k = HERO68_KEYS[i];
    const c = colors[k.id];
    const r = c ? c[0] : 22;
    const g = c ? c[1] : 26;
    const b = c ? c[2] : 32;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(padX + k.x * uw + 0.8, padTop + k.y * uh + 0.8, k.w * uw - 1.6, uh - 1.6);
  }

  const url = sharedCanvas.toDataURL('image/png');
  dataUrlCache.set(colors, url);
  return url;
}

export const MiniBoardPreview: React.FC<MiniBoardPreviewProps> = React.memo(
  ({ colors, sideHex = '#22c55e', sideGradient, badge }) => {
    const src = useMemo(() => renderThumbnailDataUrl(colors), [colors]);

    return (
      <div className="relative rounded-[4px] overflow-hidden border border-[var(--border-subtle)] bg-[#0a0b0e]">
        <div
          className="absolute left-1.5 right-1.5 top-1 h-[3px] rounded-full"
          style={{ background: sideGradient ?? sideHex }}
        />
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="w-full h-[64px] block object-fill select-none"
        />
        {badge && (
          <span className="absolute top-2.5 left-1.5 px-1.5 py-0.5 rounded-[2px] bg-[#0e0f11]/85 border border-white/15 text-[8px] font-bold tracking-wider uppercase text-[var(--text-primary)]">
            {badge}
          </span>
        )}
      </div>
    );
  }
);
