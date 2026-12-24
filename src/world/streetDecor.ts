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
