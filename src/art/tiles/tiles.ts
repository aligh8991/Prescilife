import { mix } from '../palette/color';
import { RAMPS } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';

const SIZE = 32;

export function drawAsphalt(seed: number): PixelBuffer {
  const b = new PixelBuffer(SIZE, SIZE);
  const r = createRng(seed);
  const R = RAMPS.asphalt;
  b.rect(0, 0, SIZE, SIZE, () => {
    const v = r.next();
    return v < 0.08 ? R[0]! : v < 0.7 ? R[1]! : v < 0.93 ? R[2]! : R[3]!;
  });
  let x = r.int(SIZE);
  for (let y = 0; y < 14; y++) {
    b.set(x, y, R[0]!);
    x = (x + r.int(3) - 1 + SIZE) % SIZE;
  }
  const cx = 8 + r.int(16);
  const cy = 8 + r.int(16);
  b.ellipse(cx, cy, 7, 4, (px, py, _nx, ny) => {
    const n = bayer(px, py);
    if (n < 0.35) return R[0]!;
    const neon = (ny + 1) / 2 + (n - 0.5) * 0.5 < 0.5 ? RAMPS.cyan[2]! : RAMPS.magenta[2]!;
    return mix(R[0]!, neon, 0.7);
  });
  return b;
}

export function drawPavement(seed: number): PixelBuffer {
  const b = new PixelBuffer(SIZE, SIZE);
  const r = createRng(seed);
  const R = RAMPS.slab;
  b.rect(0, 0, SIZE, SIZE, (x, y) => {
    const lx = x % 16;
    const ly = y % 16;
    if (ly === 15 && bayer(x, y) > 0.5) return RAMPS.cyan[2]!;
    if (lx === 0 || ly === 0) return R[0]!;
    if (lx === 1 || ly === 1) return R[3]!;
    return r.next() < 0.2 ? R[1]! : R[2]!;
  });
  return b;
}

export function drawWallPanel(_seed: number): PixelBuffer {
  const b = new PixelBuffer(SIZE, SIZE);
  const shade = shadeFill(RAMPS.metal);
  b.rect(0, 0, SIZE, SIZE, (x, y) => {
    const lx = x % 16;
    const ly = y % 16;
    if (lx === 0 || ly === 0) return RAMPS.metal[0]!;
    if ((lx === 3 || lx === 12) && (ly === 3 || ly === 12)) return RAMPS.metal[4]!;
    if (y >= 28 && y <= 29) return RAMPS.magenta[y === 28 ? 3 : 2]!;
    return shade(x, y, lx / 7.5 - 1, ly / 7.5 - 1);
  });
  return b;
}
