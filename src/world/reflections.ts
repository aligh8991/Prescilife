import { planSigns } from '../art/buildings/signPlan';
import { signAccents, zoneFor, type BuildingKind } from '../art/buildings/building';
import { TILE_SIZE, type PropPlacement, type WorldMap } from './WorldMap';

// Wet asphalt doubles the neon of the city: every street level sign and lamp
// smears a soft vertical streak down onto the road beneath it. The streaks are
// baked into the ground canvas, so they cost nothing at runtime.

export interface ReflectBuilding {
  kind: BuildingKind;
  tx: number;
  ty: number;
  w: number;
  h: number;
}

const LAMP_COLOR = 0xffe9a0;
const PUDDLE_COLOR = 0x5a4ab0;

function rgba(rgb: number, alpha: number): string {
  const r = (rgb >> 16) & 255;
  const g = (rgb >> 8) & 255;
  const b = rgb & 255;
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/** Paints one vertical reflection band, clipped to the ground it falls on. */
function streak(
  ctx: CanvasRenderingContext2D,
  map: WorldMap,
  x: number,
  w: number,
  y0: number,
  len: number,
  color: number,
  alpha: number,
  ripples: number,
): void {
  const T = TILE_SIZE;
  const left = Math.max(0, Math.floor(x / T));
  const right = Math.min(map.width - 1, Math.floor((x + w - 1) / T));
  const top = Math.max(0, Math.floor(y0 / T));
  const bottom = Math.min(map.height - 1, Math.floor((y0 + len) / T));
  const edge = Math.max(2, Math.min(5, Math.round(w * 0.28)));

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      const ground = map.kindAt(tx, ty);
      if (ground !== 'asphalt' && ground !== 'pavement' && ground !== 'door') continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(tx * T, ty * T, T, T);
      ctx.clip();

      const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
      g.addColorStop(0, rgba(color, alpha));
      g.addColorStop(0.35, rgba(color, alpha * 0.62));
      g.addColorStop(0.7, rgba(color, alpha * 0.24));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;

      // Fade the band out towards its sides so it smears instead of sitting as a
      // hard-edged rectangle on the road.
      for (let px = Math.floor(x); px < x + w; px++) {
        const d = Math.min(px - x, x + w - 1 - px);
        ctx.globalAlpha = Math.min(1, (d + 1) / edge);
        ctx.fillRect(px, y0, 1, len);
      }

      ctx.globalAlpha = 1;
      for (let i = 0; i < ripples; i++) {
        const ry = y0 + ((i + 0.5) / ripples) * len + (i % 2 === 0 ? 1 : -1);
        if (ry < ty * T || ry >= (ty + 1) * T) continue;
        const fade = 1 - (ry - y0) / len;
        ctx.fillStyle = rgba(color, alpha * 0.55 * fade);
        ctx.fillRect(x + 1, ry, w - 2, 1);
      }
      ctx.restore();
    }
  }
}

/** Broad damp patches so the road never reads as dry tarmac with stripes on it. */
function damp(ctx: CanvasRenderingContext2D, map: WorldMap, seed: number): void {
  const T = TILE_SIZE;
  let s = seed >>> 0 || 1;
  const rand = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const ground = map.kindAt(tx, ty);
      if (ground !== 'asphalt' && ground !== 'pavement' && ground !== 'door') continue;
      if (rand() > 0.34) continue;
      const cx = tx * T + rand() * T;
      const cy = ty * T + rand() * T;
      const rx = 10 + rand() * 22;
      const ry = 4 + rand() * 7;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      g.addColorStop(0, rgba(PUDDLE_COLOR, 0.16));
      g.addColorStop(0.6, rgba(PUDDLE_COLOR, 0.07));
      g.addColorStop(1, rgba(PUDDLE_COLOR, 0));
      ctx.save();
      ctx.beginPath();
      ctx.rect(tx * T, ty * T, T, T);
      ctx.clip();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
  }
}

export function decorateReflections(
  ctx: CanvasRenderingContext2D,
  map: WorldMap,
  buildings: ReflectBuilding[],
  props: PropPlacement[],
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const b of buildings) {
    if (b.kind === 'gate') continue;
    const H = b.h * 32;
    const baseY = (b.ty + b.h) * TILE_SIZE;
    const [a1, a2] = signAccents(b.kind, zoneFor(b.ty));
    const signs = planSigns({ kind: b.kind, w: b.w, h: b.h, seed: b.tx * 7 + b.ty * 13 }, a1, a2);
    for (const sign of signs) {
      // Only signage on the lower floors actually reaches the street.
      if (sign.y + sign.h < H - 104) continue;
      const len = Math.min(112, 64 + sign.h * 1.6);
      streak(
        ctx,
        map,
        b.tx * TILE_SIZE + sign.x,
        sign.w,
        baseY,
        len,
        sign.color,
        sign.role === 'ad' ? 0.14 : 0.24,
        4,
      );
    }
  }

  for (const p of props) {
    const x = p.tx * TILE_SIZE;
    const y = (p.ty + 1) * TILE_SIZE;
    if (p.kind === 'lamp') {
      streak(ctx, map, x + 8, 16, y, 44, LAMP_COLOR, 0.14, 2);
    } else if (p.kind === 'vending') {
      streak(ctx, map, x + 6, 20, y, 36, 0xff4ad8, 0.12, 2);
    } else if (p.kind === 'stand') {
      streak(ctx, map, x + 8, 18, y, 40, 0xffb36a, 0.1, 2);
    }
  }

  damp(ctx, map, 0x9e37);
  ctx.restore();
}
