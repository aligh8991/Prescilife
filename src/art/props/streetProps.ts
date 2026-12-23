import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';

export function drawFountain(seed: number): PixelBuffer {
  const b = new PixelBuffer(64, 88);
  const c = createRng(seed).pick([PALETTE.magenta, PALETTE.cyan] as const);
  b.ellipse(32, 72, 30, 12, shadeFill(RAMPS.metal));
  b.ellipse(32, 70, 26, 9, (x, y) => (bayer(x, y) > 0.5 ? mix(DEEP, RAMPS.cyan[2]!, 0.7) : mix(DEEP, RAMPS.cyan[1]!, 0.8)));
  for (const [ry, rx] of [[54, 14], [42, 11], [30, 8]] as const) {
    b.ellipse(32, ry, rx, 3, c);
    b.ellipse(32, ry, rx - 2, 2, mix(DEEP, c, 0.3));
  }
  b.rect(30, 20, 4, 52, shadeFill(RAMPS.metal));
  b.ellipse(32, 16, 7, 7, shadeFill(makeRamp(c)));
  b.ellipse(32, 14, 3, 2, mix(c, 0xffffff, 0.7));
  b.outline(DEEP);
  return b;
}

export function drawCar(seed: number): PixelBuffer {
  const b = new PixelBuffer(96, 48);
  const r = createRng(seed);
  const body = r.pick([0xff2bd6, 0x19f0ff, 0xffe45e, 0x9b5cff, 0xe8e0c8, 0xff6a3d] as const);
  const glow = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
  b.rect(4, 18, 88, 22, shadeFill(makeRamp(body)));
  b.rect(22, 6, 52, 16, shadeFill(makeRamp(mix(body, DEEP, 0.3))));
  b.rect(25, 9, 20, 10, 0x0b0820);
  b.rect(49, 9, 22, 10, 0x0b0820);
  b.line(27, 17, 34, 10, mix(0x0b0820, 0xffffff, 0.35));
  b.line(51, 17, 58, 10, mix(0x0b0820, 0xffffff, 0.35));
  b.ellipse(22, 40, 8, 6, DEEP);
  b.ellipse(22, 40, 4, 3, RAMPS.metal[2]!);
  b.ellipse(74, 40, 8, 6, DEEP);
  b.ellipse(74, 40, 4, 3, RAMPS.metal[2]!);
  b.rect(90, 24, 4, 4, 0xffe9a0);
  b.rect(2, 24, 3, 4, 0xff3a3a);
  b.outline(DEEP);
  b.rect(8, 45, 80, 2, mix(DEEP, glow, 0.6));
  return b;
}

export function drawTrash(_seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  b.rect(10, 12, 12, 16, shadeFill(RAMPS.metal));
  b.rect(9, 10, 14, 3, RAMPS.metal[3]!);
  b.rect(11, 16, 10, 1, RAMPS.dark);
  b.ellipse(7, 27, 5, 4, shadeFill(makeRamp(0x2a3a2a)));
  b.ellipse(25, 27, 4, 3, shadeFill(makeRamp(0x3a2a3a)));
  b.outline(DEEP);
  return b;
}

export function drawCrates(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 40);
  const wood = shadeFill(makeRamp(0x7a5a46));
  b.rect(3, 20, 26, 18, wood);
  b.rect(3, 29, 26, 1, RAMPS.dark);
  b.rect(3, 20, 26, 1, mix(0x7a5a46, 0xffffff, 0.3));
  b.rect(8, 4 + (seed % 3), 18, 16, wood);
  b.rect(8, 11 + (seed % 3), 18, 1, RAMPS.dark);
  b.rect(14, 24, 4, 2, PALETTE.cyan);
  b.outline(DEEP);
  return b;
}
