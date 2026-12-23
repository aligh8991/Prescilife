import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';

export function drawRoomFloor(style: number, color: number, seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  const r = createRng(seed * 7 + style + 1);
  const R = makeRamp(color);
  b.rect(0, 0, 32, 32, (x, y) => {
    const lx = x % 16;
    const ly = y % 16;
    if (style === 1) {
      if (lx === 0 || ly === 0) return R[0]!;
      if (lx === 1 || ly === 1) return R[3]!;
      return r.next() < 0.1 ? R[1]! : R[2]!;
    }
    if (style === 2) {
      if (lx === 0 || ly === 0) return bayer(x, y) > 0.45 ? RAMPS.cyan[2]! : R[0]!;
      return bayer(x, y) > 0.6 ? R[2]! : R[1]!;
    }
    if (x === 0 || y === 0) return R[0]!;
    const v = r.next();
    return v < 0.12 ? R[1]! : v < 0.85 ? R[2]! : R[3]!;
  });
  return b;
}

export function drawRoomWall(color: number, seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  const R = makeRamp(color);
  const r = createRng(seed + 3);
  const shade = shadeFill(R);
  b.rect(0, 0, 32, 32, (x, y) => {
    if (y >= 30) return R[0]!;
    if (y === 28 || y === 29) return RAMPS.magenta[y === 28 ? 3 : 2]!;
    if (x % 16 === 0) return R[1]!;
    return r.next() < 0.06 ? R[1]! : shade(x, y, 0, (y / 32) * 2 - 1);
  });
  return b;
}

export function drawDoor(_seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  b.rect(0, 0, 32, 32, RAMPS.metal[0]!);
  b.rect(3, 0, 26, 32, RAMPS.cyan[1]!);
  b.rect(5, 2, 22, 30, shadeFill(RAMPS.metal));
  b.rect(9, 6, 14, 8, 0x0b0820);
  for (let y = 7; y < 13; y += 2) b.rect(10, y, 12, 1, mix(0x0b0820, PALETTE.cyan, 0.55));
  b.rect(21, 20, 3, 5, PALETTE.magenta);
  b.rect(5, 31, 22, 1, PALETTE.cyan);
  return b;
}
