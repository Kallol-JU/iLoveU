"use client";

import { useRef, useState } from "react";
import { Upload, Sparkles } from "lucide-react";

interface UploadPanelProps {
  onImageLoad: (img: HTMLImageElement, label: string) => void;
}

export function UploadPanel({ onImageLoad }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const loadFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => onImageLoad(img, file.name);
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const loadSamplePortrait = () => {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 900;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const bg = ctx.createRadialGradient(360, 320, 60, 360, 450, 520);
    bg.addColorStop(0, "#1c1c1c");
    bg.addColorStop(1, "#000000");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = "#e5e5e5";
    ctx.beginPath();
    ctx.ellipse(360, 330, 155, 200, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(360, 770, 290, 210, 0, Math.PI, 0, false);
    ctx.fill();

    const shadow = ctx.createLinearGradient(200, 180, 520, 480);
    shadow.addColorStop(0, "rgba(0,0,0,0.02)");
    shadow.addColorStop(0.55, "rgba(0,0,0,0.28)");
    shadow.addColorStop(1, "rgba(0,0,0,0.82)");
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(360, 330, 155, 200, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.beginPath();
    ctx.ellipse(305, 305, 26, 14, -0.05, 0, Math.PI * 2);
    ctx.ellipse(415, 305, 26, 14, 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(360, 405, 42, 0.2, Math.PI - 0.2);
    ctx.stroke();

    const img = new Image();
    img.onload = () => onImageLoad(img, "Sample Portrait");
    img.src = c.toDataURL("image/png");
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) loadFile(file);
      }}
      className={`w-full rounded-2xl border border-dashed p-10 text-center transition-all ${
        dragging ? "border-white bg-white/10" : "border-zinc-700 bg-zinc-900/40 hover:border-zinc-500"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadFile(file);
        }}
      />
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800/70">
        <Upload className="h-5 w-5 text-zinc-200" />
      </div>
      <h2 className="text-lg font-medium text-white">Drop a portrait to begin</h2>
      <p className="mt-1 text-sm text-zinc-400">
        Processed 100% in your browser. Your photo never leaves your device.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-zinc-200"
        >
          Choose photo
        </button>
        <button
          type="button"
          onClick={loadSamplePortrait}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          <Sparkles className="h-4 w-4" />
          Try sample
        </button>
      </div>
    </div>
  );
}
