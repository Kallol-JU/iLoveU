"use client";

import { Download, Film, RefreshCw, SunMoon, Upload } from "lucide-react";
import type { MosaicOptions } from "@/lib/mosaicEngine";

interface ControlsBarProps {
  options: MosaicOptions;
  onChange: (next: MosaicOptions) => void;
  onRegenerate: () => void;
  onUploadNew: () => void;
  onDownloadPng: () => void;
  onExportReel: () => void;
  remainingExports: number;
  dailyLimit: number;
  exportingReel: boolean;
  reelProgress: number;
  disabled: boolean;
}

export function ControlsBar({
  options,
  onChange,
  onRegenerate,
  onUploadNew,
  onDownloadPng,
  onExportReel,
  remainingExports,
  dailyLimit,
  exportingReel,
  reelProgress,
  disabled,
}: ControlsBarProps) {
  const canExport = remainingExports > 0 && !disabled && !exportingReel;

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Tune Mosaic</span>
        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-zinc-200">
          {remainingExports}/{dailyLimit} left today
        </span>
      </div>

      <div className="space-y-4">
        <label className="block">
          <div className="mb-1.5 flex justify-between text-xs text-zinc-200">
            <span>Density</span>
            <span className="font-mono text-zinc-400">{options.cols} cols</span>
          </div>
          <input
            type="range"
            min={20}
            max={64}
            step={2}
            value={Math.min(64, options.cols)}
            onChange={(e) => onChange({ ...options, cols: Number(e.target.value) })}
            className="w-full cursor-pointer accent-white"
          />
        </label>

        <label className="block">
          <div className="mb-1.5 flex justify-between text-xs text-zinc-200">
            <span>Contrast</span>
            <span className="font-mono text-zinc-400">{options.contrast.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.8}
            max={2.4}
            step={0.05}
            value={options.contrast}
            onChange={(e) => onChange({ ...options, contrast: Number(e.target.value) })}
            className="w-full cursor-pointer accent-white"
          />
        </label>

        <label className="block">
          <div className="mb-1.5 flex justify-between text-xs text-zinc-200">
            <span>Brightness</span>
            <span className="font-mono text-zinc-400">{options.brightness.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-0.3}
            max={0.3}
            step={0.02}
            value={options.brightness}
            onChange={(e) => onChange({ ...options, brightness: Number(e.target.value) })}
            className="w-full cursor-pointer accent-white"
          />
        </label>

        <button
          type="button"
          onClick={() => onChange({ ...options, invert: !options.invert })}
          className="flex w-full items-center justify-between rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 transition hover:border-zinc-500"
        >
          <span className="inline-flex items-center gap-2">
            <SunMoon className="h-4 w-4 text-zinc-400" />
            Theme
          </span>
          <span className="text-xs font-medium text-zinc-300">
            {options.invert ? "White on Black" : "Black on White"}
          </span>
        </button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onRegenerate}
          disabled={disabled}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-zinc-800 disabled:opacity-40"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Shuffle
        </button>
        <button
          type="button"
          onClick={onUploadNew}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-zinc-800"
        >
          <Upload className="h-3.5 w-3.5" />
          New photo
        </button>
      </div>

      <div className="space-y-2.5 border-t border-zinc-800 pt-4">
        <button
          type="button"
          onClick={onExportReel}
          disabled={!canExport}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Film className="h-4 w-4" />
          {exportingReel ? `Rendering Reel ${reelProgress}%` : "Export 9:16 Reel Video"}
        </button>
        <button
          type="button"
          onClick={onDownloadPng}
          disabled={!canExport}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Download HD PNG
        </button>
      </div>
    </div>
  );
}
