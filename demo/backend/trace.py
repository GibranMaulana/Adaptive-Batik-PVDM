"""Read-only calculation samples for the live embedding visualisation.

The functions in this module *observe* a completed embedding.  The PVDM
engine remains the sole implementation that writes stego pixels; this module
only compares the cover/stego pairs and reconstructs the already-consumed
payload words for a small, presentable trace.
"""

from __future__ import annotations

import numpy as np
from PIL import Image

from src.pvdm_core import RangeEntry, bytes_to_bits, embed_pair, find_range, pack_message
from src.pvdm_rgb_batik import (
    CHANNEL_NAMES,
    RANGE_TABLE_BLUE_SYM,
    RANGE_TABLE_GREEN_SYM,
    SCHEME2_TABLES,
    SCHEME3_TABLES,
)


def _build_table_luts(table: list[RangeEntry]) -> tuple[tuple[RangeEntry, ...], np.ndarray]:
    entries = tuple(find_range(d, table) for d in range(256))
    bits_lut = np.array([entry.bits for entry in entries], dtype=np.uint8)
    return entries, bits_lut


# Max single-pixel shift in embed_pair Step 3 is ceil(2^(t-1) / 2), so FOBP can
# only trigger when at least one pixel lies within max_shift of 0 or 255.
_MAX_SHIFT_LUT = np.array([0, 1, 1, 2, 4, 8, 16, 32, 64], dtype=np.uint8)

_SCHEME1_G_ENTRIES, _SCHEME1_G_BITS = _build_table_luts(RANGE_TABLE_GREEN_SYM)
_SCHEME1_B_ENTRIES, _SCHEME1_B_BITS = _build_table_luts(RANGE_TABLE_BLUE_SYM)
_SCHEME2_LUTS = tuple(_build_table_luts(table) for table in SCHEME2_TABLES)
_SCHEME3_LUTS = tuple(_build_table_luts(table) for table in SCHEME3_TABLES)


def _read_bits_int(buf: bytes, bit_pos: int, n_bits: int) -> int:
    byte_idx = bit_pos >> 3
    bit_off = bit_pos & 7
    chunk = (buf[byte_idx] << 8) | buf[byte_idx + 1]
    return (chunk >> (16 - bit_off - n_bits)) & ((1 << n_bits) - 1)


def _pick_sample_indices(written_count: int, first_fobp_idx: int | None) -> list[int]:
    if written_count <= 0:
        return []
    candidates = [0]
    if first_fobp_idx is not None:
        candidates.append(first_fobp_idx)
    candidates.append(written_count - 1)
    seen: set[int] = set()
    ordered: list[int] = []
    for idx in candidates:
        if idx not in seen:
            seen.add(idx)
            ordered.append(idx)
    return ordered


def _word(bits: list[int], start: int, length: int) -> tuple[str, int]:
    window = bits[start : start + length]
    if len(window) < length:
        window += [0] * (length - len(window))
    return "".join(str(bit) for bit in window), int("".join(str(bit) for bit in window), 2)


def _rgb_pair(pixels: np.ndarray, row: int, col: int) -> list[list[int]]:
    return [
        [int(pixels[row, col, 0]), int(pixels[row, col, 1]), int(pixels[row, col, 2])],
        [int(pixels[row, col + 1, 0]), int(pixels[row, col + 1, 1]), int(pixels[row, col + 1, 2])],
    ]


def _step(
    *,
    row: int,
    col: int,
    channel: str,
    before: tuple[int, int],
    after: tuple[int, int],
    rgb_before: list[list[int]],
    rgb_after: list[list[int]],
    low: int,
    high: int,
    bits: int,
    payload_bits: str,
    payload_value: int,
    fobp_triggered: bool,
    indicator: int | None = None,
) -> dict[str, object]:
    modulo = 2**bits
    item: dict[str, object] = {
        "row": row,
        "columns": [col, col + 1],
        "channel": channel,
        "before": list(before),
        "after": list(after),
        "rgb_before": [[int(c) for c in pixel] for pixel in rgb_before],
        "rgb_after": [[int(c) for c in pixel] for pixel in rgb_after],
        "difference_before": abs(before[0] - before[1]),
        "difference_after": abs(after[0] - after[1]),
        "range": [low, high],
        "bits": bits,
        "payload_bits": payload_bits,
        "payload_value": payload_value,
        "frem_before": (before[0] + before[1]) % modulo,
        "frem_after": (after[0] + after[1]) % modulo,
        "fobp_triggered": bool(fobp_triggered),
    }
    if indicator is not None:
        item["indicator"] = indicator
    return item


