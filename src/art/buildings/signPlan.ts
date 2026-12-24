import { PALETTE } from '../../core/config';
import { createRng } from '../primitives/rng';
import type { BuildingKind } from './building';

// Shared facade geometry (also used by building.ts, so signs land where they are drawn).
export const SIGN_TOP_Y = 28;
export const SIGN_GROUND = 64;

export type SignRole = 'fascia' | 'blade' | 'roof' | 'ad' | 'plaque';

export interface SignRect {
  x: number;
  y: number;
  w: number;
  h: number;
  role: SignRole;
  color: number;
  vertical: boolean;
}

export interface SignSpec {
  kind: BuildingKind;
  w: number;
  h: number;
  seed: number;
}

const NEON_PICK: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff, 0xff6a3d];

// Coarse occupancy grid (2px cells) so no two signs can ever overlap.
class Occupancy {
  private readonly cells: Uint8Array;
  private readonly cols: number;

  constructor(
    private readonly w: number,
    private readonly h: number,
  ) {
    this.cols = Math.ceil(w / 2);
    this.cells = new Uint8Array(this.cols * Math.ceil(h / 2));
  }

  free(x: number, y: number, w: number, h: number, pad: number): boolean {
    if (x < 0 || y < 0 || x + w > this.w || y + h > this.h) return false;
    const c0 = Math.max(0, Math.floor((x - pad) / 2));
    const r0 = Math.max(0, Math.floor((y - pad) / 2));
    const c1 = Math.min(this.cols - 1, Math.floor((x + w + pad) / 2));
    const r1 = Math.min(Math.ceil(this.h / 2) - 1, Math.floor((y + h + pad) / 2));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.cells[r * this.cols + c]) return false;
      }
    }
    return true;
  }

  mark(x: number, y: number, w: number, h: number, pad: number): void {
    const c0 = Math.max(0, Math.floor((x - pad) / 2));
    const r0 = Math.max(0, Math.floor((y - pad) / 2));
    const c1 = Math.min(this.cols - 1, Math.floor((x + w + pad) / 2));
    const r1 = Math.min(Math.ceil(this.h / 2) - 1, Math.floor((y + h + pad) / 2));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) this.cells[r * this.cols + c] = 1;
    }
  }
}

/**
 * Plans a building's signage the way a real street is signed: one shop fascia over the
 * entrance, blade signs hung at the outer edges, a single rooftop board, advertising
 * panels on a floor-aligned grid and small plaques in even rows. Every rect is checked
 * against the occupancy grid, so signs never overlap each other.
 */
export function planSigns(spec: SignSpec, accent: number, accent2: number): SignRect[] {
  if (spec.kind === 'gate') return [];

  const W = spec.w * 32;
  const H = spec.h * 32;
  const gy = H - SIGN_GROUND;
  const r = createRng(spec.seed * 613 + spec.w * 17 + spec.h * 29);
  const occ = new Occupancy(W, H);
  const signs: SignRect[] = [];

  const place = (
    x: number,
    y: number,
    w: number,
    h: number,
    role: SignRole,
    color: number,
    vertical = false,
    pad = 3,
  ): boolean => {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (!occ.free(rx, ry, rw, rh, pad)) return false;
    occ.mark(rx, ry, rw, rh, pad);
    signs.push({ x: rx, y: ry, w: rw, h: rh, role, color, vertical });
    return true;
  };

  // 1. Shop fascia: a single board centred over the entrance.
  const fw = Math.min(W - 16, 104);
  place(Math.floor((W - fw) / 2), gy - 12, fw, 14, 'fascia', accent, false, 2);

  // 2. Blade signs hanging at the outer edges, level with the shopfront.
  if (W >= 160 && spec.kind !== 'apartment') {
    place(2, gy - 52, 12, 52, 'blade', accent, true);
    place(W - 16, gy - 52, 12, 52, 'blade', accent2, true);
  }

  // 3. One rooftop board, centred on the roof.
  if (spec.kind === 'tower' || spec.kind === 'arcade' || spec.kind === 'hotel' || spec.kind === 'noodle') {
    const rw = Math.min(W - 24, 88);
    place(Math.floor((W - rw) / 2), 6, rw, 18, 'roof', accent, false, 2);
  }

  // 4. Advertising panels on a floor-aligned grid, spaced apart.
  const adTop = SIGN_TOP_Y + 30;
  const adBottom = gy - 78;
  const maxAds = W >= 128 ? 3 : 2;
  let ads = 0;
  for (let y = adTop; y <= adBottom && ads < maxAds; y += 44) {
    for (let x = 10; x + 44 <= W - 14 && ads < maxAds; x += 52) {
      const tall = r.next() < 0.5;
      const w = tall ? 24 : 40;
      const h = tall ? 32 : 26;
      if (!occ.free(x, y, w, h, 5)) continue;
      if (place(x, y, w, h, 'ad', r.pick(NEON_PICK), false, 5)) ads++;
    }
  }

  // 5. Small plaques hung in even rows along the floor bands.
  const maxPlaques = 5;
  let plaques = 0;
  for (let y = SIGN_TOP_Y + 16; y + 12 <= gy - 26 && plaques < maxPlaques; y += 32) {
    let x = 8;
    while (x + 18 <= W - 8 && plaques < maxPlaques) {
      const w = 18 + r.int(13);
      const h = 8 + r.int(4);
      if (!occ.free(x, y, w, h, 4)) {
        x += 6;
        continue;
      }
      if (place(x, y, w, h, 'plaque', r.pick(NEON_PICK), false, 4)) plaques++;
      x += w + 10;
    }
  }

  return signs;
}
