import type { Application, Container } from 'pixi.js';
import { TILE_SIZE, type TileCoord } from '../world/WorldMap';

const clampAxis = (pos: number, view: number, size: number): number =>
  size <= view ? size / 2 : Math.min(Math.max(pos, view / 2), size - view / 2);

export function pixelScale(
  app: Application,
  tilesHigh: number,
  availableHeight: number = app.screen.height,
): number {
  const res = app.renderer.resolution;
  const device = Math.max(1, Math.floor((availableHeight * res) / (TILE_SIZE * tilesHigh)));
  return device / res;
}

export function followCamera(
  app: Application,
  world: Container,
  scale: number,
  fx: number,
  fy: number,
  mapW: number,
  mapH: number,
  bottomInset = 0,
): void {
  const res = app.renderer.resolution;
  const w = app.screen.width;
  const h = app.screen.height - bottomInset;
  const cx = clampAxis(fx, w / scale, mapW);
  const cy = clampAxis(fy, h / scale, mapH);
  world.position.set(Math.round((w / 2 - cx * scale) * res) / res, Math.round((h / 2 - cy * scale) * res) / res);
}

export function screenToTile(world: Container, scale: number, gx: number, gy: number): TileCoord {
  return {
    tx: Math.floor((gx - world.x) / scale / TILE_SIZE),
    ty: Math.floor((gy - world.y) / scale / TILE_SIZE),
  };
}
