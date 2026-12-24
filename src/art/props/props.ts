import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, NEON, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { contactShadow } from '../primitives/ground';
import { topPlane } from '../primitives/lighting';
import { bloom } from '../primitives/bloom';
import { createRng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';

const SCREEN_BG = 0x0b0820;

export function drawVendingMachine(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 64);
  const r = createRng(seed);
  const accent = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
  contactShadow(b, 16, 61, 14, 3);
  b.rect(2, 2, 28, 60, shadeFill(RAMPS.metal));
  topPlane(b, 2, 2, 28, 4, RAMPS.metal);
  b.rect(4, 6, 24, 2, accent);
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

export function drawNoodleStand(seed: number): PixelBuffer {
  const b = new PixelBuffer(64, 64);
  const r = createRng(seed);
  const a = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
  const c = a === PALETTE.magenta ? PALETTE.cyan : PALETTE.magenta;
  contactShadow(b, 32, 61, 30, 4);
  b.rect(2, 38, 60, 24, shadeFill(RAMPS.metal));
  b.rect(2, 38, 60, 3, mix(DEEP, a, 0.7));
  b.rect(2, 58, 60, 2, mix(DEEP, c, 0.7));
  b.rect(3, 20, 3, 18, RAMPS.metal[1]!);
  b.rect(58, 20, 3, 18, RAMPS.metal[1]!);
  for (let x = 0; x < 64; x += 8) {
    b.rect(x, 6, 8, 14, shadeFill(makeRamp(((x / 8) & 1) === 0 ? a : c)));
  }
  b.rect(0, 20, 64, 2, mix(DEEP, a, 0.5));
  for (const x of [14, 32, 50]) {
    b.ellipse(x, 36, 6, 3, shadeFill(RAMPS.slab));
    b.ellipse(x, 35, 4, 1.5, 0xffe45e);
    for (let i = 0; i < 4; i++) b.set(x - 2 + i, 30 - (i % 2) * 2, mix(DEEP, 0xffffff, 0.6));
  }
  b.outline(DEEP);
  return b;
}

export function drawBench(_seed: number): PixelBuffer {
  const b = new PixelBuffer(64, 32);
  const back = makeRamp(0x6a4a3a);
  const seat = makeRamp(0x7a5a46);
  contactShadow(b, 32, 29, 30, 3);
  // Backrest: a lit top rail, a slat, then shadow where it folds away.
  b.rect(4, 2, 56, 9, back[2]!);
  b.rect(4, 2, 56, 1, mix(back[4]!, 0xffffff, 0.3));
  b.rect(4, 4, 56, 1, back[3]!);
  b.rect(4, 9, 56, 2, back[1]!);
  // Seat: the brightest plane on the prop, so the bench reads from above.
  topPlane(b, 4, 14, 56, 7, seat);
  b.rect(4, 17, 56, 1, seat[2]!);
  b.rect(6, 21, 4, 9, RAMPS.metal[1]!);
  b.rect(54, 21, 4, 9, RAMPS.metal[1]!);
  b.rect(6, 28, 52, 1, mix(DEEP, PALETTE.cyan, 0.6));
  b.outline(DEEP);
  return b;
}

export function drawStreetLamp(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 64);
  const color = createRng(seed).pick([PALETTE.magenta, PALETTE.cyan] as const);
  contactShadow(b, 16, 62, 9, 3);
  b.rect(15, 14, 2, 46, RAMPS.metal[2]!);
  b.rect(10, 58, 12, 5, shadeFill(RAMPS.metal));
  b.rect(9, 6, 14, 8, shadeFill(makeRamp(color)));
  b.rect(11, 7, 10, 2, mix(color, 0xffffff, 0.6));
  b.outline(DEEP);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x + 0.5 - 16) / 15, (y + 0.5 - 12) / 12);
      if (d <= 1 && b.get(x, y) === null && bayer(x, y) < (1 - d) * 0.55) b.set(x, y, mix(DEEP, color, 0.3));
    }
  }
  return b;
}
