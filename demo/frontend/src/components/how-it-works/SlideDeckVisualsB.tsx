import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* -------------------------------------------------------------------------- */
/* Slide 7: Ekstraksi Buta (Stego PNG -> Zoom Piksel -> Pesan Utuh)           */
/* -------------------------------------------------------------------------- */
export function Slide6Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s6-step',
        { autoAlpha: 0, x: -14 },
        { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.14 },
      )
        .fromTo(
          '.s6-cta',
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.45 },
          '-=0.1',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      {/* Reverse Visual Flow */}
      <div className="s6-step rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            <div
              className="w-10 h-10 rounded-lg border border-black/15"
              style={{ backgroundColor: 'rgb(179, 131, 80)' }}
            />
            <div
              className="w-10 h-10 rounded-lg border border-black/15"
              style={{ backgroundColor: 'rgb(221, 175, 117)' }}
            />
          </div>
          <div>
            <div className="text-xs font-bold text-[#111110]">
              1 · Stego Kawung PNG (Tanpa Citra Asli)
            </div>
            <div className="text-[11px] font-mono-tabular text-[#6B665C]">
              Zoom pasangan modifikasi R′ = (179, 221)
            </div>
          </div>
        </div>
        <span className="text-[10.5px] font-mono-tabular px-2 py-0.5 rounded-full bg-[#F6F4EF] border border-[#E4DFD3] text-[#6B665C]">
          Lossless
        </span>
      </div>

      <div className="s6-step rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs">
        <div className="text-xs font-bold text-[#9A6B2F] mb-1">
          2 · Hitung Selisih &amp; Sisa Bagi Modulus
        </div>
        <div className="font-mono-tabular text-xs sm:text-[13px] text-[#111110] bg-[#F6F4EF] border border-[#E4DFD3] rounded-xl px-3 py-2">
          d′ = |179 − 221| = 42 → t = 5 bit &nbsp;|&nbsp; (179 + 221) mod 32 = 16 ={' '}
          <strong className="text-[#15803D]">10000₂</strong>
        </div>
      </div>

      <div className="s6-step rounded-2xl border border-[#15803D]/40 bg-[#15803D]/10 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#15803D] text-white font-editorial text-3xl flex items-center justify-center shrink-0">
            "A"
          </div>
          <div>
            <div className="text-xs font-bold text-[#15803D]">
              3 · Pesan Utuh Pulih (01000001₂ → "A")
            </div>
            <div className="text-[11px] font-mono-tabular text-[#6B665C]">
              Header 32-bit membaca tepat 1 byte · BER = 0,0%
            </div>
          </div>
        </div>
        <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-full bg-[#15803D] text-white">
          BER = 0,0%
        </span>
      </div>

      <div className="s6-cta flex justify-end pt-1">
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#111110] hover:bg-[#9A6B2F] text-[#FDFCF9] px-5 py-2.5 text-xs font-semibold transition-colors shadow-sm"
        >
          Coba Langsung di Converter
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
