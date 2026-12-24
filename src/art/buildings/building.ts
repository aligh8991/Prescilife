import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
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

type Material = 'concrete' | 'glass' | 'rust';

interface Style {
  wall: number;
  trim: number;
  accent: number;
  accent2: number;
  material: Material;
  lit: number;
  balconies: boolean;
  glow: number;
  crowd: number;
  tiers: boolean;
}

const STYLES: Record<BuildingKind, Style> = {
  noodle: { wall: 0x5a2a3a, trim: 0x2a1020, accent: 0xff6a3d, accent2: PALETTE.magenta, material: 'rust', lit: 0.5, balconies: false, glow: 0xffb36a, crowd: 0.8, tiers: false },
  clinic: { wall: 0x6a8a86, trim: 0x2a3a3a, accent: 0x3dff9a, accent2: PALETTE.cyan, material: 'concrete', lit: 0.45, balconies: false, glow: 0xb8ffe8, crowd: 0.4, tiers: false },
  arcade: { wall: 0x2a1a5a, trim: 0x120a30, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'concrete', lit: 0.6, balconies: false, glow: 0xff7ae8, crowd: 0.7, tiers: false },
  pawn: { wall: 0x5a4a3a, trim: 0x261c14, accent: 0xffe45e, accent2: 0xff6a3d, material: 'rust', lit: 0.35, balconies: false, glow: 0xffd88a, crowd: 0.9, tiers: false },
  store: { wall: 0x3a5a7a, trim: 0x182838, accent: PALETTE.cyan, accent2: PALETTE.magenta, material: 'concrete', lit: 0.5, balconies: false, glow: 0xcff8ff, crowd: 0.5, tiers: false },
  hotel: { wall: 0x4a2a6a, trim: 0x1c1030, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'concrete', lit: 0.55, balconies: true, glow: 0xffa0f0, crowd: 0.6, tiers: true },
  apartment: { wall: 0x4a4e6a, trim: 0x1c1e30, accent: PALETTE.cyan, accent2: 0xffe45e, material: 'concrete', lit: 0.45, balconies: true, glow: 0xffe9a0, crowd: 0.85, tiers: true },
  tower: { wall: 0x2a3050, trim: 0x10142a, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'glass', lit: 0.55, balconies: false, glow: 0xa0e8ff, crowd: 0.5, tiers: true },
  corp: { wall: 0x1f5a6a, trim: 0x0c2630, accent: PALETTE.cyan, accent2: PALETTE.magenta, material: 'glass', lit: 0.65, balconies: false, glow: 0xc8ffff, crowd: 0.3, tiers: true },
  gate: { wall: 0x3a3a46, trim: 0x15151c, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'concrete', lit: 0, balconies: false, glow: 0xff5a5a, crowd: 0, tiers: false },
};

const SIGN_BG = 0x120c32;
const LIGHTS: number[] = [0xffe9a0, 0xffd070, 0x9af0ff, 0xff9ae8];
const NEON_PICK: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff, 0xff6a3d];
const GRAFFITI: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x3dff9a];
const TOP_Y = 28;
const GROUND = 64;

function glowAround(b: PixelBuffer, x: number, y: number, w: number, h: number, color: number, radius = 3): void {
  for (let py = y - radius; py < y + h + radius; py++) {
    for (let px = x - radius; px < x + w + radius; px++) {
      if (px >= x && px < x + w && py >= y && py < y + h) continue;
      const dx = px < x ? x - px : px >= x + w ? px - (x + w - 1) : 0;
      const dy = py < y ? y - py : py >= y + h ? py - (y + h - 1) : 0;
      const d = Math.hypot(dx, dy);
      if (d > radius || bayer(px, py) < d / (radius + 1)) continue;
      const c = b.get(px, py);
      if (c !== null) b.set(px, py, mix(c, color, 0.4 * (1 - d / (radius + 1))));
    }
  }
}

function glyph(b: PixelBuffer, r: Rng, x: number, y: number, w: number, h: number, color: number): void {
  const my = y + Math.floor(h / 2);
  const segs: Array<[number, number, number, number]> = [
    [x, y, x + w, y],
    [x, my, x + w, my],
    [x, y + h, x + w, y + h],
    [x, y, x, my],
    [x, my, x, y + h],
    [x + w, y, x + w, my],
    [x + w, my, x + w, y + h],
  ];
  for (const [a, c, d, e] of segs) if (r.next() < 0.62) b.line(a, c, d, e, color);
}