def build_calculation_trace(
    scheme: str, cover: Image.Image, stego: Image.Image, payload: bytes, max_steps: int = 24
) -> dict[str, object]:
    """Return the first real PVDM writes from an already-completed embed."""
    source = np.asarray(cover.convert("RGB"), dtype=np.uint8)
    target = np.asarray(stego.convert("RGB"), dtype=np.uint8)
    height, width, _ = source.shape
    stream = bytes_to_bits(pack_message(payload))
    cursor = 0
    steps: list[dict[str, object]] = []

    for row in range(height):
        for col in range(0, width - 1, 2):
            if cursor >= len(stream) or (len(steps) >= max_steps and cursor >= 32):
                break

            if scheme == "scheme1":
                indicator = int(source[row, col, 0]) & 0b11
                if indicator not in (0b01, 0b10):
                    continue
                channel_index = 1 if indicator == 0b01 else 2
                channel = "G" if channel_index == 1 else "B"
                table = RANGE_TABLE_GREEN_SYM if channel == "G" else RANGE_TABLE_BLUE_SYM
                before = (int(source[row, col, channel_index]), int(source[row, col + 1, channel_index]))
                after = (int(target[row, col, channel_index]), int(target[row, col + 1, channel_index]))
                entry = find_range(abs(before[0] - before[1]), table)
                word, value = _word(stream, cursor, entry.bits)
                if len(steps) < max_steps and (len(steps) < 4 or cursor >= 32):
                    _, _, fobp_triggered = embed_pair(before[0], before[1], value, entry.bits)
                    steps.append(
                        _step(
                            row=row, col=col, channel=channel, before=before, after=after,
                            rgb_before=_rgb_pair(source, row, col),
                            rgb_after=_rgb_pair(target, row, col),
                            low=entry.low, high=entry.high, bits=entry.bits,
                            payload_bits=word, payload_value=value,
                            fobp_triggered=fobp_triggered, indicator=indicator,
                        )
                    )
                cursor += entry.bits
                continue

            tables = SCHEME2_TABLES if scheme == "scheme2" else SCHEME3_TABLES
            for channel_index, table in enumerate(tables):
                if cursor >= len(stream) or (len(steps) >= max_steps and cursor >= 32):
                    break
                before = (int(source[row, col, channel_index]), int(source[row, col + 1, channel_index]))
                after = (int(target[row, col, channel_index]), int(target[row, col + 1, channel_index]))
                entry = find_range(abs(before[0] - before[1]), table)
                word, value = _word(stream, cursor, entry.bits)
                if len(steps) < max_steps and (len(steps) < 4 or cursor >= 32):
                    _, _, fobp_triggered = embed_pair(before[0], before[1], value, entry.bits)
                    steps.append(
                        _step(
                            row=row, col=col, channel=CHANNEL_NAMES[channel_index], before=before,
                            after=after,
                            rgb_before=_rgb_pair(source, row, col),
                            rgb_after=_rgb_pair(target, row, col),
                            low=entry.low, high=entry.high, bits=entry.bits,
                            payload_bits=word, payload_value=value,
                            fobp_triggered=fobp_triggered,
                        )
                    )
                cursor += entry.bits
        if cursor >= len(stream) or (len(steps) >= max_steps and cursor >= 32):
            break

    return {
        "kind": "observed_engine_output",
        "payload_bits": len(stream),
        "displayed_steps": len(steps),
        "steps": steps,
    }


