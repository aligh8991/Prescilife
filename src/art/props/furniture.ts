import { PALETTE } from '../../core/config';
import type { FurnitureKind } from '../../data/furniture';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { bayer, shadeFill } from '../primitives/shade';

const SCREEN = 0x0b0820;
const SHADOW = 0x07041a;

const box = (b: PixelBuffer, x: number, y: number, w: number, h: number, ramp: number[]) =>
  b.rect(x, y, w, h, shadeFill(ramp));

const topFace = (b: PixelBuffer, x: number, y: number, w: number, h: number, ramp: number[]) =>
  b.rect(x, y, w, h, (px, py) => (bayer(px, py) > 0.35 ? ramp[4]! : ramp[3]!));

function contactShadow(b: PixelBuffer, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d <= 1 && b.get(x, y) === null && bayer(x, y) < (1 - d) * 0.9 + 0.15) b.set(x, y, SHADOW);
    }
  }
}

function bed(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 64);
  const white = makeRamp(0xd8d2ff);
  const cloth = makeRamp(color);
  const frame = RAMPS.metal;
  box(b, 1, 2, 62, 16, frame);
  b.rect(4, 5, 56, 2, color);
  b.rect(1, 2, 62, 1, frame[4]!);
  topFace(b, 3, 18, 58, 34, white);
  for (const px of [8, 36]) {
    b.ellipse(px + 10, 26, 11, 6, shadeFill(white));
    b.rect(px + 3, 22, 14, 1, 0xffffff);
  }
  box(b, 3, 34, 58, 18, cloth);
  b.rect(3, 34, 58, 2, mix(color, 0xffffff, 0.45));
  for (let x = 8; x < 58; x += 10) b.line(x, 38, x + 4, 50, mix(color, DEEP, 0.35));
  box(b, 1, 52, 62, 8, frame);
  b.rect(1, 52, 62, 1, frame[4]!);
  b.rect(3, 60, 4, 2, frame[1]!);
  b.rect(57, 60, 4, 2, frame[1]!);
  b.outline(DEEP);
  contactShadow(b, 32, 61, 31, 3);
  return b;
}

function desk(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 48);
  const m = RAMPS.metal;
  box(b, 12, 2, 40, 21, m);
  b.rect(14, 4, 36, 15, (_x, _y, _nx, ny) => mix(mix(SCREEN, color, 0.35), SCREEN, ((ny + 1) / 2) * 0.7));
  for (let y = 5; y < 18; y += 2) b.rect(14, y, 36, 1, mix(SCREEN, color, 0.5));
  b.rect(17, 7, 12, 1, mix(color, 0xffffff, 0.6));
  b.rect(17, 10, 8, 1, mix(color, 0xffffff, 0.4));
  b.rect(36, 8, 10, 6, mix(SCREEN, color, 0.7));
  box(b, 29, 21, 6, 4, m);
  topFace(b, 0, 24, 64, 8, m);
  box(b, 0, 32, 64, 5, m);
  b.rect(0, 32, 64, 1, m[4]!);
  box(b, 3, 37, 5, 8, m);
  box(b, 38, 37, 22, 8, m);
  b.rect(46, 40, 6, 2, color);
  b.rect(18, 26, 26, 4, m[2]!);
  for (let x = 19; x < 43; x += 3) b.rect(x, 27, 2, 1, m[4]!);
  b.rect(50, 25, 5, 5, mix(color, DEEP, 0.2));
  b.rect(50, 25, 5, 1, mix(color, 0xffffff, 0.6));
  b.outline(DEEP);
  contactShadow(b, 32, 45, 31, 3);
  return b;
}

function couch(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 40);
  const c = makeRamp(color);
  const d = makeRamp(mix(color, DEEP, 0.4));
  box(b, 4, 2, 56, 18, d);
  for (const x of [22, 42]) b.rect(x, 4, 1, 14, mix(color, DEEP, 0.55));
  b.rect(4, 2, 56, 2, mix(color, 0xffffff, 0.2));
  topFace(b, 8, 18, 48, 6, c);
  box(b, 8, 24, 48, 8, c);
  b.rect(32, 18, 1, 14, mix(color, DEEP, 0.5));
  box(b, 0, 10, 10, 22, d);
  b.rect(0, 10, 10, 3, mix(color, 0xffffff, 0.25));
  box(b, 54, 10, 10, 22, d);
  b.rect(54, 10, 10, 3, mix(color, 0xffffff, 0.25));
  b.rect(3, 32, 4, 3, RAMPS.metal[1]!);
  b.rect(57, 32, 4, 3, RAMPS.metal[1]!);
  b.ellipse(17, 22, 5, 5, shadeFill(makeRamp(0xffe45e)));
  b.outline(DEEP);
  contactShadow(b, 32, 36, 31, 3);
  return b;
}

