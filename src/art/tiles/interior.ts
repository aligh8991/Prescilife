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

// Base wall tile. The apartment paints large wall pieces over it (see drawWallPiece).
export function drawRoomWall(color: number, seed: number, _style = 0): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  const R = makeRamp(color);
  const r = createRng(seed + 3);
  const shade = shadeFill(R);
  b.rect(0, 0, 32, 32, (x, y) => {
    if (y >= 30) return R[0]!;
    if (y === 28 || y === 29) return RAMPS.magenta[y === 28 ? 3 : 2]!;
    return r.next() < 0.06 ? R[1]! : shade(x, y, 0, (y / 32) * 2 - 1);
  });
  return b;
}

// One large wall piece (for example 64x64 for the back wall, 32x64 for a side wall).
// Each piece gets its own seed so details differ from piece to piece.
export function drawWallPiece(color: number, seed: number, style: number, w: number, h: number): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const R = makeRamp(color);
  const r = createRng(seed * 31 + 7);
  const shade = shadeFill(R);
  const sy = h - 4;
  b.rect(0, 0, w, h, (x, y) => {
    if (y >= h - 2) return R[0]!;
    if (y >= sy) return RAMPS.magenta[y === sy ? 3 : 2]!;
    if (style === 1) {
      const row = Math.floor(y / 7);
      const lx = (x + (row % 2 === 0 ? 0 : 8)) % 16;
      const ly = y % 7;
      if (ly === 6 || lx === 15) return R[0]!;
      if (ly === 0) return R[3]!;
      return (lx * 3 + row * 5 + seed) % 7 === 0 ? R[1]! : R[2]!;
    }
    if (style === 2) {
      const lx = x % 32;
      const ly = y % 28;
      if (ly === 0 || lx === 0) return R[0]!;
      if (ly === 1 || lx === 1) return R[3]!;
      if (ly >= 6 && ly <= 13 && lx >= 6 && lx <= 21 && ly % 2 === 0) return R[0]!;
      if (lx === 27 && ly === 22) return bayer(x, y) > 0.5 ? RAMPS.cyan[3]! : R[1]!;
      return shade(x, y, 0, (y / h) * 2 - 1);
    }
    if (style === 3) {
      const stripe = Math.floor(x / 8) % 2 === 0;
      if (x % 8 === 0) return R[0]!;
      if (stripe && y % 12 === 5 && x % 8 === 4) return R[4]!;
      return bayer(x, y) > 0.8 ? R[3]! : stripe ? R[2]! : R[1]!;
    }
    if (x % 32 === 0) return R[1]!;
    return shade(x, y, 0, (y / h) * 2 - 1);
  });

  for (let i = 0; i < 3; i++) {
    const x = r.int(w);
    const y0 = r.int(Math.max(1, sy - 12));
    const len = 6 + r.int(14);
    for (let y = y0; y < Math.min(sy, y0 + len); y++) b.set(x, y, R[1]!);
  }
  if (sy > 20) {
    const px = 3 + r.int(Math.max(1, w - 18));
    const py = 4 + r.int(Math.max(1, sy - 18));
    b.rect(px - 1, py - 1, 12, 10, R[0]!);
    b.rect(px, py, 10, 8, R[1]!);
    b.set(px + 2, py + 2, r.next() < 0.5 ? PALETTE.cyan : PALETTE.magenta);
    b.rect(px + 4, py + 2, 4, 1, R[3]!);
    b.rect(px + 2, py + 5, 6, 1, R[0]!);
  }
  return b;
}

export function drawCityWindow(seed: number): PixelBuffer {
  const W = 56;
  const H = 26;
  const b = new PixelBuffer(W, H);
  const r = createRng(seed * 5 + 11);
  const x0 = 2;
  const y0 = 2;
  const w = W - 4;
  const h = H - 4;
  b.rect(0, 0, W, H, RAMPS.metal[1]!);
  b.rect(x0, y0, w, h, (x, y, _nx, ny) =>
    mix(0x120a38, 0xff3ac8, Math.pow((ny + 1) / 2, 2.2) * 0.8 + (bayer(x, y) - 0.5) * 0.1),
  );
  for (let x = x0; x < x0 + w; x += 3) {
    const hh = 4 + r.int(9);
    b.rect(x, y0 + h - hh, 3, hh, 0x2a1a5a);
  }
  for (let x = x0; x < x0 + w; x += 5) {
    const hh = 3 + r.int(7);
    b.rect(x, y0 + h - hh, 5, hh, 0x0b0820);
    for (let yy = y0 + h - hh + 1; yy < y0 + h - 1; yy += 2) {
      if (r.next() < 0.5) b.set(x + 1 + r.int(3), yy, r.pick([0xffe9a0, 0x9af0ff, 0xff9ae8]));
    }
  }
  for (let i = 0; i < 3; i++) {
    b.rect(x0 + r.int(w - 3), y0 + 3 + r.int(8), 2, 1, r.pick([PALETTE.cyan, PALETTE.magenta, 0xffe45e]));
  }
  for (let i = 0; i < h; i++) {
    const c = b.get(x0 + 4 + i, y0 + h - 1 - i);
    if (c !== null) b.set(x0 + 4 + i, y0 + h - 1 - i, mix(c, 0xffffff, 0.18));
  }
  b.rect(x0 + Math.floor(w / 2), y0, 1, h, RAMPS.metal[2]!);
  b.rect(0, 0, W, 1, RAMPS.metal[3]!);
  b.rect(0, H - 2, W, 2, RAMPS.metal[3]!);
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