function neonSign(b: PixelBuffer, r: Rng, x: number, y: number, w: number, h: number, color: number, vertical = false): void {
  b.rect(x, y, w, h, SIGN_BG);
  b.rect(x, y, w, 1, color);
  b.rect(x, y + h - 1, w, 1, color);
  b.rect(x, y, 1, h, color);
  b.rect(x + w - 1, y, 1, h, color);
  if (vertical) {
    for (let gy = y + 3; gy + 10 < y + h - 2; gy += 13) glyph(b, r, x + Math.floor((w - 6) / 2), gy, 6, 10, color);
  } else {
    for (let gx = x + 3; gx + 8 < x + w - 2; gx += 10) glyph(b, r, gx, y + Math.floor((h - 10) / 2), 6, 10, color);
  }
  glowAround(b, x, y, w, h, color, 4);
}

function tube(b: PixelBuffer, x: number, y0: number, y1: number, color: number): void {
  b.rect(x, y0, 2, y1 - y0, color);
  b.rect(x, y0, 1, y1 - y0, mix(color, 0xffffff, 0.6));
  glowAround(b, x, y0, 2, y1 - y0, color, 4);
}

function billboard(b: PixelBuffer, r: Rng, x: number, y: number, w: number, h: number): void {
  const c1 = r.pick(NEON_PICK);
  const c2 = r.pick(NEON_PICK);
  b.rect(x - 1, y - 1, w + 2, h + 2, DEEP);
  b.rect(x, y, w, h, (px, py, nx, ny) => mix(c1, c2, ((nx + 1) / 2) * 0.8 + ((ny + 1) / 2) * 0.2 + (bayer(px, py) - 0.5) * 0.12));
  for (let sy = y + 1; sy < y + h; sy += 2) {
    b.rect(x, sy, w, 1, (px, py) => {
      const c = b.get(px, py);
      return c === null ? DEEP : mix(c, DEEP, 0.35);
    });
  }
  b.ellipse(x + w * 0.32, y + h / 2, h * 0.3, h * 0.3, mix(c2, 0xffffff, 0.5));
  b.rect(x + Math.floor(w * 0.58), y + 5, Math.floor(w * 0.3), 3, 0xffffff);
  b.rect(x + Math.floor(w * 0.58), y + 11, Math.floor(w * 0.22), 2, mix(c1, 0xffffff, 0.6));
  glowAround(b, x - 1, y - 1, w + 2, h + 2, c1, 5);
}

function fireEscape(b: PixelBuffer, x: number, y0: number, y1: number): void {
  const w = 28;
  const col = RAMPS.metal[3]!;
  for (let y = y0; y + 32 <= y1; y += 32) {
    b.rect(x, y + 28, w, 2, col);
    b.line(x, y + 28, x, y + 14, col);
    b.line(x + w - 1, y + 28, x + w - 1, y + 14, col);
    b.line(x + w - 4, y + 30, x + 4, Math.min(y1, y + 60), RAMPS.metal[1]!);
  }
}

function scaffold(b: PixelBuffer, x: number, y: number, w: number, h: number): void {
  const c = 0xc8903a;
  for (let px = x; px <= x + w; px += 12) b.rect(px, y, 1, h, c);
  for (let py = y; py <= y + h; py += 14) {
    b.rect(x, py, w + 1, 1, c);
    b.rect(x, py + 1, w + 1, 1, mix(c, DEEP, 0.5));
  }
  for (let px = x; px < x + w; px += 12) b.line(px, y, px + 12, y + 14, mix(c, DEEP, 0.4));
}

function tank(b: PixelBuffer, x: number, y: number): void {
  b.rect(x + 2, y - 6, 2, 6, RAMPS.metal[2]!);
  b.rect(x + 16, y - 6, 2, 6, RAMPS.metal[2]!);
  b.ellipse(x + 10, y - 14, 10, 8, shadeFill(RAMPS.metal));
  b.rect(x, y - 8, 20, 2, RAMPS.metal[1]!);
}

function antenna(b: PixelBuffer, x: number, y: number, h: number): void {
  b.rect(x, y - h, 1, h, RAMPS.metal[3]!);
  b.rect(x - 2, y - h + 3, 5, 1, RAMPS.metal[3]!);
  b.set(x, y - h - 1, 0xff3a3a);
}

