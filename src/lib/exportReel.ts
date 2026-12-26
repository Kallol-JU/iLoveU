import type { MosaicCell, MosaicResult } from "@/lib/mosaicEngine";

function triggerDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadMosaicPng(result: MosaicResult, filename = "i-love-you-mosaic.png") {
  triggerDownload(result.canvas.toDataURL("image/png"), filename);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function pickDistinctCells(cells: MosaicCell[], count: number): MosaicCell[] {
  const picked: MosaicCell[] = [];
  const used = new Set<string>();
  const candidates = [...cells].filter((c) => c.luminance > 0.3 && c.luminance < 0.95).sort(() => Math.random() - 0.5);
  for (const cell of candidates) {
    if (!used.has(cell.phrase.lang)) {
      picked.push(cell);
      used.add(cell.phrase.lang);
    }
    if (picked.length === count) break;
  }
  return picked.length ? picked : cells.slice(0, count);
}

function drawBadge(ctx: CanvasRenderingContext2D, cell: MosaicCell, width: number, height: number, alpha: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const boxW = Math.min(width - 96, 760);
  const boxH = 152;
  const x = (width - boxW) / 2;
  const y = height - boxH - 150;

  ctx.fillStyle = "rgba(10, 10, 10, 0.86)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 28);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = '600 24px "Noto Sans", sans-serif';
  ctx.fillText(cell.phrase.lang.toUpperCase(), width / 2, y + 40);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 48px "${cell.phrase.fontFamily}", "Noto Sans", sans-serif`;
  ctx.fillText(cell.phrase.text, width / 2, y + 86);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = 'italic 26px "Noto Sans", sans-serif';
  ctx.fillText(cell.phrase.romanized, width / 2, y + 128);
  ctx.restore();
}

export async function exportReelVideo(
  result: MosaicResult,
  invert: boolean,
  onProgress?: (pct: number) => void
): Promise<void> {
  const W = 1080;
  const H = 1920;
  const fps = 30;
  const durationMs = 9000;

  const recCanvas = document.createElement("canvas");
  recCanvas.width = W;
  recCanvas.height = H;
  const ctx = recCanvas.getContext("2d");
  if (!ctx) throw new Error("Could not create video canvas context");

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";

  const recorder = new MediaRecorder(recCanvas.captureStream(fps), { mimeType, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);

  const done = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
      triggerDownload(url, "i-love-you-reel.webm");
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      resolve();
    };
    recorder.onerror = () => reject(new Error("Video recording failed"));
  });

  const targets = pickDistinctCells(result.cells, 2);
  const baseScale = Math.min(W / result.width, H / result.height) * 0.96;
  const zoomScale = Math.max(baseScale * 5.2, W / (Math.max(targets[0]?.w ?? 40, 1) * 4.2));

  const keyframes = [
    { t: 0.0, cx: result.width / 2, cy: result.height / 2, scale: baseScale, cell: null as MosaicCell | null },
    { t: 0.14, cx: result.width / 2, cy: result.height / 2, scale: baseScale, cell: null },
    { t: 0.30, cx: targets[0].x + targets[0].w / 2, cy: targets[0].y + targets[0].h / 2, scale: zoomScale, cell: targets[0] },
    { t: 0.44, cx: targets[0].x + targets[0].w / 2, cy: targets[0].y + targets[0].h / 2, scale: zoomScale * 1.04, cell: targets[0] },
    { t: 0.58, cx: targets[1].x + targets[1].w / 2, cy: targets[1].y + targets[1].h / 2, scale: zoomScale, cell: targets[1] },
    { t: 0.72, cx: targets[1].x + targets[1].w / 2, cy: targets[1].y + targets[1].h / 2, scale: zoomScale * 1.04, cell: targets[1] },
    { t: 0.86, cx: result.width / 2, cy: result.height / 2, scale: baseScale, cell: null },
    { t: 1.0, cx: result.width / 2, cy: result.height / 2, scale: baseScale, cell: null },
  ];

  recorder.start();
  const startTime = performance.now();

  await new Promise<void>((resolve) => {
    function frame(now: number) {
      if (!ctx) return resolve();
      const progress = Math.min(1, (now - startTime) / durationMs);
      onProgress?.(Math.round(progress * 100));

      let seg = 0;
      while (seg < keyframes.length - 2 && progress > keyframes[seg + 1].t) seg++;
      const a = keyframes[seg];
      const b = keyframes[seg + 1];
      const lt = b.t === a.t ? 1 : easeInOutCubic((progress - a.t) / (b.t - a.t));

      ctx.fillStyle = invert ? "#000000" : "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(a.scale + (b.scale - a.scale) * lt, a.scale + (b.scale - a.scale) * lt);
      ctx.translate(-(a.cx + (b.cx - a.cx) * lt), -(a.cy + (b.cy - a.cy) * lt));
      ctx.drawImage(result.canvas, 0, 0);
      ctx.restore();

      const active = a.cell && b.cell && a.cell === b.cell ? a.cell : null;
      if (active) drawBadge(ctx, active, W, H, Math.min(1, Math.sin(lt * Math.PI) * 1.6));

      if (progress < 1) requestAnimationFrame(frame);
      else {
        recorder.stop();
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });

  await done;
}
