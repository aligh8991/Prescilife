import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { bloom } from '../primitives/bloom';
import { createRng, type Rng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';

export type BuildingKind =
  | 'noodle'
  | 'clinic'
  | 'arcade'
  | 'pawn'
  | 'store'
  | 'hotel'
  | 'apartment'
  | 'tower'
  | 'corp'
  | 'gate';

export interface BuildingSpec {
  kind: BuildingKind;
  w: number;
  h: number;
  seed: number;
  doorTx?: number;
}

interface Style {
  wall: number;
  trim: number;
  accent: number;
  glass: boolean;
  lit: number;
  balconies: boolean;
  glow: number;
}

const STYLES: Record<BuildingKind, Style> = {
  noodle: { wall: 0x5a2a3a, trim: 0x2a1020, accent: 0xff6a3d, glass: false, lit: 0.5, balconies: false, glow: 0xffb36a },
  clinic: { wall: 0x6a8a86, trim: 0x2a3a3a, accent: 0x3dff9a, glass: false, lit: 0.45, balconies: false, glow: 0xb8ffe8 },
  arcade: { wall: 0x2a1a5a, trim: 0x120a30, accent: PALETTE.magenta, glass: false, lit: 0.6, balconies: false, glow: 0xff7ae8 },
  pawn: { wall: 0x5a4a3a, trim: 0x261c14, accent: 0xffe45e, glass: false, lit: 0.35, balconies: false, glow: 0xffd88a },
  store: { wall: 0x3a5a7a, trim: 0x182838, accent: PALETTE.cyan, glass: false, lit: 0.5, balconies: false, glow: 0xcff8ff },
  hotel: { wall: 0x4a2a6a, trim: 0x1c1030, accent: PALETTE.magenta, glass: false, lit: 0.55, balconies: true, glow: 0xffa0f0 },
  apartment: { wall: 0x4a4e6a, trim: 0x1c1e30, accent: PALETTE.cyan, glass: false, lit: 0.45, balconies: true, glow: 0xffe9a0 },
  tower: { wall: 0x2a3050, trim: 0x10142a, accent: PALETTE.magenta, glass: true, lit: 0.55, balconies: false, glow: 0xa0e8ff },
  corp: { wall: 0x1f5a6a, trim: 0x0c2630, accent: PALETTE.cyan, glass: true, lit: 0.65, balconies: false, glow: 0xc8ffff },
  gate: { wall: 0x3a3a46, trim: 0x15151c, accent: PALETTE.magenta, glass: false, lit: 0, balconies: false, glow: 0xff5a5a },
};

const SIGN_BG = 0x120c32;
const LIGHTS: number[] = [0xffe9a0, 0xffd070, 0x9af0ff, 0xff9ae8];
const GRAFFITI: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x3dff9a];

function sign(b: PixelBuffer, r: Rng, x: number, y: number, w: number, color: number): void {
  b.rect(x, y, w, 14, SIGN_BG);
  b.rect(x, y, w, 1, color);
  b.rect(x, y + 13, w, 1, color);
  for (let gx = x + 4; gx + 6 < x + w - 2; gx += 9) {
    const segs: Array<[number, number, number, number]> = [
      [gx, y + 3, gx + 6, y + 3],
      [gx, y + 7, gx + 6, y + 7],
      [gx, y + 10, gx + 6, y + 10],
      [gx, y + 3, gx, y + 10],
      [gx + 6, y + 3, gx + 6, y + 10],
    ];
    for (const [ax, ay, bx, by] of segs) if (r.next() < 0.6) b.line(ax, ay, bx, by, color);
  }
}

