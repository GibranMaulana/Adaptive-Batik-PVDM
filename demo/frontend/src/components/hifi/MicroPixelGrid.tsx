import { useState } from 'react';
import type { MicroGrid, SchemeName } from '../../api/types';

export type MicroGridMode = 'true-color' | 'bit-density';

interface MicroPixelGridProps {
  microGrid: MicroGrid;
  scheme: SchemeName;
  rowStart: number;
  colStart: number;
  selectedPair: { row: number; col: number } | null;
  onSelectPair: (row: number, col: number) => void;
  embedded?: boolean;
  mode?: MicroGridMode;
  onModeChange?: (mode: MicroGridMode) => void;
}

const BIT_DENSITY_RAMPS: Record<
  SchemeName,
  readonly [string, string, string, string, string]
> = {
  scheme1: ['#ECE8DE', '#D5E3E6', '#9AC0C9', '#4F8C9B', '#1E5563'],
  scheme2: ['#ECE8DE', '#EFE0C6', '#DCBA82', '#B98A46', '#8A5B1F'],
  scheme3: ['#ECE8DE', '#D1FAE5', '#6EE7B7', '#10B981', '#15803D'],
};

function formatRgbCss(rgb: [number, number, number]): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function getDensityLevel(bits: number, maxBits: number): number {
  if (bits <= 0 || maxBits <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((bits / maxBits) * 4)));
}

