import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { inspectBlock } from '../../api/client';
import type { ActivityGrid, InspectResponse, SchemeLiveState, SchemeName } from '../../api/types';
import { ALL_SCHEMES } from '../../utils/payload';
import { InlinePairMathPanel } from './CellInspectorDrawer';
import { LiveStatusBadge } from './FourImageComparison';
import { MicroPixelGrid, type MicroGridMode } from './MicroPixelGrid';

gsap.registerPlugin(useGSAP);

export interface SelectedActivityCell {
  gx: number;
  gy: number;
  blockSize: number;
}

export interface ActivityInspectMeta {
  motif: string;
  filename: string;
  message: string;
}

interface PixelActivityGridProps {
  schemes: Record<SchemeName, SchemeLiveState>;
  runMeta: ActivityInspectMeta;
  selectedCell: SelectedActivityCell | null;
  onSelectCell: (cell: SelectedActivityCell) => void;
  onClearSelection: () => void;
}

const SCHEME_TITLES: Record<SchemeName, string> = {
  scheme1: '01 · MPI',
  scheme2: '02 · Symmetric',
  scheme3: '03 · Proposed HVS',
};

const SCHEME_RAMPS: Record<SchemeName, readonly [string, string, string, string, string]> = {
  scheme1: ['#ECE8DE', '#D5E3E6', '#9AC0C9', '#4F8C9B', '#1E5563'],
  scheme2: ['#ECE8DE', '#EFE0C6', '#DCBA82', '#B98A46', '#8A5B1F'],
  scheme3: ['#ECE8DE', '#D1FAE5', '#6EE7B7', '#10B981', '#15803D'],
};

const SHIMMER_CELLS = Array.from({ length: 1024 }, (_, idx) => idx);
const SHIMMER_CELLS_16 = Array.from({ length: 256 }, (_, idx) => idx);

function formatBlockRange(
  idx: number,
  gridSize: number,
  blockSize: number,
): { gx: number; gy: number; rowStart: number; rowEnd: number; colStart: number; colEnd: number } {
  const gy = Math.floor(idx / gridSize);
  const gx = idx % gridSize;
  return {
    gx,
    gy,
    rowStart: gy * blockSize + 1,
    rowEnd: (gy + 1) * blockSize,
    colStart: gx * blockSize + 1,
    colEnd: (gx + 1) * blockSize,
  };
}

interface SchemeActivityCardProps {
  state: SchemeLiveState;
  runMeta: ActivityInspectMeta;
  selectedCell: SelectedActivityCell | null;
  selectedPair: { row: number; col: number } | null;
  onSelectCell: (cell: SelectedActivityCell) => void;
  onClearSelection: () => void;
  onSelectPair: (row: number, col: number) => void;
  onClearPair: () => void;
}