function drawWindow(b: PixelBuffer, r: Rng, st: Style, x: number, y: number, w: number, h: number): void {
  b.rect(x - 1, y - 1, w + 2, h + 2, st.trim);
  if (r.next() < st.lit) {
    const col = r.pick(LIGHTS);
    b.rect(x, y, w, h, (px, py, _nx, ny) => mix(col, DEEP, 0.12 + 0.35 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.1));
    if (r.next() < 0.3) {
      const sx = x + 2 + r.int(Math.max(1, w - 6));
      b.rect(sx, y + h - 8, 3, 8, mix(col, DEEP, 0.8));
      b.rect(sx, y + h - 11, 3, 3, mix(col, DEEP, 0.8));
    }
  } else {
    b.rect(x, y, w, h, (px, py, _nx, ny) =>
      mix(0x0b0820, st.accent, 0.06 + 0.1 * (1 - (ny + 1) / 2) + (bayer(px, py) > 0.75 ? 0.05 : 0)),
    );
  }
  if (st.glass) b.line(x + 2, y + h - 2, x + w - 3, y + 2, mix(0x0b0820, 0xffffff, 0.22));
  b.rect(x - 2, y + h + 1, w + 4, 2, mix(st.trim, 0xffffff, 0.25));
}

function glowWindow(
  b: PixelBuffer,
  r: Rng,
  x: number,
  y: number,
  w: number,
  h: number,
  glow: number,
  accent: number,
  screens: boolean,
): void {
  if (w < 8) return;
  b.rect(x - 1, y - 1, w + 2, h + 2, DEEP);
  b.rect(x, y, w, h, (px, py, _nx, ny) => mix(glow, DEEP, 0.25 + 0.3 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.12));
  if (screens) {
    for (let sx = x + 3; sx + 8 < x + w; sx += 12) {
      const c = r.pick([PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff] as const);
      b.rect(sx, y + 4, 8, h - 10, DEEP);
      b.rect(sx + 1, y + 5, 6, h - 14, c);
      b.rect(sx + 1, y + h - 8, 6, 3, mix(c, DEEP, 0.5));
    }
  } else {
    for (let sx = x + 3; sx + 6 < x + w; sx += 9 + r.int(5)) {
      const sh = 6 + r.int(8);
      b.rect(sx, y + h - sh - 2, 6, sh, mix(glow, DEEP, 0.75));
    }
  }
  b.rect(x, y, w, 2, mix(accent, DEEP, 0.4));
}

function drawGate(b: PixelBuffer, r: Rng, W: number, H: number): void {
  b.rect(0, 16, W, H - 16, shadeFill(makeRamp(0x2a2a34)));
  b.rect(8, 22, W - 16, H - 34, shadeFill(RAMPS.metal));
  for (let x = 14; x < W - 10; x += 12) b.rect(x, 22, 1, H - 34, RAMPS.dark);
  for (let x = 0; x < W; x += 8) b.rect(x, H - 10, 8, 6, (Math.floor(x / 8) & 1) === 0 ? 0xffe45e : RAMPS.dark);
  sign(b, r, Math.floor(W / 2) - 44, 26, 88, 0xff3a3a);
  b.rect(Math.floor(W / 2) - 6, 46, 12, 10, 0xffe45e);
  b.rect(Math.floor(W / 2) - 3, 40, 6, 8, RAMPS.dark);
  b.rect(0, 14, W, 2, PALETTE.magenta);
}

