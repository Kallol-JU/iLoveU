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

  const [scale, setScale] = useState(1);
  const [center, setCenter] = useState({ x: result.width / 2, y: result.height / 2 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [selectedCell, setSelectedCell] = useState<MosaicCell | null>(null);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{ clientX: number; clientY: number; cx: number; cy: number; moved: boolean } | null>(null);

  useEffect(() => {
    setScale(1);
    setCenter({ x: result.width / 2, y: result.height / 2 });
    setSelectedCell(null);
  }, [result]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const viewW = Math.max(1, Math.floor(rect.width));
    const viewH = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = viewW * dpr;
    canvas.height = viewH * dpr;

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

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => {
        const el = containerRef.current;
        if (!el) return;
        if (dragRef.current) {
          const dx = e.clientX - dragRef.current.clientX;
          const dy = e.clientY - dragRef.current.clientY;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
          const activeScale = getBaseScale() * scale;
          setCenter({ x: dragRef.current.cx - dx / activeScale, y: dragRef.current.cy - dy / activeScale });
          return;
        }
        if (scale <= 1.05) {
          const rect = el.getBoundingClientRect();
          setTilt({ rx: -((e.clientY - rect.top) / rect.height - 0.5) * 6, ry: ((e.clientX - rect.left) / rect.width - 0.5) * 6 });
        } else {
          setTilt({ rx: 0, ry: 0 });
        }
      }}
      onMouseDown={(e) => {
        setDragging(true);
        dragRef.current = { clientX: e.clientX, clientY: e.clientY, cx: center.x, cy: center.y, moved: false };
      }}
      onMouseUp={(e) => {
        setDragging(false);
        const start = dragRef.current;
        dragRef.current = null;
        if (!start || start.moved) return;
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
      onMouseLeave={() => {
        setDragging(false);
        dragRef.current = null;
        setTilt({ rx: 0, ry: 0 });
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
      className={`relative flex h-[72vh] min-h-[460px] w-full items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-black select-none ${
        dragging ? "cursor-grabbing" : "cursor-zoom-in"
      }`}
    >
      <canvas
        ref={canvasRef}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: dragging ? "none" : "transform 280ms ease-out",
        }}
        className="block h-full w-full"
      />

      {!selectedCell && scale === 1 && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/75 px-3.5 py-1.5 text-xs text-zinc-200 backdrop-blur">
          Click anywhere to zoom & reveal language
        </div>
      )}

      {selectedCell && (
        <div className="absolute bottom-5 left-1/2 z-10 w-[min(90%,340px)] -translate-x-1/2 rounded-2xl border border-white/20 bg-zinc-950/90 p-4 text-center shadow-2xl backdrop-blur-md">
          <button
            type="button"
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
            className="mt-1 text-2xl font-semibold text-white"
            style={{ fontFamily: `"${selectedCell.phrase.fontFamily}", "Noto Sans", sans-serif` }}
          >
            {selectedCell.phrase.text}
          </p>
          <p className="mt-0.5 text-xs italic text-zinc-300">{selectedCell.phrase.romanized}</p>
        </div>
      )}

      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute right-4 top-4 flex items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1 backdrop-blur"
      >
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(1, Number((s * 0.75).toFixed(2))))}
          aria-label="Zoom out"
          className="rounded-full p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="min-w-[44px] text-center text-xs text-zinc-200">{scale.toFixed(1)}×</span>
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
