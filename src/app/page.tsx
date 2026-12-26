"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { generateMosaic, type MosaicOptions, type MosaicResult } from "@/lib/mosaicEngine";
import { downloadMosaicPng, exportReelVideo } from "@/lib/exportReel";
import { consumeExportSlot, DAILY_EXPORT_LIMIT, getRemainingExports } from "@/lib/rateLimit";
import { UploadPanel } from "@/components/UploadPanel";
import { ControlsBar } from "@/components/ControlsBar";
import { MosaicViewer } from "@/components/MosaicViewer";

const DEFAULT_OPTIONS: MosaicOptions = {
  cols: 36,
  contrast: 1.45,
  brightness: 0.05,
  invert: true,
  outputWidth: 1800, // fast on mobile; PNG export upgrades to 4000px
};

export default function HomePage() {
  const renderIdRef = useRef(0);

  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [options, setOptions] = useState<MosaicOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<MosaicResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingExports, setRemainingExports] = useState<number>(DAILY_EXPORT_LIMIT);
  const [exportingReel, setExportingReel] = useState(false);
  const [reelProgress, setReelProgress] = useState(0);

  useEffect(() => {
    setRemainingExports(getRemainingExports());
  }, []);

  const renderMosaic = useCallback(async (img: HTMLImageElement, opts: MosaicOptions) => {
    const id = ++renderIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const next = await generateMosaic(img, opts);
      if (id === renderIdRef.current) setResult(next);
    } catch (err) {
      if (id === renderIdRef.current) {
        setError(err instanceof Error ? err.message : "Failed to generate mosaic.");
      }
    } finally {
      if (id === renderIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sourceImg) return;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const t = setTimeout(() => void renderMosaic(sourceImg, options), isMobile ? 260 : 150);
    return () => clearTimeout(t);
  }, [sourceImg, options, renderMosaic]);

  const handleDownloadPng = async () => {
    if (!sourceImg || !result) return;
    const gate = consumeExportSlot();
    setRemainingExports(gate.remaining);
    if (!gate.allowed) return;
    setLoading(true);
    setError(null);
    try {
      const hd = await generateMosaic(sourceImg, { ...options, outputWidth: 4000 });
      downloadMosaicPng(hd);
    } catch (err) {
      setError(err instanceof Error ? err.message : "HD PNG export failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportReel = async () => {
    if (!result) return;
    const gate = consumeExportSlot();
    setRemainingExports(gate.remaining);
    if (!gate.allowed) return;
    setExportingReel(true);
    setReelProgress(0);
    try {
      await exportReelVideo(result, options.invert, setReelProgress);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reel export failed.");
    } finally {
      setExportingReel(false);
      setReelProgress(0);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-5 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-5 sm:mb-8 sm:pb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-zinc-400">
            Interactive Typographic Mosaic
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Love in Every Script
          </h1>
        </div>
        <p className="max-w-sm text-sm text-zinc-400">
          Upload any photo, turn it into B&W &ldquo;I love you&rdquo; in 36 languages, click anywhere to zoom, and export a 9:16 Reel.
        </p>
      </header>

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {!sourceImg ? (
        <div className="mx-auto my-auto w-full max-w-xl py-10 sm:py-12">
          <UploadPanel onImageLoad={(img) => setSourceImg(img)} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative min-w-0">
            {result ? (
              <MosaicViewer result={result} invert={options.invert} />
            ) : (
              <div className="flex h-[58vh] min-h-[360px] items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-sm text-zinc-400 lg:h-[72vh]">
                Generating mosaic...
              </div>
            )}
            {loading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-black/45 text-sm text-white backdrop-blur-[2px]">
                Updating mosaic...
              </div>
            )}
          </div>

          <ControlsBar
            options={options}
            onChange={setOptions}
            onRegenerate={() => sourceImg && void renderMosaic(sourceImg, options)}
            onUploadNew={() => {
              setSourceImg(null);
              setResult(null);
            }}
            onDownloadPng={() => void handleDownloadPng()}
            onExportReel={() => void handleExportReel()}
            remainingExports={remainingExports}
            dailyLimit={DAILY_EXPORT_LIMIT}
            exportingReel={exportingReel}
            reelProgress={reelProgress}
            disabled={loading || !result}
          />
        </div>
      )}

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:mt-auto">
        <p>
          Built by{" "}
          <a
            href="https://kall0l.me"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-zinc-300 underline decoration-zinc-600 underline-offset-4 transition hover:text-white hover:decoration-white"
          >
            Kallol
          </a>
        </p>
        <a
          href="https://github.com/Kallol-JU/iLoveU"
          target="_blank"
          rel="noopener noreferrer"
          className="transition hover:text-zinc-300"
        >
          Source on GitHub ↗
        </a>
      </footer>
    </main>
  );
}