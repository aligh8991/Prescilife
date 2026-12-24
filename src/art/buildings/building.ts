import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng, type Rng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';
import { SIGN_GROUND as GROUND, SIGN_TOP_Y as TOP_Y, planSigns } from './signPlan';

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

/** Districts run north (corporate) to south (entertainment) across the map. */
export type Zone = 'north' | 'mid' | 'south';

/** Which district a building sits in, from its top row. */
export function zoneFor(ty: number): Zone {
  return ty < 20 ? 'north' : ty < 34 ? 'mid' : 'south';
}

export interface BuildingSpec {
  kind: BuildingKind;
  w: number;
  h: number;
  seed: number;
  doorTx?: number;
  zone?: Zone;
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
  glass1?: number;
  glass2?: number;
}

const STYLES: Record<BuildingKind, Style> = {
  noodle: { wall: 0x5a2a3a, trim: 0x2a1020, accent: 0xff6a3d, accent2: PALETTE.magenta, material: 'rust', lit: 0.5, balconies: false, glow: 0xffb36a, crowd: 0.8 },
  clinic: { wall: 0x6a8a86, trim: 0x2a3a3a, accent: 0x3dff9a, accent2: PALETTE.cyan, material: 'concrete', lit: 0.45, balconies: false, glow: 0xb8ffe8, crowd: 0.4 },
  arcade: { wall: 0x2a1a5a, trim: 0x120a30, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'concrete', lit: 0.6, balconies: false, glow: 0xff7ae8, crowd: 0.7 },
  pawn: { wall: 0x5a4a3a, trim: 0x261c14, accent: 0xffe45e, accent2: 0xff6a3d, material: 'rust', lit: 0.35, balconies: false, glow: 0xffd88a, crowd: 0.9 },
  store: { wall: 0x3a5a7a, trim: 0x182838, accent: PALETTE.cyan, accent2: PALETTE.magenta, material: 'concrete', lit: 0.5, balconies: false, glow: 0xcff8ff, crowd: 0.5 },
  hotel: { wall: 0x4a2a6a, trim: 0x1c1030, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'concrete', lit: 0.55, balconies: true, glow: 0xffa0f0, crowd: 0.6 },
  apartment: { wall: 0x4a4e6a, trim: 0x1c1e30, accent: PALETTE.cyan, accent2: 0xffe45e, material: 'concrete', lit: 0.45, balconies: true, glow: 0xffe9a0, crowd: 0.85 },
  tower: { wall: 0x2a3050, trim: 0x10142a, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'glass', lit: 0.5, balconies: false, glow: 0xa0e8ff, crowd: 0.5, glass1: 0x7a68d8, glass2: 0x1a1a5a },
  corp: { wall: 0x1f5a6a, trim: 0x0c2630, accent: PALETTE.cyan, accent2: PALETTE.magenta, material: 'glass', lit: 0.55, balconies: false, glow: 0xffe9a0, crowd: 0.3, glass1: 0x8adcf8, glass2: 0x1f6a9a },
  gate: { wall: 0x3a3a46, trim: 0x15151c, accent: PALETTE.magenta, accent2: PALETTE.cyan, material: 'concrete', lit: 0, balconies: false, glow: 0xff5a5a, crowd: 0 },
};

/**
 * The colour a building's lit ground floor throws onto the pavement in front of it,
 * or null when its frontage is dark. It comes from the same zone styled glow the
 * shopfront glazing is painted with, so the pool on the ground matches the window.
 */
export function spillColor(kind: BuildingKind, zone?: Zone): number | null {
  const st = zoneStyle(STYLES[kind], zone);
  return st.lit === 0 ? null : st.glow;
}

const SIGN_BG = 0x120c32;
const LIGHTS: number[] = [0xffe9a0, 0xffd070, 0x9af0ff, 0xff9ae8];
const NEON_PICK: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff, 0xff6a3d];
const GRAFFITI: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x3dff9a];

/**
 * District signature: the same building kind skews cool and sparse in the
 * corporate north, stays neutral mid-town and runs warm and loud in the
 * entertainment south. Roughly a third of windows stay lit so the night reads
 * as mostly dark glass rather than a wall of light.
 */
