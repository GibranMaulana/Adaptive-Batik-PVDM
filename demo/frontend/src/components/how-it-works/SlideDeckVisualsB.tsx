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
/* Slide 5: Perhitungan PVDM pada 1 Pasangan Piksel Kawung                    */
/* -------------------------------------------------------------------------- */
export function Slide5Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s5-swatch',
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1 },
      )
        .fromTo(
          '.s5-beat',
          { autoAlpha: 0, x: -12 },
          { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.18 },
        )
        .fromTo(
          '.s5-mod-fill',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.65 },
          '-=0.3',
        )
        .fromTo(
          '.s5-result-pill',
          { autoAlpha: 0, scale: 0.92 },
          { autoAlpha: 1, scale: 1, duration: 0.45 },
          '-=0.15',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const beats = [
    {
      step: '1 · Hitung Selisih',
      eq: 'd = |178 − 220| = 42',
    },
    {
      step: '2 · Rentang & Bit',
      eq: '[32, 63] → w = 32 → t = 5 bit',
    },
    {
      step: '3 · FREM & Jarak',
      eq: 'FREM = 14 → b = 16 (m = 2)',
    },
    {
      step: '4 · Geser Merata',
      eq: '(178+1, 220+1) → (179, 221)',
    },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      {/* Live RGB Swatches */}
      <div className="grid grid-cols-2 gap-3">
        <div className="s5-swatch rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 flex items-center gap-3 shadow-xs">
          <div
            className="w-11 h-11 rounded-lg border border-black/10 shrink-0"
            style={{ backgroundColor: 'rgb(178, 131, 80)' }}
          />
          <div className="font-mono-tabular">
            <div className="text-[10px] uppercase tracking-wider text-[#6B665C]">
              Kolom 6 · P
            </div>
            <div className="text-sm font-bold text-[#111110]">R = 178</div>
            <div className="text-[10.5px] text-[#6B665C]">RGB(178, 131, 80)</div>
          </div>
        </div>

        <div className="s5-swatch rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 flex items-center gap-3 shadow-xs">
          <div
            className="w-11 h-11 rounded-lg border border-black/10 shrink-0"
            style={{ backgroundColor: 'rgb(220, 175, 117)' }}
          />
          <div className="font-mono-tabular">
            <div className="text-[10px] uppercase tracking-wider text-[#6B665C]">
              Kolom 7 · Q
            </div>
            <div className="text-sm font-bold text-[#111110]">R = 220</div>
            <div className="text-[10.5px] text-[#6B665C]">RGB(220, 175, 117)</div>
          </div>
        </div>
      </div>

      {/* 4 Beats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {beats.map((b) => (
          <div
            key={b.step}
            className="s5-beat rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] px-3.5 py-2.5 shadow-xs"
          >
            <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#9A6B2F] font-semibold">
              {b.step}
            </div>
            <code className="block text-xs sm:text-[13px] font-mono-tabular font-semibold text-[#111110] mt-1">
              {b.eq}
            </code>
          </div>
        ))}
      </div>

      {/* Modulus Shift Bar */}
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs">
        <div className="flex items-center justify-between text-[11px] font-mono-tabular mb-2">
          <span className="text-[#6B665C]">Pergeseran Modulus (mod 32)</span>
          <span className="text-[#15803D] font-semibold">14 → 16 (+2, bukan −30)</span>
        </div>
        <div className="relative h-4 rounded-full bg-[#F6F4EF] border border-[#E4DFD3] overflow-hidden">
          <div
            className="s5-mod-fill h-full rounded-full bg-gradient-to-r from-[#9A6B2F] to-[#15803D]"
            style={{ width: '50%' }}
          />
        </div>
        <div className="s5-result-pill mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#15803D]/10 border border-[#15803D]/30 px-3 py-2 font-mono-tabular text-xs">
          <span className="text-[#15803D] font-semibold">
            Verifikasi: (179 + 221) mod 32 = 16
          </span>
          <span className="px-2 py-0.5 rounded-md bg-[#15803D] text-white font-semibold">
            10000₂ (5 bit)
          </span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 6: Proteksi Batas: FOBP & Sub-Range Guard                            */
/* -------------------------------------------------------------------------- */
export function Slide6Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s6-track',
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.4 },
      )
        .fromTo(
          '.s6-underflow',
          { autoAlpha: 0, x: 18 },
          { autoAlpha: 1, x: 0, duration: 0.45 },
        )
        .fromTo(
          '.s6-snap',
          { autoAlpha: 0, x: -24, scale: 0.92 },
          { autoAlpha: 1, x: 0, scale: 1, duration: 0.55, ease: 'back.out(1.4)' },
          '+=0.15',
        )
        .fromTo(
          '.s6-guard',
          { autoAlpha: 0, y: 14 },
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
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      {/* FOBP Boundary Track */}
      <div className="s6-track rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
            1 · Falling-Off-Boundary Protection (FOBP)
          </span>
          <span className="text-[11px] font-mono-tabular text-[#B45309] font-semibold">
            Rentang Valid [0 … 255]
          </span>
        </div>

        {/* Visual Track */}
        <div className="relative py-3 px-2 rounded-xl bg-[#F6F4EF] border border-[#E4DFD3]">
          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#6B665C] mb-2">
            <span className="text-[#B91C1C] font-bold">← &lt; 0 (Underflow)</span>
            <span>0</span>
            <span>128</span>
            <span>255</span>
            <span className="text-[#B91C1C] font-bold">&gt; 255 →</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#E4DFD3] relative">
            <div className="absolute inset-y-0 left-[10%] right-[10%] rounded-full bg-[#15803D]/25" />
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="s6-underflow rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/8 px-3 py-2 font-mono-tabular">
              <div className="text-[10px] uppercase text-[#B91C1C] font-bold">
                Percobaan Awal (Gagal)
              </div>
              <div className="text-xs text-[#111110] mt-0.5 font-semibold">
                (0, 0) → (−1, 0)
              </div>
              <div className="text-[10.5px] text-[#6B665C]">Keluar batas bawah &lt; 0</div>
            </div>

            <div className="s6-snap rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 px-3 py-2 font-mono-tabular">
              <div className="text-[10px] uppercase text-[#15803D] font-bold">
                Koreksi Step 4 FOBP ✓
              </div>
              <div className="text-xs text-[#111110] mt-0.5 font-semibold">
                (−1, 0) ⇒ (1, 2)
              </div>
              <div className="text-[10.5px] text-[#15803D]">(1 + 2) mod 4 = 3 (Target 11₂)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Range Guard */}
      <div className="s6-guard rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9A6B2F] font-semibold">
            2 · Sub-Range Guard (Kunci Rentang Kuantisasi)
          </span>
          <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-full bg-[#9A6B2F]/12 text-[#9A6B2F]">
            Kanal Hijau [4, 7]
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center font-mono-tabular text-xs">
          <div className="rounded-xl border border-[#E4DFD3] bg-[#F6F4EF] p-2.5">
            <div className="text-[10px] text-[#6B665C]">Asli (d = 4)</div>
            <div className="font-semibold text-[#111110] mt-0.5">(104, 100)</div>
          </div>
          <div className="rounded-xl border border-[#B45309]/35 bg-[#B45309]/8 p-2.5">
            <div className="text-[10px] text-[#B45309]">Batal (d = 3 ∉ [4,7])</div>
            <div className="font-semibold text-[#111110] mt-0.5 line-through">(104, 101)</div>
          </div>
          <div className="rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 p-2.5">
            <div className="text-[10px] text-[#15803D] font-semibold">Kandidat Sah (d = 5) ✓</div>
            <div className="font-semibold text-[#111110] mt-0.5">(105, 100)</div>
            <div className="text-[10px] text-[#15803D]">205 mod 4 = 1</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 7: Ekstraksi Buta (Blind Extraction)                                 */
/* -------------------------------------------------------------------------- */
export function Slide7Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s7-node',
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.14 },
      )
        .fromTo(
          '.s7-line',
          { strokeDashoffset: 48 },
          { strokeDashoffset: 0, duration: 0.35, stagger: 0.12 },
          '-=0.4',
        )
        .fromTo(
          '.s7-seal',
          { autoAlpha: 0, scale: 0.92 },
          { autoAlpha: 1, scale: 1, duration: 0.45 },
          '-=0.1',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const steps = [
    {
      num: '01',
      title: 'Stego PNG (Lossless)',
      desc: 'Intensitas piksel tidak terkompresi lossy.',
    },
    {
      num: '02',
      title: 'Baca Header 32-Bit',
      desc: 'Panjang pesan terdeteksi: 1 byte (8 bit).',
    },
    {
      num: '03',
      title: "Hitung (P' + Q') mod 2ᵗ",
      desc: 'Pulihkan t bit dari setiap pasangan & kanal R → G → B.',
    },
    {
      num: '04',
      title: 'Gabung Bit → "A"',
      desc: '01000001₂ didekodekan menjadi karakter "A".',
    },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C] mb-3">
          Alur Pemulihan Tanpa Citra Cover Asli
        </div>

        <div className="space-y-2.5">
          {steps.map((st, idx) => (
            <div key={st.num} className="flex flex-col">
              <div className="s7-node flex items-center gap-3 rounded-xl border border-[#E4DFD3] bg-[#F6F4EF] px-3.5 py-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#9A6B2F] text-white font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0">
                  {st.num}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#111110]">{st.title}</div>
                  <div className="text-[11px] text-[#6B665C]">{st.desc}</div>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <div className="flex justify-center py-0.5">
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <line
                      x1="8"
                      y1="0"
                      x2="8"
                      y2="16"
                      stroke="#9A6B2F"
                      strokeWidth="1.75"
                      strokeDasharray="48"
                      className="s7-line"
                    />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="s7-seal rounded-2xl border border-[#15803D]/35 bg-[#15803D]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#15803D]">
            BER = 0,0% · Tanpa Cover Asli
          </div>
          <div className="text-[11px] text-[#6B665C]">
            Ekstraksi deterministik dan identik dengan payload yang disisipkan.
          </div>
        </div>
        <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-full bg-[#15803D] text-white">
          100% Utuh
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 8: Bukti Eksperimen (45 Citra Batik) & Live Demo                     */
/* -------------------------------------------------------------------------- */
export function Slide8Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      const counter = { low: 0, high: 0 };
      tl.fromTo(
        '.s8-card',
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1 },
      )
        .to(
          counter,
          {
            low: 519,
            high: 566,
            duration: 0.9,
            ease: 'power2.out',
            onUpdate: () => {
              if (capRef.current) {
                capRef.current.textContent = `+${Math.round(counter.low)}%–${Math.round(counter.high)}%`;
              }
            },
          },
          '-=0.3',
        )
        .fromTo(
          '.s8-bar',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.65, stagger: 0.12 },
          '-=0.6',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const metrics = [
    {
      label: 'Lonjakan Kapasitas vs Skema 1',
      value: '+519%–566%',
      sub: 'Kawung: 171,5 KB / 5,23 bpp',
      isAnimatedCap: true,
    },
    {
      label: 'PSNR Kanal Hijau (Skema 3)',
      value: '40,43–53,09 dB',
      sub: 'Tertinggi dibanding Skema 1 & 2',
    },
    {
      label: 'SSIM Luminansi (Y)',
      value: '0,9969–0,9981',
      sub: 'Struktur visual nyaris tak berubah',
    },
    {
      label: 'Korelasi Tepi & Akurasi',
      value: 'r = 0,9574 · BER 0,0%',
      sub: '45 citra Batik (Parang, Kawung, Megamendung)',
    },
  ];

  const bars = [
    { name: 'Skema 3 · HVS Asimetris', pct: '100%', val: '5,23 bpp', color: 'bg-[#15803D]' },
    { name: 'Skema 2 · RGB Simetris', pct: '98%', val: '5,13 bpp', color: 'bg-[#9A6B2F]' },
    { name: 'Skema 1 · Pixel Indicator', pct: '16%', val: '0,84 bpp', color: 'bg-[#B45309]' },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="s8-card rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-3.5 shadow-xs"
          >
            <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
              {m.label}
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#111110] mt-1">
              {m.isAnimatedCap ? <span ref={capRef}>{m.value}</span> : m.value}
            </div>
            <div className="text-[11px] text-[#6B665C] mt-0.5">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Comparison Bars */}
      <div className="s8-card rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C] mb-2.5">
          Perbandingan Kapasitas Rata-Rata pada Kawung (15 Citra)
        </div>
        <div className="space-y-2">
          {bars.map((b) => (
            <div key={b.name}>
              <div className="flex justify-between text-xs font-mono-tabular mb-1">
                <span className="text-[#111110] font-medium">{b.name}</span>
                <span className="text-[#6B665C] font-semibold">{b.val}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F6F4EF] border border-[#E4DFD3] overflow-hidden">
                <div
                  className={`s8-bar h-full rounded-full ${b.color}`}
                  style={{ width: b.pct }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="s8-card flex justify-end">
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#111110] hover:bg-[#9A6B2F] text-[#FDFCF9] px-5 py-2.5 text-xs font-semibold transition-colors shadow-sm"
        >
          Coba di Live Converter
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