export function drawBuilding(spec: BuildingSpec): PixelBuffer {
  const W = spec.w * 32;
  const H = spec.h * 32;
  const st = STYLES[spec.kind];
  const r = createRng(spec.seed * 977 + spec.w * 31 + spec.h * 7);
  const b = new PixelBuffer(W, H);
  const ROOF = 20;
  const wall = makeRamp(st.wall);
  const trimR = makeRamp(st.trim);
  const metal = shadeFill(RAMPS.metal);

  b.rect(0, ROOF, W, H - ROOF, shadeFill(wall));
  for (let y = ROOF + 12; y < H; y += 16) {
    b.rect(0, y, W, 1, (x, py) => (bayer(x, py) > 0.35 ? mix(st.wall, DEEP, 0.3) : wall[2]!));
  }
  for (let i = 0; i < Math.floor(W / 24); i++) {
    const gx = r.int(W);
    const gl = 10 + r.int(40);
    const gy0 = ROOF + 6 + r.int(Math.max(1, H - ROOF - gl - 8));
    for (let y = gy0; y < gy0 + gl; y++) if (bayer(gx, y) > 0.5) b.set(gx, y, wall[1]!);
  }

  b.rect(0, 0, W, ROOF - 4, shadeFill(trimR));
  b.rect(0, ROOF - 4, W, 4, wall[4]!);
  b.rect(0, ROOF - 5, W, 1, trimR[3]!);
  for (let x = 6; x < W - 22; x += 22 + r.int(22)) {
    if (r.next() < 0.75) {
      const aw = 8 + r.int(8);
      b.rect(x, 3 + r.int(4), aw, 8, metal);
      b.rect(x + 2, 6, aw - 4, 1, RAMPS.dark);
    }
  }
  if (spec.kind === 'tower' || spec.kind === 'corp' || spec.kind === 'hotel') {
    const ax = 8 + r.int(Math.max(1, W - 16));
    b.rect(ax, 1, 1, ROOF - 6, RAMPS.metal[2]!);
    b.set(ax, 0, 0xff3a3a);
  }
  if (spec.kind === 'gate') {
    drawGate(b, r, W, H);
    return b;
  }

  const GROUND = 64;
  const gy = H - GROUND;

  const winW = st.glass ? 14 : 12;
  const winH = st.glass ? 20 : 16;
  const pitchX = winW + (st.glass ? 4 : 10);
  const cols = Math.max(1, Math.floor((W - 8) / pitchX));
  const padX = Math.floor((W - (cols * pitchX - (pitchX - winW))) / 2);
  const upperTop = ROOF + 8;
  const upperBottom = gy - 16;
  for (let y0 = upperTop; y0 + winH <= upperBottom; y0 += 32) {
    for (let c = 0; c < cols; c++) {
      const x0 = padX + c * pitchX;
      drawWindow(b, r, st, x0, y0, winW, winH);
      if (st.balconies && r.next() < 0.45) {
        b.rect(x0 - 3, y0 + winH + 3, winW + 6, 3, metal);
        for (let i = 0; i < winW + 6; i += 3) b.set(x0 - 3 + i, y0 + winH, RAMPS.metal[3]!);
      }
    }
    b.rect(0, y0 + winH + 8, W, 1, mix(st.wall, DEEP, 0.5));
  }
  if (spec.kind === 'tower' || spec.kind === 'corp') {
    for (let c = 0; c <= cols; c++) b.rect(padX + c * pitchX - 4, ROOF, 1, upperBottom - ROOF, mix(st.accent, DEEP, 0.6));
  }
  if (spec.kind === 'apartment') {
    for (let i = 0; i < 3; i++) {
      const ax = 6 + r.int(Math.max(1, W - 24));
      const ay = upperTop + 20 + r.int(Math.max(1, upperBottom - upperTop - 30));
      b.rect(ax, ay, 10, 7, metal);
      b.rect(ax + 2, ay + 2, 6, 1, RAMPS.dark);
    }
  }

  b.rect(0, gy, W, GROUND, shadeFill(makeRamp(mix(st.wall, DEEP, 0.45))));
  const awY = gy + 2;
  for (let x = 0; x < W; x += 8) {
    b.rect(x, awY, 8, 10, shadeFill(makeRamp((Math.floor(x / 8) & 1) === 0 ? st.accent : mix(st.accent, DEEP, 0.6))));
  }
  b.rect(0, awY + 10, W, 2, mix(DEEP, st.accent, 0.4));

  const hasDoor = spec.doorTx !== undefined;
  const doorW = hasDoor ? 64 : 24;
  const doorX = hasDoor ? spec.doorTx! * 32 : Math.floor(W / 2) - 12;
  const doorY = gy + 14;
  const doorH = GROUND - 20;
  const leftW = doorX - 6 - 8;
  const rightX = doorX + doorW + 8;
  const rightW = W - rightX - 6;
  const screens = spec.kind === 'arcade';
  glowWindow(b, r, 6, doorY, leftW, doorH, st.glow, st.accent, screens);
  glowWindow(b, r, rightX, doorY, rightW, doorH, st.glow, st.accent, screens);

  b.rect(doorX - 2, doorY - 2, doorW + 4, doorH + 4, mix(st.accent, DEEP, 0.5));
  b.rect(doorX, doorY, doorW, doorH, metal);
  b.rect(doorX + 3, doorY + 3, doorW - 6, doorH - 12, (px, py, _nx, ny) => mix(st.glow, DEEP, 0.35 + 0.25 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.1));
  if (hasDoor) b.rect(doorX + doorW / 2 - 1, doorY + 3, 2, doorH - 12, RAMPS.dark);
  b.rect(doorX + doorW - 7, doorY + Math.floor(doorH / 2), 2, 6, st.accent);
  b.rect(0, H - 6, W, 6, shadeFill(makeRamp(mix(st.wall, DEEP, 0.7))));
  b.rect(0, H - 6, W, 1, trimR[4]!);

  const signW = Math.min(W - 16, 104);
  sign(b, r, Math.floor((W - signW) / 2), gy - 12, signW, st.accent);

  switch (spec.kind) {
    case 'noodle':
      for (let x = 12; x < W - 8; x += 22) {
        b.rect(x + 1, awY + 12, 1, 4, RAMPS.dark);
        b.ellipse(x + 1, awY + 20, 4, 5, shadeFill(makeRamp(0xff3a3a)));
      }
      break;
    case 'clinic': {
      const cx = Math.floor(W / 2);
      const cy = gy - 38;
      b.rect(cx - 13, cy - 13, 26, 26, SIGN_BG);
      b.rect(cx - 3, cy - 9, 6, 18, 0x3dff9a);
      b.rect(cx - 9, cy - 3, 18, 6, 0x3dff9a);
      break;
    }
    case 'pawn':
      for (let x = 8; x < 6 + leftW; x += 6) b.rect(x, doorY, 1, doorH, DEEP);
      for (let x = rightX + 2; x < rightX + rightW; x += 6) b.rect(x, doorY, 1, doorH, DEEP);
      for (let i = 0; i < 3; i++) b.ellipse(14 + i * 10, gy - 26, 4, 4, shadeFill(makeRamp(0xffe45e)));
      break;
    case 'store':
      b.rect(0, gy - 2, W, 2, st.accent);
      break;
    case 'hotel':
      b.rect(doorX - 8, doorY, 4, doorH, metal);
      b.rect(doorX + doorW + 4, doorY, 4, doorH, metal);
      b.rect(W - 18, ROOF + 6, 10, 76, SIGN_BG);
      for (let y = ROOF + 10, i = 0; y < ROOF + 76; y += 10, i++) {
        b.rect(W - 16, y, 6, 2, st.accent);
        b.rect(W - 16 + (i % 2) * 4, y + 3, 2, 4, st.accent);
      }
      break;
    case 'corp': {
      const ex = Math.floor(W / 2);
      b.ellipse(ex, ROOF + 34, 14, 14, shadeFill(makeRamp(st.accent)));
      b.ellipse(ex, ROOF + 34, 8, 8, SIGN_BG);
      b.rect(ex - 2, ROOF + 28, 4, 12, st.accent);
      break;
    }
    default:
      break;
  }

  if (spec.kind === 'noodle' || spec.kind === 'pawn' || spec.kind === 'apartment') {
    for (let i = 0; i < 3; i++) {
      const gx = 4 + r.int(Math.max(1, W - 24));
      b.line(gx, H - 9, gx + 8 + r.int(8), H - 8 - r.int(4), r.pick(GRAFFITI));
    }
  }

  bloom(b, [st.accent, 0x3dff9a, 0xffe45e, 0xff3a3a], st.accent, SIGN_BG, 2);
  return b;
}
