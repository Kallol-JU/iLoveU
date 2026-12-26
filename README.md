# Love in Every Script

Turn any photo into a zoomable black-and-white typographic mosaic made out of **"I love you"** written in 36 languages and scripts.

Built to run 100% client-side—your photos never leave your browser.

## Features

- **Multilingual typographic mosaic** — Maps image luminance onto a grid of "I love you" phrases across Latin, Indian (Bengali, Hindi, Marathi, Tamil, Telugu, Malayalam, Gujarati, Punjabi, Kannada, Odia), CJK, Arabic, Hebrew, Cyrillic, Greek, and Thai scripts using Google Fonts Noto Sans.
- **Crisp vector-sharp zoom** — Click any spot on the portrait to zoom directly in and reveal the language, native script, and romanized pronunciation. Zoomed regions re-render fresh typography at `devicePixelRatio`, so words stay sharp instead of blurring.
- **Subtle 3D tilt & live controls** — Adjust density, contrast, brightness, and theme (white-on-black or black-on-white) with live preview.
- **9:16 Reel Video & HD PNG export** — Export a 4K PNG or generate a smooth 9:16 zoom-in WebM video right in the browser with `MediaRecorder`—no screen recording needed.
- **2 exports/day limit** — Previews are unlimited; daily HD downloads and Reel exports are capped at 2 per day via local storage.

## Tech Stack

- Next.js (App Router) & TypeScript
- Tailwind CSS
- HTML5 Canvas API (`devicePixelRatio` live zoom rendering)
- MediaRecorder API (in-browser 9:16 video export)
- Lucide Icons

## Run Locally

```bash
git clone [https://github.com/Kallol-JU/iLoveU.git](https://github.com/Kallol-JU/iLoveU.git)
cd iLoveU
npm install
npm run dev