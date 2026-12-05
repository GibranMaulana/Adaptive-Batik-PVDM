import { useEffect, useState } from 'react';
import kawungGuide from '../../assets/kawung-guide.webp';
import kawungPairs from '../../pages/kawung-pairs.json';

interface RawPair {
  p: number[];
  q: number[];
}

function buildFallbackMosaic(size: number): string[] {
  const pairs = kawungPairs as RawPair[];
  const colors: string[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const pair = pairs[Math.floor(col / 2) % pairs.length];
      const rgb = col % 2 === 0 ? pair.p : pair.q;
      const shade = ((row * 3 + col) % 3) * 4 - 4;
      const r = Math.max(0, Math.min(255, rgb[0] + shade));
      const g = Math.max(0, Math.min(255, rgb[1] + shade));
      const b = Math.max(0, Math.min(255, rgb[2] + shade));
      colors.push(`rgb(${r}, ${g}, ${b})`);
    }
  }
  return colors;
}

/**
 * Extracts a crisp `size x size` top-left pixel mosaic from `kawung-guide.webp`
 * using an offscreen canvas, with graceful fallback colors from `kawung-pairs.json`.
 */
export function useKawungMosaic(size = 12): string[] {
  const [pixels, setPixels] = useState<string[]>(() => buildFallbackMosaic(size));

  useEffect(() => {
    let cancelled = false;
    const img = new Image();

    const extract = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Draw top-left patch from the real Kawung image
        ctx.drawImage(img, 0, 0, size, size, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const extracted: string[] = [];
        for (let i = 0; i < data.length; i += 4) {
          extracted.push(`rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`);
        }
        if (!cancelled && extracted.length === size * size) {
          setPixels(extracted);
        }
      } catch {
        // Keep graceful fallback mosaic on canvas errors.
      }
    };

    img.onload = extract;
    img.onerror = () => {
      // Keep graceful fallback mosaic if image fails to load.
    };
    img.src = kawungGuide;

    if (img.complete && img.naturalWidth > 0) {
      extract();
    }

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [size]);

  return pixels;
}