function drawWindow(b: PixelBuffer, r: Rng, st: Style, x: number, y: number, w: number, h: number): void {
  const glass = st.material === 'glass';
  b.rect(x - 1, y - 1, w + 2, h + 2, st.trim);
  if (r.next() < st.lit) {
    const pool = [...LIGHTS, st.accent, st.accent2];
    const col = r.pick(pool);
    b.rect(x, y, w, h, (px, py, _nx, ny) => mix(col, DEEP, 0.12 + 0.35 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.1));
    if (glass) b.rect(x, y, w, 3, mix(col, 0xffffff, 0.25));
    if (r.next() < 0.3) {
      const sx = x + 2 + r.int(Math.max(1, w - 6));
      b.rect(sx, y + h - 8, 3, 8, mix(col, DEEP, 0.8));
      b.rect(sx, y + h - 11, 3, 3, mix(col, DEEP, 0.8));
    }
  } else if (st.material === 'rust' && r.next() < 0.3) {
    b.rect(x, y, w, h, mix(st.wall, DEEP, 0.4));
    b.line(x, y + 3, x + w - 1, y + 8, mix(st.wall, 0xffffff, 0.2));
    b.line(x, y + h - 4, x + w - 1, y + h - 9, mix(st.wall, 0xffffff, 0.2));
  } else {
    b.rect(x, y, w, h, (px, py, _nx, ny) =>
      mix(0x0b0820, st.accent, 0.06 + 0.1 * (1 - (ny + 1) / 2) + (bayer(px, py) > 0.75 ? 0.05 : 0)),
    );
  }
  if (glass) b.line(x + 2, y + h - 2, x + w - 3, y + 2, mix(0x0b0820, 0xffffff, 0.22));
  b.rect(x - 2, y + h + 1, w + 4, 2, mix(st.trim, 0xffffff, 0.25));
}

function windows(b: PixelBuffer, r: Rng, st: Style, x0: number, x1: number, top: number, bottom: number): void {
  const glass = st.material === 'glass';
  const winW = glass ? 14 : 12;
  const winH = glass ? 20 : 16;
  const pitchX = winW + (glass ? 4 : 10);
  const usable = x1 - x0 - 16;
  const cols = Math.max(1, Math.floor(usable / pitchX));
  const padX = x0 + 6 + Math.floor((usable - (cols * pitchX - (pitchX - winW))) / 2);
  const metal = shadeFill(RAMPS.metal);
  for (let y = top; y + winH <= bottom; y += 32) {
    for (let c = 0; c < cols; c++) {
      const x = padX + c * pitchX;
      drawWindow(b, r, st, x, y, winW, winH);
      if (st.balconies && r.next() < 0.45) {
        b.rect(x - 3, y + winH + 3, winW + 6, 3, metal);
        for (let i = 0; i < winW + 6; i += 3) b.set(x - 3 + i, y + winH, RAMPS.metal[3]!);
      }
    }
    b.rect(x0, y + winH + 8, x1 - x0 - 8, 1, mix(st.wall, DEEP, 0.5));
  }
  if (glass) {
    for (let c = 0; c <= cols; c += 2) b.rect(padX + c * pitchX - 4, top - 4, 1, Math.max(0, bottom - top + 4), mix(st.accent, DEEP, 0.55));
  }
}

