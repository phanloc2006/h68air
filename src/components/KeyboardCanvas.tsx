import React, { useCallback, useEffect, useRef } from 'react';
import { HERO68_KEYS, rgbToHex } from '../data/hero68Layout';
import { RgbColor, RgbZoneConfig } from '../types';

interface KeyboardCanvasProps {
  keyColors: Record<string, RgbColor>;
  sideRgb: RgbZoneConfig;
  selectedIds: Set<string>;
  badges?: Record<string, string>;
  liveActive?: boolean;
  syncLabel?: string;
  livePrefix?: string;
  onSelectKey: (id: string, additive: boolean) => void;
  onMarqueeSelect?: (ids: string[], additive: boolean) => void;
}

const UNIT = 44;
const GAP = 4;
const PAD_X = 16;
const PAD_TOP = 32;
const BOARD_W = 16 * UNIT + 32;
const BOARD_H = 5 * UNIT + 48;

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * GPU-accelerated HiDPI Canvas 2D renderer for all 68 HERO 68 Air keys + Top Lightbox.
 * Subscribes directly to Rust's 204-byte `live:frame` stream via refs — ZERO React re-renders during 60 FPS LED playback!
 */
export const KeyboardCanvas: React.FC<KeyboardCanvasProps> = React.memo(
  ({ keyColors, sideRgb, selectedIds, badges = {}, liveActive = false, syncLabel, livePrefix, onSelectKey, onMarqueeSelect }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const syncSpanRef = useRef<HTMLSpanElement | null>(null);

    const keyColorsRef = useRef(keyColors);
    const sideRgbRef = useRef(sideRgb);
    const selectedRef = useRef(selectedIds);
    const badgesRef = useRef(badges);
    const liveActiveRef = useRef(liveActive);
    const livePrefixRef = useRef(livePrefix);
    const liveRgbRef = useRef<number[] | null>(null);
    const hoverKeyRef = useRef<string | null>(null);
    const marqueeRef = useRef<{ x0: number; y0: number; x1: number; y1: number; additive: boolean } | null>(null);
    const rafPendingRef = useRef(false);

    keyColorsRef.current = keyColors;
    sideRgbRef.current = sideRgb;
    selectedRef.current = selectedIds;
    badgesRef.current = badges;
    liveActiveRef.current = liveActive;
    livePrefixRef.current = livePrefix;

    const paint = useCallback(() => {
      rafPendingRef.current = false;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(BOARD_W * dpr);
      const targetH = Math.round(BOARD_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Board chassis background
      ctx.fillStyle = '#0e0f11';
      drawRoundedRect(ctx, 0.5, 0.5, BOARD_W - 1, BOARD_H - 1, 6);
      ctx.fill();
      ctx.strokeStyle = '#31363f';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Top RGB Lightbox bar
      const side = sideRgbRef.current;
      const lightboxOff = side.mode === 0 || side.brightness === 0;
      ctx.save();
      drawRoundedRect(ctx, 16, 10, BOARD_W - 32, 6, 3);
      if (lightboxOff) {
        ctx.fillStyle = '#181b21';
        ctx.globalAlpha = 0.6;
      } else if (side.mode === 2 || side.mix) {
        const grad = ctx.createLinearGradient(16, 0, BOARD_W - 16, 0);
        grad.addColorStop(0.0, '#ef4444');
        grad.addColorStop(0.2, '#eab308');
        grad.addColorStop(0.4, '#22c55e');
        grad.addColorStop(0.6, '#38bdf8');
        grad.addColorStop(0.8, '#a855f7');
        grad.addColorStop(1.0, '#ec4899');
        ctx.fillStyle = grad;
        ctx.globalAlpha = Math.max(0.35, side.brightness / 4);
      } else {
        ctx.fillStyle = rgbToHex(side.rgb);
        ctx.globalAlpha = Math.max(0.35, side.brightness / 4);
      }
      ctx.fill();
      ctx.restore();

      // 68 Physical Keys
      const useLive = liveActiveRef.current && liveRgbRef.current && liveRgbRef.current.length >= HERO68_KEYS.length * 3;
      const liveArr = liveRgbRef.current;
      const staticMap = keyColorsRef.current;
      const sel = selectedRef.current;
      const bd = badgesRef.current;
      const hoverId = hoverKeyRef.current;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < HERO68_KEYS.length; i++) {
        const k = HERO68_KEYS[i];
        const kx = PAD_X + k.x * UNIT;
        const ky = PAD_TOP + k.y * UNIT;
        const kw = k.w * UNIT - GAP;
        const kh = UNIT - GAP;

        let r = 32, g = 36, b = 42;
        if (useLive && liveArr) {
          r = liveArr[i * 3];
          g = liveArr[i * 3 + 1];
          b = liveArr[i * 3 + 2];
        } else {
          const c = staticMap[k.id];
          if (c) {
            r = c[0];
            g = c[1];
            b = c[2];
          }
        }

        const isSel = sel.has(k.id);
        const isHover = hoverId === k.id;

        drawRoundedRect(ctx, kx, ky, kw, kh, 3);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill();

        if (isSel) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#22c55e';
          ctx.stroke();
        } else {
          ctx.lineWidth = 1;
          ctx.strokeStyle = isHover ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)';
          ctx.stroke();
        }

        const bright = r * 0.299 + g * 0.587 + b * 0.114 > 150;
        const badge = bd[k.id];
        ctx.fillStyle = bright ? '#0e0f11' : '#f4f6f8';
        ctx.font = '600 10px "Inter", "Segoe UI", system-ui, sans-serif';
        ctx.fillText(k.label, kx + kw * 0.5, ky + kh * (badge ? 0.36 : 0.52), kw - 4);

        if (badge) {
          ctx.fillStyle = bright ? 'rgba(14,15,17,0.78)' : '#4ade80';
          ctx.font = '500 8px "JetBrains Mono", Consolas, monospace';
          ctx.fillText(badge, kx + kw * 0.5, ky + kh * 0.72, kw - 4);
        }
      }

      // Marquee drag box
      const mq = marqueeRef.current;
      if (mq) {
        const rx = Math.min(mq.x0, mq.x1);
        const ry = Math.min(mq.y0, mq.y1);
        const rw = Math.abs(mq.x1 - mq.x0);
        const rh = Math.abs(mq.y1 - mq.y0);
        if (rw > 4 || rh > 4) {
          ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 1;
          ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
        }
      }

      ctx.restore();
    }, []);

    const schedulePaint = useCallback(() => {
      if (!rafPendingRef.current) {
        rafPendingRef.current = true;
        window.requestAnimationFrame(paint);
      }
    }, [paint]);

    // Repaint whenever React static props change
    useEffect(() => {
      if (!liveActive) liveRgbRef.current = null;
      schedulePaint();
    }, [keyColors, sideRgb, selectedIds, badges, liveActive, schedulePaint]);

    // Direct zero-React-re-render subscription to Rust's native 204-byte `live:frame` stream!
    useEffect(() => {
      if (!liveActive) return;
      const unsub = window.hero68.onLiveFrame((ev) => {
        liveRgbRef.current = ev.rgb;
        schedulePaint();
        if (syncSpanRef.current && livePrefixRef.current) {
          syncSpanRef.current.textContent = `Rust 60 FPS • ${ev.fps} FPS (${ev.groups} màu/${ev.packets} gói) • ${livePrefixRef.current}`;
        }
      });
      return unsub;
    }, [liveActive, schedulePaint]);

    const getBoardCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
        y: ((e.clientY - rect.top) / rect.height) * BOARD_H,
      };
    };

    const hitKeyAt = (x: number, y: number): string | null => {
      for (let i = 0; i < HERO68_KEYS.length; i++) {
        const k = HERO68_KEYS[i];
        const kl = PAD_X + k.x * UNIT;
        const kt = PAD_TOP + k.y * UNIT;
        const kr = kl + k.w * UNIT - GAP;
        const kb = kt + UNIT - GAP;
        if (x >= kl && x <= kr && y >= kt && y <= kb) return k.id;
      }
      return null;
    };

    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 flex flex-col items-center gap-2 overflow-x-auto">
        <canvas
          ref={canvasRef}
          style={{ width: BOARD_W, height: BOARD_H }}
          className="block select-none shrink-0 cursor-pointer"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            const pt = getBoardCoords(e);
            const hit = hitKeyAt(pt.x, pt.y);
            if (hit) {
              onSelectKey(hit, e.ctrlKey || e.shiftKey);
              return;
            }
            marqueeRef.current = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y, additive: e.ctrlKey || e.shiftKey };
            e.currentTarget.setPointerCapture(e.pointerId);
            schedulePaint();
          }}
          onPointerMove={(e) => {
            const pt = getBoardCoords(e);
            if (marqueeRef.current) {
              marqueeRef.current.x1 = pt.x;
              marqueeRef.current.y1 = pt.y;
              schedulePaint();
              return;
            }
            const nextHover = hitKeyAt(pt.x, pt.y);
            if (nextHover !== hoverKeyRef.current) {
              hoverKeyRef.current = nextHover;
              schedulePaint();
            }
          }}
          onPointerUp={() => {
            const mq = marqueeRef.current;
            if (!mq) return;
            const rx0 = Math.min(mq.x0, mq.x1);
            const ry0 = Math.min(mq.y0, mq.y1);
            const rx1 = Math.max(mq.x0, mq.x1);
            const ry1 = Math.max(mq.y0, mq.y1);
            if (rx1 - rx0 > 6 || ry1 - ry0 > 6) {
              const hits: string[] = [];
              for (const k of HERO68_KEYS) {
                const kl = PAD_X + k.x * UNIT;
                const kt = PAD_TOP + k.y * UNIT;
                const kr = kl + k.w * UNIT - GAP;
                const kb = kt + UNIT - GAP;
                if (kl < rx1 && kr > rx0 && kt < ry1 && kb > ry0) hits.push(k.id);
              }
              onMarqueeSelect?.(hits, mq.additive);
            }
            marqueeRef.current = null;
            schedulePaint();
          }}
          onPointerLeave={() => {
            if (hoverKeyRef.current !== null) {
              hoverKeyRef.current = null;
              schedulePaint();
            }
          }}
        />
        <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] text-[var(--text-muted)] font-mono">
          <span>Bấm chọn 1 phím • Giữ Ctrl để chọn nhiều • Kéo chuột trên vùng trống để khoanh chọn nhóm phím</span>
          {(syncLabel || (liveActive && livePrefix)) && (
            <span
              ref={syncSpanRef}
              className="px-2 py-0.5 rounded-[3px] bg-[var(--bg-raised)] border border-[var(--border-subtle)] text-[var(--accent-primary)]"
            >
              {liveActive && livePrefix ? `Rust 60 FPS • ${livePrefix}` : syncLabel}
            </span>
          )}
        </div>
      </div>
    );
  }
);
