import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

interface RangeBucket {
  id: string;
  l: number;
  u: number;
  w: number;
  t: number;
}

const RED_BUCKETS: RangeBucket[] = [
  { id: 'R₁', l: 0, u: 7, w: 8, t: 3 },
  { id: 'R₂', l: 8, u: 15, w: 8, t: 3 },
  { id: 'R₃', l: 16, u: 31, w: 16, t: 4 },
  { id: 'R₄', l: 32, u: 63, w: 32, t: 5 },
  { id: 'R₅', l: 64, u: 127, w: 64, t: 6 },
  { id: 'R₆', l: 128, u: 255, w: 128, t: 7 },
];

const DEFAULT_BUCKET_INDEX = 3; // R4 [32, 63]

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* -------------------------------------------------------------------------- */
/* Slide 3: Menghitung d, Tabel Rentang, w, & t                               */
/* -------------------------------------------------------------------------- */
export function SlideRangeLookupVisual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(DEFAULT_BUCKET_INDEX);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.sr-beat1',
        { autoAlpha: 0, y: -10 },
        { autoAlpha: 1, y: 0, duration: 0.4 },
      )
        .fromTo(
          '.sr-caliper-line',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.45 },
          '-=0.15',
        )
        .fromTo(
          '.sr-bucket',
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.06 },
          '-=0.1',
        )
        .fromTo(
          '.sr-pointer',
          { autoAlpha: 0, y: -8, scale: 0.9 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)' },
          '-=0.1',
        )
        .fromTo(
          '.sr-calc-box',
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.12 },
          '-=0.15',
        )
        .fromTo(
          '.sr-bit-slot',
          { autoAlpha: 0, scale: 0.75 },
          { autoAlpha: 1, scale: 1, duration: 0.25, stagger: 0.06 },
          '-=0.1',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const active = RED_BUCKETS[selectedIdx] ?? RED_BUCKETS[DEFAULT_BUCKET_INDEX];
  const isDefault = selectedIdx === DEFAULT_BUCKET_INDEX;

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      {/* Beat 1: Hitung Selisih d */}
      <div className="sr-beat1 rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs">
        <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#6B665C] mb-2.5">
          1 · Hitung Selisih Kanal Merah (Kawung Kolom 6–7)
        </div>
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-11 h-11 rounded-xl border border-black/15 shrink-0"
              style={{ backgroundColor: 'rgb(178, 131, 80)' }}
            />
            <div className="font-mono-tabular">
              <div className="text-[10px] text-[#6B665C]">Piksel P</div>
              <div className="text-sm font-bold text-[#B91C1C]">R = 178</div>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center px-1">
            <div className="px-2.5 py-0.5 rounded-full bg-[#9A6B2F] text-white font-mono-tabular text-xs font-bold shadow-2xs">
              d = |178 − 220| = 42
            </div>
            <div className="sr-caliper-line w-full h-0.5 bg-[#9A6B2F] mt-1.5 relative">
              <span className="absolute left-0 -top-1 w-0.5 h-2.5 bg-[#9A6B2F]" />
              <span className="absolute right-0 -top-1 w-0.5 h-2.5 bg-[#9A6B2F]" />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="font-mono-tabular text-right">
              <div className="text-[10px] text-[#6B665C]">Piksel Q</div>
              <div className="text-sm font-bold text-[#B91C1C]">R = 220</div>
            </div>
            <div
              className="w-11 h-11 rounded-xl border border-black/15 shrink-0"
              style={{ backgroundColor: 'rgb(220, 175, 117)' }}
            />
          </div>
        </div>
      </div>

      {/* Beat 2: Visualisasi Tabel Rentang (0-255, Red 6-level) */}
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
            2 · Cocokkan ke Tabel Rentang Merah (0–255)
          </span>
          <span className="text-[10.5px] font-mono-tabular text-[#9A6B2F]">
            Klik rentang untuk simulasi
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {RED_BUCKETS.map((b, idx) => {
            const isActive = idx === selectedIdx;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`sr-bucket relative rounded-xl border p-2 text-left font-mono-tabular transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#9A6B2F] bg-[#9A6B2F]/12 shadow-xs'
                    : 'border-[#E4DFD3] bg-[#F6F4EF] hover:border-[#9A6B2F]/50'
                }`}
              >
                {idx === DEFAULT_BUCKET_INDEX && (
                  <span className="sr-pointer block text-[9px] font-bold text-[#9A6B2F] mb-0.5">
                    ↓ d=42
                  </span>
                )}
                <div className="text-xs font-bold text-[#111110]">{b.id}</div>
                <div className="text-[10.5px] text-[#6B665C]">
                  [{b.l}, {b.u}]
                </div>
                <div className="text-[10px] font-semibold text-[#15803D] mt-1">
                  t = {b.t} bit
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Beat 3: Hitung w & t */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sr-calc-box rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs">
          <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
            3a · Lebar Rentang (w)
          </div>
          <div className="font-mono-tabular text-xs text-[#6B665C] mt-1">
            w = u − l + 1
          </div>
          <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#111110] mt-1">
            {active.u} − {active.l} + 1 ={' '}
            <span className="text-[#9A6B2F]">{active.w}</span>
          </div>
          <div className="text-[10.5px] font-mono-tabular text-[#6B665C] mt-1">
            Rentang aktif: {active.id} [{active.l}, {active.u}]
            {!isDefault && ' (simulasi)'}
          </div>
        </div>

        <div className="sr-calc-box rounded-2xl border border-[#15803D]/35 bg-[#FDFCF9] p-3.5 shadow-xs">
          <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#15803D] font-semibold">
            3b · Kapasitas Bit (t)
          </div>
          <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#111110] mt-1">
            t = ⌊log₂({active.w})⌋ ={' '}
            <span className="text-[#15803D]">{active.t} bit</span>
          </div>

          <div className="flex flex-wrap gap-1.5 mt-2.5" aria-label={`${active.t} slot bit`}>
            {Array.from({ length: active.t }).map((_, i) => (
              <span
                key={`${active.id}-${i}`}
                className="sr-bit-slot w-7 h-7 rounded-lg bg-[#15803D] text-white font-mono-tabular text-xs font-bold flex items-center justify-center shadow-2xs"
              >
                b{i + 1}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
