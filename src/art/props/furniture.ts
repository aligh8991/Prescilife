import { PALETTE } from '../../core/config';
import type { FurnitureKind } from '../../data/furniture';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { bayer, shadeFill } from '../primitives/shade';

const SCREEN = 0x0b0820;

const box = (b: PixelBuffer, x: number, y: number, w: number, h: number, ramp: number[]) =>
  b.rect(x, y, w, h, shadeFill(ramp));

function bed(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 64);
  const white = makeRamp(0xcfc8ff);
  box(b, 0, 4, 64, 60, RAMPS.metal);
  box(b, 2, 10, 60, 52, white);
  box(b, 2, 32, 60, 30, makeRamp(color));
  b.rect(2, 32, 60, 2, mix(color, 0xffffff, 0.4));
  box(b, 6, 14, 22, 12, white);
  box(b, 36, 14, 22, 12, white);
  box(b, 0, 0, 64, 6, RAMPS.metal);
  b.rect(4, 2, 56, 2, color);
  return b.outline(DEEP);
}

function desk(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 48);
  box(b, 0, 24, 64, 6, RAMPS.metal);
  box(b, 3, 30, 4, 16, RAMPS.metal);
  box(b, 57, 30, 4, 16, RAMPS.metal);
  b.rect(30, 18, 4, 6, RAMPS.metal[1]!);
  box(b, 16, 0, 32, 20, RAMPS.metal);
  b.rect(18, 2, 28, 16, SCREEN);
  for (let y = 3; y < 17; y += 2) b.rect(19, y, 26, 1, mix(SCREEN, color, 0.55));
  b.rect(20, 4, 6, 1, mix(color, 0xffffff, 0.5));
  b.rect(22, 22, 20, 2, mix(color, DEEP, 0.3));
  return b.outline(DEEP);
}

function couch(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 40);
  const dark = makeRamp(mix(color, DEEP, 0.35));
  box(b, 2, 4, 60, 16, dark);
  box(b, 6, 18, 52, 14, makeRamp(color));
  box(b, 0, 10, 8, 24, dark);
  box(b, 56, 10, 8, 24, dark);
  b.rect(4, 34, 4, 4, RAMPS.metal[0]!);
  b.rect(56, 34, 4, 4, RAMPS.metal[0]!);
  b.rect(32, 18, 1, 14, mix(color, DEEP, 0.5));
  return b.outline(DEEP);
}

function lamp(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 56);
  b.rect(15, 16, 2, 34, RAMPS.metal[2]!);
  box(b, 9, 50, 14, 5, RAMPS.metal);
  box(b, 8, 4, 16, 12, makeRamp(color));
  b.rect(10, 5, 12, 2, mix(color, 0xffffff, 0.6));
  b.outline(DEEP);
  for (let y = 0; y < 56; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x + 0.5 - 16) / 15, (y + 0.5 - 10) / 11);
      if (d <= 1 && b.get(x, y) === null && bayer(x, y) < (1 - d) * 0.6) b.set(x, y, mix(DEEP, color, 0.35));
    }
  }
  return b;
}

function plant(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 48);
  box(b, 9, 34, 14, 12, RAMPS.slab);
  b.rect(8, 33, 16, 3, RAMPS.slab[3]!);
  const leaf = shadeFill(makeRamp(0x2fbf6a));
  b.ellipse(16, 22, 11, 13, leaf);
  b.ellipse(9, 26, 6, 8, leaf);
  b.ellipse(23, 26, 6, 8, leaf);
  for (const [x, y] of [[12, 16], [20, 20], [14, 26], [22, 14]] as const) b.rect(x, y, 2, 2, color);
  return b.outline(DEEP);
}

function rug(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 64);
  b.rect(0, 0, 64, 64, mix(color, DEEP, 0.7));
  b.rect(3, 3, 58, 58, mix(color, DEEP, 0.45));
  b.rect(8, 8, 48, 48, (x, y) => (bayer(x, y) > 0.5 ? mix(color, DEEP, 0.55) : mix(color, DEEP, 0.7)));
  b.ellipse(32, 32, 12, 12, color);
  b.ellipse(32, 32, 6, 6, mix(color, 0xffffff, 0.45));
  return b;
}

function poster(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  b.rect(0, 0, 32, 32, DEEP);
  b.rect(2, 2, 28, 28, (x, y, _nx, ny) => mix(0x1a1240, color, (ny + 1) / 2 + (bayer(x, y) - 0.5) * 0.4));
  b.ellipse(16, 14, 7, 7, mix(color, 0xffffff, 0.5));
  for (let y = 16; y < 23; y += 2) b.rect(9, y, 14, 1, 0x1a1240);
  b.rect(4, 26, 24, 1, PALETTE.cyan);
  return b;
}

function fridge(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 64);
  box(b, 2, 4, 28, 58, RAMPS.metal);
  b.rect(2, 24, 28, 1, DEEP);
  b.rect(25, 10, 2, 10, color);
  b.rect(25, 28, 2, 12, color);
  b.rect(6, 8, 8, 4, SCREEN);
  b.rect(7, 9, 6, 2, color);
  return b.outline(DEEP);
}

export function drawFurniture(kind: FurnitureKind, color: number): PixelBuffer {
  switch (kind) {
    case 'bed': return bed(color);
    case 'desk': return desk(color);
    case 'couch': return couch(color);
    case 'lamp': return lamp(color);
    case 'plant': return plant(color);
    case 'rug': return rug(color);
    case 'poster': return poster(color);
    case 'fridge': return fridge(color);
  }
}
