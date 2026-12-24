import { mix } from '../palette/color';
import { RAMPS } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';

export function drawAsphaltFancy(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  const r = createRng(seed * 13 + 5);
  const R = RAMPS.asphalt;
  b.rect(0, 0, 32, 32, () => {
    const v = r.next();
    return v < 0.07 ? R[0]! : v < 0.72 ? R[1]! : v < 0.94 ? R[2]! : R[3]!;
  });
  if (seed % 12 === 8) {
    let x = r.int(32);
    for (let y = 0; y < 32; y++) {
      b.set(x, y, R[0]!);
      if (r.next() < 0.3) b.set(x + 1, y, R[0]!);
      x = (x + r.int(3) - 1 + 32) % 32;
    }
  }
  return b;
}

export function drawPavementFancy(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  const r = createRng(seed * 17 + 3);
  const R = RAMPS.slab;
  const slab = seed % 3 === 0 ? 16 : seed % 3 === 1 ? 32 : 16;
  b.rect(0, 0, 32, 32, (x, y) => {
    const lx = x % slab;
    const ly = y % slab;
    if (lx === 0 || ly === 0) return R[0]!;
    if (lx === 1 || ly === 1) return R[3]!;
    return r.next() < 0.18 ? R[1]! : R[2]!;
  });
  if (seed % 10 === 6) {
    for (let i = 0; i < 6; i++) b.set(r.int(32), r.int(32), mix(R[2]!, 0xffffff, 0.35));
  }
  return b;
}