function details(b: PixelBuffer, r: Rng, st: Style, spec: BuildingSpec, x0: number, x1: number, top: number, bottom: number): void {
  const w = x1 - x0;
  const span = bottom - top;
  if (span < 40 || w < 40) return;
  const metal = shadeFill(RAMPS.metal);
  for (let i = 0; i < Math.round(st.crowd * 3); i++) {
    const px = x0 + 10 + r.int(Math.max(1, w - 30));
    b.rect(px, top + 10, 2, span - 10, RAMPS.metal[2]!);
    for (let y = top + 18; y < bottom; y += 24) b.rect(px - 1, y, 4, 2, RAMPS.metal[4]!);
  }
  for (let i = 0; i < Math.round(st.crowd * 4); i++) {
    const ax = x0 + 8 + r.int(Math.max(1, w - 30));
    const ay = top + 14 + r.int(Math.max(1, span - 30));
    b.rect(ax, ay, 10, 7, metal);
    b.rect(ax + 2, ay + 2, 6, 1, RAMPS.dark);
  }
  if (st.material !== 'glass' && st.crowd > 0.5 && span > 70 && r.next() < 0.8) {
    fireEscape(b, x1 - 44 - r.int(Math.max(1, Math.min(20, w - 60))), top + 12, bottom - 4);
  }
  if (st.material !== 'glass' && span > 80 && r.next() < 0.25) {
    scaffold(b, x0 + 8 + r.int(Math.max(1, w - 60)), top + 16, 36 + r.int(16), Math.min(span - 24, 64));
  }
  if (st.material === 'glass') {
    tube(b, x0 + 3, top + 10, bottom - 8, st.accent);
    tube(b, x1 - 11, top + 10, bottom - 8, st.accent2);
  }
  if (spec.kind === 'hotel' && span > 60) neonSign(b, r, x1 - 26, top + 12, 12, Math.min(84, span - 20), st.accent, true);
  if (w >= 100 && spec.kind !== 'corp' && r.next() < 0.5) {
    billboard(b, r, x0 + 12 + r.int(Math.max(1, w - 70)), top + 20, 40 + r.int(14), 26);
  }
}

function drawSlab(b: PixelBuffer, r: Rng, st: Style, spec: BuildingSpec, x0: number, x1: number, y0: number, y1: number, winBottom: number, detailBottom: number): void {
  const w = x1 - x0;
  const wall = makeRamp(st.wall);
  const trimR = makeRamp(st.trim);
  b.rect(x0, y0, w, y1 - y0, shadeFill(wall));
  for (let y = y0 + 16; y < y1; y += 16) {
    b.rect(x0, y, w, 1, (x, py) => (bayer(x, py) > 0.35 ? mix(st.wall, DEEP, 0.3) : wall[2]!));
  }
  if (st.material === 'rust') {
    for (let i = 0; i < Math.floor(w / 6); i++) {
      const gx = x0 + r.int(w);
      const gy = y0 + 10 + r.int(Math.max(1, y1 - y0 - 40));
      const gl = 8 + r.int(30);
      for (let y = gy; y < gy + gl; y++) b.set(gx, y, mix(0xa04a1a, st.wall, y > gy + gl * 0.7 ? 0.7 : 0.4));
    }
  }
  for (let i = 0; i < Math.round(st.crowd * 3); i++) {
    const px = x0 + r.int(Math.max(1, w - 16));
    const py = y0 + 20 + r.int(Math.max(1, y1 - y0 - 60));
    b.rect(px, py, 12 + r.int(16), 8 + r.int(10), mix(st.wall, r.pick([0x6a6a7a, 0x3a3a46]), 0.4));
  }
  b.rect(x1 - 8, y0, 8, y1 - y0, (x, y) => (bayer(x, y) > 0.4 ? mix(st.wall, DEEP, 0.55) : mix(st.wall, DEEP, 0.4)));
  b.rect(x0, y0, 1, y1 - y0, mix(st.wall, 0xffffff, 0.3));
  b.rect(x0, y0, w, 8, shadeFill(trimR));
  b.rect(x0, y0 + 8, w, 1, wall[4]!);
  b.rect(x0, y0 + 9, w, 1, DEEP);
  windows(b, r, st, x0, x1, y0 + 18, winBottom);
  details(b, r, st, spec, x0, x1, y0 + 12, detailBottom);
}

function rooftop(b: PixelBuffer, r: Rng, st: Style, spec: BuildingSpec, x0: number, x1: number): void {
  const w = x1 - x0;
  const metal = RAMPS.metal[2]!;
  if (spec.kind === 'corp' || spec.kind === 'arcade' || spec.kind === 'hotel' || spec.kind === 'noodle') {
    const sw = Math.min(w - 24, 88);
    const sx = x0 + Math.floor((w - sw) / 2);
    neonSign(b, r, sx, 6, sw, 18, st.accent);
    b.rect(sx + 4, 24, 2, 4, metal);
    b.rect(sx + sw - 6, 24, 2, 4, metal);
  } else if (r.next() < 0.6) {
    tank(b, x0 + 10 + r.int(Math.max(1, w - 40)), TOP_Y);
  }
  for (let i = 0; i < 2; i++) antenna(b, x0 + 6 + r.int(Math.max(1, w - 16)), TOP_Y, 8 + r.int(12));
}

