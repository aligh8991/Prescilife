import { spillColor, zoneFor, type BuildingKind } from '../art/buildings/building';
import { rgba } from '../art/palette/color';
import { TILE_SIZE, type WorldMap } from './WorldMap';

export interface GroundedBuilding {
  tx: number;
  ty: number;
  w: number;
  h: number;
}

export interface RoadSpec {
  orient: 'h' | 'v';
  at: number;
  thick: number;
}

export function decorateStreet(
  ctx: CanvasRenderingContext2D,
  map: WorldMap,
  roads: RoadSpec[],
  manholes: Array<[number, number]>,
): void {
  const T = TILE_SIZE;
  const asphalt = (tx: number, ty: number) => map.kindAt(tx, ty) === 'asphalt';

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      if (map.kindAt(tx, ty) !== 'pavement') continue;
      const x = tx * T;
      const y = ty * T;
      if (asphalt(tx, ty - 1)) {
        ctx.fillStyle = '#6a64a8';
        ctx.fillRect(x, y, T, 3);
        ctx.fillStyle = '#120c32';
        ctx.fillRect(x, y + 3, T, 1);
      }
      if (asphalt(tx, ty + 1)) {
        ctx.fillStyle = '#120c32';
        ctx.fillRect(x, y + T - 4, T, 1);
        ctx.fillStyle = '#6a64a8';
        ctx.fillRect(x, y + T - 3, T, 3);
      }
      if (asphalt(tx - 1, ty)) {
        ctx.fillStyle = '#6a64a8';
        ctx.fillRect(x, y, 3, T);
      }
      if (asphalt(tx + 1, ty)) {
        ctx.fillStyle = '#6a64a8';
        ctx.fillRect(x + T - 3, y, 3, T);
      }
    }
  }

  // Kerb shadow and gutter. The road dips into shadow where it meets the kerb, which is
  // what makes the pavement read as raised rather than as another colour of floor, and
  // the gutter is where the water and the grit collect.
  const paved = (tx: number, ty: number) => {
    const k = map.kindAt(tx, ty);
    return k === 'pavement' || k === 'door';
  };
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      if (!asphalt(tx, ty)) continue;
      const x = tx * T;
      const y = ty * T;
      ctx.fillStyle = 'rgba(4,2,14,0.5)';
      if (paved(tx, ty - 1)) ctx.fillRect(x, y, T, 3);
      if (paved(tx, ty + 1)) ctx.fillRect(x, y + T - 3, T, 3);
      if (paved(tx - 1, ty)) ctx.fillRect(x, y, 3, T);
      if (paved(tx + 1, ty)) ctx.fillRect(x + T - 3, y, 3, T);
      ctx.fillStyle = 'rgba(4,2,14,0.22)';
      if (paved(tx, ty - 1)) ctx.fillRect(x, y + 3, T, 2);
      if (paved(tx, ty + 1)) ctx.fillRect(x, y + T - 5, T, 2);
      if (paved(tx - 1, ty)) ctx.fillRect(x + 3, y, 2, T);
      if (paved(tx + 1, ty)) ctx.fillRect(x + T - 5, y, 2, T);
    }
  }

  // Drain grates sit in the gutter at a steady interval, the way a real street drains, so
  // the road looks built rather than painted. Placement is hashed off the tile, so it is
  // stable between bakes and never clusters.
  const grate = (gx: number, gy: number, vertical: boolean): void => {
    const w = vertical ? 6 : 12;
    const h = vertical ? 12 : 6;
    ctx.fillStyle = '#0a0716';
    ctx.fillRect(gx, gy, w, h);
    ctx.fillStyle = '#3a3560';
    for (const i of [2, 4]) {
      if (vertical) ctx.fillRect(gx + i, gy + 1, 1, h - 2);
      else ctx.fillRect(gx + 1, gy + i, w - 2, 1);
    }
  };
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      if (!asphalt(tx, ty)) continue;
      const h = (((tx * 73856093) ^ (ty * 19349663)) >>> 0) % 9;
      if (h !== 0) continue;
      const x = tx * T;
      const y = ty * T;
      if (paved(tx, ty - 1)) grate(x + 10, y + 4, false);
      else if (paved(tx, ty + 1)) grate(x + 10, y + T - 10, false);
      else if (paved(tx - 1, ty)) grate(x + 4, y + 10, true);
      else if (paved(tx + 1, ty)) grate(x + T - 10, y + 10, true);
    }
  }

  const hs = roads.filter((r) => r.orient === 'h');
  const vs = roads.filter((r) => r.orient === 'v');
  ctx.fillStyle = 'rgba(255,228,94,0.75)';
  for (const r of hs) {
    const cy = (r.at + r.thick / 2) * T;
    for (let tx = 0; tx < map.width; tx++) {
      if (vs.some((v) => tx >= v.at && tx < v.at + v.thick)) continue;
      if (!asphalt(tx, r.at)) continue;
      ctx.fillRect(tx * T + 6, cy - 1, 20, 2);
    }
  }
  for (const r of vs) {
    const cx = (r.at + r.thick / 2) * T;
    for (let ty = 0; ty < map.height; ty++) {
      if (hs.some((h) => ty >= h.at && ty < h.at + h.thick)) continue;
      if (!asphalt(r.at, ty)) continue;
      ctx.fillRect(cx - 1, ty * T + 6, 2, 20);
    }
  }

  ctx.fillStyle = 'rgba(225,230,255,0.6)';
  const zebraV = (tx: number, count: number, ty: number) => {
    for (let i = 0; i < count; i++) if (!asphalt(tx + i, ty)) return;
    for (let x = tx * T + 2; x < (tx + count) * T - 4; x += 8) ctx.fillRect(x, ty * T + 4, 4, T - 8);
  };
  const zebraH = (tx: number, ty: number, count: number) => {
    for (let i = 0; i < count; i++) if (!asphalt(tx, ty + i)) return;
    for (let y = ty * T + 2; y < (ty + count) * T - 4; y += 8) ctx.fillRect(tx * T + 4, y, T - 8, 4);
  };
  for (const h of hs) {
    for (const v of vs) {
      zebraV(v.at, v.thick, h.at - 1);
      zebraV(v.at, v.thick, h.at + h.thick);
      zebraH(v.at - 1, h.at, h.thick);
      zebraH(v.at + v.thick, h.at, h.thick);
    }
  }

  for (const [mx, my] of manholes) {
    const cx = mx * T + T / 2;
    const cy = my * T + T / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#15101f';
    ctx.fill();
    ctx.strokeStyle = '#3a3560';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx + 6, cy);
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();
  }
}

