import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { AlertCircle, ArrowRight, Loader2, X } from 'lucide-react';
import { inspectBlock } from '../../api/client';
import type { CalculationStep, InspectResponse, SchemeName } from '../../api/types';
import { ALL_SCHEMES } from '../../utils/payload';
import { MicroPixelGrid } from './MicroPixelGrid';
import type { SelectedActivityCell } from './PixelActivityGrid';

gsap.registerPlugin(useGSAP);

interface CellInspectorDrawerProps {
  motif: string;
  filename: string;
  message: string;
  selectedCell: SelectedActivityCell;
  onChangeScheme: (scheme: SchemeName) => void;
  onClose: () => void;
}

const SCHEME_PILL_LABELS: Record<SchemeName, string> = {
  scheme1: '01 · MPI',
  scheme2: '02 · Symmetric',
  scheme3: '03 · Proposed HVS',
};

function getChannelBadgeClass(channel: CalculationStep['channel']): string {
  if (channel === 'R') return 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]';
  if (channel === 'G') return 'border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]';
  return 'border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]';
}

function formatRgbCss(rgb: [number, number, number]): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function InspectStepCard({ step }: { step: CalculationStep }) {
  const indicatorLabel =
    step.indicator !== undefined && step.indicator !== null
      ? `PI ${step.indicator.toString(2).padStart(2, '0')}`
      : null;
  const fobpTriggered = step.fobp_triggered === true;

  return (
    <article className="rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] p-3 text-[11px] tabular-nums">
      {/* Row/Col, Channel + PI, FOBP */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#E4DFD3]/80 pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#111110]">
            Row {step.row + 1}, Col {step.columns[0] + 1}–{step.columns[1] + 1}
          </span>
          <span
            className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${getChannelBadgeClass(step.channel)}`}
          >
            {step.channel}
          </span>
          {indicatorLabel && (
            <span className="rounded-full border border-[#9A6B2F]/30 bg-[#9A6B2F]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#9A6B2F]">
              {indicatorLabel}
            </span>
          )}
        </div>

        <span
          className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${
            fobpTriggered
              ? 'border-[#B45309]/40 bg-[#B45309]/12 text-[#B45309]'
              : 'border-[#E4DFD3] bg-[#F6F4EF] text-[#6B665C]'
          }`}
        >
          {fobpTriggered ? 'FOBP' : 'FOBP: 0'}
        </span>
      </div>

      {/* True-color rgb_before -> rgb_after neighbor swatches + (Px, Py) -> (P'x, P'y) */}
      <div className="mt-2 rounded-md border border-[#E4DFD3]/80 bg-[#F6F4EF]/70 px-2.5 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {step.rgb_before && (
              <span className="inline-flex items-center gap-1" aria-label="RGB before swatches">
                <span
                  className="h-3.5 w-3.5 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(step.rgb_before[0]) }}
                  title={`Px RGB(${step.rgb_before[0].join(', ')})`}
                />
                <span
                  className="h-3.5 w-3.5 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(step.rgb_before[1]) }}
                  title={`Py RGB(${step.rgb_before[1].join(', ')})`}
                />
              </span>
            )}
            <ArrowRight className="h-3 w-3 shrink-0 text-[#6B665C]" aria-hidden="true" />
            {step.rgb_after && (
              <span className="inline-flex items-center gap-1" aria-label="RGB after swatches">
                <span
                  className="h-3.5 w-3.5 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(step.rgb_after[0]) }}
                  title={`P'x RGB(${step.rgb_after[0].join(', ')})`}
                />
                <span
                  className="h-3.5 w-3.5 rounded-xs border border-[#111110]/20"
                  style={{ backgroundColor: formatRgbCss(step.rgb_after[1]) }}
                  title={`P'y RGB(${step.rgb_after[1].join(', ')})`}
                />
              </span>
            )}
          </div>

          <span className="text-[11px] font-semibold text-[#111110]">
            ({step.before[0]}, {step.before[1]}) → ({step.after[0]}, {step.after[1]})
          </span>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#6B665C]">
          <span>Original (Px, Py) → Modified (P&apos;x, P&apos;y)</span>
          <span className="font-semibold text-[#111110]">
            |d| {step.difference_before} → {step.difference_after}
          </span>
        </div>
      </div>

      {/* Range, t bits, Payload, FREM */}
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
        <div>
          <span className="text-[#6B665C]">Range: </span>
          <span className="font-semibold text-[#111110]">
            [{step.range[0]}, {step.range[1]}]
          </span>
        </div>
        <div>
          <span className="text-[#6B665C]">t bits: </span>
          <span className="font-semibold text-[#111110]">{step.bits} b</span>
        </div>
        <div className="truncate">
          <span className="text-[#6B665C]">Payload: </span>
          <span className="font-semibold text-[#9A6B2F]">
            {step.payload_bits || '—'} ({step.payload_value})
          </span>
        </div>
        <div className="truncate">
          <span className="text-[#6B665C]">FREM: </span>
          <span className="font-semibold text-[#111110]">
            {step.frem_before} → {step.frem_after}
          </span>
        </div>
      </div>
    </article>
  );
}

