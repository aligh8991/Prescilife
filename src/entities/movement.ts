import { TILE_SIZE, type WorldMap } from '../world/WorldMap';

// Matches the visible torso width so the character never sinks into a prop.
const HALF_WIDTH = 7;
const DEPTH = 6;

export interface Position {
  x: number;
  y: number;
}

function blocked(map: WorldMap, x: number, y: number): boolean {
  const x0 = Math.floor((x - HALF_WIDTH) / TILE_SIZE);
  const x1 = Math.floor((x + HALF_WIDTH - 0.01) / TILE_SIZE);
  const y0 = Math.floor((y - DEPTH) / TILE_SIZE);
  const y1 = Math.floor((y - 0.01) / TILE_SIZE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (map.isSolid(tx, ty)) return true;
    }
  }
  return false;
}

export function moveWithCollision(map: WorldMap, pos: Position, dx: number, dy: number): void {
  if (!blocked(map, pos.x + dx, pos.y)) pos.x += dx;
  if (!blocked(map, pos.x, pos.y + dy)) pos.y += dy;
}