function SchemeActivityCard({
  state,
  runMeta,
  selectedCell,
  selectedPair,
  onSelectCell,
  onClearSelection,
  onSelectPair,
  onClearPair,
}: SchemeActivityCardProps) {
  const { scheme, status, result, errorMessage } = state;
  const grid: ActivityGrid | null = result?.activity_grid ?? null;

  const cardRef = useRef<HTMLElement | null>(null);
  const matrixViewRef = useRef<HTMLDivElement | null>(null);
  const zoomViewRef = useRef<HTMLDivElement | null>(null);
  const prevZoomRef = useRef<{ isZoomed: boolean; gx: number; gy: number } | null>(null);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [microMode, setMicroMode] = useState<MicroGridMode>('true-color');
  const [retryCount, setRetryCount] = useState(0);

  const [blockInspectState, setBlockInspectState] = useState<{
    key: string;
    data: InspectResponse | null;
    error: string | null;
  }>({ key: '', data: null, error: null });

  const [pairInspectState, setPairInspectState] = useState<{
    key: string;
    data: InspectResponse | null;
    error: string | null;
  }>({ key: '', data: null, error: null });

  const fobpSet = useMemo(
    () => new Set<number>(grid?.fobp_cells ?? []),
    [grid?.fobp_cells],
  );

  const title = SCHEME_TITLES[scheme];
  const isProposed = scheme === 'scheme3';
  const ramp = SCHEME_RAMPS[scheme];

  const gridSize = grid?.grid_size ?? 32;
  const blockSize = grid?.block_size ?? 16;
  const totalCells = grid ? grid.levels.length : 1024;

  const isZoomed = status === 'completed' && grid !== null && selectedCell !== null;

  const activeGx = isZoomed ? selectedCell.gx : 0;
  const activeGy = isZoomed ? selectedCell.gy : 0;
  const activeBlockSize = isZoomed ? selectedCell.blockSize : blockSize;

  const blockContextKey = isZoomed
    ? `${runMeta.motif}|${runMeta.filename}|${runMeta.message}|${scheme}|${activeGx}|${activeGy}|${activeBlockSize}`
    : '';
  const blockRequestKey = isZoomed ? `${blockContextKey}|${retryCount}` : '';

  const pairRequestKey =
    isZoomed && selectedPair
      ? `${blockContextKey}|${selectedPair.row}|${selectedPair.col}`
      : null;

  // Smooth GSAP in-place transition between 32x32 matrix and 16x16 micro-grid
  useGSAP(
    () => {
      const prev = prevZoomRef.current;
      prevZoomRef.current = { isZoomed, gx: activeGx, gy: activeGy };
      if (
        prev === null ||
        (prev.isZoomed === isZoomed && prev.gx === activeGx && prev.gy === activeGy)
      ) {
        return;
      }

      const mm = gsap.matchMedia();
      mm.add(
        {
          isMotionOk: '(prefers-reduced-motion: no-preference)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          if (!context.conditions?.isMotionOk || context.conditions?.reduceMotion) return;

          if (isZoomed && zoomViewRef.current) {
            const originX = ((activeGx + 0.5) / gridSize) * 100;
            const originY = ((activeGy + 0.5) / gridSize) * 100;
            gsap.fromTo(
              zoomViewRef.current,
              {
                scale: 0.86,
                autoAlpha: 0,
                transformOrigin: `${originX}% ${originY}%`,
              },
              {
                scale: 1,
                autoAlpha: 1,
                duration: 0.3,
                ease: 'power3.out',
                clearProps: 'transform,opacity,visibility,transformOrigin',
              },
            );
          } else if (!isZoomed && matrixViewRef.current) {
            gsap.fromTo(
              matrixViewRef.current,
              { scale: 1.03, autoAlpha: 0 },
              {
                scale: 1,
                autoAlpha: 1,
                duration: 0.22,
                ease: 'power2.out',
                clearProps: 'transform,opacity,visibility',
              },
            );
          }
        },
        cardRef,
      );

      return () => mm.revert();
    },
    { scope: cardRef, dependencies: [isZoomed, activeGx, activeGy] },
  );

  // Fetch 16x16 MicroPixelGrid payload on zoom
  useEffect(() => {
    if (!isZoomed || !blockRequestKey) return;

    const controller = new AbortController();
    const row = activeGy * activeBlockSize;
    const col = activeGx * activeBlockSize;

    inspectBlock(
      {
        motif: runMeta.motif,
        filename: runMeta.filename,
        message: runMeta.message,
        scheme,
        row,
        col,
        block_size: activeBlockSize,
      },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        setBlockInspectState({ key: blockRequestKey, data: res, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setBlockInspectState({
          key: blockRequestKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to inspect selected block.',
        });
      });

    return () => {
      controller.abort();
    };
  }, [
    isZoomed,
    blockRequestKey,
    runMeta.motif,
    runMeta.filename,
    runMeta.message,
    scheme,
    activeGx,
    activeGy,
    activeBlockSize,
  ]);

  // Fetch exact pixel-pair PVDM trace when a pair is clicked in 16x16 mode
  const selectedPairRow = selectedPair?.row ?? null;
  const selectedPairCol = selectedPair?.col ?? null;

  useEffect(() => {
    if (pairRequestKey === null || selectedPairRow === null || selectedPairCol === null) {
      return;
    }

    const controller = new AbortController();

    inspectBlock(
      {
        motif: runMeta.motif,
        filename: runMeta.filename,
        message: runMeta.message,
        scheme,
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
    runMeta.motif,
    runMeta.filename,
    runMeta.message,
    scheme,
    selectedPairRow,
    selectedPairCol,
  ]);

  const isBlockCurrent = isZoomed && blockInspectState.key === blockRequestKey;
  const blockLoading = isZoomed && !isBlockCurrent;
  const blockData = isBlockCurrent ? blockInspectState.data : null;
  const blockError = isBlockCurrent ? blockInspectState.error : null;

  const isPairCurrent = pairRequestKey !== null && pairInspectState.key === pairRequestKey;
  const pairLoading = pairRequestKey !== null && !isPairCurrent;
  const pairData = isPairCurrent ? pairInspectState.data : null;
  const pairError = isPairCurrent ? pairInspectState.error : null;

  const zoomRowStart = blockData?.row_start ?? activeGy * activeBlockSize;
  const zoomColStart = blockData?.col_start ?? activeGx * activeBlockSize;
  const zoomRowsCount = blockData?.micro_grid?.rows ?? activeBlockSize;
  const zoomColsCount = blockData?.micro_grid?.cols ?? activeBlockSize;

  const hoveredRange =
    grid && hoveredIndex !== null ? formatBlockRange(hoveredIndex, gridSize, blockSize) : null;
  const hoveredBits =
    grid && hoveredIndex !== null ? (grid.bits_per_cell[hoveredIndex] ?? 0) : 0;
  const hoveredHasFobp = hoveredIndex !== null && fobpSet.has(hoveredIndex);

  return (
    <section
      ref={cardRef}
      aria-label={`${title} pixel activity grid`}
      className={`results-log-enter flex flex-col justify-between overflow-hidden rounded-xl border bg-[#FDFCF9] ${
        isProposed ? 'border-[#9A6B2F]/75 ring-1 ring-[#9A6B2F]/15' : 'border-[#E4DFD3]'
      }`}
    >
      {/* Card Header (locked single-line height across 32x32 and 16x16 states) */}
      <header className="flex min-h-[42px] items-center justify-between gap-2 border-b border-[#E4DFD3] bg-[#FDFCF9] px-3.5 py-2">
        {isZoomed ? (
          <>
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={onClearSelection}
                aria-label={`Back to ${title} 32×32 grid`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2 py-0.5 text-[10px] font-semibold text-[#111110] transition-colors hover:border-[#111110] hover:bg-[#ECE8DE]"
              >
                <ArrowLeft className="h-2.5 w-2.5 shrink-0" />
                <span>32×32</span>
              </button>
              <h3
                className={`truncate text-xs font-semibold tracking-tight ${
                  isProposed ? 'text-[#9A6B2F]' : 'text-[#111110]'
                }`}
              >
                {title}
              </h3>
            </div>
            <span className="shrink-0 rounded-full border border-[#9A6B2F]/35 bg-[#9A6B2F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#9A6B2F] tabular-nums">
              R{zoomRowStart + 1}–{zoomRowStart + zoomRowsCount} · C{zoomColStart + 1}–
              {zoomColStart + zoomColsCount}
            </span>
          </>
        ) : (
          <>
            <h3
              className={`truncate text-xs font-semibold tracking-tight ${
                isProposed ? 'text-[#9A6B2F]' : 'text-[#111110]'
              }`}
            >
              {title}
            </h3>
            <div className="flex shrink-0 items-center gap-1.5">
              {grid && (
                <span className="rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-2 py-0.5 text-[10px] font-medium text-[#6B665C] tabular-nums">
                  {grid.touched_cells}/{totalCells}
                </span>
              )}
              <LiveStatusBadge status={status} />
            </div>
          </>
        )}
      </header>

      {/* Matrix Body */}
      <div className="flex flex-1 flex-col justify-between p-3.5">
        {status === 'processing' && (
          <div>
            <div
              aria-label={`${title} activity grid loading`}
              className="grid aspect-square w-full grid-cols-[repeat(32,minmax(0,1fr))] gap-[2px] rounded-lg border border-[#E4DFD3] bg-[#F6F4EF] p-2"
            >
              {SHIMMER_CELLS.map((idx) => (
                <span
                  key={idx}
                  className={`aspect-square w-full rounded-xs motion-safe:animate-pulse ${
                    (Math.floor(idx / 32) + idx) % 3 === 0 ? 'bg-[#E4DFD3]' : 'bg-[#ECE8DE]'
                  }`}
                />
              ))}
            </div>
            <p className="mt-2.5 min-h-[24px] truncate text-[11px] leading-[24px] text-[#6B665C] tabular-nums">
              Mapping 32×32 block activity…
            </p>
          </div>
        )}

        {(status === 'overflow' || status === 'failed') && (
          <div>
            <div
              className={`flex aspect-square w-full flex-col justify-between rounded-lg border p-4 ${
                status === 'overflow'
                  ? 'border-[#B45309]/30 bg-[#B45309]/[0.05] text-[#111110]'
                  : 'border-rose-200 bg-rose-50/70 text-rose-950'
              }`}
            >
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                    status === 'overflow'
                      ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#B45309]'
                      : 'border-rose-300 bg-rose-100/70 text-rose-800'
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {status === 'overflow' ? 'Payload Exceeds Capacity' : 'Embedding Failed'}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#6B665C]">
                  {result?.error ??
                    errorMessage ??
                    'No block activity grid is available for this scheme.'}
                </p>
              </div>
              <p className="text-[11px] text-[#6B665C] tabular-nums">
                Select another scheme to compare active blocks.
              </p>
            </div>
            <p className="mt-2.5 min-h-[24px] truncate text-[11px] leading-[24px] text-[#6B665C] tabular-nums">
              Click any active block in another scheme to inspect its 16×16 patch.
            </p>
          </div>
        )}

        {status === 'completed' && !grid && (
          <div>
            <div className="flex aspect-square w-full items-center justify-center rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/70 p-4 text-center text-xs text-[#6B665C]">
              Activity grid data is unavailable for this run.
            </div>
            <p className="mt-2.5 min-h-[24px] truncate text-[11px] leading-[24px] text-[#6B665C] tabular-nums">
              32×32 activity data unavailable
            </p>
          </div>
        )}

        {status === 'completed' && grid && !isZoomed && (
          <div ref={matrixViewRef}>
            <div
              onMouseLeave={() => setHoveredIndex(null)}
              className="grid aspect-square w-full grid-cols-[repeat(32,minmax(0,1fr))] gap-[2px] rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/85 p-2"
              role="grid"
              aria-label={`${title} 32 by 32 block embedding matrix`}
            >
              {grid.levels.map((rawLevel, idx) => {
                const level = Math.max(0, Math.min(4, rawLevel));
                const range = formatBlockRange(idx, gridSize, blockSize);
                const bits = grid.bits_per_cell[idx] ?? 0;
                const hasFobp = fobpSet.has(idx);

                return (
                  <button
                    key={idx}
                    type="button"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    onClick={() => {
                      setHoveredIndex(null);
                      onSelectCell({
                        gx: range.gx,
                        gy: range.gy,
                        blockSize,
                      });
                    }}
                    style={{ backgroundColor: ramp[level] }}
                    aria-label={`Rows ${range.rowStart}–${range.rowEnd}, Cols ${range.colStart}–${range.colEnd}, ${bits.toLocaleString()} bits${hasFobp ? ', FOBP triggered' : ''}`}
                    className={`aspect-square w-full cursor-pointer rounded-xs transition-transform duration-75 focus:outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#111110] ${
                      hasFobp
                        ? 'ring-1 ring-[#B45309] hover:z-10 hover:scale-125 hover:ring-[#111110]/70'
                        : 'hover:z-10 hover:scale-125 hover:ring-1 hover:ring-[#111110]/50'
                    }`}
                  />
                );
              })}
            </div>

            {/* Live Hover Readout Line (matches 16x16 readout row height) */}
            <div className="mt-2.5 flex min-h-[24px] items-center justify-between gap-2 text-[11px] tabular-nums">
              {hoveredRange ? (
                <p className="truncate font-medium text-[#111110]">
                  Rows {hoveredRange.rowStart}–{hoveredRange.rowEnd} · Cols {hoveredRange.colStart}–
                  {hoveredRange.colEnd} · {hoveredBits.toLocaleString()} bits ·{' '}
                  <span className="text-[#9A6B2F]">Click to zoom</span>
                  {hoveredHasFobp && (
                    <span className="ml-1.5 rounded-full border border-[#B45309]/40 bg-[#B45309]/10 px-1.5 py-[1px] text-[9px] font-semibold text-[#B45309]">
                      FOBP
                    </span>
                  )}
                </p>
              ) : (
                <p className="truncate text-[#6B665C]">
                  Hover any square ({gridSize}×{gridSize} · {blockSize}×{blockSize} px) · Click to
                  zoom 16×16
                </p>
              )}
            </div>
          </div>
        )}

        {status === 'completed' && grid && isZoomed && (
          <div ref={zoomViewRef}>
            {blockLoading && (
              <div>
                <div
                  aria-busy="true"
                  aria-label={`Loading ${title} 16×16 pixel patch`}
                  className="relative grid aspect-square w-full grid-cols-[repeat(16,minmax(0,1fr))] gap-[2px] rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/85 p-2"
                >
                  {SHIMMER_CELLS_16.map((idx) => (
                    <span
                      key={idx}
                      className={`aspect-square w-full rounded-xs motion-safe:animate-pulse ${
                        (Math.floor(idx / 16) + idx) % 3 === 0 ? 'bg-[#E4DFD3]' : 'bg-[#ECE8DE]'
                      }`}
                    />
                  ))}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DFD3] bg-[#FDFCF9]/95 px-2.5 py-1 text-[11px] font-medium text-[#111110] shadow-xs">
                      <Loader2 className="h-3 w-3 animate-spin text-[#9A6B2F]" />
                      <span>Loading 16×16 patch…</span>
                    </span>
                  </div>
                </div>
                <div className="mt-2.5 flex min-h-[24px] items-center text-[11px] text-[#6B665C] tabular-nums">
                  <span className="truncate">
                    Fetching R{zoomRowStart + 1}–{zoomRowStart + activeBlockSize} · C
                    {zoomColStart + 1}–{zoomColStart + activeBlockSize}…
                  </span>
                </div>
              </div>
            )}

            {!blockLoading && blockError && (
              <div>
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-lg border border-rose-200 bg-rose-50/70 p-4 text-center">
                  <AlertCircle className="h-5 w-5 text-rose-700" />
                  <p className="max-w-[260px] text-xs leading-relaxed text-rose-900">
                    {blockError}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRetryCount((c) => c + 1)}
                      className="rounded-full border border-rose-300 bg-[#FDFCF9] px-3 py-1 text-[11px] font-medium text-rose-900 transition-colors hover:border-rose-500"
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={onClearSelection}
                      className="rounded-full border border-[#E4DFD3] bg-[#FDFCF9] px-3 py-1 text-[11px] font-medium text-[#111110] transition-colors hover:border-[#111110]"
                    >
                      ← 32×32
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 flex min-h-[24px] items-center text-[11px] text-rose-800 tabular-nums">
                  <span className="truncate">Failed to load block patch</span>
                </div>
              </div>
            )}

            {!blockLoading && !blockError && blockData?.micro_grid && (
              <MicroPixelGrid
                embedded
                microGrid={blockData.micro_grid}
                scheme={scheme}
                rowStart={zoomRowStart}
                colStart={zoomColStart}
                selectedPair={selectedPair}
                mode={microMode}
                onModeChange={setMicroMode}
                onSelectPair={onSelectPair}
              />
            )}

            {!blockLoading && !blockError && blockData && !blockData.micro_grid && (
              <div>
                <div className="flex aspect-square w-full items-center justify-center rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/70 p-4 text-center text-xs text-[#6B665C]">
                  {blockData.note ?? 'Micro-grid data is unavailable for this block.'}
                </div>
                <div className="mt-2.5 flex min-h-[24px] items-center text-[11px] text-[#6B665C] tabular-nums">
                  <span className="truncate">Press Esc or ← 32×32 to return</span>
                </div>
              </div>
            )}

            {/* Zero-Scroll Inline PVDM Pixel-Pair Math Panel */}
            {!blockLoading && !blockError && Boolean(blockData?.micro_grid) && selectedPair && (
              <InlinePairMathPanel
                pair={selectedPair}
                loading={pairLoading}
                data={pairData}
                error={pairError}
                onClose={onClearPair}
              />
            )}
          </div>
        )}

        {/* Legend & Stats Footer */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4DFD3] pt-2.5 text-[10px] text-[#6B665C] tabular-nums">
          {isZoomed ? (
            <>
              <div className="flex items-center gap-1.5">
                {microMode === 'bit-density' && blockData?.micro_grid ? (
                  <>
                    <span>0 b</span>
                    <div className="flex items-center gap-0.5" aria-hidden="true">
                      {ramp.map((color, idx) => (
                        <span
                          key={color}
                          className={`h-2 w-2 rounded-xs ${
                            idx === 0 ? 'border border-[#D5CEBE]/80' : ''
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <span>{blockData.micro_grid.max_pair_bits} b</span>
                  </>
                ) : (
                  <span>
                    Stego RGB ({zoomRowsCount}×{zoomColsCount} px)
                  </span>
                )}
                <span className="ml-1 inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
                  <span>FOBP pair</span>
                </span>
              </div>

              {blockData ? (
                <div className="flex items-center gap-2 font-medium text-[#111110]">
                  <span>{blockData.bits_embedded.toLocaleString()} b</span>
                  <span className="text-[#D5CEBE]">·</span>
                  <span
                    className={
                      blockData.fobp_count > 0 ? 'font-semibold text-[#B45309]' : 'text-[#6B665C]'
                    }
                  >
                    {blockData.fobp_count.toLocaleString()} FOBP
                  </span>
                </div>
              ) : (
                <span>Esc to exit</span>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {ramp.map((color, idx) => (
                    <span
                      key={color}
                      className={`h-2.5 w-2.5 rounded-xs ${
                        idx === 0 ? 'border border-[#D5CEBE]/80' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <span>More</span>
                <span
                  className="ml-1 inline-flex items-center gap-1 text-[#6B665C]"
                  title="Amber ring indicates FOBP triggered in block"
                >
                  <span className="h-2 w-2 rounded-xs bg-[#ECE8DE] ring-1 ring-[#B45309]" />
                  <span>FOBP</span>
                </span>
              </div>

              {grid ? (
                <div className="flex items-center gap-2 font-medium text-[#111110]">
                  <span>
                    {grid.touched_cells.toLocaleString()}/{totalCells.toLocaleString()} blocks
                  </span>
                  <span className="text-[#D5CEBE]">·</span>
                  <span
                    className={grid.total_fobp > 0 ? 'font-semibold text-[#B45309]' : 'text-[#6B665C]'}
                  >
                    {grid.total_fobp.toLocaleString()} FOBP
                  </span>
                </div>
              ) : (
                <span>32×32 blocks</span>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function PixelActivityGrid({
  schemes,
  runMeta,
  selectedCell,
  onSelectCell,
  onClearSelection,
}: PixelActivityGridProps) {
  const [selectedPairState, setSelectedPairState] = useState<{
    cellKey: string;
    row: number;
    col: number;
  } | null>(null);

  const cellKey = selectedCell
    ? `${runMeta.motif}|${runMeta.filename}|${runMeta.message}|${selectedCell.gx}|${selectedCell.gy}|${selectedCell.blockSize}`
    : '';

  const selectedPair =
    selectedCell !== null && selectedPairState !== null && selectedPairState.cellKey === cellKey
      ? { row: selectedPairState.row, col: selectedPairState.col }
      : null;

  const handleSelectCell = useCallback(
    (cell: SelectedActivityCell) => {
      setSelectedPairState(null);
      onSelectCell(cell);
    },
    [onSelectCell],
  );

  const handleClearSelection = useCallback(() => {
    setSelectedPairState(null);
    onClearSelection();
  }, [onClearSelection]);

  const handleSelectPair = useCallback(
    (row: number, col: number) => {
      if (!cellKey) return;
      setSelectedPairState((prev) =>
        prev && prev.cellKey === cellKey && prev.row === row && prev.col === col
          ? null
          : { cellKey, row, col },
      );
    },
    [cellKey],
  );

  const handleClearPair = useCallback(() => {
    setSelectedPairState(null);
  }, []);

  // Escape key exits 16x16 zoomed state across all cards and clears selectedPair
  useEffect(() => {
    if (!selectedCell) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClearSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedCell, handleClearSelection]);

  return (
    <section
      aria-label="Per-scheme 32x32 pixel activity grids"
      className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-3"
    >
      {ALL_SCHEMES.map((schemeName) => (
        <SchemeActivityCard
          key={schemeName}
          state={schemes[schemeName]}
          runMeta={runMeta}
          selectedCell={selectedCell}
          selectedPair={selectedPair}
          onSelectCell={handleSelectCell}
          onClearSelection={handleClearSelection}
          onSelectPair={handleSelectPair}
          onClearPair={handleClearPair}
        />
      ))}
    </section>
  );
}