export function MicroPixelGrid({
  microGrid,
  scheme,
  rowStart,
  colStart,
  selectedPair,
  onSelectPair,
  embedded = false,
  mode: controlledMode,
  onModeChange,
}: MicroPixelGridProps) {
  const [internalMode, setInternalMode] = useState<MicroGridMode>('true-color');
  const [hoveredPairIdx, setHoveredPairIdx] = useState<number | null>(null);

  const mode = controlledMode ?? internalMode;
  const setMode = (nextMode: MicroGridMode) => {
    if (controlledMode === undefined) {
      setInternalMode(nextMode);
    }
    onModeChange?.(nextMode);
  };

  const rows = microGrid.rows;
  const cols = microGrid.cols;
  const pairsPerRow = Math.max(1, Math.floor(cols / 2));
  const totalPairs = rows * pairsPerRow;
  const ramp = BIT_DENSITY_RAMPS[scheme];

  const hoveredR = hoveredPairIdx !== null ? Math.floor(hoveredPairIdx / pairsPerRow) : 0;
  const hoveredPairCol = hoveredPairIdx !== null ? hoveredPairIdx % pairsPerRow : 0;
  const hoveredC0 = hoveredPairCol * 2;
  const hoveredBits = hoveredPairIdx !== null ? (microGrid.pair_bits[hoveredPairIdx] ?? 0) : 0;
  const hoveredFobp = hoveredPairIdx !== null && microGrid.pair_fobp[hoveredPairIdx] === true;

  const selectedLocalRow = selectedPair !== null ? selectedPair.row - rowStart : -1;
  const selectedLocalCol = selectedPair !== null ? (selectedPair.col - colStart) & ~1 : -1;
  const selectedPairIdx =
    selectedLocalRow >= 0 &&
    selectedLocalRow < rows &&
    selectedLocalCol >= 0 &&
    selectedLocalCol < cols
      ? selectedLocalRow * pairsPerRow + (selectedLocalCol >> 1)
      : null;
  const selectedBits = selectedPairIdx !== null ? (microGrid.pair_bits[selectedPairIdx] ?? 0) : 0;
  const selectedFobp = selectedPairIdx !== null && microGrid.pair_fobp[selectedPairIdx] === true;

  const modeToggle = (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[#E4DFD3] bg-[#F6F4EF] p-0.5"
      role="group"
      aria-label="Micro-grid color mode"
    >
      <button
        type="button"
        onClick={() => setMode('true-color')}
        aria-pressed={mode === 'true-color'}
        className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
          mode === 'true-color'
            ? 'bg-[#111110] text-[#FDFCF9]'
            : 'text-[#6B665C] hover:text-[#111110]'
        }`}
      >
        True Color
      </button>
      <button
        type="button"
        onClick={() => setMode('bit-density')}
        aria-pressed={mode === 'bit-density'}
        className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
          mode === 'bit-density'
            ? 'bg-[#111110] text-[#FDFCF9]'
            : 'text-[#6B665C] hover:text-[#111110]'
        }`}
      >
        Bit Density
      </button>
    </div>
  );

  const pixelGrid = (
    <div
      role="grid"
      aria-label={`${rows} by ${cols} zoomed pixel patch`}
      className={`grid gap-0 overflow-hidden rounded-xs ${rows > cols ? 'h-full' : 'w-full'}`}
      style={{
        gridTemplateColumns: `repeat(${pairsPerRow}, minmax(0, 1fr))`,
        aspectRatio: `${cols} / ${rows}`,
      }}
    >
      {Array.from({ length: totalPairs }, (_, pairIdx) => {
        const r = Math.floor(pairIdx / pairsPerRow);
        const pairCol = pairIdx % pairsPerRow;
        const c0 = pairCol * 2;
        const c1 = c0 + 1;

        const pairRow = rowStart + r;
        const pairColStart = colStart + c0;

        const leftRgb: [number, number, number] = microGrid.rgb_after[r * cols + c0] ?? [
          236, 232, 222,
        ];
        const rightRgb: [number, number, number] = microGrid.rgb_after[r * cols + c1] ?? [
          236, 232, 222,
        ];

        const bits = microGrid.pair_bits[pairIdx] ?? 0;
        const hasFobp = microGrid.pair_fobp[pairIdx] === true;
        const densityColor = ramp[getDensityLevel(bits, microGrid.max_pair_bits)];

        const isHovered = hoveredPairIdx === pairIdx;
        const isSelected =
          selectedPair !== null &&
          selectedPair.row === pairRow &&
          selectedPair.col === pairColStart;

        return (
          <button
            key={pairIdx}
            type="button"
            onMouseEnter={() => setHoveredPairIdx(pairIdx)}
            onFocus={() => setHoveredPairIdx(pairIdx)}
            onClick={() => onSelectPair(pairRow, pairColStart)}
            aria-pressed={isSelected}
            aria-label={`Row ${pairRow + 1}, Col ${pairColStart + 1}–${pairColStart + 2}, ${bits} bits${hasFobp ? ', FOBP' : ''}`}
            className={`relative grid w-full cursor-pointer grid-cols-2 focus:outline-none ${
              isSelected
                ? 'z-30 ring-2 ring-[#111110] shadow-[0_0_0_1px_#FDFCF9]'
                : isHovered
                  ? 'z-20 ring-2 ring-[#FDFCF9] shadow-[0_0_0_1px_#111110]'
                  : hasFobp
                    ? 'z-10 ring-1 ring-inset ring-[#B45309]'
                    : mode === 'bit-density'
                      ? 'ring-1 ring-inset ring-[#FDFCF9]/55'
                      : ''
            }`}
          >
            <span
              className="aspect-square w-full"
              style={{
                backgroundColor: mode === 'true-color' ? formatRgbCss(leftRgb) : densityColor,
              }}
            />
            <span
              className="aspect-square w-full"
              style={{
                backgroundColor: mode === 'true-color' ? formatRgbCss(rightRgb) : densityColor,
              }}
            />
            {hasFobp && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[1px] right-[1px] h-1.5 w-1.5 rounded-full bg-[#B45309] ring-1 ring-[#FDFCF9]"
              />
            )}
          </button>
        );
      })}
    </div>
  );

  if (embedded) {
    return (
      <div>
        {/* Exact square container matching the 32x32 matrix */}
        <div
          onMouseLeave={() => setHoveredPairIdx(null)}
          className="flex aspect-square w-full items-center justify-center rounded-lg border border-[#E4DFD3] bg-[#F6F4EF]/85 p-2"
        >
          {pixelGrid}
        </div>

        {/* Single-line Pair Readout + Mode Toggle (matches 32x32 readout row height) */}
        <div className="mt-2.5 flex min-h-[24px] items-center justify-between gap-2 text-[11px] tabular-nums">
          <div className="min-w-0 flex-1">
            {hoveredPairIdx !== null ? (
              <p className="truncate font-medium text-[#111110]">
                R{rowStart + hoveredR + 1}, C{colStart + hoveredC0 + 1}–{colStart + hoveredC0 + 2}{' '}
                · {hoveredBits} b ·{' '}
                <span className={hoveredFobp ? 'font-semibold text-[#B45309]' : 'text-[#9A6B2F]'}>
                  {hoveredFobp ? 'FOBP' : 'Inspect'}
                </span>
              </p>
            ) : selectedPair !== null ? (
              <p className="truncate font-medium text-[#111110]">
                R{selectedPair.row + 1}, C{selectedPair.col + 1}–{selectedPair.col + 2} ·{' '}
                {selectedBits} b
                {selectedFobp && <span className="ml-1 font-semibold text-[#B45309]">· FOBP</span>}
              </p>
            ) : (
              <p className="truncate text-[#6B665C]">Click any pair for R/G/B math</p>
            )}
          </div>
          {modeToggle}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#E4DFD3] bg-[#FDFCF9] p-3">
      {/* Header & Mode Toggle */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-tight text-[#111110] tabular-nums">
          {rows}×{cols} Pixel Patch
        </span>
        {modeToggle}
      </div>

      {/* 16x16 Pixel Grid grouped by horizontal (col, col + 1) pairs */}
      <div
        onMouseLeave={() => setHoveredPairIdx(null)}
        className="mt-2.5 overflow-hidden rounded-md border border-[#E4DFD3] bg-[#F6F4EF] p-1"
      >
        {pixelGrid}
      </div>

      {/* Live Hover / Selected Pair Readout */}
      <div className="mt-2 min-h-[32px] rounded-md border border-[#E4DFD3]/80 bg-[#F6F4EF]/70 px-2.5 py-1.5 text-[10px] leading-snug tabular-nums">
        {hoveredPairIdx !== null ? (
          <p className="font-medium text-[#111110]">
            Row {rowStart + hoveredR + 1}, Col {colStart + hoveredC0 + 1}–{colStart + hoveredC0 + 2}{' '}
            · {hoveredBits} bits ·{' '}
            <span className={hoveredFobp ? 'font-semibold text-[#B45309]' : 'text-[#9A6B2F]'}>
              {hoveredFobp ? 'FOBP' : 'Click to inspect pair'}
            </span>
          </p>
        ) : selectedPair !== null ? (
          <p className="font-medium text-[#111110]">
            Selected · Row {selectedPair.row + 1}, Col {selectedPair.col + 1}–
            {selectedPair.col + 2} · {selectedBits} bits
            {selectedFobp && <span className="ml-1 font-semibold text-[#B45309]">· FOBP</span>}
          </p>
        ) : (
          <p className="text-[#6B665C]">
            Hover any 2-pixel pair · Click to inspect exact R/G/B calculations
          </p>
        )}
      </div>

      {/* Footer Legend */}
      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#6B665C] tabular-nums">
        {mode === 'bit-density' ? (
          <div className="flex items-center gap-1">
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
            <span>{microGrid.max_pair_bits} b</span>
          </div>
        ) : (
          <span>Stego RGB ({rows * cols} px)</span>
        )}

        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
          <span>FOBP pair</span>
        </span>
      </div>
    </div>
  );
}
