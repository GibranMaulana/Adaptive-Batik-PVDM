import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Eye, Search } from 'lucide-react';

gsap.registerPlugin(useGSAP);

interface VisualProps {
  replayCount: number;
}

interface ModulusCase {
  id: string;
  tabLabel: string;
  shortDesc: string;
  b: number;
  bits: string[];
  mDirect: number;
  mComp: number;
  useComplement: boolean;
  chosenLabel: string;
  rejectedLabel: string;
  chosenSweep: 0 | 1;
  chosenLargeArc: 0 | 1;
  chosenSteps: number;
  rejectedSweep: 0 | 1;
  rejectedLargeArc: 0 | 1;
  deltaP: number;
  deltaQ: number;
  pPrime: number;
  qPrime: number;
  dPrime: number;
  rationale: string;
}

const FREM = 14;
const MOD_TOTAL = 32;
const HALF_MOD = 16;
const COVER_P = 178;
const COVER_Q = 220;

const MODULUS_CASES: ModulusCase[] = [
  {
    id: 'even',
    tabLabel: 'Kasus 1 · Genap (b=16)',
    shortDesc: 'm = 2 ≤ 16 → pilih +2, bagi rata (+1, +1)',
    b: 16,
    bits: ['1', '0', '0', '0', '0'],
    mDirect: 2,
    mComp: 30,
    useComplement: false,
    chosenLabel: '+2 (m)',
    rejectedLabel: '30 (m₁) ✕',
    chosenSweep: 1,
    chosenLargeArc: 0,
    chosenSteps: 2,
    rejectedSweep: 0,
    rejectedLargeArc: 1,
    deltaP: 1,
    deltaQ: 1,
    pPrime: 179,
    qPrime: 221,
    dPrime: 42,
    rationale: 'Genap (+2): dibagi rata ⌈2/2⌉ = +1 ke P dan ⌊2/2⌋ = +1 ke Q.',
  },
  {
    id: 'odd',
    tabLabel: 'Kasus 2 · Ganjil (b=17)',
    shortDesc: 'm = 3 ≤ 16 → pilih +3, (+2, +1)',
    b: 17,
    bits: ['1', '0', '0', '0', '1'],
    mDirect: 3,
    mComp: 29,
    useComplement: false,
    chosenLabel: '+3 (m)',
    rejectedLabel: '29 (m₁) ✕',
    chosenSweep: 1,
    chosenLargeArc: 0,
    chosenSteps: 3,
    rejectedSweep: 0,
    rejectedLargeArc: 1,
    deltaP: 2,
    deltaQ: 1,
    pPrime: 180,
    qPrime: 221,
    dPrime: 41,
    rationale: 'Naik ganjil (+3): piksel kecil P dapat ⌈3/2⌉ = +2 agar d′ tetap rapat.',
  },
  {
    id: 'wrap',
    tabLabel: 'Kasus 3 · Memutar m₁ (b=31)',
    shortDesc: 'm = 17 > 16 → pilih komplemen m₁ = −15',
    b: 31,
    bits: ['1', '1', '1', '1', '1'],
    mDirect: 17,
    mComp: 15,
    useComplement: true,
    chosenLabel: '−15 (m₁)',
    rejectedLabel: '17 (m) ✕',
    chosenSweep: 0,
    chosenLargeArc: 0,
    chosenSteps: 15,
    rejectedSweep: 1,
    rejectedLargeArc: 1,
    deltaP: -7,
    deltaQ: -8,
    pPrime: 171,
    qPrime: 212,
    dPrime: 41,
    rationale: 'Turun (−15): piksel besar Q dapat ⌈15/2⌉ = −8 agar d′ tetap di [32,63].',
  },
];

const BIT_WEIGHTS = [16, 8, 4, 2, 1];
const CX = 110;
const CY = 110;
const RING_R = 78;
const ARC_R = 64;

function polarXY(val: number, r: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (val / MOD_TOTAL) * 2 * Math.PI;
  return {
    x: CX + r * Math.cos(angle),
    y: CY + r * Math.sin(angle),
  };
}