function zoneStyle(base: Style, zone: Zone | undefined): Style {
  const lit = base.lit * (zone === 'mid' || zone === undefined ? 0.7 : zone === 'north' ? 0.6 : 0.78);
  const shift = (c: number, to: number, k: number) => mix(c, to, k);
  const glass = (c: number | undefined, to: number, k: number) =>
    c === undefined ? {} : { glass1: shift(c, to, k) };

  if (zone === 'north') {
    return {
      ...base,
      wall: shift(base.wall, 0x22345e, 0.4),
      trim: shift(base.trim, 0x0e1834, 0.45),
      accent: shift(base.accent, PALETTE.cyan, 0.5),
      accent2: shift(base.accent2, 0x9ad0ff, 0.45),
      glow: shift(base.glow, 0xbcd8ff, 0.5),
      lit,
      ...glass(base.glass1, 0x9ad0ff, 0.4),
    };
  }
  if (zone === 'south') {
    return {
      ...base,
      wall: shift(base.wall, 0x6a2434, 0.32),
      trim: shift(base.trim, 0x2a0f1c, 0.4),
      accent: shift(base.accent, 0xff6a3d, 0.4),
      accent2: shift(base.accent2, 0xffc24a, 0.35),
      glow: shift(base.glow, 0xff9a5a, 0.45),
      lit,
      ...glass(base.glass2, 0x3a1428, 0.35),
    };
  }
  return { ...base, lit };
}

/** Neon colours a building signs itself with (shared with the animation layer). */
export function signAccents(kind: BuildingKind, zone?: Zone): [number, number] {
  const st = zoneStyle(STYLES[kind], zone);
  return [st.accent, st.accent2];
}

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
  // A one pixel halo in a darker shade of the sign's own hue separates the
  // bright board from the wall, so letters stay legible at a glance.
  b.rect(x - 1, y - 1, w + 2, h + 2, mix(color, DEEP, 0.68));
  b.rect(x, y, w, h, SIGN_BG);
  b.rect(x, y, w, 1, color);
  b.rect(x, y + h - 1, w, 1, color);
  b.rect(x, y, 1, h, color);
  b.rect(x + w - 1, y, 1, h, color);
  if (h < 14) {
    for (let gx = x + 3; gx + 5 < x + w - 2; gx += 7) if (r.next() < 0.7) b.rect(gx, y + 3, 4, h - 6, color);
  } else if (vertical) {
    for (let gy = y + 3; gy + 10 < y + h - 2; gy += 13) glyph(b, r, x + Math.floor((w - 6) / 2), gy, 6, 10, color);
  } else {
    for (let gx = x + 3; gx + 8 < x + w - 2; gx += 10) glyph(b, r, gx, y + Math.floor((h - 10) / 2), 6, 10, color);
  }
  glowAround(b, x, y, w, h, mix(color, DEEP, 0.22), 2);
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

function holoAd(b: PixelBuffer, x: number, y: number, w: number, h: number, color: number): void {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      const c = b.get(px, py);
      if (c !== null) b.set(px, py, mix(c, color, (py & 1) === 0 ? 0.5 : 0.22));
    }
  }
  b.rect(x, y, w, 1, color);
  b.rect(x, y + h - 1, w, 1, color);
  b.rect(x, y, 1, 4, color);
  b.rect(x + w - 1, y + h - 4, 1, 4, color);
  b.ellipse(x + Math.floor(w / 2), y + h * 0.4, w * 0.18, h * 0.22, mix(color, 0xffffff, 0.55));
  b.rect(x + 4, y + h - 8, Math.floor(w * 0.6), 2, mix(color, 0xffffff, 0.7));
  b.rect(x + 4, y + h - 5, Math.floor(w * 0.4), 1, color);
  glowAround(b, x, y, w, h, color, 4);
}

function cable(b: PixelBuffer, x1: number, y1: number, x2: number, y2: number, sag: number, bead: number): void {
  const n = Math.max(8, Math.abs(x2 - x1));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.set(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), 0x0b0820);
  }
  for (let i = 2; i < n; i += 14) {
    const t = i / n;
    b.set(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), bead);
  }
}

function steam(b: PixelBuffer, x: number, y: number): void {
  for (let i = 0; i < 18; i++) {
    const sy = y - i;
    const sx = x + Math.round(Math.sin(i * 0.7) * 2);
    if (bayer(sx, sy) > i / 22) b.set(sx, sy, mix(DEEP, 0xffffff, 0.4 * (1 - i / 22)));
  }
}

