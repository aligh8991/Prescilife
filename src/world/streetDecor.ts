import { TILE_SIZE, type WorldMap } from './WorldMap';

export interface RoadSpec {
  thick: number;
  pts: Array<[number, number]>;
}

type Pt = [number, number];

function centerLine(r: RoadSpec): Pt[] {
  const o = (r.thick % 2) / 2;
  return r.pts.map(([x, y]): Pt => [x + o, y + o]);
}

function distToLine(px: number, py: number, line: Pt[]): number {
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [x1, y1] = line[i]!;
    const [x2, y2] = line[i + 1]!;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    best = Math.min(best, Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)));
  }
  return best;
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

  const lines = roads.map(centerLine);
  ctx.fillStyle = 'rgba(255,228,94,0.75)';
  roads.forEach((road, ri) => {
    if (road.thick < 3) return;
    const line = lines[ri]!;
    let travelled = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [x1, y1] = line[i]!;
      const [x2, y2] = line[i + 1]!;
      const steps = Math.max(1, Math.ceil((Math.hypot(x2 - x1, y2 - y1) * T) / 4));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        travelled += 4;
        if (Math.floor(travelled / 12) % 2 !== 0) continue;
        if (!asphalt(Math.floor(px), Math.floor(py))) continue;
        let junction = false;
        for (let j = 0; j < roads.length; j++) {
          if (j !== ri && distToLine(px, py, lines[j]!) < roads[j]!.thick / 2 + 0.6) {
            junction = true;
            break;
          }
        }
        if (!junction) ctx.fillRect(px * T - 1, py * T - 1, 3, 3);
      }
    }
  });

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
