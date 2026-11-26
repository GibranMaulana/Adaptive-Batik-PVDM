import { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { ActivityGrid, SchemeLiveState, SchemeName } from '../../api/types';
import { ALL_SCHEMES } from '../../utils/payload';
import { LiveStatusBadge } from './FourImageComparison';

export interface SelectedActivityCell {
  scheme: SchemeName;
  gx: number;
  gy: number;
  blockSize: number;
}

interface PixelActivityGridProps {
  schemes: Record<SchemeName, SchemeLiveState>;
  selectedCell: SelectedActivityCell | null;
  onSelectCell: (cell: SelectedActivityCell) => void;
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
  selectedCell: SelectedActivityCell | null;
  onSelectCell: (cell: SelectedActivityCell) => void;
}

function SchemeActivityCard({ state, selectedCell, onSelectCell }: SchemeActivityCardProps) {
  const { scheme, status, result, errorMessage } = state;
  const grid: ActivityGrid | null = result?.activity_grid ?? null;

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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

  const selectedIdx =
    grid && selectedCell?.scheme === scheme
      ? selectedCell.gy * gridSize + selectedCell.gx
      : null;

  const hoveredRange =
    grid && hoveredIndex !== null ? formatBlockRange(hoveredIndex, gridSize, blockSize) : null;
  const hoveredBits =
    grid && hoveredIndex !== null ? (grid.bits_per_cell[hoveredIndex] ?? 0) : 0;
  const hoveredHasFobp = hoveredIndex !== null && fobpSet.has(hoveredIndex);

  const selectedRange =
    grid && selectedIdx !== null && selectedIdx >= 0 && selectedIdx < totalCells
      ? formatBlockRange(selectedIdx, gridSize, blockSize)
      : null;
  const selectedBits =
    grid && selectedIdx !== null && selectedIdx >= 0 && selectedIdx < totalCells
      ? (grid.bits_per_cell[selectedIdx] ?? 0)
      : 0;

  return (
    <section
      aria-label={`${title} pixel activity grid`}
      className={`results-log-enter flex flex-col justify-between overflow-hidden rounded-xl border bg-[#FDFCF9] ${
        isProposed ? 'border-[#9A6B2F]/75 ring-1 ring-[#9A6B2F]/15' : 'border-[#E4DFD3]'
      }`}
    >
      {/* Card Header */}
      <header className="flex items-center justify-between gap-2 border-b border-[#E4DFD3] bg-[#FDFCF9] px-3.5 py-2.5">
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
            <p className="mt-2.5 min-h-[20px] truncate text-[11px] text-[#6B665C] tabular-nums">
              Mapping 32×32 block activity…
            </p>
          </div>
        )}

        {(status === 'overflow' || status === 'failed') && (
          <div
            className={`flex min-h-[220px] flex-col justify-between rounded-lg border p-4 ${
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
            <p className="mt-3 text-[11px] text-[#6B665C] tabular-nums">
              Click any active block in another scheme to compare this region.
            </p>
          </div>
        )}

        {status === 'completed' && !grid && (
          <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/70 p-4 text-center text-xs text-[#6B665C]">
            Activity grid data is unavailable for this run.
          </div>
        )}

        {status === 'completed' && grid && (
          <>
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
                const isSelected =
                  selectedCell?.scheme === scheme &&
                  selectedCell.gx === range.gx &&
                  selectedCell.gy === range.gy;

                return (
                  <button
                    key={idx}
                    type="button"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    onClick={() =>
                      onSelectCell({
                        scheme,
                        gx: range.gx,
                        gy: range.gy,
                        blockSize,
                      })
                    }
                    style={{ backgroundColor: ramp[level] }}
                    aria-label={`Rows ${range.rowStart}–${range.rowEnd}, Cols ${range.colStart}–${range.colEnd}, ${bits.toLocaleString()} bits${hasFobp ? ', FOBP triggered' : ''}`}
                    aria-pressed={isSelected}
                    className={`aspect-square w-full cursor-pointer rounded-xs transition-transform duration-75 focus:outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#111110] ${
                      isSelected
                        ? 'relative z-10 scale-125 ring-2 ring-[#111110] ring-offset-1 ring-offset-[#FDFCF9]'
                        : hasFobp
                          ? 'ring-1 ring-[#B45309] hover:z-10 hover:scale-125 hover:ring-[#111110]/70'
                          : 'hover:z-10 hover:scale-125 hover:ring-1 hover:ring-[#111110]/50'
                    }`}
                  />
                );
              })}
            </div>

            {/* Live Hover Readout Line */}
            <div className="mt-2.5 flex min-h-[20px] items-center justify-between gap-2 text-[11px] tabular-nums">
              {hoveredRange ? (
                <p className="truncate font-medium text-[#111110]">
                  Rows {hoveredRange.rowStart}–{hoveredRange.rowEnd} · Cols {hoveredRange.colStart}–
                  {hoveredRange.colEnd} · {hoveredBits.toLocaleString()} bits ·{' '}
                  <span className="text-[#9A6B2F]">Click to inspect</span>
                  {hoveredHasFobp && (
                    <span className="ml-1.5 rounded-full border border-[#B45309]/40 bg-[#B45309]/10 px-1.5 py-[1px] text-[9px] font-semibold text-[#B45309]">
                      FOBP
                    </span>
                  )}
                </p>
              ) : selectedRange ? (
                <p className="truncate font-medium text-[#111110]">
                  Selected · Rows {selectedRange.rowStart}–{selectedRange.rowEnd} · Cols{' '}
                  {selectedRange.colStart}–{selectedRange.colEnd} ·{' '}
                  {selectedBits.toLocaleString()} bits
                </p>
              ) : (
                <p className="truncate text-[#6B665C]">
                  Hover any square ({gridSize}×{gridSize} · {blockSize}×{blockSize} px) · Click to
                  inspect
                </p>
              )}
            </div>
          </>
        )}

        {/* Legend & Stats Footer */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4DFD3] pt-2.5 text-[10px] text-[#6B665C] tabular-nums">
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
              <span className={grid.total_fobp > 0 ? 'font-semibold text-[#B45309]' : 'text-[#6B665C]'}>
                {grid.total_fobp.toLocaleString()} FOBP
              </span>
            </div>
          ) : (
            <span>32×32 blocks</span>
          )}
        </div>
      </div>
    </section>
  );
}

export function PixelActivityGrid({
  schemes,
  selectedCell,
  onSelectCell,
}: PixelActivityGridProps) {
  return (
    <section
      aria-label="Per-scheme 32x32 pixel activity grids"
      className="grid grid-cols-1 gap-3.5 lg:grid-cols-3"
    >
      {ALL_SCHEMES.map((schemeName) => (
        <SchemeActivityCard
          key={schemeName}
          state={schemes[schemeName]}
          selectedCell={selectedCell}
          onSelectCell={onSelectCell}
        />
      ))}
    </section>
  );
}
