import { mix } from '../palette/color';
import { RAMPS } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer } from '../primitives/shade';

export function drawAsphaltFancy(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  const r = createRng(seed * 13 + 5);
  const R = RAMPS.asphalt;
  b.rect(0, 0, 32, 32, () => {
    const v = r.next();
    return v < 0.07 ? R[0]! : v < 0.72 ? R[1]! : v < 0.94 ? R[2]! : R[3]!;
  });
  const kind = seed % 12;
  if (kind === 8) {
    let x = r.int(32);
    for (let y = 0; y < 32; y++) {
      b.set(x, y, R[0]!);
      if (r.next() < 0.3) b.set(x + 1, y, R[0]!);
      x = (x + r.int(3) - 1 + 32) % 32;
    }
  } else if (kind === 9) {
    const cx = 10 + r.int(12);
    const cy = 10 + r.int(12);
    b.ellipse(cx, cy, 8, 4, (px, py, _nx, ny) => {
      const n = bayer(px, py);
      if (n < 0.3) return R[0]!;
      const neon = (ny + 1) / 2 + (n - 0.5) * 0.5 < 0.5 ? RAMPS.cyan[2]! : RAMPS.magenta[2]!;
      return mix(R[0]!, neon, 0.7);
    });
  } else if (kind === 10) {
    b.ellipse(16, 16, 11, 7, (px, py) => (bayer(px, py) > 0.45 ? R[0]! : R[1]!));
    for (let i = 0; i < 6; i++) b.set(8 + r.int(16), 12 + r.int(8), mix(R[1]!, 0x9b5cff, 0.5));
  } else if (kind === 11) {
    b.rect(8, 10, 16, 12, R[0]!);
    for (let i = 0; i < 5; i++) b.rect(9 + i * 3, 10, 1, 12, R[3]!);
    b.rect(8, 10, 16, 1, R[3]!);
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
  const kind = seed % 10;
  if (kind === 6) {
    for (let i = 0; i < 6; i++) b.set(r.int(32), r.int(32), mix(R[2]!, 0xffffff, 0.35));
  } else if (kind === 7) {
    b.rect(10, 12, 12, 8, R[0]!);
    for (let i = 0; i < 4; i++) b.rect(11 + i * 3, 12, 1, 8, R[3]!);
  } else if (kind === 8) {
    b.ellipse(16, 16, 10, 8, (x, y) => (bayer(x, y) > 0.6 ? mix(R[2]!, RAMPS.cyan[2]!, 0.25) : R[2]!));
  } else if (kind === 9) {
    for (let y = 4; y < 28; y += 6) for (let x = 4; x < 28; x += 6) b.rect(x, y, 2, 2, mix(R[2]!, 0xffe45e, 0.6));
  }
  return b;
}