function buildArcPath(
  r: number,
  startVal: number,
  endVal: number,
  sweep: 0 | 1,
  largeArc: 0 | 1,
): string {
  const p1 = polarXY(startVal, r);
  const p2 = polarXY(endVal, r);
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
}

function shouldReduceMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, n));
}

export function SlideModulusClockVisual({ replayCount }: VisualProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [caseIdx, setCaseIdx] = useState<number>(0);
  const [diffMode, setDiffMode] = useState<'normal' | 'diff20'>('normal');

  const active = MODULUS_CASES[caseIdx] ?? MODULUS_CASES[0];
  const chosenArcLen = (active.chosenSteps / MOD_TOTAL) * 2 * Math.PI * ARC_R;

  useGSAP(
    () => {
      const reduce = shouldReduceMotion();
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.s5c-clock-node',
        { autoAlpha: 0, scale: 0.9 },
        { autoAlpha: 1, scale: 1, duration: 0.35 },
      )
        .fromTo(
          '.s5c-rejected-arc',
          { autoAlpha: 0 },
          { autoAlpha: 0.7, duration: 0.3 },
          '-=0.15',
        )
        .fromTo(
          '.s5c-chosen-arc',
          { strokeDashoffset: chosenArcLen, autoAlpha: 0.4 },
          { strokeDashoffset: 0, autoAlpha: 1, duration: 0.65, ease: 'power2.out' },
          '-=0.1',
        )
        .fromTo(
          '.s5c-deriv-card',
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.08 },
          '-=0.45',
        )
        .fromTo(
          '.s5c-compare',
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.35 },
          '-=0.2',
        );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: rootRef, dependencies: [replayCount, caseIdx], revertOnUpdate: true },
  );

  const fremPos = polarXY(FREM, RING_R);
  const targetPos = polarXY(active.b, RING_R);
  const chosenArcPath = buildArcPath(
    ARC_R,
    FREM,
    active.b,
    active.chosenSweep,
    active.chosenLargeArc,
  );
  const rejectedArcPath = buildArcPath(
    ARC_R - 9,
    FREM,
    active.b,
    active.rejectedSweep,
    active.rejectedLargeArc,
  );

  const stegoPColor =
    diffMode === 'normal'
      ? `rgb(${active.pPrime}, 131, 80)`
      : `rgb(${clampByte(COVER_P + active.deltaP * 20)}, 131, 80)`;
  const stegoQColor =
    diffMode === 'normal'
      ? `rgb(${active.qPrime}, 175, 117)`
      : `rgb(${clampByte(COVER_Q + active.deltaQ * 20)}, 175, 117)`;

  const fmtDelta = (d: number) => (d >= 0 ? `+${d}` : `${d}`);

  return (
    <div ref={rootRef} className="w-full h-full flex flex-col justify-center gap-2.5">
      {/* 1. Interactive 3-Case Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {MODULUS_CASES.map((c, idx) => {
            const isSelected = idx === caseIdx;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCaseIdx(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-mono-tabular font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#111110] text-[#FDFCF9] border-[#111110]'
                    : 'bg-[#FDFCF9] text-[#6B665C] border-[#E4DFD3] hover:border-[#9A6B2F] hover:text-[#111110]'
                }`}
              >
                {c.tabLabel}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-mono-tabular text-[#15803D] font-semibold">
          {active.shortDesc}
        </span>
      </div>

      {/* 2. Main 2-Column Stage: SVG Modulus Clock + Derivation/Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        {/* Left: SVG Lingkaran Modulus (mod 32) */}
        <div className="s5c-clock-node md:col-span-5 rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs flex flex-col items-center justify-center">
          <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#6B665C] mb-1">
            Lingkaran Modulus (mod 32)
          </div>

          <svg viewBox="0 0 220 220" className="w-full max-w-[205px] h-auto">
            {/* Outer Base Circle */}
            <circle
              cx={CX}
              cy={CY}
              r={RING_R}
              fill="none"
              stroke="#E4DFD3"
              strokeWidth="1.5"
            />

            {/* 32 Tick Marks + Cardinal Labels */}
            {Array.from({ length: MOD_TOTAL }).map((_, v) => {
              const pOuter = polarXY(v, RING_R + 4);
              const pInner = polarXY(v, v % 8 === 0 ? RING_R - 6 : RING_R - 3);
              const labelPos = polarXY(v, RING_R + 15);
              return (
                <g key={v}>
                  <line
                    x1={pInner.x}
                    y1={pInner.y}
                    x2={pOuter.x}
                    y2={pOuter.y}
                    stroke={v % 8 === 0 ? '#6B665C' : '#D5CEBE'}
                    strokeWidth={v % 8 === 0 ? 1.5 : 1}
                  />
                  {v % 8 === 0 && (
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 3}
                      textAnchor="middle"
                      className="fill-[#6B665C] text-[9px] font-mono-tabular font-semibold"
                    >
                      {v}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Rejected Longer Arc */}
            <path
              d={rejectedArcPath}
              fill="none"
              stroke="#B91C1C"
              strokeOpacity="0.35"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              className="s5c-rejected-arc"
            />

            {/* Chosen Shorter Arc */}
            <path
              d={chosenArcPath}
              fill="none"
              stroke="#15803D"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={chosenArcLen}
              className="s5c-chosen-arc"
            />

            {/* FREM = 14 Dot */}
            <circle cx={fremPos.x} cy={fremPos.y} r="6" fill="#9A6B2F" />
            <text
              x={fremPos.x + 10}
              y={fremPos.y + 12}
              className="fill-[#9A6B2F] text-[9px] font-mono-tabular font-bold"
            >
              14
            </text>

            {/* Target b Dot */}
            <circle cx={targetPos.x} cy={targetPos.y} r="6" fill="#15803D" />
            <text
              x={targetPos.x - 10}
              y={targetPos.y - 8}
              textAnchor="middle"
              className="fill-[#15803D] text-[9px] font-mono-tabular font-bold"
            >
              b={active.b}
            </text>

            {/* Center Decision Rule */}
            <text
              x={CX}
              y={CY - 8}
              textAnchor="middle"
              className="fill-[#6B665C] text-[9px] font-mono-tabular"
            >
              m = {active.mDirect} ≤ {HALF_MOD}?
            </text>
            <text
              x={CX}
              y={CY + 6}
              textAnchor="middle"
              className="fill-[#15803D] text-[10.5px] font-mono-tabular font-bold"
            >
              {active.useComplement ? `Tidak → ${active.chosenLabel}` : `Ya → ${active.chosenLabel}`}
            </text>
            <text
              x={CX}
              y={CY + 20}
              textAnchor="middle"
              className="fill-[#B91C1C]/75 text-[8.5px] font-mono-tabular"
            >
              {active.rejectedLabel}
            </text>
          </svg>
        </div>

        {/* Right: Step-by-Step Derivation & Pixel Split */}
        <div className="md:col-span-7 flex flex-col gap-2.5 justify-between">
          {/* Asal FREM & Asal b */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="s5c-deriv-card rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-2.5 shadow-2xs">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono-tabular uppercase text-[#9A6B2F] font-semibold">
                  Asal FREM
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#9A6B2F] text-white font-mono-tabular text-[10px] font-bold">
                  14
                </span>
              </div>
              <div className="font-mono-tabular text-[11px] text-[#111110]">
                178 + 220 = <strong>398</strong>
              </div>
              <div className="font-mono-tabular text-[10.5px] text-[#6B665C]">
                398 = 12×32 + <strong className="text-[#9A6B2F]">14</strong>
              </div>
            </div>

            <div className="s5c-deriv-card rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-2.5 shadow-2xs">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono-tabular uppercase text-[#15803D] font-semibold">
                  Asal b (5 bit)
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#15803D] text-white font-mono-tabular text-[10px] font-bold">
                  {active.b}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {active.bits.map((bit, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <span
                      className={`w-5 h-5 rounded font-mono-tabular text-[11px] font-bold flex items-center justify-center border ${
                        bit === '1'
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-[#F6F4EF] text-[#111110] border-[#E4DFD3]'
                      }`}
                    >
                      {bit}
                    </span>
                    <span className="text-[8.5px] font-mono-tabular text-[#6B665C]">
                      {BIT_WEIGHTS[i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pixel Split Box */}
          <div className="s5c-deriv-card rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-2xs flex flex-col gap-2">
            <div className="flex items-center justify-between text-[10.5px] font-mono-tabular">
              <span className="uppercase tracking-wider text-[#6B665C] font-semibold">
                Pembagian Pergeseran ke (P, Q)
              </span>
              <span className="text-[#15803D] font-bold">
                P′ = {active.pPrime}, Q′ = {active.qPrime}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono-tabular text-xs">
              <div className="rounded-lg bg-[#F6F4EF] border border-[#E4DFD3] px-2.5 py-1.5 flex items-center justify-between">
                <span>P: 178</span>
                <span className="px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[10.5px] font-bold">
                  {fmtDelta(active.deltaP)}
                </span>
                <strong>{active.pPrime}</strong>
              </div>
              <div className="rounded-lg bg-[#F6F4EF] border border-[#E4DFD3] px-2.5 py-1.5 flex items-center justify-between">
                <span>Q: 220</span>
                <span className="px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[10.5px] font-bold">
                  {fmtDelta(active.deltaQ)}
                </span>
                <strong>{active.qPrime}</strong>
              </div>
            </div>

            <div className="text-[11px] text-[#6B665C] leading-snug">{active.rationale}</div>

            <div className="rounded-lg bg-[#15803D]/10 border border-[#15803D]/30 px-2.5 py-1.5 font-mono-tabular text-[11px] text-[#15803D] font-semibold">
              d′ = {active.dPrime} ∈ [32,63] &nbsp;·&nbsp; ({active.pPrime}+{active.qPrime}) mod 32 ={' '}
              {active.b} ✓
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Strip: Live Cover vs Stego Swatches + ×20 Diff Toggle */}
      <div className="s5c-compare rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] p-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-mono-tabular text-[#6B665C]">
            Cover (178, 220) vs Stego ({active.pPrime}, {active.qPrime})
          </span>
          <div className="inline-flex rounded-full border border-[#E4DFD3] bg-[#F6F4EF] p-0.5">
            <button
              type="button"
              onClick={() => setDiffMode('normal')}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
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
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            <div
              className="h-12 rounded-lg border border-black/15 flex items-end p-1.5"
              style={{ backgroundColor: 'rgb(178, 131, 80)' }}
            >
              <span className="text-[9.5px] font-mono-tabular bg-black/60 text-white px-1 rounded">
                Cover P: 178
              </span>
            </div>
            <div
              className="h-12 rounded-lg border border-black/15 flex items-end p-1.5"
              style={{ backgroundColor: 'rgb(220, 175, 117)' }}
            >
              <span className="text-[9.5px] font-mono-tabular bg-black/60 text-white px-1 rounded">
                Cover Q: 220
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div
              className="h-12 rounded-lg border border-black/15 flex items-end p-1.5 transition-colors duration-300"
              style={{ backgroundColor: stegoPColor }}
            >
              <span className="text-[9.5px] font-mono-tabular bg-black/60 text-white px-1 rounded">
                Stego P′: {active.pPrime}
                {diffMode === 'diff20' ? ` (${fmtDelta(active.deltaP)}×20)` : ''}
              </span>
            </div>
            <div
              className="h-12 rounded-lg border border-black/15 flex items-end p-1.5 transition-colors duration-300"
              style={{ backgroundColor: stegoQColor }}
            >
              <span className="text-[9.5px] font-mono-tabular bg-black/60 text-white px-1 rounded">
                Stego Q′: {active.qPrime}
                {diffMode === 'diff20' ? ` (${fmtDelta(active.deltaQ)}×20)` : ''}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
