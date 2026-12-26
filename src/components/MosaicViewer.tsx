"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut, X } from "lucide-react";
import { findCellAtPoint, type MosaicCell, type MosaicResult } from "@/lib/mosaicEngine";

const RTL_LANGS = new Set(["Arabic", "Hebrew", "Persian", "AR", "HE", "FA"]);

interface MosaicViewerProps {
  result: MosaicResult;
  invert?: boolean;
}

export function MosaicViewer({ result, invert = true }: MosaicViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  const [scale, setScale] = useState(1);
  const [center, setCenter] = useState({ x: result.width / 2, y: result.height / 2 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [selectedCell, setSelectedCell] = useState<MosaicCell | null>(null);
  const [dragging, setDragging] = useState(false);

  const pointersRef = useRef > (new Map());
  const gestureRef = useRef<{
    moved: boolean;
    startCx: number;
    startCy: number;
    startX: number;
    startY: number;
    pinchDist: number;
    pinchScale: number;
  } | null>(null);

  useEffect(() => {
    setScale(1);
    setCenter({ x: result.width / 2, y: result.height / 2 });
    setSelectedCell(null);
  }, [result]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const viewW = Math.max(1, Math.floor(rect.width));
      const viewH = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const targetW = viewW * dpr;
      const targetH = viewH * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = invert ? "#000000" : "#ffffff";
      ctx.fillRect(0, 0, viewW, viewH);

      const baseScale = Math.min((viewW * 0.94) / result.width, (viewH * 0.94) / result.height);
      const activeScale = baseScale * scale;

      if (scale <= 1.15) {
        ctx.save();
        ctx.translate(viewW / 2, viewH / 2);
        ctx.scale(activeScale, activeScale);
        ctx.translate(-center.x, -center.y);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(result.canvas, 0, 0);
        ctx.restore();
        return;
      }

      const halfW = viewW / (2 * activeScale);
      const halfH = viewH / (2 * activeScale);
      const minX = center.x - halfW - 60;
      const maxX = center.x + halfW + 60;
      const minY = center.y - halfH - 60;
      const maxY = center.y + halfH + 60;

      ctx.save();
      ctx.translate(viewW / 2, viewH / 2);
      ctx.scale(activeScale, activeScale);
      ctx.translate(-center.x, -center.y);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < result.cells.length; i++) {
        const cell = result.cells[i];
        if (cell.x + cell.w < minX || cell.x > maxX || cell.y + cell.h < minY || cell.y > maxY) continue;

        if (selectedCell === cell) {
          ctx.fillStyle = invert ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)";
          ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
        }

        const lum = Math.min(1, Math.max(0, cell.luminance));
        const shade = Math.round(lum * 255);
        const weight = invert ? lum : 1 - lum;
        ctx.direction = RTL_LANGS.has(cell.phrase.lang) ? "rtl" : "ltr";

        const baseFontPx = cell.h * (0.48 + weight * 0.24);
        ctx.font = `700 ${baseFontPx}px "${cell.phrase.fontFamily}", "Noto Sans", sans-serif`;
        const measured = ctx.measureText(cell.phrase.text).width;
        const maxW = cell.w * 0.92;
        const fontPx = measured > maxW && measured > 0 ? baseFontPx * (maxW / measured) : baseFontPx;
        ctx.font = `700 ${fontPx}px "${cell.phrase.fontFamily}", "Noto Sans", sans-serif`;

        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillText(cell.phrase.text, cell.x + cell.w / 2, cell.y + cell.h / 2);
      }

      ctx.direction = "ltr";
      ctx.restore();
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [result, scale, center, invert, selectedCell]);

  const getBaseScale = () => {
    const el = containerRef.current;
    if (!el) return 1;
    const rect = el.getBoundingClientRect();
    return Math.min((rect.width * 0.94) / result.width, (rect.height * 0.94) / result.height);
  };

  const resetView = () => {
    setScale(1);
    setCenter({ x: result.width / 2, y: result.height / 2 });
    setSelectedCell(null);
  };

  const getPinchDist = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointersRef.current.size === 1) {
          setDragging(true);
          gestureRef.current = {
            moved: false,
            startCx: center.x,
            startCy: center.y,
            startX: e.clientX,
            startY: e.clientY,
            pinchDist: 0,
            pinchScale: scale,
          };
        } else if (pointersRef.current.size === 2) {
          gestureRef.current = {
            moved: true,
            startCx: center.x,
            startCy: center.y,
            startX: e.clientX,
            startY: e.clientY,
            pinchDist: getPinchDist(),
            pinchScale: scale,
          };
        }
      }}
      onPointerMove={(e) => {
        const el = containerRef.current;
        if (!el) return;

        if (pointersRef.current.has(e.pointerId)) {
          pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const g = gestureRef.current;
          if (!g) return;

          if (pointersRef.current.size === 2 && g.pinchDist > 0) {
            const dist = getPinchDist();
            const next = Math.min(15, Math.max(1, g.pinchScale * (dist / g.pinchDist)));
            setScale(next);
            if (next === 1) {
              setCenter({ x: result.width / 2, y: result.height / 2 });
              setSelectedCell(null);
            }
            return;
          }

          const dx = e.clientX - g.startX;
          const dy = e.clientY - g.startY;
          if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g.moved = true;
          const activeScale = getBaseScale() * scale;
          setCenter({ x: g.startCx - dx / activeScale, y: g.startCy - dy / activeScale });
          return;
        }

        // Hover 3D tilt only for desktop mouse pointers
        if (e.pointerType === "mouse" && scale <= 1.05) {
          const rect = el.getBoundingClientRect();
          setTilt({
            rx: -((e.clientY - rect.top) / rect.height - 0.5) * 6,
            ry: ((e.clientX - rect.left) / rect.width - 0.5) * 6,
          });
        }
      }}
      onPointerUp={(e) => {
        const g = gestureRef.current;
        const wasSingleTap = pointersRef.current.size === 1 && g && !g.moved;
        pointersRef.current.delete(e.pointerId);

        if (pointersRef.current.size === 0) {
          setDragging(false);
          gestureRef.current = null;
        }

        if (!wasSingleTap) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const activeScale = getBaseScale() * scale;
        const mx = center.x + (e.clientX - (rect.left + rect.width / 2)) / activeScale;
        const my = center.y + (e.clientY - (rect.top + rect.height / 2)) / activeScale;
        const cell = findCellAtPoint(result, mx, my);
        if (!cell) return;

        setSelectedCell(cell);
        setTilt({ rx: 0, ry: 0 });
        setCenter({ x: cell.x + cell.w / 2, y: cell.y + cell.h / 2 });
        setScale((s) => Math.max(s, 5.5));
      }}
      onPointerCancel={(e) => {
        pointersRef.current.delete(e.pointerId);
        if (pointersRef.current.size === 0) {
          setDragging(false);
          gestureRef.current = null;
        }
      }}
      onPointerLeave={() => {
        if (pointersRef.current.size === 0) setTilt({ rx: 0, ry: 0 });
      }}
      onWheel={(e) => {
        e.preventDefault();
        setScale((prev) => {
          const next = Math.min(15, Math.max(1, prev * (e.deltaY < 0 ? 1.2 : 0.84)));
          if (next === 1) {
            setCenter({ x: result.width / 2, y: result.height / 2 });
            setSelectedCell(null);
          }
          return next;
        });
      }}
      style={{ perspective: "1200px" }}
      className={`relative flex h-[58vh] min-h-[360px] w-full touch-none items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-black select-none lg:h-[72vh] ${dragging ? "cursor-grabbing" : "cursor-zoom-in"
        }`}
    >
      <canvas
        ref={canvasRef}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: dragging ? "none" : "transform 280ms ease-out",
        }}
        className="block h-full w-full will-change-transform"
      />

      {!selectedCell && scale === 1 && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/75 px-3 py-1 text-[11px] text-zinc-200 backdrop-blur sm:bottom-4 sm:px-3.5 sm:py-1.5 sm:text-xs">
          Tap to zoom · Pinch to explore
        </div>
      )}

      {selectedCell && (
        <div className="absolute bottom-4 left-1/2 z-10 w-[min(92%,340px)] -translate-x-1/2 rounded-2xl border border-white/20 bg-zinc-950/90 p-3.5 text-center shadow-2xl backdrop-blur-md sm:p-4">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCell(null);
            }}
            aria-label="Close tooltip"
            className="absolute right-3 top-3 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
            {selectedCell.phrase.lang}
          </p>
          <p
            className="mt-1 text-xl font-semibold text-white sm:text-2xl"
            style={{ fontFamily: `"${selectedCell.phrase.fontFamily}", "Noto Sans", sans-serif` }}
          >
            {selectedCell.phrase.text}
          </p>
          <p className="mt-0.5 text-xs italic text-zinc-300">{selectedCell.phrase.romanized}</p>
        </div>
      )}

      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute right-3 top-3 flex items-center gap-0.5 rounded-full border border-white/15 bg-black/75 p-1 backdrop-blur sm:right-4 sm:top-4 sm:gap-1"
      >
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(1, Number((s * 0.75).toFixed(2))))}
          aria-label="Zoom out"
          className="rounded-full p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="min-w-[40px] text-center text-xs text-zinc-200">{scale.toFixed(1)}×</span>
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(15, Number((s * 1.35).toFixed(2))))}
          aria-label="Zoom in"
          className="rounded-full p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset zoom"
          className="rounded-full p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}