function lamp(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 56);
  b.ellipse(16, 50, 8, 3, shadeFill(RAMPS.metal));
  b.rect(14, 18, 4, 32, RAMPS.metal[2]!);
  b.rect(14, 18, 1, 32, RAMPS.metal[4]!);
  for (let y = 4; y < 19; y++) {
    const half = 5 + Math.floor((y - 4) * 0.55);
    b.rect(16 - half, y, half * 2, 1, mix(color, 0xffffff, 0.55 - ((y - 4) / 15) * 0.45));
  }
  b.rect(9, 4, 14, 2, mix(color, 0xffffff, 0.8));
  b.outline(DEEP);
  for (let y = 0; y < 56; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x + 0.5 - 16) / 15, (y + 0.5 - 12) / 12);
      if (d <= 1 && b.get(x, y) === null && bayer(x, y) < (1 - d) * 0.6) b.set(x, y, mix(DEEP, color, 0.35));
    }
  }
  contactShadow(b, 16, 53, 12, 2);
  return b;
}

function plant(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 48);
  const leaf = makeRamp(0x2fbf6a);
  const potShade = shadeFill(RAMPS.slab);
  for (let y = 33; y < 44; y++) {
    const half = 8 - Math.floor((y - 33) / 4);
    b.rect(16 - half, y, half * 2, 1, potShade(16 - half, y, 0, (y - 33) / 5 - 1));
  }
  b.rect(7, 31, 18, 4, RAMPS.slab[3]!);
  b.ellipse(16, 32, 7, 2, 0x22140f);
  b.ellipse(16, 20, 11, 12, shadeFill(leaf));
  b.ellipse(8, 25, 6, 8, shadeFill(leaf));
  b.ellipse(24, 25, 6, 8, shadeFill(leaf));
  b.ellipse(16, 12, 6, 7, shadeFill(makeRamp(0x55e08a)));
  b.line(16, 30, 16, 10, leaf[1]!);
  b.line(16, 28, 9, 22, leaf[1]!);
  b.line(16, 28, 23, 22, leaf[1]!);
  for (const [x, y] of [[12, 14], [20, 18], [14, 24], [22, 12]] as const) b.rect(x, y, 2, 2, color);
  b.outline(DEEP);
  contactShadow(b, 16, 45, 11, 2);
  return b;
}

function rug(color: number): PixelBuffer {
  const b = new PixelBuffer(64, 64);
  b.rect(0, 0, 64, 64, mix(color, DEEP, 0.7));
  b.rect(3, 3, 58, 58, mix(color, DEEP, 0.4));
  b.rect(7, 7, 50, 50, (x, y) => ((x + y) % 8 < 4 ? mix(color, DEEP, 0.55) : mix(color, DEEP, 0.7)));
  b.rect(12, 12, 40, 40, (x, y) => (bayer(x, y) > 0.5 ? mix(color, DEEP, 0.5) : mix(color, DEEP, 0.62)));
  b.ellipse(32, 32, 13, 13, color);
  b.ellipse(32, 32, 8, 8, mix(color, DEEP, 0.5));
  b.ellipse(32, 32, 4, 4, mix(color, 0xffffff, 0.5));
  for (let y = 1; y < 64; y += 4) {
    b.rect(0, y, 2, 2, mix(color, 0xffffff, 0.35));
    b.rect(62, y, 2, 2, mix(color, 0xffffff, 0.35));
  }
  return b;
}

function poster(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  b.rect(0, 0, 32, 32, DEEP);
  b.rect(1, 1, 30, 30, RAMPS.metal[3]!);
  b.rect(3, 3, 26, 26, (x, y, _nx, ny) => mix(0x1a1240, color, (ny + 1) / 2 + (bayer(x, y) - 0.5) * 0.3));
  b.ellipse(21, 11, 4, 4, mix(color, 0xffffff, 0.7));
  for (let x = 4; x < 28; x += 4) {
    const h = 6 + ((x * 7) % 11);
    b.rect(x, 27 - h, 4, h, 0x0b0820);
    for (let y = 27 - h + 2; y < 26; y += 3) b.rect(x + 1, y, 1, 1, 0xffe9a0);
  }
  b.rect(3, 27, 26, 2, PALETTE.cyan);
  b.line(4, 10, 14, 4, mix(0xffffff, color, 0.6));
  b.line(4, 14, 18, 4, mix(0xffffff, color, 0.75));
  return b;
}

function fridge(color: number): PixelBuffer {
  const b = new PixelBuffer(32, 64);
  const m = RAMPS.metal;
  topFace(b, 3, 4, 26, 5, m);
  box(b, 3, 9, 22, 51, m);
  box(b, 25, 9, 4, 51, makeRamp(mix(0x6a6a8a, DEEP, 0.4)));
  b.rect(3, 24, 22, 1, DEEP);
  b.rect(20, 11, 2, 9, color);
  b.rect(20, 28, 2, 14, color);
  b.rect(6, 12, 9, 5, SCREEN);
  b.rect(7, 13, 7, 3, mix(SCREEN, color, 0.8));
  b.rect(6, 31, 4, 4, 0xffe45e);
  b.rect(12, 35, 4, 5, PALETTE.magenta);
  b.rect(5, 60, 4, 2, m[1]!);
  b.rect(21, 60, 4, 2, m[1]!);
  b.outline(DEEP);
  contactShadow(b, 16, 62, 13, 2);
  return b;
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
