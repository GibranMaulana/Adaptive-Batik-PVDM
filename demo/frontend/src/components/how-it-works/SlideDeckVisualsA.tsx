import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import kawungGuide from '../../assets/kawung-guide.webp';
import { useKawungMosaic } from './useKawungMosaic';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* -------------------------------------------------------------------------- */
/* Slide 1: Dari Citra Batik ke Pasangan Piksel (P, Q)                        */
/* -------------------------------------------------------------------------- */
export function Slide1Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const mosaic = useKawungMosaic(12);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s1-batik-img',
        { autoAlpha: 0, scale: 0.96 },
        { autoAlpha: 1, scale: 1, duration: 0.45 },
      )
        .fromTo(
          '.s1-reticle',
          { autoAlpha: 0, scale: 1.5, x: 40, y: 40 },
          { autoAlpha: 1, scale: 1, x: 0, y: 0, duration: 0.6 },
          '-=0.15',
        )
        .fromTo(
          '.s1-mosaic-panel',
          { autoAlpha: 0, scale: 0.88, x: -16 },
          { autoAlpha: 1, scale: 1, x: 0, duration: 0.55 },
          '-=0.15',
        )
        .fromTo(
          '.s1-pair-iso',
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.45 },
          '-=0.1',
        )
        .fromTo(
          '.s1-bracket',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'center center', duration: 0.4 },
          '-=0.2',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      {/* Top Hero Row: Full Kawung Image -> Optical Zoom -> Real 12x12 Mosaic */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
        <div className="s1-batik-img sm:col-span-6 relative rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-2.5 shadow-xs">
          <div className="relative rounded-xl overflow-hidden aspect-square max-h-[250px] w-full bg-[#111110]/5">
            <img
              src={kawungGuide}
              alt="Citra Batik Kawung 01 (512 x 512 piksel)"
              className="w-full h-full object-cover"
            />
            {/* Animated Camera Reticle on Top-Left Patch */}
            <div
              aria-hidden="true"
              className="s1-reticle absolute top-3 left-3 w-14 h-14 rounded-lg border-2 border-[#FDFCF9] shadow-[0_0_0_999px_rgba(17,17,16,0.28)]"
            >
              <span className="absolute -bottom-5 left-0 text-[9.5px] font-mono-tabular bg-[#111110]/85 text-[#FDFCF9] px-1.5 py-0.5 rounded whitespace-nowrap">
                Patch 12×12
              </span>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-[#6B665C] px-1">
            <span>Kawung 01 · Asli</span>
            <span>512 × 512 px</span>
          </div>
        </div>

        {/* Real 12x12 Pixel Mosaic */}
        <div className="s1-mosaic-panel sm:col-span-6 rounded-2xl border border-[#9A6B2F]/40 bg-[#FDFCF9] p-2.5 shadow-xs flex flex-col">
          <div
            className="grid grid-cols-12 gap-px bg-[#111110]/15 p-px rounded-xl overflow-hidden aspect-square max-h-[250px] w-full"
            style={{ imageRendering: 'pixelated' }}
          >
            {mosaic.map((color, idx) => {
              const isHighlightedPair = idx === 6 || idx === 7;
              return (
                <div
                  key={idx}
                  style={{ backgroundColor: color }}
                  className={
                    isHighlightedPair
                      ? 'ring-2 ring-[#FDFCF9] ring-inset relative z-10'
                      : ''
                  }
                />
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-[#9A6B2F] font-medium px-1">
            <span>Zoom Piksel Nyata (12×12)</span>
            <span>Baris 0 · Kol 6–7</span>
          </div>
        </div>
      </div>

      {/* Bottom Isolated Pair (P, Q) */}
      <div className="s1-pair-iso rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 rounded-xl border border-black/15 shadow-inner shrink-0"
              style={{ backgroundColor: 'rgb(178, 131, 80)' }}
            />
            <div className="font-mono-tabular">
              <div className="text-[10.5px] uppercase tracking-wider text-[#9A6B2F] font-semibold">
                Piksel P (Kolom 6)
              </div>
              <div className="text-sm font-bold text-[#111110]">RGB(178, 131, 80)</div>
            </div>
          </div>

          <div className="s1-bracket hidden sm:flex flex-col items-center px-3">
            <span className="text-[10px] font-mono-tabular text-[#6B665C] mb-1">
              Pasangan Horizontal
            </span>
            <div className="w-24 h-2 border-x-2 border-b-2 border-[#9A6B2F] rounded-b-md" />
          </div>

          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 rounded-xl border border-black/15 shadow-inner shrink-0"
              style={{ backgroundColor: 'rgb(220, 175, 117)' }}
            />
            <div className="font-mono-tabular">
              <div className="text-[10.5px] uppercase tracking-wider text-[#9A6B2F] font-semibold">
                Piksel Q (Kolom 7)
              </div>
              <div className="text-sm font-bold text-[#111110]">RGB(220, 175, 117)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 2: Pesan -> Bitstream & Pemisahan Kanal R / G / B                    */
/* -------------------------------------------------------------------------- */
export function Slide2Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s2-bitstream',
        { autoAlpha: 0, y: -12 },
        { autoAlpha: 1, y: 0, duration: 0.45 },
      )
        .fromTo(
          '.s2-bit-seg',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.5, stagger: 0.14 },
          '-=0.2',
        )
        .fromTo(
          '.s2-channel',
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.14 },
          '-=0.1',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const channels = [
    {
      name: '1 · Kanal Merah (R)',
      p: 178,
      q: 220,
      pRgb: 'rgb(178, 0, 0)',
      qRgb: 'rgb(220, 0, 0)',
      badge: 'Urutan #1',
      border: 'border-[#B91C1C]/35',
      text: 'text-[#B91C1C]',
    },
    {
      name: '2 · Kanal Hijau (G)',
      p: 131,
      q: 175,
      pRgb: 'rgb(0, 131, 0)',
      qRgb: 'rgb(0, 175, 0)',
      badge: 'Urutan #2',
      border: 'border-[#15803D]/35',
      text: 'text-[#15803D]',
    },
    {
      name: '3 · Kanal Biru (B)',
      p: 80,
      q: 117,
      pRgb: 'rgb(0, 0, 80)',
      qRgb: 'rgb(0, 0, 117)',
      badge: 'Urutan #3',
      border: 'border-[#1D4ED8]/35',
      text: 'text-[#1D4ED8]',
    },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      {/* Top: "A" -> 40-bit Stream */}
      <div className="s2-bitstream rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#9A6B2F]/12 border border-[#9A6B2F]/35 font-editorial text-2xl flex items-center justify-center text-[#111110]">
              "A"
            </span>
            <span className="text-xs font-mono-tabular text-[#6B665C]">
              → UTF-8 (1 byte) + Header 32-bit
            </span>
          </div>
          <span className="text-[11px] font-mono-tabular px-2.5 py-0.5 rounded-full bg-[#15803D]/10 text-[#15803D] font-semibold">
            Total 40 bit
          </span>
        </div>

        <div className="flex h-10 rounded-xl overflow-hidden border border-[#E4DFD3] font-mono-tabular text-xs font-semibold">
          <div className="s2-bit-seg flex-[3.2] bg-[#B45309]/15 text-[#B45309] flex items-center justify-center border-r border-[#E4DFD3] px-2">
            Header 32-bit (000…0001)
          </div>
          <div className="s2-bit-seg flex-[1.2] bg-[#15803D] text-white flex items-center justify-center px-2">
            01000001
          </div>
        </div>
      </div>

      {/* Bottom: 3 Tinted Channel Pairs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {channels.map((ch) => (
          <div
            key={ch.name}
            className={`s2-channel rounded-2xl border ${ch.border} bg-[#FDFCF9] p-3.5 shadow-xs flex flex-col gap-3`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${ch.text}`}>{ch.name}</span>
              <span className="text-[10px] font-mono-tabular text-[#6B665C]">{ch.badge}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col items-center gap-1">
                <div
                  className="w-full h-14 rounded-xl border border-black/15"
                  style={{ backgroundColor: ch.pRgb }}
                />
                <span className="font-mono-tabular text-xs font-semibold text-[#111110]">
                  P = {ch.p}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div
                  className="w-full h-14 rounded-xl border border-black/15"
                  style={{ backgroundColor: ch.qRgb }}
                />
                <span className="font-mono-tabular text-xs font-semibold text-[#111110]">
                  Q = {ch.q}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 3: Area Halus vs. Tepi Motif (Tabel Asimetris HVS)                   */
/* -------------------------------------------------------------------------- */
export function Slide3Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s3-lens',
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.16 },
      )
        .fromTo(
          '.s3-hvs-fill',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.65, stagger: 0.1 },
          '-=0.2',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      {/* Two Visual Callout Lenses Side-by-Side */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Smooth Area Lens */}
        <div className="s3-lens rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111110]">Lensa 1 · Area Halus</span>
            <span className="text-[10.5px] font-mono-tabular px-2 py-0.5 rounded-full bg-[#F6F4EF] border border-[#E4DFD3] text-[#6B665C]">
              Kol 4–5
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex-1 h-16 rounded-xl border border-black/15 flex items-end p-2"
              style={{ backgroundColor: 'rgb(155, 107, 58)' }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/55 text-white px-1.5 py-0.5 rounded">
                (155,107,58)
              </span>
            </div>
            <div
              className="flex-1 h-16 rounded-xl border border-black/15 flex items-end p-2"
              style={{ backgroundColor: 'rgb(158, 111, 61)' }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/55 text-white px-1.5 py-0.5 rounded">
                (158,111,61)
              </span>
            </div>
          </div>

          <div className="text-[11px] font-mono-tabular text-[#6B665C]">
            Selisih kecil: d_R=3, d_G=4, d_B=3
          </div>

          <div className="space-y-1.5 font-mono-tabular text-xs">
            <div className="flex items-center justify-between rounded-lg bg-[#15803D]/10 px-2.5 py-1.5 text-[#15803D] font-semibold">
              <span>Hijau (Protektif)</span>
              <span>2 bit (±1)</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#B45309]/10 px-2.5 py-1.5 text-[#B45309] font-semibold">
              <span>Merah (Standar)</span>
              <span>3 bit (±2)</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#1D4ED8]/10 px-2.5 py-1.5 text-[#1D4ED8] font-semibold">
              <span>Biru (Ekspansif)</span>
              <span>4 bit (±4)</span>
            </div>
          </div>
        </div>

        {/* Edge Motif Lens */}
        <div className="s3-lens rounded-2xl border border-[#9A6B2F]/45 bg-[#FDFCF9] p-4 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#9A6B2F]">Lensa 2 · Area Tepi Motif</span>
            <span className="text-[10.5px] font-mono-tabular px-2 py-0.5 rounded-full bg-[#9A6B2F]/12 text-[#9A6B2F] font-semibold">
              Kol 6–7
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex-1 h-16 rounded-xl border border-black/15 flex items-end p-2"
              style={{ backgroundColor: 'rgb(178, 131, 80)' }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/55 text-white px-1.5 py-0.5 rounded">
                (178,131,80)
              </span>
            </div>
            <div
              className="flex-1 h-16 rounded-xl border border-black/15 flex items-end p-2"
              style={{ backgroundColor: 'rgb(220, 175, 117)' }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/55 text-white px-1.5 py-0.5 rounded">
                (220,175,117)
              </span>
            </div>
          </div>

          <div className="text-[11px] font-mono-tabular text-[#9A6B2F] font-semibold">
            Kontras tinggi: d_R=42, d_G=44, d_B=37
          </div>

          <div className="flex-1 rounded-xl border border-[#9A6B2F]/30 bg-[#9A6B2F]/8 p-3 flex flex-col justify-center">
            <div className="font-mono-tabular text-xs text-[#6B665C]">
              Rentang [32, 63] → w = 32
            </div>
            <div className="font-editorial text-2xl text-[#111110] mt-1">
              5 bit per kanal
            </div>
            <div className="font-mono-tabular text-xs font-bold text-[#15803D] mt-1">
              Total 15 bit dalam 1 pasangan piksel!
            </div>
          </div>
        </div>
      </div>

      {/* Compact HVS Luminance Strip */}
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#6B665C] mb-2">
          <span>Sensitivitas Luminansi HVS (ITU-R BT.601-7)</span>
          <span>58,7% G · 29,9% R · 11,4% B</span>
        </div>
        <div className="h-3 w-full rounded-full overflow-hidden flex border border-[#E4DFD3]">
          <div className="s3-hvs-fill bg-[#15803D] h-full" style={{ width: '58.7%' }} />
          <div className="s3-hvs-fill bg-[#B45309] h-full" style={{ width: '29.9%' }} />
          <div className="s3-hvs-fill bg-[#1D4ED8] h-full" style={{ width: '11.4%' }} />
        </div>
      </div>
    </div>
  );
}