function drawGate(b: PixelBuffer, r: Rng, W: number, H: number): void {
  b.rect(0, 16, W, H - 16, shadeFill(makeRamp(0x2a2a34)));
  b.rect(8, 22, W - 16, H - 34, shadeFill(RAMPS.metal));
  for (let x = 14; x < W - 10; x += 12) b.rect(x, 22, 1, H - 34, RAMPS.dark);
  for (let x = 0; x < W; x += 8) b.rect(x, H - 10, 8, 6, (Math.floor(x / 8) & 1) === 0 ? 0xffe45e : RAMPS.dark);
  neonSign(b, r, Math.floor(W / 2) - 44, 26, 88, 14, 0xff3a3a);
  b.rect(Math.floor(W / 2) - 6, 46, 12, 10, 0xffe45e);
  b.rect(Math.floor(W / 2) - 3, 40, 6, 8, RAMPS.dark);
  b.rect(0, 14, W, 2, PALETTE.magenta);
  glowAround(b, 0, 14, W, 2, PALETTE.magenta, 4);
}

export function drawBuilding(spec: BuildingSpec): PixelBuffer {
  const W = spec.w * 32;
  const H = spec.h * 32;
  const st = STYLES[spec.kind];
  const r = createRng(spec.seed * 977 + spec.w * 31 + spec.h * 7);
  const b = new PixelBuffer(W, H);

  b.rect(0, 0, W, H, (x, y, _nx, ny) => mix(0x1a1240, 0x07041a, ((ny + 1) / 2) * 0.8 + (bayer(x, y) - 0.5) * 0.15));
  for (let i = 0; i < Math.floor(W / 10); i++) {
    b.rect(r.int(W), r.int(H), 2, 3, mix(0x07041a, r.pick(LIGHTS), 0.35));
  }
  if (spec.kind === 'gate') {
    drawGate(b, r, W, H);
    return b;
  }

  const tall = spec.h >= 7 && st.tiers;
  const snap = (v: number) => Math.round(v / 8) * 8;
  const baseY = tall ? TOP_Y + snap((H - TOP_Y) * 0.55) : TOP_Y;
  const gy = H - GROUND;
  let topX0 = 0;
  let topX1 = W;

  if (tall) {
    const shift = (r.int(3) - 1) * 8;
    const inset1 = Math.max(8, snap(W * 0.12));
    const inset2 = Math.max(16, snap(W * 0.26));
    let cx0 = Math.max(0, inset2 + shift);
    let cx1 = Math.min(W, W - inset2 + shift);
    if (cx1 - cx0 < 48) {
      cx0 = inset2;
      cx1 = W - inset2;
    }
    const midY = TOP_Y + snap((H - TOP_Y) * 0.28);
    const mx0 = inset1;
    const mx1 = Math.min(W, W - inset1 + shift);
    drawSlab(b, r, st, spec, cx0, cx1, TOP_Y, H, midY - 6, midY - 4);
    drawSlab(b, r, st, spec, mx0, mx1, midY, H, baseY - 6, baseY - 4);
    topX0 = cx0;
    topX1 = cx1;
  }
  drawSlab(b, r, st, spec, 0, W, baseY, H, gy - 16, gy - 4);
  rooftop(b, r, st, spec, topX0, topX1);

  const metal = shadeFill(RAMPS.metal);
  b.rect(0, gy, W, GROUND, shadeFill(makeRamp(mix(st.wall, DEEP, 0.45))));
  const awY = gy + 2;
  for (let x = 0; x < W; x += 8) {
    b.rect(x, awY, 8, 10, shadeFill(makeRamp((Math.floor(x / 8) & 1) === 0 ? st.accent : mix(st.accent2, DEEP, 0.4))));
  }
  b.rect(0, awY + 10, W, 2, mix(DEEP, st.accent, 0.5));
  glowAround(b, 0, awY + 10, W, 2, st.accent, 5);

  const hasDoor = spec.doorTx !== undefined;
  const doorW = hasDoor ? 64 : 24;
  const doorX = hasDoor ? spec.doorTx! * 32 : Math.floor(W / 2) - 12;
  const doorY = gy + 14;
  const doorH = GROUND - 20;
  const leftW = doorX - 6 - 8;
  const rightX = doorX + doorW + 8;
  const rightW = W - rightX - 6;
  for (const [wx, ww] of [[6, leftW], [rightX, rightW]] as const) {
    if (ww < 8) continue;
    b.rect(wx - 1, doorY - 1, ww + 2, doorH + 2, DEEP);
    b.rect(wx, doorY, ww, doorH, (px, py, _nx, ny) => mix(st.glow, DEEP, 0.25 + 0.3 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.12));
    if (spec.kind === 'arcade') {
      for (let sx = wx + 3; sx + 8 < wx + ww; sx += 12) {
        const c = r.pick(NEON_PICK);
        b.rect(sx, doorY + 4, 8, doorH - 10, DEEP);
        b.rect(sx + 1, doorY + 5, 6, doorH - 14, c);
      }
    } else {
      for (let sx = wx + 3; sx + 6 < wx + ww; sx += 9 + r.int(5)) {
        const sh = 6 + r.int(8);
        b.rect(sx, doorY + doorH - sh - 2, 6, sh, mix(st.glow, DEEP, 0.75));
      }
    }
    b.rect(wx, doorY, ww, 2, mix(st.accent, DEEP, 0.4));
    glowAround(b, wx - 1, doorY - 1, ww + 2, doorH + 2, st.glow, 3);
    if (st.material === 'rust') for (let bx = wx + 2; bx < wx + ww; bx += 6) b.rect(bx, doorY, 1, doorH, DEEP);
  }
  b.rect(doorX - 2, doorY - 2, doorW + 4, doorH + 4, mix(st.accent, DEEP, 0.5));
  b.rect(doorX, doorY, doorW, doorH, metal);
  b.rect(doorX + 3, doorY + 3, doorW - 6, doorH - 12, (px, py, _nx, ny) => mix(st.glow, DEEP, 0.35 + 0.25 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.1));
  if (hasDoor) b.rect(doorX + doorW / 2 - 1, doorY + 3, 2, doorH - 12, RAMPS.dark);
  b.rect(doorX + doorW - 7, doorY + Math.floor(doorH / 2), 2, 6, st.accent);
  b.rect(0, H - 6, W, 6, shadeFill(makeRamp(mix(st.wall, DEEP, 0.7))));
  b.rect(0, H - 6, W, 1, makeRamp(st.trim)[4]!);

  const signW = Math.min(W - 16, 104);
  neonSign(b, r, Math.floor((W - signW) / 2), gy - 12, signW, 14, st.accent);
  if (W >= 160 && spec.kind !== 'apartment') {
    neonSign(b, r, 2, gy - 52, 12, 52, st.accent, true);
    neonSign(b, r, W - 16, gy - 52, 12, 52, st.accent2, true);
  }

  switch (spec.kind) {
    case 'noodle':
      for (let x = 12; x < W - 8; x += 22) {
        b.rect(x + 1, awY + 12, 1, 4, RAMPS.dark);
        b.ellipse(x + 1, awY + 20, 4, 5, shadeFill(makeRamp(0xff3a3a)));
      }
      break;
    case 'clinic': {
      const cx = Math.floor(W / 2);
      const cy = gy - 44;
      b.rect(cx - 13, cy - 13, 26, 26, SIGN_BG);
      b.rect(cx - 3, cy - 9, 6, 18, 0x3dff9a);
      b.rect(cx - 9, cy - 3, 18, 6, 0x3dff9a);
      glowAround(b, cx - 13, cy - 13, 26, 26, 0x3dff9a, 5);
      break;
    }
    case 'pawn':
      for (let i = 0; i < 3; i++) b.ellipse(26 + i * 10, gy - 70, 4, 4, shadeFill(makeRamp(0xffe45e)));
      break;
    case 'hotel':
      b.rect(doorX - 8, doorY, 4, doorH, metal);
      b.rect(doorX + doorW + 4, doorY, 4, doorH, metal);
      break;
    case 'corp': {
      const ex = Math.floor(W / 2);
      b.ellipse(ex, baseY + 40, 14, 14, shadeFill(makeRamp(st.accent)));
      b.ellipse(ex, baseY + 40, 8, 8, SIGN_BG);
      b.rect(ex - 2, baseY + 34, 4, 12, st.accent);
      glowAround(b, ex - 14, baseY + 26, 28, 28, st.accent, 5);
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

  for (let y = H - 16; y < H; y++) {
    const f = ((y - (H - 16)) / 16) * 0.5;
    for (let x = 0; x < W; x++) {
      const c = b.get(x, y);
      if (c !== null) b.set(x, y, mix(c, DEEP, f));
    }
  }
  return b;
}