export function CellInspectorDrawer({
  motif,
  filename,
  message,
  selectedCell,
  onChangeScheme,
  onClose,
}: CellInspectorDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null);

  const blockContextKey = `${motif}|${filename}|${message}|${selectedCell.gx}|${selectedCell.gy}|${selectedCell.blockSize}`;
  const requestKey = `${blockContextKey}|${selectedCell.scheme}`;
  const [inspectState, setInspectState] = useState<{
    key: string;
    data: InspectResponse | null;
    error: string | null;
  }>({ key: '', data: null, error: null });

  const [selectedPairState, setSelectedPairState] = useState<{
    blockKey: string;
    row: number;
    col: number;
  } | null>(null);

  const selectedPair =
    selectedPairState && selectedPairState.blockKey === blockContextKey
      ? { row: selectedPairState.row, col: selectedPairState.col }
      : null;

  const pairRequestKey = selectedPair
    ? `${requestKey}|${selectedPair.row}|${selectedPair.col}`
    : null;
  const [pairInspectState, setPairInspectState] = useState<{
    key: string;
    data: InspectResponse | null;
    error: string | null;
  }>({ key: '', data: null, error: null });

  useGSAP(
    () => {
      const el = drawerRef.current;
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
            { y: 16, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.34,
              ease: 'power3.out',
              clearProps: 'transform,opacity,visibility',
            },
          );
        },
        drawerRef,
      );

      return () => mm.revert();
    },
    { scope: drawerRef },
  );

  useEffect(() => {
    const controller = new AbortController();
    const row = selectedCell.gy * selectedCell.blockSize;
    const col = selectedCell.gx * selectedCell.blockSize;

    inspectBlock(
      {
        motif,
        filename,
        message,
        scheme: selectedCell.scheme,
        row,
        col,
        block_size: selectedCell.blockSize,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        setInspectState({ key: requestKey, data: res, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setInspectState({
          key: requestKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to inspect selected block.',
        });
      });

    return () => {
      controller.abort();
    };
  }, [
    requestKey,
    motif,
    filename,
    message,
    selectedCell.scheme,
    selectedCell.gx,
    selectedCell.gy,
    selectedCell.blockSize,
  ]);

  const selectedPairRow = selectedPair?.row ?? null;
  const selectedPairCol = selectedPair?.col ?? null;

  useEffect(() => {
    if (pairRequestKey === null || selectedPairRow === null || selectedPairCol === null) {
      return;
    }

    const controller = new AbortController();

    inspectBlock(
      {
        motif,
        filename,
        message,
        scheme: selectedCell.scheme,
        row: selectedPairRow,
        col: selectedPairCol,
        block_size: 2,
        exact_pair: true,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        setPairInspectState({ key: pairRequestKey, data: res, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPairInspectState({
          key: pairRequestKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to inspect selected pixel pair.',
        });
      });

    return () => {
      controller.abort();
    };
  }, [
    pairRequestKey,
    motif,
    filename,
    message,
    selectedCell.scheme,
    selectedPairRow,
    selectedPairCol,
  ]);

  const isCurrent = inspectState.key === requestKey;
  const loading = !isCurrent;
  const activeData = isCurrent ? inspectState.data : null;
  const error = isCurrent ? inspectState.error : null;

  const isPairCurrent = pairRequestKey !== null && pairInspectState.key === pairRequestKey;
  const pairLoading = pairRequestKey !== null && !isPairCurrent;
  const pairData = isPairCurrent ? pairInspectState.data : null;
  const pairError = isPairCurrent ? pairInspectState.error : null;

  const rowStart = activeData?.row_start ?? selectedCell.gy * selectedCell.blockSize;
  const colStart = activeData?.col_start ?? selectedCell.gx * selectedCell.blockSize;
  const blockSize = activeData?.block_size ?? selectedCell.blockSize;

  const renderBlockSummaryPanel = (data: InspectResponse, hasLeftColumn: boolean) => {
    const gridColsClass = hasLeftColumn
      ? 'grid-cols-1 gap-2.5 xl:grid-cols-2'
      : 'grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3';

    if (!data.touched) {
      return (
        <div className="rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] px-4 py-5 text-center">
          <p className="text-xs font-medium text-[#111110]">
            {data.note ?? 'Untouched region — no payload bits were embedded in this block.'}
          </p>
          <p className="mt-1 text-[11px] text-[#6B665C] tabular-nums">
            Try switching to another scheme above or clicking an active colored block.
          </p>
        </div>
      );
    }

    return (
      <>
        {data.note && (
          <p className="mb-2.5 text-[11px] text-[#6B665C] tabular-nums">{data.note}</p>
        )}
        {data.steps.length > 0 ? (
          <div className="max-h-[420px] overflow-y-auto pr-1 gallery-scroll">
            <div className={`grid ${gridColsClass}`}>
              {data.steps.map((step, idx) => (
                <InspectStepCard
                  key={`${data.scheme}-${step.row}-${step.columns[0]}-${step.channel}-${idx}`}
                  step={step}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] px-4 py-4 text-center text-xs text-[#6B665C]">
            No individual pixel-pair calculations recorded for this block.
          </div>
        )}
      </>
    );
  };

  const renderExactPairPanel = (pair: { row: number; col: number }) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] px-3 py-2 tabular-nums">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#9A6B2F]/35 bg-[#9A6B2F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6B2F]">
            Exact Pair (Row {pair.row + 1}, Col {pair.col + 1}–{pair.col + 2})
          </span>
          {pairData && (
            <>
              <span className="rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2 py-0.5 text-[10px] font-medium text-[#111110]">
                {pairData.bits_embedded.toLocaleString()} bits
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  pairData.fobp_count > 0
                    ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#B45309]'
                    : 'border-[#E4DFD3] bg-[#F6F4EF] text-[#6B665C]'
                }`}
              >
                FOBP {pairData.fobp_count.toLocaleString()}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSelectedPairState(null)}
          className="rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2.5 py-1 text-[11px] font-medium text-[#111110] transition-colors hover:border-[#111110]"
        >
          ← All block pairs
        </button>
      </div>

      {pairLoading && (
        <div className="space-y-2.5" aria-busy="true" aria-label="Loading exact pixel-pair trace">
          <div className="flex items-center gap-2 text-xs text-[#6B665C]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9A6B2F]" />
            <span className="tabular-nums">
              Inspecting exact R/G/B calculations for Row {pair.row + 1}, Col {pair.col + 1}–
              {pair.col + 2}…
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] p-3 motion-safe:animate-pulse"
              >
                <div className="h-3 w-1/2 rounded bg-[#ECE8DE]" />
                <div className="mt-3 h-9 rounded bg-[#F6F4EF]" />
                <div className="mt-2 h-3 w-2/3 rounded bg-[#ECE8DE]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!pairLoading && pairError && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs text-rose-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" />
          <span>{pairError}</span>
        </div>
      )}

      {!pairLoading && !pairError && pairData && (!pairData.touched || pairData.steps.length === 0) && (
        <div className="rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] px-4 py-5 text-center">
          <p className="text-xs font-medium text-[#111110]">
            {pairData.note ?? 'No payload bits were embedded in this pixel pair.'}
          </p>
          <p className="mt-1 text-[11px] text-[#6B665C] tabular-nums">
            Click another highlighted pair in the 16×16 patch or switch schemes above to compare.
          </p>
        </div>
      )}

      {!pairLoading && !pairError && pairData && pairData.touched && pairData.steps.length > 0 && (
        <div className="max-h-[380px] overflow-y-auto pr-1 gallery-scroll">
          <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
            {pairData.steps.map((step, idx) => (
              <InspectStepCard
                key={`${pairData.scheme}-${step.row}-${step.columns[0]}-${step.channel}-${idx}`}
                step={step}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <section
      ref={drawerRef}
      aria-label="On-demand pixel block inspector"
      className="mt-3.5 overflow-hidden rounded-xl border border-[#E4DFD3] bg-[#FDFCF9] shadow-[0_18px_42px_-30px_rgba(17,17,16,0.28)]"
    >
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DFD3] bg-[#FDFCF9] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9A6B2F]">
              Block Inspector
            </div>
            <h3 className="text-sm font-semibold tracking-tight text-[#111110] tabular-nums">
              Rows {rowStart + 1}–{rowStart + blockSize} · Cols {colStart + 1}–
              {colStart + blockSize}
            </h3>
          </div>

          {/* Compare Same Block Switcher Pills */}
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#E4DFD3] bg-[#F6F4EF] p-0.5"
            role="group"
            aria-label="Compare same block across schemes"
          >
            {ALL_SCHEMES.map((schemeOption) => {
              const active = selectedCell.scheme === schemeOption;
              return (
                <button
                  key={schemeOption}
                  type="button"
                  onClick={() => onChangeScheme(schemeOption)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? schemeOption === 'scheme3'
                        ? 'bg-[#9A6B2F] text-[#FDFCF9]'
                        : 'bg-[#111110] text-[#FDFCF9]'
                      : 'text-[#6B665C] hover:text-[#111110]'
                  }`}
                >
                  {SCHEME_PILL_LABELS[schemeOption]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary Chips + Close */}
        <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
          {activeData ? (
            <>
              <span className="rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2.5 py-0.5 text-[11px] font-medium text-[#111110]">
                {activeData.bits_embedded.toLocaleString()} bits
              </span>
              <span className="rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2.5 py-0.5 text-[11px] font-medium text-[#111110]">
                {activeData.pairs_embedded.toLocaleString()} pairs
              </span>
              <span className="rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2.5 py-0.5 text-[11px] font-medium text-[#6B665C]">
                avg |d| {activeData.avg_diff.toFixed(2)}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  activeData.fobp_count > 0
                    ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#B45309]'
                    : 'border-[#E4DFD3] bg-[#F6F4EF] text-[#6B665C]'
                }`}
              >
                FOBP {activeData.fobp_count.toLocaleString()}
              </span>
            </>
          ) : loading ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2.5 py-0.5 text-[11px] text-[#6B665C]">
              <Loader2 className="h-3 w-3 animate-spin text-[#9A6B2F]" />
              <span>Inspecting block…</span>
            </span>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close block inspector"
            className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E4DFD3] bg-[#F6F4EF] text-[#6B665C] transition-colors hover:border-[#111110] hover:text-[#111110]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="bg-[#F6F4EF]/50 p-4">
        {loading && (
          <div className="space-y-3" aria-busy="true" aria-label="Loading block calculations">
            <div className="flex items-center gap-2 text-xs text-[#6B665C]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9A6B2F]" />
              <span>
                Computing authentic pixel-pair PVDM trace for {SCHEME_PILL_LABELS[selectedCell.scheme]}…
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] p-3 motion-safe:animate-pulse"
                >
                  <div className="h-3 w-1/2 rounded bg-[#ECE8DE]" />
                  <div className="mt-3 h-9 rounded bg-[#F6F4EF]" />
                  <div className="mt-2 h-3 w-2/3 rounded bg-[#ECE8DE]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs text-rose-900">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && activeData && (
          activeData.micro_grid ? (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[280px_1fr]">
              <MicroPixelGrid
                microGrid={activeData.micro_grid}
                scheme={selectedCell.scheme}
                rowStart={rowStart}
                colStart={colStart}
                selectedPair={selectedPair}
                onSelectPair={(pairRow, pairCol) =>
                  setSelectedPairState({ blockKey: blockContextKey, row: pairRow, col: pairCol })
                }
              />
              <div className="min-w-0">
                {selectedPair
                  ? renderExactPairPanel(selectedPair)
                  : renderBlockSummaryPanel(activeData, true)}
              </div>
            </div>
          ) : (
            renderBlockSummaryPanel(activeData, false)
          )
        )}
      </div>
    </section>
  );
}