/**
 * Ambient occlusion along the foot of every facade. A soft shadow where a building
 * meets the pavement is what stops it reading as a cut-out pasted on the ground.
 */
export function decorateGrounding(
  ctx: CanvasRenderingContext2D,
  buildings: GroundedBuilding[],
): void {
  const T = TILE_SIZE;
  const len = 14;
  for (const b of buildings) {
    const x = b.tx * T;
    const w = b.w * T;
    const y = (b.ty + b.h) * T;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, 'rgba(4,2,14,0.6)');
    g.addColorStop(0.45, 'rgba(4,2,14,0.24)');
    g.addColorStop(1, 'rgba(4,2,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, len);
    ctx.fillStyle = 'rgba(4,2,14,0.7)';
    ctx.fillRect(x, y, w, 1);
  }
}

export interface LitBuilding extends GroundedBuilding {
  kind: BuildingKind;
}

/**
 * Shopfront light spill. A lit ground floor throws a pool of its own light onto the
 * pavement in front of it, brightest at the glass and fading into the street, which is
 * what makes a night street read as inhabited rather than painted on (gridwright neon
 * checklist). The pool is clipped to walkable ground so it never bleeds onto a road or
 * into another building, and it is baked once with the rest of the ground.
 */
export function decorateLightSpill(
  ctx: CanvasRenderingContext2D,
  map: WorldMap,
  buildings: LitBuilding[],
): void {
  const T = TILE_SIZE;
  const reach = 36;

  for (const b of buildings) {
    const color = spillColor(b.kind, zoneFor(b.ty));
    if (color === null) continue;

    // Only the columns with walkable ground in front of the glass get any light.
    const front = b.ty + b.h;
    const clip = new Path2D();
    let any = false;
    for (let tx = b.tx; tx < b.tx + b.w; tx++) {
      let rows = 0;
      for (let ty = front; rows * T < reach && ty < map.height; ty++, rows++) {
        const k = map.kindAt(tx, ty);
        if (k !== 'pavement' && k !== 'door') break;
      }
      if (rows === 0) continue;
      any = true;
      clip.rect(tx * T, front * T, T, Math.min(reach, rows * T));
    }
    if (!any) continue;

    // Soft ends: the pool fades out sideways instead of stopping at the corner of the
    // facade, which would read as a painted rectangle.
    const y0 = front * T;
    const x0 = b.tx * T;
    const width = b.w * T;
    const fade = 24;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + reach);
    g.addColorStop(0, rgba(color, 0.5));
    g.addColorStop(0.25, rgba(color, 0.3));
    g.addColorStop(0.55, rgba(color, 0.12));
    g.addColorStop(1, rgba(color, 0));

    ctx.save();
    ctx.clip(clip);
    ctx.fillStyle = g;
    for (let x = 0; x < width; x += 4) {
      const edge = Math.min(x, width - 4 - x) / fade;
      const t = Math.min(1, Math.max(0, edge));
      ctx.globalAlpha = t * t * (3 - 2 * t);
      ctx.fillRect(x0 + x, y0, Math.min(4, width - x), reach);
    }
    ctx.restore();
  }
}
