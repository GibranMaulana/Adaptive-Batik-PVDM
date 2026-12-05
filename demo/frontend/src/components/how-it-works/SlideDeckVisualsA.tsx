import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import kawungGuide from '../../assets/kawung-guide.webp';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* -------------------------------------------------------------------------- */
/* Slide 1: Mengapa Citra Batik & Masalah Steganografi                        */
/* -------------------------------------------------------------------------- */
export function Slide1Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s1-frame',
        { autoAlpha: 0, scale: 0.96 },
        { autoAlpha: 1, scale: 1, duration: 0.55 },
      )
        .fromTo(
          '.s1-scanline',
          { yPercent: -10, autoAlpha: 0 },
          { yPercent: 480, autoAlpha: 0.9, duration: 1.4, ease: 'power1.inOut' },
          '-=0.2',
        )
        .to('.s1-scanline', { autoAlpha: 0, duration: 0.25 })
        .fromTo(
          '.s1-pillar',
          { autoAlpha: 0, y: 14, scale: 0.96 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.14 },
          '-=1.1',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const pillars = [
    {
      tag: '01 · Tekstur',
      title: 'Dualitas Tekstur',
      desc: 'Area halus (kapasitas rendah) bertemu tepi motif tajam (kapasitas tinggi).',
      accent: 'border-[#9A6B2F]/40 bg-[#FDFCF9]/95',
      dot: 'bg-[#9A6B2F]',
    },
    {
      tag: '02 · Batas',
      title: 'Stress-Test FOBP',
      desc: 'Kontras tinggi mendorong intensitas mendekati 0 atau 255.',
      accent: 'border-[#B45309]/40 bg-[#FDFCF9]/95',
      dot: 'bg-[#B45309]',
    },
    {
      tag: '03 · Kanal',
      title: 'Chroma Skewness Biru',
      desc: 'Gradasi biru Megamendung menguji toleransi HVS pada kanal B.',
      accent: 'border-[#1D4ED8]/35 bg-[#FDFCF9]/95',
      dot: 'bg-[#1D4ED8]',
    },
    {
      tag: '04 · Tujuan',
      title: 'Hak Cipta Digital',
      desc: 'Menyisipkan metadata kepemilikan motif tanpa merusak estetika visual.',
      accent: 'border-[#15803D]/40 bg-[#FDFCF9]/95',
      dot: 'bg-[#15803D]',
    },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      <div className="s1-frame relative rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-sm overflow-hidden">
        <div className="relative rounded-xl overflow-hidden border border-[#E4DFD3]/80 bg-[#111110]/5 aspect-[16/10] max-h-[260px] w-full">
          <img
            src={kawungGuide}
            alt="Sampel motif Batik Kawung 01 berukuran 512 x 512 piksel"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111110]/65 via-transparent to-transparent" />
          <div
            aria-hidden="true"
            className="s1-scanline pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#9A6B2F]/0 via-[#9A6B2F]/45 to-[#9A6B2F]/0 border-b border-[#9A6B2F]"
          />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono-tabular text-[#FDFCF9]">
            <span className="px-2.5 py-1 rounded-full bg-[#111110]/75 backdrop-blur-sm border border-white/15">
              Kawung 01 · 512 × 512 px · RGB Lossless
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#9A6B2F]/90 text-white font-medium">
              Cover Image
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {pillars.map((p) => (
          <div
            key={p.title}
            className={`s1-pillar rounded-xl border ${p.accent} px-3.5 py-2.5 shadow-xs`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className={`w-2 h-2 rounded-full ${p.dot}`} />
              <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
                {p.tag}
              </span>
            </div>
            <div className="text-[13px] font-semibold text-[#111110] leading-snug">
              {p.title}
            </div>
            <p className="text-[11.5px] text-[#6B665C] leading-snug mt-0.5">{p.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 2: Pesan Teks -> Header 32-bit + Bitstream                           */
/* -------------------------------------------------------------------------- */
export function Slide2Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s2-char',
        { autoAlpha: 0, scale: 0.85, y: 12 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 0.45 },
      )
        .fromTo(
          '.s2-arrow-1',
          { autoAlpha: 0, x: -8 },
          { autoAlpha: 1, x: 0, duration: 0.3 },
          '-=0.1',
        )
        .fromTo(
          '.s2-utf-bit',
          { autoAlpha: 0, y: -10, scale: 0.8 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.35, stagger: 0.05 },
        )
        .fromTo(
          '.s2-header-box',
          { autoAlpha: 0, x: -16 },
          { autoAlpha: 1, x: 0, duration: 0.45 },
          '-=0.15',
        )
        .fromTo(
          '.s2-tape',
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.5 },
        )
        .fromTo(
          '.s2-tape-seg',
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 0.5, stagger: 0.18 },
          '-=0.2',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const utf8Bits = ['0', '1', '0', '0', '0', '0', '0', '1'];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      {/* Row 1: Character "A" -> UTF-8 */}
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C] mb-3">
          Langkah 1 · Encoding Karakter UTF-8 (ASCII 65)
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="s2-char flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-[#9A6B2F]/12 border border-[#9A6B2F]/35">
            <span className="font-editorial text-3xl text-[#111110] leading-none">"A"</span>
            <span className="text-[10px] font-mono-tabular text-[#9A6B2F] mt-1">1 byte</span>
          </div>

          <span className="s2-arrow-1 text-lg font-mono-tabular text-[#6B665C]">→</span>

          <div className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
            <div className="flex flex-wrap gap-1.5">
              {utf8Bits.map((bit, i) => (
                <span
                  key={i}
                  className={`s2-utf-bit w-8 h-9 rounded-lg flex items-center justify-center font-mono-tabular text-sm font-semibold border ${
                    bit === '1'
                      ? 'bg-[#9A6B2F] text-white border-[#9A6B2F]'
                      : 'bg-[#F6F4EF] text-[#111110] border-[#E4DFD3]'
                  }`}
                >
                  {bit}
                </span>
              ))}
            </div>
            <span className="text-[11px] font-mono-tabular text-[#6B665C]">
              Payload UTF-8 = 8 bit (<code className="text-[#111110]">01000001₂</code>)
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: 32-bit Header */}
      <div className="s2-header-box rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
            Langkah 2 · Tambah Header Panjang 32-Bit (Big-Endian)
          </span>
          <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-full bg-[#B45309]/10 text-[#B45309] font-medium">
            Nilai = 1 byte
          </span>
        </div>
        <div className="font-mono-tabular text-xs sm:text-[13px] tracking-wider bg-[#F6F4EF] border border-[#E4DFD3] rounded-xl px-3.5 py-2.5 text-[#111110] overflow-x-auto">
          <span className="text-[#6B665C]">00000000 00000000 00000000 0000000</span>
          <span className="text-[#B45309] font-bold">1</span>
        </div>
        <p className="text-[11.5px] text-[#6B665C] mt-2">
          31 bit nol diikuti bit <code className="text-[#111110] font-semibold">1</code> menandai panjang payload tepat 1 byte.
        </p>
      </div>

      {/* Row 3: Combined 40-bit binary tape */}
      <div className="s2-tape rounded-2xl border border-[#15803D]/30 bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#15803D] font-semibold">
            Langkah 3 · Pita Bitstream Final (40 Bit)
          </span>
          <span className="text-[11px] font-mono-tabular text-[#6B665C]">32 + 8 = 40 bit</span>
        </div>
        <div className="flex h-10 rounded-xl overflow-hidden border border-[#E4DFD3] font-mono-tabular text-xs font-semibold">
          <div className="s2-tape-seg flex-[4] bg-[#B45309]/15 text-[#B45309] flex items-center justify-center border-r border-[#E4DFD3] px-2">
            Header 32-bit (000…0001)
          </div>
          <div className="s2-tape-seg flex-[1.4] bg-[#15803D] text-white flex items-center justify-center px-2">
            01000001
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 3: Pemisahan Kanal RGB & Pemindaian Pasangan Piksel                  */
/* -------------------------------------------------------------------------- */
export function Slide3Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s3-layer-r',
        { autoAlpha: 0, x: -24, y: -12 },
        { autoAlpha: 1, x: 0, y: 0, duration: 0.45 },
      )
        .fromTo(
          '.s3-layer-g',
          { autoAlpha: 0, x: -12, y: -6 },
          { autoAlpha: 1, x: 0, y: 0, duration: 0.45 },
          '-=0.25',
        )
        .fromTo(
          '.s3-layer-b',
          { autoAlpha: 0, x: 0, y: 0 },
          { autoAlpha: 1, x: 0, y: 0, duration: 0.45 },
          '-=0.25',
        )
        .fromTo(
          '.s3-pair-box',
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1 },
          '-=0.1',
        )
        .fromTo(
          '.s3-scanner',
          { xPercent: -10, autoAlpha: 0 },
          { xPercent: 210, autoAlpha: 1, duration: 1.3, ease: 'power2.inOut' },
        )
        .to('.s3-scanner', { autoAlpha: 0.25, duration: 0.3 });

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const pairs = [
    { label: 'Pasangan 0', cols: 'Kol 0–1', p: 219, q: 201 },
    { label: 'Pasangan 1', cols: 'Kol 2–3', p: 203, q: 185 },
    { label: 'Pasangan 2', cols: 'Kol 4–5', p: 155, q: 158 },
    { label: 'Pasangan 3 (Kawung)', cols: 'Kol 6–7', p: 178, q: 220, highlight: true },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-4">
      {/* RGB Layer Separation */}
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C] mb-3">
          1 · Pemisahan 3 Kanal Intensitas [0–255]
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="s3-layer-r rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/8 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#B91C1C]">Kanal R</span>
              <span className="text-[10px] font-mono-tabular text-[#6B665C]">Urutan #1</span>
            </div>
            <div className="mt-2 font-mono-tabular text-xs text-[#111110]">178, 220</div>
          </div>
          <div className="s3-layer-g rounded-xl border border-[#15803D]/30 bg-[#15803D]/8 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#15803D]">Kanal G</span>
              <span className="text-[10px] font-mono-tabular text-[#6B665C]">Urutan #2</span>
            </div>
            <div className="mt-2 font-mono-tabular text-xs text-[#111110]">131, 175</div>
          </div>
          <div className="s3-layer-b rounded-xl border border-[#1D4ED8]/30 bg-[#1D4ED8]/8 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1D4ED8]">Kanal B</span>
              <span className="text-[10px] font-mono-tabular text-[#6B665C]">Urutan #3</span>
            </div>
            <div className="mt-2 font-mono-tabular text-xs text-[#111110]">80, 117</div>
          </div>
        </div>
      </div>

      {/* Horizontal Pair Scanner */}
      <div className="relative rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
            2 · Pemindaian Pasangan Horizontal (P, Q) Kiri → Kanan
          </span>
          <span className="text-[11px] font-mono-tabular text-[#9A6B2F] font-medium">
            Baris 0 · Kanal R
          </span>
        </div>

        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div
            aria-hidden="true"
            className="s3-scanner pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#9A6B2F]/20 to-transparent border-r-2 border-[#9A6B2F]"
          />
          {pairs.map((pair) => (
            <div
              key={pair.label}
              className={`s3-pair-box rounded-xl border p-2.5 font-mono-tabular ${
                pair.highlight
                  ? 'border-[#9A6B2F] bg-[#9A6B2F]/10'
                  : 'border-[#E4DFD3] bg-[#F6F4EF]'
              }`}
            >
              <div className="text-[10px] text-[#6B665C]">{pair.cols}</div>
              <div className="text-xs font-semibold text-[#111110] mt-1">
                ({pair.p}, {pair.q})
              </div>
              <div className="text-[10px] text-[#9A6B2F] mt-0.5">
                d = {Math.abs(pair.p - pair.q)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide 4: Wawasan HVS (ITU-R BT.601-7) & 3 Skema RGB                        */
/* -------------------------------------------------------------------------- */
export function Slide4Visual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s4-bar-fill',
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: 'left center',
          duration: 0.75,
          stagger: 0.14,
        },
      )
        .fromTo(
          '.s4-table-card',
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.12 },
          '-=0.2',
        )
        .fromTo(
          '.s4-skip-alert',
          { autoAlpha: 0, x: -12 },
          { autoAlpha: 1, x: 0, duration: 0.4 },
          '-=0.1',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount], revertOnUpdate: true },
  );

  const hvsChannels = [
    {
      name: 'Hijau (G) · Bobot 58,7%',
      pct: '58.7%',
      barColor: 'bg-[#15803D]',
      textColor: 'text-[#15803D]',
      tableLabel: '7-Level Protektif',
      ranges: 'Rentang sempit di area halus (mulai [0, 3], w=4, t=2 bit) agar noise minimal.',
    },
    {
      name: 'Merah (R) · Bobot 29,9%',
      pct: '29.9%',
      barColor: 'bg-[#B45309]',
      textColor: 'text-[#B45309]',
      tableLabel: '6-Level Standar',
      ranges: 'Keseimbangan kapasitas & ketahanan tepi [0–7, 8–15, …, 128–255].',
    },
    {
      name: 'Biru (B) · Bobot 11,4%',
      pct: '11.4%',
      barColor: 'bg-[#1D4ED8]',
      textColor: 'text-[#1D4ED8]',
      tableLabel: '5-Level Ekspansif',
      ranges: 'Rentang lebih lebar (mulai [0, 15], t=4 bit) untuk kapasitas maksimal.',
    },
  ];

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3.5">
      {/* ITU-R BT.601-7 Bars */}
      <div className="rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B665C]">
            Sensitivitas Luminansi HVS (ITU-R BT.601-7)
          </span>
          <code className="text-[11px] font-mono-tabular text-[#111110] font-semibold">
            Y = 0,299R + 0,587G + 0,114B
          </code>
        </div>
        <div className="space-y-2.5">
          {hvsChannels.map((ch) => (
            <div key={ch.name}>
              <div className="flex justify-between text-xs font-mono-tabular mb-1">
                <span className={`font-semibold ${ch.textColor}`}>{ch.name}</span>
                <span className="text-[#6B665C]">{ch.tableLabel}</span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#F6F4EF] border border-[#E4DFD3] overflow-hidden">
                <div
                  className={`s4-bar-fill h-full rounded-full ${ch.barColor}`}
                  style={{ width: ch.pct }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3 Asymmetric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {hvsChannels.map((ch) => (
          <div
            key={ch.tableLabel}
            className="s4-table-card rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs"
          >
            <div className={`text-xs font-bold ${ch.textColor}`}>{ch.tableLabel}</div>
            <p className="text-[11px] text-[#6B665C] mt-1 leading-snug">{ch.ranges}</p>
          </div>
        ))}
      </div>

      {/* Contrast with Scheme 1 */}
      <div className="s4-skip-alert rounded-xl border border-[#B45309]/35 bg-[#B45309]/8 px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-[#B45309]">
            Kontras Skema 1 (Pixel Indicator):
          </span>
          <span className="text-xs text-[#6B665C] ml-1.5">
            Indikator LSB 00/11 &amp; 1 kanal aktif membuat <strong className="text-[#111110]">&gt;83%</strong> kapasitas kanal terbuang.
          </span>
        </div>
        <span className="shrink-0 font-mono-tabular text-[11px] px-2 py-0.5 rounded-full bg-[#B45309] text-white font-semibold">
          Skema 3 Aktif 100%
        </span>
      </div>
    </div>
  );
}
