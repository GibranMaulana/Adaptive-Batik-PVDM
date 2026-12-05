import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { AlertCircle, ArrowRight, Loader2, X } from 'lucide-react';
import type { CalculationStep, InspectResponse } from '../../api/types';

gsap.registerPlugin(useGSAP);

export interface InlinePairMathPanelProps {
  pair: { row: number; col: number };
  loading: boolean;
  data: InspectResponse | null;
  error: string | null;
  onClose: () => void;
}

function getChannelBadgeClass(channel: CalculationStep['channel']): string {
  if (channel === 'R') return 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]';
  if (channel === 'G') return 'border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]';
  return 'border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]';
}

function formatRgbCss(rgb: [number, number, number]): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function CompactChannelRow({ step }: { step: CalculationStep }) {
  const indicatorLabel =
    step.indicator !== undefined && step.indicator !== null
      ? `PI ${step.indicator.toString(2).padStart(2, '0')}`
      : null;
  const fobpTriggered = step.fobp_triggered === true;

  return (
    <div className="rounded-md border border-[#E4DFD3] bg-[#FDFCF9] px-2.5 py-1.5 text-[10px] tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full border px-1.5 py-[1px] text-[9px] font-semibold ${getChannelBadgeClass(step.channel)}`}
          >
            {step.channel}
          </span>
          <span className="font-semibold text-[#111110]">
            ({step.before[0]}, {step.before[1]}) → ({step.after[0]}, {step.after[1]})
          </span>
          {indicatorLabel && (
            <span className="rounded-full border border-[#9A6B2F]/30 bg-[#9A6B2F]/10 px-1.5 py-[1px] text-[9px] font-medium text-[#9A6B2F]">
              {indicatorLabel}
            </span>
          )}
        </div>

        <span
          className={`rounded-full border px-1.5 py-[1px] text-[9px] font-semibold ${
            fobpTriggered
              ? 'border-[#B45309]/40 bg-[#B45309]/12 text-[#B45309]'
              : 'border-[#E4DFD3] bg-[#F6F4EF] text-[#6B665C]'
          }`}
        >
          {fobpTriggered ? 'FOBP' : 'FOBP: 0'}
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#6B665C]">
        <span>
          |d|{' '}
          <strong className="font-semibold text-[#111110]">
            {step.difference_before}→{step.difference_after}
          </strong>
        </span>
        <span>
          bits <strong className="font-semibold text-[#111110]">{step.bits} b</strong>
        </span>
        <span>
          FREM{' '}
          <strong className="font-semibold text-[#111110]">
            {step.frem_before}→{step.frem_after}
          </strong>
        </span>
        <span>
          Range [{step.range[0]},{step.range[1]}]
        </span>
        <span className="truncate text-[#9A6B2F]">
          {step.payload_bits || '—'} ({step.payload_value})
        </span>
      </div>
    </div>
  );
}

export function InlinePairMathPanel({
  pair,
  loading,
  data,
  error,
  onClose,
}: InlinePairMathPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const el = panelRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add(
        {
          isMotionOk: '(prefers-reduced-motion: no-preference)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          if (!context.conditions?.isMotionOk || context.conditions?.reduceMotion) return;

          gsap.fromTo(
            el,
            { y: 6, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.22,
              ease: 'power2.out',
              clearProps: 'transform,opacity,visibility',
            },
          );
        },
        panelRef,
      );

      return () => mm.revert();
    },
    { scope: panelRef, dependencies: [pair.row, pair.col] },
  );

  const firstStepWithRgb = data?.steps.find((s) => s.rgb_before && s.rgb_after) ?? data?.steps[0];
  const rgbBefore = firstStepWithRgb?.rgb_before;
  const rgbAfter = firstStepWithRgb?.rgb_after;

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label={`PVDM math for Row ${pair.row + 1}, Col ${pair.col + 1} to ${pair.col + 2}`}
      className="mt-2.5 rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/80 p-2.5 text-[10px] tabular-nums"
    >
      {/* Pair Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E4DFD3]/90 pb-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#111110]">
            Row {pair.row + 1}, Col {pair.col + 1}–{pair.col + 2}
          </span>
          {data && (
            <>
              <span className="rounded-full border border-[#E4DFD3] bg-[#FDFCF9] px-1.5 py-[1px] text-[9px] font-medium text-[#111110]">
                {data.bits_embedded.toLocaleString()} bits
              </span>
              <span
                className={`rounded-full border px-1.5 py-[1px] text-[9px] font-semibold ${
                  data.fobp_count > 0
                    ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#B45309]'
                    : 'border-[#E4DFD3] bg-[#FDFCF9] text-[#6B665C]'
                }`}
              >
                FOBP {data.fobp_count.toLocaleString()}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close pixel-pair math"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#E4DFD3] bg-[#FDFCF9] text-[#6B665C] transition-colors hover:border-[#111110] hover:text-[#111110]"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      {/* RGB Before -> After Swatches + Triplets */}
      {(rgbBefore || rgbAfter) && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 rounded-md border border-[#E4DFD3]/80 bg-[#FDFCF9] px-2 py-1.5">
          <div className="flex items-center gap-1.5">
            {rgbBefore && (
              <span className="inline-flex items-center gap-1" aria-label="RGB before">
                <span
                  className="h-3 w-3 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(rgbBefore[0]) }}
                  title={`Px RGB(${rgbBefore[0].join(', ')})`}
                />
                <span
                  className="h-3 w-3 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(rgbBefore[1]) }}
                  title={`Py RGB(${rgbBefore[1].join(', ')})`}
                />
                <span className="text-[9px] text-[#6B665C]">
                  ({rgbBefore[0].join(',')}) ({rgbBefore[1].join(',')})
                </span>
              </span>
            )}
            <ArrowRight className="h-2.5 w-2.5 shrink-0 text-[#6B665C]" aria-hidden="true" />
            {rgbAfter && (
              <span className="inline-flex items-center gap-1" aria-label="RGB after">
                <span
                  className="h-3 w-3 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(rgbAfter[0]) }}
                  title={`P'x RGB(${rgbAfter[0].join(', ')})`}
                />
                <span
                  className="h-3 w-3 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(rgbAfter[1]) }}
                  title={`P'y RGB(${rgbAfter[1].join(', ')})`}
                />
                <span className="text-[9px] font-medium text-[#111110]">
                  ({rgbAfter[0].join(',')}) ({rgbAfter[1].join(',')})
                </span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="mt-1.5">
        {loading && (
          <div className="space-y-1.5" aria-busy="true" aria-label="Loading exact pixel-pair trace">
            <div className="flex items-center gap-1.5 text-[10px] text-[#6B665C]">
              <Loader2 className="h-3 w-3 animate-spin text-[#9A6B2F]" />
              <span>Computing R/G/B pair math…</span>
            </div>
            <div className="h-9 rounded-md border border-[#E4DFD3] bg-[#FDFCF9] motion-safe:animate-pulse" />
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-2.5 py-2 text-[10px] text-rose-900">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-700" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && data && (!data.touched || data.steps.length === 0) && (
          <div className="rounded-md border border-[#E4DFD3] bg-[#FDFCF9] px-2.5 py-2 text-center text-[10px] text-[#6B665C]">
            {data.note ?? 'No payload bits were embedded in this pixel pair.'}
          </div>
        )}

        {!loading && !error && data && data.touched && data.steps.length > 0 && (
          <div className="space-y-1.5">
            {data.steps.map((step, idx) => (
              <CompactChannelRow
                key={`${data.scheme}-${step.row}-${step.columns[0]}-${step.channel}-${idx}`}
                step={step}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
