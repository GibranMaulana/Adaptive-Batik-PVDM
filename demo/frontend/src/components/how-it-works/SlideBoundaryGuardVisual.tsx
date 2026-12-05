import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

type GuardTab = 'fobp' | 'subrange';

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const FOBP_TICKS = [-2, -1, 0, 1, 2, 3, 4];
const SRG_TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function SlideBoundaryGuardVisual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<GuardTab>('fobp');

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (activeTab === 'fobp') {
        tl.fromTo(
          '.fobp-stage',
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: 0.35 },
        )
          .fromTo(
            '.fobp-beat1',
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.35 },
            '-=0.15',
          )
          // Beat 2: P slides left from 0 (x=0) to -1 (x=-50) across boundary wall
          .to('.fobp-dot-p', { x: -50, duration: 0.55, ease: 'power2.inOut' })
          .to('.fobp-dot-p', {
            x: -46,
            duration: 0.06,
            repeat: 3,
            yoyo: true,
            ease: 'none',
          })
          .to('.fobp-dot-p', { x: -50, duration: 0.05 })
          .fromTo(
            '.fobp-alert',
            { autoAlpha: 0, scale: 0.94 },
            { autoAlpha: 1, scale: 1, duration: 0.3 },
            '-=0.25',
          )
          // Beat 3: FOBP +2 pushes P (-1 -> +1, x: +50) and Q (0 -> +2, x: +100)
          .fromTo(
            '.fobp-push-arrow',
            { autoAlpha: 0, x: -12 },
            { autoAlpha: 1, x: 0, duration: 0.3 },
            '+=0.2',
          )
          .to(
            '.fobp-dot-p',
            { x: 50, duration: 0.6, ease: 'back.out(1.4)' },
            '-=0.1',
          )
          .to(
            '.fobp-dot-q',
            { x: 100, duration: 0.6, ease: 'back.out(1.4)' },
            '<',
          )
          .fromTo(
            '.fobp-verified',
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.08 },
            '-=0.2',
          );
      } else {
        tl.fromTo(
          '.srg-stage',
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: 0.35 },
        )
          .fromTo(
            '.srg-beat1',
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.35 },
            '-=0.15',
          )
          // Beat 2: d slides left from 4 (x=0) to 3 (x=-38) across 3|4 boundary
          .to('.srg-dot-d', { x: -38, duration: 0.55, ease: 'power2.inOut' })
          .fromTo(
            '.srg-alert',
            { autoAlpha: 0, scale: 0.94 },
            { autoAlpha: 1, scale: 1, duration: 0.3 },
            '-=0.2',
          )
          // Beat 3: Sub-Range Guard springs d right to 5 (x=+38) inside R2 [4,7]
          .to(
            '.srg-dot-d',
            { x: 38, duration: 0.6, ease: 'back.out(1.5)' },
            '+=0.2',
          )
          .fromTo(
            '.srg-verified',
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.08 },
            '-=0.2',
          );
      }

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount, activeTab], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-3">
      {/* 2-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E4DFD3] bg-[#FDFCF9] p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('fobp')}
            className={`rounded-full px-3.5 py-1 text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
              activeTab === 'fobp'
                ? 'bg-[#111110] text-[#FDFCF9]'
                : 'text-[#6B665C] hover:text-[#111110]'
            }`}
          >
            1 · FOBP (Batas Warna 0–255)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subrange')}
            className={`rounded-full px-3.5 py-1 text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
              activeTab === 'subrange'
                ? 'bg-[#111110] text-[#FDFCF9]'
                : 'text-[#6B665C] hover:text-[#111110]'
            }`}
          >
            2 · Sub-Range Guard ([4, 7])
          </button>
        </div>
      </div>

      {activeTab === 'fobp' ? (
        <div className="fobp-stage rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs flex flex-col gap-3">
          {/* Beat 1 Header */}
          <div className="fobp-beat1 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
            <span className="text-[#111110] font-semibold">
              Awal: P = 0, Q = 0 (FREM = 0 → target b = 3 = 11₂, Step 3 mau m₁ = −1)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] font-bold text-[11px]">
              Kanal Hijau · mod 4
            </span>
          </div>

          {/* Physics SVG Number Line (-2 .. 4) */}
          <div className="rounded-xl border border-[#E4DFD3] bg-[#F6F4EF] p-3">
            <svg viewBox="0 0 360 96" className="w-full h-auto overflow-visible">
              {/* Red Forbidden Zone (< 0) */}
              <rect
                x="14"
                y="12"
                width="116"
                height="62"
                rx="8"
                fill="#B91C1C"
                fillOpacity="0.10"
              />
              <text
                x="72"
                y="26"
                textAnchor="middle"
                className="fill-[#B91C1C] text-[8.5px] font-mono-tabular font-bold"
              >
                ZONA TERLARANG (&lt; 0)
              </text>

              {/* Safe Zone (0 .. 255) */}
              <rect
                x="130"
                y="12"
                width="216"
                height="62"
                rx="8"
                fill="#15803D"
                fillOpacity="0.06"
              />
              <text
                x="238"
                y="26"
                textAnchor="middle"
                className="fill-[#15803D] text-[8.5px] font-mono-tabular font-bold"
              >
                ZONA AMAN [0 … 255]
              </text>

              {/* Horizontal Axis */}
              <line x1="22" y1="52" x2="338" y2="52" stroke="#D5CEBE" strokeWidth="2" />

              {/* Bold Vertical Boundary Wall at 0 (x=130) */}
              <line
                x1="130"
                y1="10"
                x2="130"
                y2="76"
                stroke="#B91C1C"
                strokeWidth="2.5"
                strokeDasharray="3 2"
              />
              <text
                x="130"
                y="88"
                textAnchor="middle"
                className="fill-[#B91C1C] text-[8px] font-mono-tabular font-bold"
              >
                DINDING 0
              </text>

              {/* Integer Ticks (-2 .. 4) */}
              {FOBP_TICKS.map((t) => {
                const tx = 30 + (t + 2) * 50;
                return (
                  <g key={t}>
                    <line x1={tx} y1="47" x2={tx} y2="57" stroke="#6B665C" strokeWidth="1.5" />
                    {t !== 0 && (
                      <text
                        x={tx}
                        y="70"
                        textAnchor="middle"
                        className="fill-[#6B665C] text-[9px] font-mono-tabular font-semibold"
                      >
                        {t}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Push Arrow Indicator */}
              <g className="fobp-push-arrow">
                <path
                  d="M 92 38 L 172 38"
                  stroke="#15803D"
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
                <text
                  x="132"
                  y="35"
                  textAnchor="middle"
                  className="fill-[#15803D] text-[8.5px] font-mono-tabular font-bold"
                >
                  Koreksi FOBP (+2) →
                </text>
              </g>

              {/* Animated Pixel Dot Q (starts at 0 => cx=130) */}
              <g className="fobp-dot-q">
                <circle cx="130" cy="58" r="8" fill="#9A6B2F" stroke="#FDFCF9" strokeWidth="1.5" />
                <text
                  x="130"
                  y="61"
                  textAnchor="middle"
                  className="fill-white text-[8px] font-mono-tabular font-bold"
                >
                  Q
                </text>
              </g>

              {/* Animated Pixel Dot P (starts at 0 => cx=130) */}
              <g className="fobp-dot-p">
                <circle cx="130" cy="46" r="8" fill="#15803D" stroke="#FDFCF9" strokeWidth="1.5" />
                <text
                  x="130"
                  y="49"
                  textAnchor="middle"
                  className="fill-white text-[8px] font-mono-tabular font-bold"
                >
                  P
                </text>
              </g>
            </svg>
          </div>

          {/* Beat 2 & Beat 3 Feedback */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono-tabular text-xs">
            <div className="fobp-alert rounded-xl border border-[#B91C1C]/40 bg-[#B91C1C]/8 px-3 py-2.5">
              <div className="text-[10px] uppercase font-bold text-[#B91C1C]">
                Beat 2 · Tabrak Dinding!
              </div>
              <div className="font-bold text-[#111110] mt-0.5">UNDERFLOW! (−1, 0) &lt; 0</div>
              <div className="text-[10.5px] text-[#6B665C] mt-0.5">
                Nilai negatif tidak valid untuk 8-bit.
              </div>
            </div>

            <div className="fobp-verified rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 px-3 py-2.5">
              <div className="text-[10px] uppercase font-bold text-[#15803D]">
                Beat 3 · Pantul Koreksi (+2, +2)
              </div>
              <div className="font-bold text-[#111110] mt-0.5">
                (−1, 0) ⇒ <span className="text-[#15803D]">(1, 2)</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                <span className="px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[10px] font-bold">
                  Aman di [0, 255] ✓
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#15803D]/15 text-[#15803D] text-[10px] font-bold">
                  (1 + 2) mod 4 = 3 = 11₂ ✓
                </span>
              </div>
            </div>
          </div>

          <div className="fobp-verified rounded-xl border border-[#E4DFD3] bg-[#F6F4EF] px-3 py-2 text-[11px] font-mono-tabular text-[#111110]">
            <strong>Inti FOBP:</strong> Tambah +2 ke P &amp; Q = <strong>+4</strong> (kelipatan 2ᵗ),
            sehingga sisa mod 4 <strong>TIDAK berubah</strong>!
          </div>
        </div>
      ) : (
        <div className="srg-stage rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-4 shadow-xs flex flex-col gap-3">
          {/* Beat 1 Header */}
          <div className="srg-beat1 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
            <span className="text-[#111110] font-semibold">
              Awal: (104, 100) → d = 4 ∈ R₂ [4, 7] (target b = 1 = 01₂, Step 3 coba (104, 101))
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#9A6B2F]/12 text-[#9A6B2F] font-bold text-[11px]">
              Kanal Hijau · [4, 7]
            </span>
          </div>

          {/* Physics SVG Difference Track (0 .. 8) */}
          <div className="rounded-xl border border-[#E4DFD3] bg-[#F6F4EF] p-3">
            <svg viewBox="0 0 360 96" className="w-full h-auto overflow-visible">
              {/* R1 [0, 3] Zone */}
              <rect
                x="18"
                y="12"
                width="143"
                height="62"
                rx="8"
                fill="#B45309"
                fillOpacity="0.10"
              />
              <text
                x="89"
                y="26"
                textAnchor="middle"
                className="fill-[#B45309] text-[8.5px] font-mono-tabular font-bold"
              >
                R₁ [0, 3] (SALAH RENTANG)
              </text>

              {/* R2 [4, 7] Target Zone */}
              <rect
                x="161"
                y="12"
                width="145"
                height="62"
                rx="8"
                fill="#15803D"
                fillOpacity="0.10"
              />
              <text
                x="233"
                y="26"
                textAnchor="middle"
                className="fill-[#15803D] text-[8.5px] font-mono-tabular font-bold"
              >
                R₂ [4, 7] (ZONA TARGET)
              </text>

              {/* Axis */}
              <line x1="24" y1="52" x2="338" y2="52" stroke="#D5CEBE" strokeWidth="2" />

              {/* Boundary Line 3 | 4 at x=161 */}
              <line
                x1="161"
                y1="10"
                x2="161"
                y2="76"
                stroke="#B45309"
                strokeWidth="2.5"
                strokeDasharray="3 2"
              />
              <text
                x="161"
                y="88"
                textAnchor="middle"
                className="fill-[#B45309] text-[8px] font-mono-tabular font-bold"
              >
                BATAS 3 | 4
              </text>

              {/* Ticks 0 .. 8 */}
              {SRG_TICKS.map((t) => {
                const tx = 28 + t * 38;
                return (
                  <g key={t}>
                    <line x1={tx} y1="47" x2={tx} y2="57" stroke="#6B665C" strokeWidth="1.5" />
                    <text
                      x={tx}
                      y="70"
                      textAnchor="middle"
                      className="fill-[#6B665C] text-[9px] font-mono-tabular font-semibold"
                    >
                      {t}
                    </text>
                  </g>
                );
              })}

              {/* Animated Marker d (starts at d=4 => cx=180) */}
              <g className="srg-dot-d">
                <circle cx="180" cy="48" r="10" fill="#15803D" stroke="#FDFCF9" strokeWidth="1.5" />
                <text
                  x="180"
                  y="51"
                  textAnchor="middle"
                  className="fill-white text-[8.5px] font-mono-tabular font-bold"
                >
                  d
                </text>
              </g>
            </svg>
          </div>

          {/* Beat 2 & Beat 3 Feedback */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono-tabular text-xs">
            <div className="srg-alert rounded-xl border border-[#B45309]/40 bg-[#B45309]/8 px-3 py-2.5">
              <div className="text-[10px] uppercase font-bold text-[#B45309]">
                Beat 2 · Keluar Rentang!
              </div>
              <div className="font-bold text-[#111110] mt-0.5">
                (104, 101) → d = 3 ∈ [0, 3]
              </div>
              <div className="text-[10.5px] text-[#6B665C] mt-0.5">
                Ekstraktor bisa salah rentang!
              </div>
            </div>

            <div className="srg-verified rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 px-3 py-2.5">
              <div className="text-[10px] uppercase font-bold text-[#15803D]">
                Beat 3 · Koreksi Sub-Range Guard
              </div>
              <div className="font-bold text-[#111110] mt-0.5">
                Kandidat sah: <span className="text-[#15803D]">(105, 100)</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                <span className="px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[10px] font-bold">
                  d = 5 ∈ [4, 7] ✓
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#15803D]/15 text-[#15803D] text-[10px] font-bold">
                  (105+100) mod 4 = 1 = 01₂ ✓
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#15803D]/15 text-[#15803D] text-[10px] font-bold">
                  Galat terkecil (+1)² = 1 ✓
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
