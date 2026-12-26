import { LOVE_PHRASES, type LovePhrase } from "@/data/phrases";

export interface MosaicOptions {
  cols: number;
  contrast: number;
  brightness: number;
  invert: boolean;
  outputWidth: number;
}

export interface MosaicCell {
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  luminance: number;
  phrase: LovePhrase;
}

export interface MosaicResult {
  canvas: HTMLCanvasElement;
  cells: MosaicCell[];
  cols: number;
  rows: number;
  width: number;
  height: number;
}

const RTL_LANGS = new Set(["Arabic", "Hebrew", "Persian", "AR", "HE", "FA"]);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export async function generateMosaic(
  source: HTMLImageElement,
  options: MosaicOptions
): Promise<MosaicResult> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { cols, contrast, brightness, invert, outputWidth } = options;
  const imgW = source.naturalWidth || source.width;
  const imgH = source.naturalHeight || source.height;
  const aspect = imgH / Math.max(1, imgW);

  // Wider cells so multilingual phrases remain crisp and legible
  const cellAspect = 0.34;
  const rows = Math.max(10, Math.round((cols * aspect) / cellAspect));

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!sCtx) throw new Error("Failed to create sampling canvas context.");

  sCtx.drawImage(source, 0, 0, cols, rows);
  const pixels = sCtx.getImageData(0, 0, cols, rows).data;

  const width = outputWidth;
  const height = Math.round(outputWidth * aspect);
  const cellW = width / cols;
  const cellH = height / rows;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to create output canvas context.");

  ctx.fillStyle = invert ? "#000000" : "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const cells: MosaicCell[] = [];
  const prevRowIndices = new Array<number>(cols).fill(-1);

  for (let r = 0; r < rows; r++) {
    let prevIndex = -1;
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 4;
      const rawLum = (0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]) / 255;
      const adj = clamp01((rawLum - 0.5) * contrast + 0.5 + brightness);

      let phraseIdx = (r * 31 + c * 17 + Math.floor(adj * 13)) % LOVE_PHRASES.length;
      if (phraseIdx === prevIndex || phraseIdx === prevRowIndices[c]) {
        phraseIdx = (phraseIdx + 1) % LOVE_PHRASES.length;
      }
      if (phraseIdx === prevRowIndices[c]) {
        phraseIdx = (phraseIdx + 1) % LOVE_PHRASES.length;
      }

      prevIndex = phraseIdx;
      prevRowIndices[c] = phraseIdx;

      const phrase = LOVE_PHRASES[phraseIdx];
      const x = c * cellW;
      const y = r * cellH;
      const cell: MosaicCell = { col: c, row: r, x, y, w: cellW, h: cellH, luminance: adj, phrase };
      cells.push(cell);

      const weight = invert ? adj : 1 - adj;
      const shade = invert ? Math.round(adj * 255) : Math.round(adj * 255);
      const baseFontPx = cellH * (0.48 + weight * 0.24);
      const isRtl = RTL_LANGS.has(phrase.lang);
      ctx.direction = isRtl ? "rtl" : "ltr";

      ctx.font = `700 ${baseFontPx}px "${phrase.fontFamily}", "Noto Sans", sans-serif`;
      const measured = ctx.measureText(phrase.text).width;
      const maxW = cellW * 0.92;
      const fontPx = measured > maxW && measured > 0 ? baseFontPx * (maxW / measured) : baseFontPx;
      ctx.font = `700 ${fontPx}px "${phrase.fontFamily}", "Noto Sans", sans-serif`;

      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillText(phrase.text, x + cellW / 2, y + cellH / 2);
    }
  }

  ctx.direction = "ltr";
  return { canvas, cells, cols, rows, width, height };
}

export function findCellAtPoint(
  result: MosaicResult,
  canvasX: number,
  canvasY: number
): MosaicCell | null {
  if (canvasX < 0 || canvasY < 0 || canvasX >= result.width || canvasY >= result.height) {
    return null;
  }
  const col = Math.floor((canvasX / result.width) * result.cols);
  const row = Math.floor((canvasY / result.height) * result.rows);
  const idx = row * result.cols + col;
  return result.cells[idx] ?? null;
}
