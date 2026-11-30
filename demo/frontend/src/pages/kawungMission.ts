import cover from '../assets/kawung-guide.webp';
import pairs from './kawung-pairs.json';

const bounds = [
  [7, 15, 31, 63, 127, 255],
  [3, 7, 15, 31, 63, 127, 255],
  [15, 31, 63, 127, 255],
];

export async function sealLetter(letter: string, shift: number) {
  const source = new Image();
  source.src = cover;
  await source.decode();
  const canvas = document.createElement('canvas');
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(source, 0, 0);
  const row = context.getImageData(0, 0, 8, 1);
  const stream = '1'.padStart(32, '0') + letter.charCodeAt(0).toString(2).padStart(8, '0');
  let cursor = 0;
  for (const [i, pair] of pairs.entries()) {
    for (const [channel, table] of pair.channels.entries()) {
      if (cursor >= stream.length) break;
      const word = stream.slice(cursor, cursor + table.bits).padEnd(table.bits, '0');
      const values = i === 3 && channel === 0
        ? [pair.p[0] + shift, pair.q[0] + shift]
        : table.results[parseInt(word, 2)];
      row.data[8*i + channel] = values[0];
      row.data[8*i + 4 + channel] = values[1];
      cursor += table.bits;
    }
  }
  context.putImageData(row, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function readLetter(png: string) {
  const image = new Image();
  image.src = png;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, 8, 1);
  let bits = '';
  for (let x = 0; x < 8; x += 2) {
    for (let c = 0; c < 3; c++) {
      const first = data[4*x+c];
      const second = data[4*(x+1)+c];
      const level = bounds[c].findIndex(high => Math.abs(first-second) <= high);
      const width = bounds[c][level] - (bounds[c][level-1] ?? -1);
      bits += ((first+second) % width).toString(2).padStart(Math.log2(width), '0');
    }
  }
  if (parseInt(bits.slice(0,32),2) !== 1) throw new Error('Unexpected payload length');
  return bits.slice(32,40);
}