def build_row_trace(
    scheme: str, cover: Image.Image, stego: Image.Image, payload: bytes
) -> list[dict[str, object]]:
    """Return an uncapped, row-by-row summary trace from Row 0 to the final embedded row."""
    if scheme not in ("scheme1", "scheme2", "scheme3"):
        raise ValueError(f"Unknown scheme: {scheme}")

    source = np.asarray(cover.convert("RGB"), dtype=np.uint8)
    target = np.asarray(stego.convert("RGB"), dtype=np.uint8)
    height, width, _ = source.shape
    pair_width = (width // 2) * 2
    if height == 0 or pair_width == 0:
        return []

    packed = pack_message(payload)
    total_bits = len(packed) * 8
    packed_pad = packed + b"\x00\x00"

    p0_all = source[:, :pair_width:2, :]
    p1_all = source[:, 1:pair_width:2, :]

    rows: list[dict[str, object]] = []
    cursor = 0

    if scheme == "scheme1":
        indicators_all = p0_all[:, :, 0] & 0b11
        for row in range(height):
            if cursor >= total_bits:
                break
            row_ind = indicators_all[row]
            active_pair_idxs = np.flatnonzero((row_ind == 1) | (row_ind == 2))
            if len(active_pair_idxs) == 0:
                rows.append(
                    {
                        "row": row,
                        "pairs_processed": 0,
                        "bits_embedded": 0,
                        "cumulative_bits": cursor,
                        "total_payload_bits": total_bits,
                        "avg_diff": 0.0,
                        "fobp_count": 0,
                        "channels": [],
                        "sample_steps": [],
                    }
                )
                continue

            ch_idxs = row_ind[active_pair_idxs]
            p0 = p0_all[row, active_pair_idxs, ch_idxs]
            p1 = p1_all[row, active_pair_idxs, ch_idxs]
            row_diffs = np.abs(p0.astype(np.int16) - p1.astype(np.int16))
            row_bits = np.where(
                ch_idxs == 1,
                _SCHEME1_G_BITS[row_diffs],
                _SCHEME1_B_BITS[row_diffs],
            )
            cum = np.cumsum(row_bits, dtype=np.int64)
            remaining = total_bits - cursor
            if int(cum[-1]) >= remaining:
                stop_idx = int(np.searchsorted(cum, remaining, side="left"))
                written_count = stop_idx + 1
            else:
                written_count = len(active_pair_idxs)

            active_pair_idxs = active_pair_idxs[:written_count]
            ch_idxs = ch_idxs[:written_count]
            p0 = p0[:written_count]
            p1 = p1[:written_count]
            row_diffs = row_diffs[:written_count]
            row_bits = row_bits[:written_count]
            cum = cum[:written_count]

            bits_embedded = int(cum[-1])
            avg_diff = round(float(row_diffs.mean()), 2)
            channels: list[str] = []
            if bool(np.any(ch_idxs == 1)):
                channels.append("G")
            if bool(np.any(ch_idxs == 2)):
                channels.append("B")

            max_shifts = _MAX_SHIFT_LUT[row_bits]
            upper_bounds = np.uint8(255) - max_shifts
            near = (
                (p0 < max_shifts)
                | (p0 > upper_bounds)
                | (p1 < max_shifts)
                | (p1 > upper_bounds)
            )
            fobp_count = 0
            first_fobp_idx: int | None = None
            for k in np.flatnonzero(near):
                k_int = int(k)
                n_bits = int(row_bits[k_int])
                bit_pos = cursor + (0 if k_int == 0 else int(cum[k_int - 1]))
                val = _read_bits_int(packed_pad, bit_pos, n_bits)
                _, _, triggered = embed_pair(
                    int(p0[k_int]), int(p1[k_int]), val, n_bits
                )
                if triggered:
                    fobp_count += 1
                    if first_fobp_idx is None:
                        first_fobp_idx = k_int

            sample_steps: list[dict[str, object]] = []
            for k_int in _pick_sample_indices(written_count, first_fobp_idx):
                col = int(active_pair_idxs[k_int]) * 2
                ch = int(ch_idxs[k_int])
                diff = int(row_diffs[k_int])
                entry = (
                    _SCHEME1_G_ENTRIES[diff] if ch == 1 else _SCHEME1_B_ENTRIES[diff]
                )
                before = (int(p0[k_int]), int(p1[k_int]))
                after = (int(target[row, col, ch]), int(target[row, col + 1, ch]))
                bit_pos = cursor + (0 if k_int == 0 else int(cum[k_int - 1]))
                val = _read_bits_int(packed_pad, bit_pos, entry.bits)
                word = format(val, f"0{entry.bits}b")
                _, _, fobp_triggered = embed_pair(before[0], before[1], val, entry.bits)
                sample_steps.append(
                    _step(
                        row=row,
                        col=col,
                        channel="G" if ch == 1 else "B",
                        before=before,
                        after=after,
                        rgb_before=_rgb_pair(source, row, col),
                        rgb_after=_rgb_pair(target, row, col),
                        low=entry.low,
                        high=entry.high,
                        bits=entry.bits,
                        payload_bits=word,
                        payload_value=val,
                        fobp_triggered=fobp_triggered,
                        indicator=ch,
                    )
                )

            cursor += bits_embedded
            rows.append(
                {
                    "row": row,
                    "pairs_processed": written_count,
                    "bits_embedded": bits_embedded,
                    "cumulative_bits": cursor,
                    "total_payload_bits": total_bits,
                    "avg_diff": avg_diff,
                    "fobp_count": fobp_count,
                    "channels": channels,
                    "sample_steps": sample_steps,
                }
            )
        return rows

    luts = _SCHEME2_LUTS if scheme == "scheme2" else _SCHEME3_LUTS
    entries_by_ch = tuple(entries for entries, _ in luts)
    diffs_all = np.abs(p0_all.astype(np.int16) - p1_all.astype(np.int16))
    bits_all = np.empty_like(p0_all, dtype=np.uint8)
    for ch, (_, bits_lut) in enumerate(luts):
        bits_all[:, :, ch] = bits_lut[diffs_all[:, :, ch]]

    max_shifts_all = _MAX_SHIFT_LUT[bits_all]
    upper_bounds_all = np.uint8(255) - max_shifts_all
    near_all = (
        (p0_all < max_shifts_all)
        | (p0_all > upper_bounds_all)
        | (p1_all < max_shifts_all)
        | (p1_all > upper_bounds_all)
    )

    for row in range(height):
        if cursor >= total_bits:
            break
        row_bits_flat = bits_all[row].ravel()
        row_diffs_flat = diffs_all[row].ravel()
        row_near_flat = near_all[row].ravel()
        cum = np.cumsum(row_bits_flat, dtype=np.int64)
        remaining = total_bits - cursor
        if int(cum[-1]) >= remaining:
            stop_idx = int(np.searchsorted(cum, remaining, side="left"))
            written_count = stop_idx + 1
        else:
            written_count = len(row_bits_flat)

        bits_embedded = int(cum[written_count - 1])
        avg_diff = round(float(row_diffs_flat[:written_count].mean()), 2)
        channels = list(CHANNEL_NAMES[: min(3, written_count)])

        fobp_count = 0
        first_fobp_idx = None
        for k in np.flatnonzero(row_near_flat[:written_count]):
            k_int = int(k)
            pair_idx = k_int // 3
            ch = k_int % 3
            col = pair_idx * 2
            n_bits = int(row_bits_flat[k_int])
            bit_pos = cursor + (0 if k_int == 0 else int(cum[k_int - 1]))
            val = _read_bits_int(packed_pad, bit_pos, n_bits)
            _, _, triggered = embed_pair(
                int(source[row, col, ch]),
                int(source[row, col + 1, ch]),
                val,
                n_bits,
            )
            if triggered:
                fobp_count += 1
                if first_fobp_idx is None:
                    first_fobp_idx = k_int

        sample_steps = []
        for k_int in _pick_sample_indices(written_count, first_fobp_idx):
            pair_idx = k_int // 3
            ch = k_int % 3
            col = pair_idx * 2
            diff = int(row_diffs_flat[k_int])
            entry = entries_by_ch[ch][diff]
            before = (int(source[row, col, ch]), int(source[row, col + 1, ch]))
            after = (int(target[row, col, ch]), int(target[row, col + 1, ch]))
            bit_pos = cursor + (0 if k_int == 0 else int(cum[k_int - 1]))
            val = _read_bits_int(packed_pad, bit_pos, entry.bits)
            word = format(val, f"0{entry.bits}b")
            _, _, fobp_triggered = embed_pair(before[0], before[1], val, entry.bits)
            sample_steps.append(
                _step(
                    row=row,
                    col=col,
                    channel=CHANNEL_NAMES[ch],
                    before=before,
                    after=after,
                    rgb_before=_rgb_pair(source, row, col),
                    rgb_after=_rgb_pair(target, row, col),
                    low=entry.low,
                    high=entry.high,
                    bits=entry.bits,
                    payload_bits=word,
                    payload_value=val,
                    fobp_triggered=fobp_triggered,
                )
            )

        cursor += bits_embedded
        rows.append(
            {
                "row": row,
                "pairs_processed": written_count,
                "bits_embedded": bits_embedded,
                "cumulative_bits": cursor,
                "total_payload_bits": total_bits,
                "avg_diff": avg_diff,
                "fobp_count": fobp_count,
                "channels": channels,
                "sample_steps": sample_steps,
            }
        )

    return rows


def _pick_block_step_indices(
    total: int, fobp_indices: list[int], max_steps: int
) -> list[int]:
    """Select up to `max_steps` chronological step indices inside a block.

    Prioritizes index 0 (first written pair), FOBP-triggered pairs, and evenly
    distributed pairs across the block.
    """
    if total <= 0 or max_steps <= 0:
        return []
    if total <= max_steps:
        return list(range(total))

    selected: set[int] = {0}

    non_zero_fobp = [idx for idx in fobp_indices if 0 < idx < total]
    fobp_slots = max_steps - len(selected)
    if len(non_zero_fobp) <= fobp_slots:
        selected.update(non_zero_fobp)
    elif fobp_slots > 0:
        if fobp_slots == 1:
            selected.add(non_zero_fobp[0])
        else:
            last_fobp_pos = len(non_zero_fobp) - 1
            for i in range(fobp_slots):
                pos = round(i * last_fobp_pos / (fobp_slots - 1))
                selected.add(non_zero_fobp[pos])

    if len(selected) < max_steps:
        if max_steps > 1:
            for i in range(max_steps):
                if len(selected) >= max_steps:
                    break
                candidate = round(i * (total - 1) / (max_steps - 1))
                selected.add(candidate)

    if len(selected) < max_steps:
        remaining = [idx for idx in range(total) if idx not in selected]
        needed = max_steps - len(selected)
        if needed >= len(remaining):
            selected.update(remaining)
        elif needed == 1:
            selected.add(remaining[-1])
        else:
            last_rem_pos = len(remaining) - 1
            for i in range(needed):
                pos = round(i * last_rem_pos / (needed - 1))
                selected.add(remaining[pos])

    return sorted(selected)


def _compute_row_bit_offsets_only(
    scheme: str, source: np.ndarray, total_bits: int
) -> list[int]:
    """Fast vectorized row-start bit-cursor scan for O(1) block inspection."""
    height, width, _ = source.shape
    pair_width = (width // 2) * 2
    if height == 0 or pair_width == 0 or total_bits <= 0:
        return [0] * height

    p0_all = source[:, :pair_width:2, :]
    p1_all = source[:, 1:pair_width:2, :]

    if scheme == "scheme1":
        indicators_all = p0_all[:, :, 0] & 0b11
        is_g = indicators_all == 1
        is_b = indicators_all == 2
        bits_all = np.zeros(indicators_all.shape, dtype=np.uint8)
        if bool(np.any(is_g)):
            diffs_g = np.abs(
                p0_all[:, :, 1].astype(np.int16) - p1_all[:, :, 1].astype(np.int16)
            )
            bits_all[is_g] = _SCHEME1_G_BITS[diffs_g[is_g]]
        if bool(np.any(is_b)):
            diffs_b = np.abs(
                p0_all[:, :, 2].astype(np.int16) - p1_all[:, :, 2].astype(np.int16)
            )
            bits_all[is_b] = _SCHEME1_B_BITS[diffs_b[is_b]]
        row_totals = bits_all.sum(axis=1, dtype=np.int64)
        row_bits_2d = bits_all
    else:
        luts = _SCHEME2_LUTS if scheme == "scheme2" else _SCHEME3_LUTS
        diffs_all = np.abs(p0_all.astype(np.int16) - p1_all.astype(np.int16))
        bits_all = np.empty_like(p0_all, dtype=np.uint8)
        for ch, (_, bits_lut) in enumerate(luts):
            bits_all[:, :, ch] = bits_lut[diffs_all[:, :, ch]]
        row_bits_2d = bits_all.reshape(height, -1)
        row_totals = row_bits_2d.sum(axis=1, dtype=np.int64)

    row_cum = np.cumsum(row_totals, dtype=np.int64)
    if int(row_cum[-1]) == 0:
        return [0] * height

    if int(row_cum[-1]) >= total_bits:
        last_row_idx = int(np.searchsorted(row_cum, total_bits, side="left"))
        start_cursor = 0 if last_row_idx == 0 else int(row_cum[last_row_idx - 1])
        last_cum = np.cumsum(row_bits_2d[last_row_idx], dtype=np.int64)
        stop_idx = int(
            np.searchsorted(last_cum, total_bits - start_cursor, side="left")
        )
        final_cursor = start_cursor + int(last_cum[stop_idx])
    else:
        last_row_idx = height - 1
        final_cursor = int(row_cum[-1])

    offsets = [0] * height
    for r in range(1, last_row_idx + 1):
        offsets[r] = int(row_cum[r - 1])
    for r in range(last_row_idx + 1, height):
        offsets[r] = final_cursor
    return offsets


def build_activity_grid_and_offsets(
    scheme: str,
    cover: Image.Image,
    stego: Image.Image,
    payload: bytes,
    grid_size: int = 32,
) -> tuple[dict[str, object], list[int]]:
    """Build a GitHub-style `grid_size x grid_size` activity grid and per-row bit offsets.

    Walks the cover/stego/bit-stream once using vectorized row prefixes so even
    50 KB payloads finish in a few milliseconds while tracking authentic per-cell
    bit density and exact FOBP counts.
    """
    if scheme not in ("scheme1", "scheme2", "scheme3"):
        raise ValueError(f"Unknown scheme: {scheme}")
    if grid_size <= 0:
        raise ValueError(f"grid_size must be positive, got {grid_size}")

    source = np.asarray(cover.convert("RGB"), dtype=np.uint8)
    _ = stego  # Kept in signature for read-only observer symmetry.
    height, width, _ = source.shape
    block_size = max(1, min(height, width) // grid_size) if height > 0 and width > 0 else 1
    num_cells = grid_size * grid_size
    pair_width = (width // 2) * 2

    if height == 0 or pair_width == 0:
        return (
            {
                "grid_size": grid_size,
                "block_size": block_size,
                "image_width": width,
                "image_height": height,
                "levels": [0] * num_cells,
                "bits_per_cell": [0] * num_cells,
                "fobp_cells": [],
                "max_cell_bits": 0,
                "touched_cells": 0,
                "total_fobp": 0,
                "last_touched_row": -1,
            },
            [0] * height,
        )

    packed = pack_message(payload)
    total_bits = len(packed) * 8
    packed_pad = packed + b"\x00\x00"

    p0_all = source[:, :pair_width:2, :]
    p1_all = source[:, 1:pair_width:2, :]
    num_pairs = pair_width // 2

    row_gy = np.minimum(grid_size - 1, np.arange(height, dtype=np.int64) // block_size)
    pair_gx = np.minimum(
        grid_size - 1, (np.arange(num_pairs, dtype=np.int64) * 2) // block_size
    )

    bits_per_cell_arr = np.zeros(num_cells, dtype=np.int64)
    fobp_per_cell_arr = np.zeros(num_cells, dtype=np.int64)
    row_bit_offsets = [0] * height
    total_fobp = 0
    last_touched_row = -1

    if scheme == "scheme1":
        indicators_all = p0_all[:, :, 0] & 0b11
        is_g = indicators_all == 1
        is_b = indicators_all == 2
        active_all = is_g | is_b

        bits_all = np.zeros((height, num_pairs), dtype=np.uint8)
        if bool(np.any(is_g)):
            diffs_g = np.abs(
                p0_all[:, :, 1].astype(np.int16) - p1_all[:, :, 1].astype(np.int16)
            )
            bits_all[is_g] = _SCHEME1_G_BITS[diffs_g[is_g]]
        if bool(np.any(is_b)):
            diffs_b = np.abs(
                p0_all[:, :, 2].astype(np.int16) - p1_all[:, :, 2].astype(np.int16)
            )
            bits_all[is_b] = _SCHEME1_B_BITS[diffs_b[is_b]]

        row_totals = bits_all.sum(axis=1, dtype=np.int64)
        row_cum = np.cumsum(row_totals, dtype=np.int64)

        if int(row_cum[-1]) > 0 and total_bits > 0:
            if int(row_cum[-1]) >= total_bits:
                last_row_idx = int(np.searchsorted(row_cum, total_bits, side="left"))
                start_cursor = 0 if last_row_idx == 0 else int(row_cum[last_row_idx - 1])
                last_row_bits = bits_all[last_row_idx]
                last_cum = np.cumsum(last_row_bits, dtype=np.int64)
                stop_idx = int(
                    np.searchsorted(last_cum, total_bits - start_cursor, side="left")
                )
                written_pairs_last = stop_idx + 1
                final_cursor = start_cursor + int(last_cum[stop_idx])
            else:
                last_row_idx = height - 1
                written_pairs_last = num_pairs
                final_cursor = int(row_cum[-1])

            for r in range(1, last_row_idx + 1):
                row_bit_offsets[r] = int(row_cum[r - 1])
            for r in range(last_row_idx + 1, height):
                row_bit_offsets[r] = final_cursor

            touched_rows = np.flatnonzero(row_totals[: last_row_idx + 1] > 0)
            if len(touched_rows) > 0:
                last_touched_row = int(touched_rows[-1])

            if last_row_idx > 0:
                cell_ids = (
                    row_gy[:last_row_idx, None] * grid_size + pair_gx[None, :]
                ).ravel()
                bits_per_cell_arr += np.bincount(
                    cell_ids,
                    weights=bits_all[:last_row_idx].ravel(),
                    minlength=num_cells,
                ).astype(np.int64)

            if written_pairs_last > 0:
                last_cell_ids = (
                    row_gy[last_row_idx] * grid_size + pair_gx[:written_pairs_last]
                )
                bits_per_cell_arr += np.bincount(
                    last_cell_ids,
                    weights=bits_all[last_row_idx, :written_pairs_last],
                    minlength=num_cells,
                ).astype(np.int64)

            row_slice = slice(0, last_row_idx + 1)
            is_g_t = is_g[row_slice]
            active_t = active_all[row_slice]
            bits_t = bits_all[row_slice]
            p0_act = np.where(is_g_t, p0_all[row_slice, :, 1], p0_all[row_slice, :, 2])
            p1_act = np.where(is_g_t, p1_all[row_slice, :, 1], p1_all[row_slice, :, 2])
            max_shifts = _MAX_SHIFT_LUT[bits_t]
            upper_bounds = np.uint8(255) - max_shifts
            near_t = active_t & (
                (p0_act < max_shifts)
                | (p0_act > upper_bounds)
                | (p1_act < max_shifts)
                | (p1_act > upper_bounds)
            )
            if written_pairs_last < num_pairs:
                near_t[last_row_idx, written_pairs_last:] = False

            near_coords = np.argwhere(near_t)
            if len(near_coords) > 0:
                row_prefix_bits = np.cumsum(bits_t, axis=1, dtype=np.int64)
                for r_np, p_np in near_coords:
                    r_int = int(r_np)
                    p_int = int(p_np)
                    n_bits = int(bits_t[r_int, p_int])
                    bit_pos = row_bit_offsets[r_int] + (
                        0 if p_int == 0 else int(row_prefix_bits[r_int, p_int - 1])
                    )
                    val = _read_bits_int(packed_pad, bit_pos, n_bits)
                    _, _, triggered = embed_pair(
                        int(p0_act[r_int, p_int]),
                        int(p1_act[r_int, p_int]),
                        val,
                        n_bits,
                    )
                    if triggered:
                        total_fobp += 1
                        cell_idx = int(row_gy[r_int]) * grid_size + int(pair_gx[p_int])
                        fobp_per_cell_arr[cell_idx] += 1
    else:
        luts = _SCHEME2_LUTS if scheme == "scheme2" else _SCHEME3_LUTS
        diffs_all = np.abs(p0_all.astype(np.int16) - p1_all.astype(np.int16))
        bits_all = np.empty_like(p0_all, dtype=np.uint8)
        for ch, (_, bits_lut) in enumerate(luts):
            bits_all[:, :, ch] = bits_lut[diffs_all[:, :, ch]]

        bits_2d = bits_all.reshape(height, num_pairs * 3)
        row_totals = bits_2d.sum(axis=1, dtype=np.int64)
        row_cum = np.cumsum(row_totals, dtype=np.int64)

        if int(row_cum[-1]) > 0 and total_bits > 0:
            if int(row_cum[-1]) >= total_bits:
                last_row_idx = int(np.searchsorted(row_cum, total_bits, side="left"))
                start_cursor = 0 if last_row_idx == 0 else int(row_cum[last_row_idx - 1])
                last_row_bits = bits_2d[last_row_idx]
                last_cum = np.cumsum(last_row_bits, dtype=np.int64)
                stop_idx = int(
                    np.searchsorted(last_cum, total_bits - start_cursor, side="left")
                )
                written_ops_last = stop_idx + 1
                final_cursor = start_cursor + int(last_cum[stop_idx])
            else:
                last_row_idx = height - 1
                written_ops_last = num_pairs * 3
                final_cursor = int(row_cum[-1])

            for r in range(1, last_row_idx + 1):
                row_bit_offsets[r] = int(row_cum[r - 1])
            for r in range(last_row_idx + 1, height):
                row_bit_offsets[r] = final_cursor

            touched_rows = np.flatnonzero(row_totals[: last_row_idx + 1] > 0)
            if len(touched_rows) > 0:
                last_touched_row = int(touched_rows[-1])

            if last_row_idx > 0:
                pair_bits_full = bits_all[:last_row_idx].sum(axis=2, dtype=np.int64)
                cell_ids = (
                    row_gy[:last_row_idx, None] * grid_size + pair_gx[None, :]
                ).ravel()
                bits_per_cell_arr += np.bincount(
                    cell_ids,
                    weights=pair_bits_full.ravel(),
                    minlength=num_cells,
                ).astype(np.int64)

            if written_ops_last > 0:
                last_pair_idxs = np.arange(written_ops_last, dtype=np.int64) // 3
                last_cell_ids = (
                    row_gy[last_row_idx] * grid_size + pair_gx[last_pair_idxs]
                )
                bits_per_cell_arr += np.bincount(
                    last_cell_ids,
                    weights=bits_2d[last_row_idx, :written_ops_last],
                    minlength=num_cells,
                ).astype(np.int64)

            row_slice = slice(0, last_row_idx + 1)
            p0_t = p0_all[row_slice]
            p1_t = p1_all[row_slice]
            bits_t = bits_all[row_slice]
            max_shifts = _MAX_SHIFT_LUT[bits_t]
            upper_bounds = np.uint8(255) - max_shifts
            near_t = (
                (p0_t < max_shifts)
                | (p0_t > upper_bounds)
                | (p1_t < max_shifts)
                | (p1_t > upper_bounds)
            ).reshape(last_row_idx + 1, num_pairs * 3)
            if written_ops_last < num_pairs * 3:
                near_t[last_row_idx, written_ops_last:] = False

            near_coords = np.argwhere(near_t)
            if len(near_coords) > 0:
                bits_t_flat = bits_t.reshape(last_row_idx + 1, num_pairs * 3)
                row_prefix_bits = np.cumsum(bits_t_flat, axis=1, dtype=np.int64)
                for r_np, k_np in near_coords:
                    r_int = int(r_np)
                    k_int = int(k_np)
                    p_int = k_int // 3
                    ch = k_int % 3
                    n_bits = int(bits_t_flat[r_int, k_int])
                    bit_pos = row_bit_offsets[r_int] + (
                        0 if k_int == 0 else int(row_prefix_bits[r_int, k_int - 1])
                    )
                    val = _read_bits_int(packed_pad, bit_pos, n_bits)
                    _, _, triggered = embed_pair(
                        int(p0_t[r_int, p_int, ch]),
                        int(p1_t[r_int, p_int, ch]),
                        val,
                        n_bits,
                    )
                    if triggered:
                        total_fobp += 1
                        cell_idx = int(row_gy[r_int]) * grid_size + int(pair_gx[p_int])
                        fobp_per_cell_arr[cell_idx] += 1

    bits_per_cell = [int(v) for v in bits_per_cell_arr.tolist()]
    max_cell_bits = max(bits_per_cell, default=0)
    if max_cell_bits > 0:
        levels = [
            0 if bits == 0 else int((bits * 4 + max_cell_bits - 1) // max_cell_bits)
            for bits in bits_per_cell
        ]
    else:
        levels = [0] * num_cells

    fobp_cells = [int(idx) for idx in np.flatnonzero(fobp_per_cell_arr > 0).tolist()]
    touched_cells = sum(1 for bits in bits_per_cell if bits > 0)

    activity_grid: dict[str, object] = {
        "grid_size": grid_size,
        "block_size": block_size,
        "image_width": width,
        "image_height": height,
        "levels": levels,
        "bits_per_cell": bits_per_cell,
        "fobp_cells": fobp_cells,
        "max_cell_bits": max_cell_bits,
        "touched_cells": touched_cells,
        "total_fobp": total_fobp,
        "last_touched_row": last_touched_row,
    }
    return activity_grid, row_bit_offsets


def build_empty_micro_grid(
    cover: Image.Image | np.ndarray,
    row_start: int,
    col_start: int,
    block_size: int,
) -> dict[str, object]:
    """Build a zero-activity `micro_grid` populated with cover RGB pixels."""
    source = (
        cover
        if isinstance(cover, np.ndarray)
        else np.asarray(cover.convert("RGB"), dtype=np.uint8)
    )
    height, width, _ = source.shape
    row_end = min(height, row_start + block_size)
    col_end = min(width, col_start + block_size)
    actual_rows = max(0, row_end - row_start)
    actual_cols = max(0, col_end - col_start)
    num_pair_slots = actual_rows * (actual_cols // 2)
    rgb_after = (
        source[row_start:row_end, col_start:col_end, :].reshape(-1, 3).tolist()
        if actual_rows > 0 and actual_cols > 0
        else []
    )
    return {
        "rows": actual_rows,
        "cols": actual_cols,
        "rgb_after": rgb_after,
        "pair_bits": [0] * num_pair_slots,
        "pair_fobp": [False] * num_pair_slots,
        "max_pair_bits": 0,
    }


def inspect_block(
    scheme: str,
    cover: Image.Image,
    stego: Image.Image,
    payload: bytes,
    row_start: int,
    col_start: int,
    block_size: int = 16,
    row_bit_offsets: list[int] | None = None,
    max_steps: int = 16,
    exact_pair: bool = False,
) -> dict[str, object]:
    """Inspect a single `(row_start, col_start)` block or exact pixel pair in O(1)."""
    if scheme not in ("scheme1", "scheme2", "scheme3"):
        raise ValueError(f"Unknown scheme: {scheme}")

    source = np.asarray(cover.convert("RGB"), dtype=np.uint8)
    target = np.asarray(stego.convert("RGB"), dtype=np.uint8)
    height, width, _ = source.shape
    if not (0 <= row_start < height) or not (0 <= col_start < width):
        raise ValueError(
            f"Block origin ({row_start}, {col_start}) out of bounds for {width}x{height} image."
        )

    effective_col_start = col_start & ~1 if exact_pair else col_start
    include_micro_grid = (not exact_pair) and (block_size <= 16)

    packed = pack_message(payload)
    total_bits = len(packed) * 8
    packed_pad = packed + b"\x00\x00"

    offsets = (
        row_bit_offsets
        if row_bit_offsets is not None and len(row_bit_offsets) == height
        else _compute_row_bit_offsets_only(scheme, source, total_bits)
    )

    if offsets[row_start] >= total_bits:
        micro_grid = (
            build_empty_micro_grid(source, row_start, col_start, block_size)
            if include_micro_grid
            else None
        )
        return {
            "scheme": scheme,
            "row_start": row_start,
            "col_start": effective_col_start,
            "block_size": block_size,
            "touched": False,
            "bits_embedded": 0,
            "pairs_embedded": 0,
            "fobp_count": 0,
            "avg_diff": 0.0,
            "steps": [],
            "micro_grid": micro_grid,
            "note": (
                f"Untouched pair — payload finished before row {row_start + 1}."
                if exact_pair
                else f"Untouched region — payload finished before row {row_start + 1}."
            ),
        }

    pair_width = (width // 2) * 2
    num_pairs = pair_width // 2
    if exact_pair:
        row_end = row_start + 1
        col_end = min(width, effective_col_start + 2)
        start_pair = effective_col_start // 2
        end_pair = min(num_pairs, start_pair + 1)
    else:
        row_end = min(height, row_start + block_size)
        col_end = min(width, col_start + block_size)
        start_pair = (col_start + 1) // 2
        end_pair = min(num_pairs, (col_end + 1) // 2)

    actual_rows = row_end - row_start
    actual_cols = col_end - col_start
    pairs_per_row = actual_cols // 2
    pair_bits: list[int] | None = (
        [0] * (actual_rows * pairs_per_row) if include_micro_grid else None
    )
    pair_fobp: list[bool] | None = (
        [False] * (actual_rows * pairs_per_row) if include_micro_grid else None
    )

    bits_embedded = 0
    pairs_embedded = 0
    fobp_count = 0
    diff_sum = 0
    skipped_by_indicator: int | None = None
    # Store lightweight records so we only materialize full _step dicts for chosen steps.
    records: list[tuple[int, int, int, tuple[int, int], int, RangeEntry, int, int, bool, int | None]] = []
    fobp_indices: list[int] = []

    if scheme == "scheme1":
        for row in range(row_start, row_end):
            cursor = offsets[row]
            if cursor >= total_bits:
                break

            if start_pair > 0:
                prefix_p0 = source[row, : start_pair * 2 : 2, :]
                prefix_p1 = source[row, 1 : start_pair * 2 : 2, :]
                prefix_ind = prefix_p0[:, 0] & 0b11
                g_mask = prefix_ind == 1
                b_mask = prefix_ind == 2
                prefix_bits = 0
                if bool(np.any(g_mask)):
                    dg = np.abs(
                        prefix_p0[g_mask, 1].astype(np.int16)
                        - prefix_p1[g_mask, 1].astype(np.int16)
                    )
                    prefix_bits += int(_SCHEME1_G_BITS[dg].sum(dtype=np.int64))
                if bool(np.any(b_mask)):
                    db = np.abs(
                        prefix_p0[b_mask, 2].astype(np.int16)
                        - prefix_p1[b_mask, 2].astype(np.int16)
                    )
                    prefix_bits += int(_SCHEME1_B_BITS[db].sum(dtype=np.int64))
                cursor += prefix_bits
                if cursor >= total_bits:
                    break

            for pair_idx in range(start_pair, end_pair):
                if cursor >= total_bits:
                    break
                col = pair_idx * 2
                indicator = int(source[row, col, 0]) & 0b11
                if indicator not in (1, 2):
                    if exact_pair:
                        skipped_by_indicator = indicator
                    continue
                ch = indicator
                b0 = int(source[row, col, ch])
                b1 = int(source[row, col + 1, ch])
                diff = abs(b0 - b1)
                entry = (
                    _SCHEME1_G_ENTRIES[diff] if ch == 1 else _SCHEME1_B_ENTRIES[diff]
                )
                val = _read_bits_int(packed_pad, cursor, entry.bits)
                max_shift = int(_MAX_SHIFT_LUT[entry.bits])
                if (
                    b0 < max_shift
                    or b0 > 255 - max_shift
                    or b1 < max_shift
                    or b1 > 255 - max_shift
                ):
                    _, _, fobp_triggered = embed_pair(b0, b1, val, entry.bits)
                else:
                    fobp_triggered = False

                if fobp_triggered:
                    fobp_count += 1
                    fobp_indices.append(pairs_embedded)

                if pair_bits is not None and pair_fobp is not None:
                    local_pair_col = pair_idx - start_pair
                    if 0 <= local_pair_col < pairs_per_row:
                        pair_slot = (row - row_start) * pairs_per_row + local_pair_col
                        pair_bits[pair_slot] += entry.bits
                        if fobp_triggered:
                            pair_fobp[pair_slot] = True

                records.append(
                    (
                        row,
                        col,
                        ch,
                        (b0, b1),
                        diff,
                        entry,
                        cursor,
                        val,
                        fobp_triggered,
                        indicator,
                    )
                )
                bits_embedded += entry.bits
                pairs_embedded += 1
                diff_sum += diff
                cursor += entry.bits
    else:
        luts = _SCHEME2_LUTS if scheme == "scheme2" else _SCHEME3_LUTS
        entries_by_ch = tuple(entries for entries, _ in luts)
        bits_luts = tuple(bits_lut for _, bits_lut in luts)

        for row in range(row_start, row_end):
            cursor = offsets[row]
            if cursor >= total_bits:
                break

            if start_pair > 0:
                prefix_p0 = source[row, : start_pair * 2 : 2, :]
                prefix_p1 = source[row, 1 : start_pair * 2 : 2, :]
                prefix_diffs = np.abs(
                    prefix_p0.astype(np.int16) - prefix_p1.astype(np.int16)
                )
                prefix_bits = 0
                for ch in range(3):
                    prefix_bits += int(
                        bits_luts[ch][prefix_diffs[:, ch]].sum(dtype=np.int64)
                    )
                cursor += prefix_bits
                if cursor >= total_bits:
                    break

            for pair_idx in range(start_pair, end_pair):
                if cursor >= total_bits:
                    break
                col = pair_idx * 2
                for ch in range(3):
                    if cursor >= total_bits:
                        break
                    b0 = int(source[row, col, ch])
                    b1 = int(source[row, col + 1, ch])
                    diff = abs(b0 - b1)
                    entry = entries_by_ch[ch][diff]
                    val = _read_bits_int(packed_pad, cursor, entry.bits)
                    max_shift = int(_MAX_SHIFT_LUT[entry.bits])
                    if (
                        b0 < max_shift
                        or b0 > 255 - max_shift
                        or b1 < max_shift
                        or b1 > 255 - max_shift
                    ):
                        _, _, fobp_triggered = embed_pair(b0, b1, val, entry.bits)
                    else:
                        fobp_triggered = False

                    if fobp_triggered:
                        fobp_count += 1
                        fobp_indices.append(pairs_embedded)

                    if pair_bits is not None and pair_fobp is not None:
                        local_pair_col = pair_idx - start_pair
                        if 0 <= local_pair_col < pairs_per_row:
                            pair_slot = (
                                row - row_start
                            ) * pairs_per_row + local_pair_col
                            pair_bits[pair_slot] += entry.bits
                            if fobp_triggered:
                                pair_fobp[pair_slot] = True

                    records.append(
                        (
                            row,
                            col,
                            ch,
                            (b0, b1),
                            diff,
                            entry,
                            cursor,
                            val,
                            fobp_triggered,
                            None,
                        )
                    )
                    bits_embedded += entry.bits
                    pairs_embedded += 1
                    diff_sum += diff
                    cursor += entry.bits

    if pairs_embedded == 0:
        micro_grid = (
            build_empty_micro_grid(source, row_start, col_start, block_size)
            if include_micro_grid
            else None
        )
        if exact_pair and skipped_by_indicator is not None:
            note = (
                f"Untouched pair — Scheme 1 Red indicator (0b{skipped_by_indicator:02b}) "
                f"skipped row {row_start + 1}, cols {effective_col_start + 1}–{effective_col_start + 2}."
            )
        elif exact_pair:
            note = (
                f"Untouched pair — no payload bits embedded at row {row_start + 1}, "
                f"cols {effective_col_start + 1}–{effective_col_start + 2}."
            )
        else:
            note = "Untouched region — no payload bits embedded in this block."
        return {
            "scheme": scheme,
            "row_start": row_start,
            "col_start": effective_col_start,
            "block_size": block_size,
            "touched": False,
            "bits_embedded": 0,
            "pairs_embedded": 0,
            "fobp_count": 0,
            "avg_diff": 0.0,
            "steps": [],
            "micro_grid": micro_grid,
            "note": note,
        }

    chosen = (
        list(range(pairs_embedded))
        if exact_pair
        else _pick_block_step_indices(pairs_embedded, fobp_indices, max_steps)
    )
    steps: list[dict[str, object]] = []
    for idx in chosen:
        row, col, ch, before, _, entry, _, val, fobp_triggered, indicator = records[idx]
        after = (int(target[row, col, ch]), int(target[row, col + 1, ch]))
        word = format(val, f"0{entry.bits}b")
        steps.append(
            _step(
                row=row,
                col=col,
                channel=CHANNEL_NAMES[ch],
                before=before,
                after=after,
                rgb_before=_rgb_pair(source, row, col),
                rgb_after=_rgb_pair(target, row, col),
                low=entry.low,
                high=entry.high,
                bits=entry.bits,
                payload_bits=word,
                payload_value=val,
                fobp_triggered=fobp_triggered,
                indicator=indicator,
            )
        )

    micro_grid_result: dict[str, object] | None = None
    if include_micro_grid and pair_bits is not None and pair_fobp is not None:
        micro_grid_result = {
            "rows": actual_rows,
            "cols": actual_cols,
            "rgb_after": target[row_start:row_end, col_start:col_end, :]
            .reshape(-1, 3)
            .tolist(),
            "pair_bits": pair_bits,
            "pair_fobp": pair_fobp,
            "max_pair_bits": max(pair_bits, default=0),
        }

    return {
        "scheme": scheme,
        "row_start": row_start,
        "col_start": effective_col_start,
        "block_size": block_size,
        "touched": True,
        "bits_embedded": bits_embedded,
        "pairs_embedded": pairs_embedded,
        "fobp_count": fobp_count,
        "avg_diff": round(diff_sum / pairs_embedded, 2),
        "steps": steps,
        "micro_grid": micro_grid_result,
        "note": None,
    }