function ring(b: PixelBuffer, cx: number, cy: number, rx: number, ry: number, color: number): void {
  for (let a = 0; a < Math.PI * 2; a += 0.05) b.set(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, color);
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
  b.rect(x - 1, y - 1, w + 2, h + 2, st.trim);
  if (r.next() < st.lit) {
    const col = r.pick([...LIGHTS, st.accent, st.accent2]);
    b.rect(x, y, w, h, (px, py, _nx, ny) => mix(col, DEEP, 0.12 + 0.35 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.1));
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
  b.rect(x - 2, y + h + 1, w + 4, 2, mix(st.trim, 0xffffff, 0.25));
}

function windows(b: PixelBuffer, r: Rng, st: Style, x0: number, x1: number, top: number, bottom: number): void {
  const winW = 12;
  const winH = 16;
  const pitchX = winW + 10;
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
}

function glassSlab(b: PixelBuffer, r: Rng, st: Style, kind: BuildingKind, x0: number, x1: number, y0: number, y1: number, bottom: number): void {
  const g1 = st.glass1 ?? st.wall;
  const g2 = st.glass2 ?? st.wall;
  const w = x1 - x0;
  const hh = y1 - y0;
  b.rect(x0, y0, w, hh, (x, y, _nx, ny) => mix(g1, g2, Math.min(1, Math.max(0, ((ny + 1) / 2) * 1.1 + (bayer(x, y) - 0.5) * 0.08))));
  const fh = 18;
  const sp = 5;
  const mw = 12;
  const bodyTop = y0 + 12;
  for (let y = bodyTop; y + fh <= bottom; y += fh) {
    const idx = (y - bodyTop) / fh;
    for (let x = x0 + 4; x + mw <= x1 - 12; x += mw) {
      if (r.next() < st.lit) {
        const col = r.pick([0xffe9a0, 0xffd070, st.accent, st.accent2, 0xcff8ff]);
        b.rect(x + 1, y + 1, mw - 2, fh - sp - 2, (px, py, _nx, ny) => mix(col, g2, 0.38 + 0.4 * ((ny + 1) / 2) + (bayer(px, py) - 0.5) * 0.08));
      }
    }
    if (idx % 6 === 5) {
      b.rect(x0, y + 1, w - 8, fh - 2, mix(g2, DEEP, 0.55));
      b.rect(x0, y + 3, w - 8, 1, st.accent);
      b.rect(x0, y + fh - 4, w - 8, 1, st.accent2);
      for (let vx = x0 + 6; vx < x1 - 14; vx += 8) b.rect(vx, y + 7, 5, 3, DEEP);
    } else {
      b.rect(x0, y + fh - sp, w - 8, sp, mix(g2, DEEP, 0.45));
      b.rect(x0, y + fh - sp, w - 8, 1, mix(g1, 0xffffff, 0.35));
      if (idx % 3 === 2) b.rect(x0, y + fh - 2, w - 8, 1, st.accent);
    }
  }
  for (let x = x0 + 4, i = 0; x <= x1 - 12; x += mw, i++) {
    b.rect(x, bodyTop, 1, Math.max(0, bottom - bodyTop), i % 4 === 0 ? mix(st.accent, 0xffffff, 0.35) : mix(g1, 0xffffff, 0.4));
  }
  if (kind === 'corp') {
    const dc = mix(g1, 0xffffff, 0.55);
    for (let y = bodyTop; y + fh * 3 <= bottom; y += fh * 3) {
      for (let x = x0 + 4; x + 36 <= x1 - 12; x += 36) {
        b.line(x, y, x + 36, y + fh * 3, dc);
        b.line(x + 36, y, x, y + fh * 3, dc);
      }
    }
  }
  if (kind === 'tower') {
    const sx = x0 + Math.floor((w - 8) / 2);
    b.rect(sx, bodyTop, 2, Math.max(0, bottom - bodyTop), st.accent);
    glowAround(b, sx, bodyTop, 2, Math.max(0, bottom - bodyTop), st.accent, 4);
  }
  for (let y = y0 + 10; y < bottom; y++) {
    for (let x = x0; x < x1 - 8; x++) {
      if ((((x - Math.floor(y * 0.75)) % 56) + 56) % 56 < 9) {
        const c = b.get(x, y);
        if (c !== null) b.set(x, y, mix(c, 0xe8faff, 0.14));
      }
    }
  }
  b.rect(x1 - 8, y0, 8, hh, (x, y) => (bayer(x, y) > 0.4 ? mix(g2, DEEP, 0.6) : mix(g2, DEEP, 0.45)));
  b.rect(x0, y0, 1, hh, mix(g1, 0xffffff, 0.5));
  b.rect(x0, y0, w, 9, shadeFill(makeRamp(mix(st.trim, 0x8aa0b8, 0.4))));
  b.rect(x0, y0 + 9, w, 1, st.accent);
  glowAround(b, x0, y0 + 9, w, 1, st.accent, 3);
}

function details(b: PixelBuffer, r: Rng, st: Style, spec: BuildingSpec, x0: number, x1: number, top: number, bottom: number): void {
  const w = x1 - x0;
  const span = bottom - top;
  if (span < 40 || w < 40) return;
  if (st.material === 'glass') {
    tube(b, x0 + 3, top + 10, bottom - 8, st.accent);
    tube(b, x1 - 11, top + 10, bottom - 8, st.accent2);
    if (spec.kind === 'tower' && w >= 100 && span > 90) {
      holoAd(b, x0 + 14 + r.int(Math.max(1, w - 70)), top + 30, 24, 32, r.pick([PALETTE.cyan, PALETTE.magenta]));
    }
    return;
  }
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
  if (st.crowd > 0.5 && span > 70 && r.next() < 0.8) {
    fireEscape(b, x1 - 44 - r.int(Math.max(1, Math.min(20, w - 60))), top + 12, bottom - 4);
  }
  if (span > 80 && r.next() < 0.25) {
    scaffold(b, x0 + 8 + r.int(Math.max(1, w - 60)), top + 16, 36 + r.int(16), Math.min(span - 24, 64));
  }
  const cy1 = top + 10 + r.int(Math.max(1, Math.floor(span / 2)));
  cable(b, x0 + 6, cy1, x1 - 10, cy1 + 10 + r.int(20), 10 + r.int(10), r.pick(NEON_PICK));
  if (st.crowd > 0.6 && r.next() < 0.7) steam(b, x0 + 14 + r.int(Math.max(1, w - 30)), top + 40 + r.int(Math.max(1, span - 60)));
}

function drawSlab(b: PixelBuffer, r: Rng, st: Style, spec: BuildingSpec, x0: number, x1: number, y0: number, y1: number, winBottom: number, detailBottom: number): void {
  if (st.material === 'glass') {
    glassSlab(b, r, st, spec.kind, x0, x1, y0, y1, winBottom);
    details(b, r, st, spec, x0, x1, y0 + 12, detailBottom);
    return;
  }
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
  if (w >= 96) {
    b.rect(x0 + 1, y0 + 10, 5, Math.max(0, winBottom - y0), shadeFill(RAMPS.metal));
    b.rect(x1 - 11, y0 + 10, 3, Math.max(0, winBottom - y0), shadeFill(RAMPS.metal));
  }
  for (let k = 3; ; k += 4) {
    const by = y0 + 18 + 32 * k + 21;
    if (by + 8 > winBottom) break;
    b.rect(x0, by, w - 8, 8, mix(st.wall, DEEP, 0.55));
    b.rect(x0, by + 1, w - 8, 1, st.accent);
    for (let vx = x0 + 6; vx < x1 - 14; vx += 7) b.rect(vx, by + 4, 4, 2, DEEP);
  }
  details(b, r, st, spec, x0, x1, y0 + 12, detailBottom);
}

function rooftop(b: PixelBuffer, r: Rng, st: Style, spec: BuildingSpec, x0: number, x1: number): void {
  const w = x1 - x0;
  const cx = x0 + Math.floor(w / 2);
  if (spec.kind === 'corp') {
    for (let i = 0; i < 3; i++) ring(b, cx, 22 - i * 6, 18 - i * 4, 4 - i, i % 2 === 0 ? st.accent : st.accent2);
    for (let y = 0; y < 18; y++) if (bayer(cx, y) > y / 30) b.set(cx + (y & 1), y, mix(DEEP, st.accent, 0.8));
    glowAround(b, cx - 18, 4, 36, 20, st.accent, 4);
    antenna(b, x0 + 8, TOP_Y, 18);
    antenna(b, x1 - 12, TOP_Y, 14);
    return;
  }
  // Roof clutter hugs the edges so the centred rooftop board and aerials stay clear.
  if (spec.kind !== 'tower' && spec.kind !== 'arcade' && spec.kind !== 'hotel' && spec.kind !== 'noodle' && r.next() < 0.6) {
    tank(b, x0 + 8, TOP_Y);
  }
  antenna(b, x0 + 4, TOP_Y, 8 + r.int(12));
  antenna(b, x1 - 8, TOP_Y, 8 + r.int(12));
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

function lobby(b: PixelBuffer, r: Rng, st: Style, W: number, H: number, gy: number): void {
  const g1 = st.glass1 ?? st.wall;
  const g2 = st.glass2 ?? st.wall;
  b.rect(0, gy, W, GROUND, (x, y, _nx, ny) => mix(mix(st.glow, g1, 0.5), g2, ((ny + 1) / 2) * 0.9 + (bayer(x, y) - 0.5) * 0.1));
  for (let x = 6; x < W - 6; x += 32) b.rect(x, gy + 10, 3, GROUND - 16, shadeFill(RAMPS.metal));
  for (let x = 14; x < W - 20; x += 24 + r.int(20)) {
    b.rect(x, gy + GROUND - 26, 4, 18, mix(st.glow, DEEP, 0.7));
    b.ellipse(x + 2, gy + GROUND - 29, 3, 3, mix(st.glow, DEEP, 0.7));
  }
  b.rect(6, gy + 4, W - 12, 6, shadeFill(RAMPS.metal));
  b.rect(6, gy + 10, W - 12, 1, st.accent);
  glowAround(b, 6, gy + 10, W - 12, 1, st.accent, 4);
  const dx = Math.floor(W / 2) - 20;
  b.rect(dx - 2, gy + 14, 44, GROUND - 20, DEEP);
  b.rect(dx, gy + 16, 40, GROUND - 24, mix(st.glow, DEEP, 0.2));
  b.rect(dx + 19, gy + 16, 2, GROUND - 24, RAMPS.dark);
  b.rect(0, H - 6, W, 6, shadeFill(RAMPS.metal));
}

export function drawBuilding(spec: BuildingSpec): PixelBuffer {
  const W = spec.w * 32;
  const H = spec.h * 32;
  const st = zoneStyle(STYLES[spec.kind], spec.zone);
  const r = createRng(spec.seed * 977 + spec.w * 31 + spec.h * 7);
  const b = new PixelBuffer(W, H);

  if (spec.kind === 'gate') {
    drawGate(b, r, W, H);
    return b;
  }

  const glass = st.material === 'glass';
  const gy = H - GROUND;

  drawSlab(b, r, st, spec, 0, W, TOP_Y, H, glass ? gy - 6 : gy - 16, gy - 4);
  rooftop(b, r, st, spec, 0, W);

  const metal = shadeFill(RAMPS.metal);
  const awY = gy + 2;
  const hasDoor = spec.doorTx !== undefined;
  const doorW = hasDoor ? 64 : 24;
  const doorX = hasDoor ? spec.doorTx! * 32 : Math.floor(W / 2) - 12;
  const doorY = gy + 14;
  const doorH = GROUND - 20;

  if (spec.kind === 'corp') {
    lobby(b, r, st, W, H, gy);
  } else {
    b.rect(0, gy, W, GROUND, shadeFill(makeRamp(mix(st.wall, DEEP, 0.45))));
    for (let x = 0; x < W; x += 8) {
      b.rect(x, awY, 8, 10, shadeFill(makeRamp((Math.floor(x / 8) & 1) === 0 ? st.accent : mix(st.accent2, DEEP, 0.4))));
    }
    b.rect(0, awY + 10, W, 2, mix(DEEP, st.accent, 0.5));
    glowAround(b, 0, awY + 10, W, 2, st.accent, 5);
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
      const ey = gy - 46;
      b.ellipse(ex, ey, 14, 14, shadeFill(makeRamp(st.accent)));
      b.ellipse(ex, ey, 8, 8, SIGN_BG);
      b.rect(ex - 2, ey - 6, 4, 12, st.accent);
      glowAround(b, ex - 14, ey - 14, 28, 28, st.accent, 5);
      break;
    }
    default:
      break;
  }

  // All signage comes from the planner: fascia board, blade signs, rooftop board,
  // advertising panels on a floor grid and plaques in even rows. No overlaps.
  for (const sign of planSigns({ kind: spec.kind, w: spec.w, h: spec.h, seed: spec.seed }, st.accent, st.accent2)) {
    if (sign.role === 'ad') {
      if (sign.w <= 26) holoAd(b, sign.x, sign.y, sign.w, sign.h, sign.color);
      else billboard(b, r, sign.x, sign.y, sign.w, sign.h);
    } else {
      neonSign(b, r, sign.x, sign.y, sign.w, sign.h, sign.color, sign.vertical);
    }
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
