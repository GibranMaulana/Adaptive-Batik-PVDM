import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight, Eye, Search } from 'lucide-react';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* -------------------------------------------------------------------------- */
/* Slide 4: Penyisipan PVDM & Bandingkan Cover vs. Stego                      */
/* -------------------------------------------------------------------------- */
export function Slide4Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [diffMode, setDiffMode] = useState<'normal' | 'diff20'>('normal');

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s4-deriv',
        { autoAlpha: 0, y: -10 },
        { autoAlpha: 1, y: 0, duration: 0.38, stagger: 0.12 },
      )
        .fromTo(
          '.s4-shift-box',
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.4 },
          '-=0.1',
        )
        .fromTo(
          '.s4-split-arrow',
          { autoAlpha: 0, y: -6 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.1 },
          '-=0.15',
        )
        .fromTo(
          '.s4-compare-card',
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1 },
          '-=0.15',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  // In ×20 Diff mode, amplify the (+1, 0, 0) channel delta by ×20 (+20 R, +0 G, +0 B)
  // over the Cover color so the presenter can visually demonstrate where the +1 shift landed.
  const stegoPColor =
    diffMode === 'normal' ? 'rgb(179, 131, 80)' : 'rgb(198, 131, 80)';
  const stegoQColor =
    diffMode === 'normal' ? 'rgb(221, 175, 117)' : 'rgb(240, 175, 117)';

  const secretBits = [
    { bit: '1', weight: 16 },
    { bit: '0', weight: 8 },
    { bit: '0', weight: 4 },
    { bit: '0', weight: 2 },
    { bit: '0', weight: 1 },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-2.5">
      {/* Beat 1: Asal FREM & Asal b */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="s4-deriv rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#9A6B2F] font-semibold">
              1a · Asal FREM (Dari Piksel)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#9A6B2F] text-white font-mono-tabular text-[11px] font-bold">
              FREM = 14
            </span>
          </div>
          <div className="font-mono-tabular text-xs text-[#111110]">
            P + Q = 178 + 220 = <strong>398</strong>
          </div>
          <div className="font-mono-tabular text-[11px] text-[#6B665C] mt-0.5">
            398 = 12×32 + <strong className="text-[#9A6B2F]">14</strong> → mod 32 ={' '}
            <strong className="text-[#9A6B2F]">14</strong>
          </div>
        </div>

        <div className="s4-deriv rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#15803D] font-semibold">
              1b · Asal b (Dari 5 Bit Pesan)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#15803D] text-white font-mono-tabular text-[11px] font-bold">
              b = 16
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {secretBits.map((item, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span
                  className={`w-6 h-6 rounded-md font-mono-tabular text-xs font-bold flex items-center justify-center border ${
                    item.bit === '1'
                      ? 'bg-[#15803D] text-white border-[#15803D]'
                      : 'bg-[#F6F4EF] text-[#111110] border-[#E4DFD3]'
                  }`}
                >
                  {item.bit}
                </span>
                <span className="text-[9px] font-mono-tabular text-[#6B665C] mt-0.5">
                  {item.weight}
                </span>
              </div>
            ))}
            <span className="text-[11px] font-mono-tabular text-[#6B665C] ml-1">
              = 16
            </span>
          </div>
        </div>
      </div>

      {/* Beat 2: Mengapa +2 lalu dibagi (+1, +1) */}
      <div className="s4-shift-box rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular mb-2">
          <span className="text-[#6B665C]">Trek Modulus 0 … 31 (mod 32)</span>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-[#15803D]/12 text-[#15803D] font-bold">
              Pilih m = +2 (≤ 16)
            </span>
            <span className="text-[#6B665C] line-through">m₁ = −30</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center font-mono-tabular text-xs">
          <div className="flex items-center gap-2 rounded-xl bg-[#F6F4EF] border border-[#E4DFD3] px-3 py-2">
            <span className="s4-split-arrow px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[11px] font-bold">
              +1
            </span>
            <span className="text-[#111110]">
              P′ = 178 + ⌈2/2⌉ = <strong>179</strong>
            </span>
            <span className="s4-split-arrow px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[11px] font-bold ml-auto">
              +1
            </span>
            <span className="text-[#111110]">
              Q′ = <strong>221</strong>
            </span>
          </div>

          <div className="rounded-xl bg-[#15803D]/10 border border-[#15803D]/30 px-3 py-2 text-[11px] text-[#15803D] font-semibold">
            d′ = |179−221| = 42 (tetap!) · (179+221) mod 32 = 16 ✓
          </div>
        </div>
      </div>

      {/* Interactive Toggle Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-xs font-mono-tabular text-[#6B665C]">
          3 · Bandingkan Cover vs. Stego:
        </span>
        <div className="inline-flex rounded-full border border-[#E4DFD3] bg-[#FDFCF9] p-0.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setDiffMode('normal')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              diffMode === 'normal'
                ? 'bg-[#111110] text-[#FDFCF9]'
                : 'text-[#6B665C] hover:text-[#111110]'
            }`}
          >
            <Eye className="w-3 h-3" />
            <span>Tampilan Normal</span>
          </button>
          <button
            type="button"
            onClick={() => setDiffMode('diff20')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              diffMode === 'diff20'
                ? 'bg-[#B45309] text-white'
                : 'text-[#6B665C] hover:text-[#111110]'
            }`}
          >
            <Search className="w-3 h-3" />
            <span>Lensa ×20 Diff</span>
          </button>
        </div>
      </div>

      {/* Large Side-by-Side Real Cover vs Stego Swatches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="s4-compare-card rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#111110]">Citra Cover (Asli)</span>
            <span className="text-[10.5px] font-mono-tabular text-[#6B665C]">R = (178, 220)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div
              className="h-20 rounded-xl border border-black/15 flex items-end p-2"
              style={{ backgroundColor: 'rgb(178, 131, 80)' }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/60 text-white px-1.5 py-0.5 rounded">
                P: 178,131,80
              </span>
            </div>
            <div
              className="h-20 rounded-xl border border-black/15 flex items-end p-2"
              style={{ backgroundColor: 'rgb(220, 175, 117)' }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/60 text-white px-1.5 py-0.5 rounded">
                Q: 220,175,117
              </span>
            </div>
          </div>
        </div>

        <div className="s4-compare-card rounded-2xl border border-[#15803D]/40 bg-[#FDFCF9] p-3 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#15803D]">
              Citra Stego {diffMode === 'diff20' ? '(Lensa ×20)' : '(+1, +1)'}
            </span>
            <span className="text-[10.5px] font-mono-tabular text-[#15803D] font-semibold">
              {diffMode === 'diff20' ? '|ΔR|×20 = 20 · ΔG = 0 · ΔB = 0' : 'R′ = (179, 221)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div
              className="h-20 rounded-xl border border-black/15 flex items-end p-2 transition-colors duration-300"
              style={{ backgroundColor: stegoPColor }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/60 text-white px-1.5 py-0.5 rounded">
                P′: 179,131,80
              </span>
            </div>
            <div
              className="h-20 rounded-xl border border-black/15 flex items-end p-2 transition-colors duration-300"
              style={{ backgroundColor: stegoQColor }}
            >
              <span className="text-[10px] font-mono-tabular bg-black/60 text-white px-1.5 py-0.5 rounded">
                Q′: 221,175,117
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 5: Penjaga Batas Warna (FOBP & Sub-Range Guard)                      */
/* -------------------------------------------------------------------------- */
export function Slide5Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s5-gradient-track',
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.4 },
      )
        .fromTo(
          '.s5-wall-hit',
          { autoAlpha: 0, x: 16 },
          { autoAlpha: 1, x: 0, duration: 0.4 },
        )
        .fromTo(
          '.s5-fobp-snap',
          { autoAlpha: 0, x: -20, scale: 0.92 },
          { autoAlpha: 1, x: 0, scale: 1, duration: 0.5, ease: 'back.out(1.4)' },
          '+=0.1',
        )
        .fromTo(
          '.s5-guard-track',
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.45 },
          '-=0.15',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      {/* Continuous 0 -> 255 Color Gradient Track */}
      <div className="s5-gradient-track rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-[#111110]">
            1 · Falling-Off-Boundary Protection (FOBP)
          </span>
          <span className="text-[11px] font-mono-tabular text-[#B45309] font-semibold">
            Batas Intensitas [0 … 255]
          </span>
        </div>

        {/* Black -> White Gradient */}
        <div className="relative rounded-xl border border-[#E4DFD3] p-3 bg-[#F6F4EF]">
          <div className="flex justify-between text-[10.5px] font-mono-tabular text-[#6B665C] mb-1.5">
            <span className="text-[#B91C1C] font-bold">Dinding 0 (Hitam)</span>
            <span>128</span>
            <span className="text-[#111110] font-bold">Dinding 255 (Putih)</span>
          </div>
          <div
            className="h-5 w-full rounded-full border border-black/15"
            style={{ background: 'linear-gradient(to right, #000000 0%, #808080 50%, #ffffff 100%)' }}
          />

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="s5-wall-hit rounded-xl border border-[#B91C1C]/40 bg-[#B91C1C]/8 px-3 py-2.5 font-mono-tabular">
              <div className="text-[10px] uppercase font-bold text-[#B91C1C]">
                Underflow! Mentok Dinding 0
              </div>
              <div className="text-xs font-semibold text-[#111110] mt-0.5">
                (0, 0) → (−1, 0)
              </div>
              <div className="text-[10.5px] text-[#6B665C]">Nilai negatif tidak valid</div>
            </div>

            <div className="s5-fobp-snap rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 px-3 py-2.5 font-mono-tabular">
              <div className="text-[10px] uppercase font-bold text-[#15803D]">
                Koreksi Step 4 FOBP ✓
              </div>
              <div className="text-xs font-semibold text-[#111110] mt-0.5">
                (−1, 0) ⇒ (1, 2)
              </div>
              <div className="text-[10.5px] text-[#15803D]">(1 + 2) mod 4 = 3 · Aman</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Range Guard Track */}
      <div className="s5-guard-track rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-[#9A6B2F]">
            2 · Sub-Range Guard (Kunci Rentang [4, 7])
          </span>
          <span className="text-[11px] font-mono-tabular text-[#6B665C]">Kanal Hijau</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono-tabular text-xs">
          <div className="rounded-xl border border-[#E4DFD3] bg-[#F6F4EF] p-2.5">
            <div className="text-[10px] text-[#6B665C]">Asli (d = 4)</div>
            <div className="font-semibold text-[#111110] mt-0.5">(104, 100)</div>
          </div>
          <div className="rounded-xl border border-[#B45309]/40 bg-[#B45309]/8 p-2.5">
            <div className="text-[10px] text-[#B45309]">Keluar Rentang (d = 3)</div>
            <div className="font-semibold text-[#111110] mt-0.5 line-through">(104, 101)</div>
          </div>
          <div className="rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 p-2.5">
            <div className="text-[10px] text-[#15803D] font-semibold">Kandidat Sah (d = 5) ✓</div>
            <div className="font-semibold text-[#111110] mt-0.5">(105, 100)</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 6: Ekstraksi Buta (Stego PNG -> Zoom Piksel -> Pesan Utuh)           */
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
