import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { NEON, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { bloom } from '../primitives/bloom';
import { createRng } from '../primitives/rng';
import { shadeFill } from '../primitives/shade';

const SCREEN_BG = 0x0b0820;

export function drawVendingMachine(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 64);
  const r = createRng(seed);
  const accent = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
  b.rect(2, 2, 28, 60, shadeFill(RAMPS.metal));
  b.rect(4, 4, 24, 2, accent);
  b.rect(5, 8, 22, 12, SCREEN_BG);
  for (let y = 9; y < 19; y += 2) b.rect(6, y, 20, 1, mix(SCREEN_BG, PALETTE.cyan, 0.5));
  b.rect(5, 23, 22, 24, 0x0e0a2a);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const color = r.pick(NEON);
      b.rect(7 + col * 5, 25 + row * 8, 4, 6, shadeFill(makeRamp(color, 3)));
    }
  }
  b.rect(5, 49, 6, 8, RAMPS.metal[1]!);
  for (let i = 0; i < 6; i++) b.set(6 + (i % 2) * 3, 50 + Math.floor(i / 2) * 2, RAMPS.cyan[3]!);
  b.rect(14, 50, 13, 8, RAMPS.dark);
  b.rect(2, 60, 28, 2, mix(RAMPS.dark, accent, 0.5));
  b.outline(RAMPS.dark);
  return b;
}

export function drawNeonSign(seed: number): PixelBuffer {
  const b = new PixelBuffer(64, 32);
  const r = createRng(seed);
  const bg = 0x120c32;
  const frame = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
  b.rect(0, 0, 64, 32, bg);
  b.rect(1, 1, 62, 1, frame);
  b.rect(1, 30, 62, 1, frame);
  b.rect(1, 1, 1, 30, frame);
  b.rect(62, 1, 1, 30, frame);
  for (let i = 0; i < 5; i++) {
    const x0 = 6 + i * 11;
    const color = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
    const segs: Array<[number, number, number, number]> = [
      [x0, 8, x0 + 6, 8],
      [x0, 16, x0 + 6, 16],
      [x0, 24, x0 + 6, 24],
      [x0, 8, x0, 16],
      [x0, 16, x0, 24],
      [x0 + 6, 8, x0 + 6, 16],
      [x0 + 6, 16, x0 + 6, 24],
    ];
    for (const [ax, ay, bx, by] of segs) if (r.next() < 0.6) b.line(ax, ay, bx, by, color);
  }
  bloom(b, [PALETTE.magenta, PALETTE.cyan], PALETTE.magenta, bg, 2);
  return b;
}
