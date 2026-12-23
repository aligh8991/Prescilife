import { drawAsphalt, drawPavement, drawWallPanel } from '../art/tiles/tiles';
import type { PixelBuffer } from '../art/primitives/PixelBuffer';
import { TILE_SIZE, type TileKind, type WorldMap } from './WorldMap';

const VARIANTS: Record<TileKind, number> = { asphalt: 4, pavement: 2, wall: 1 };
const MAKERS: Record<TileKind, (seed: number) => PixelBuffer> = {
  asphalt: drawAsphalt,
  pavement: drawPavement,
  wall: drawWallPanel,
};

export function bakeGround(map: WorldMap): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = map.pixelWidth;
  canvas.height = map.pixelHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const tileCanvases = new Map<string, HTMLCanvasElement>();

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const kind = map.kindAt(tx, ty);
      if (!kind) continue;
      const variant = (((tx * 73856093) ^ (ty * 19349663)) >>> 0) % VARIANTS[kind];
      const key = `${kind}:${variant}`;
      let tile = tileCanvases.get(key);
      if (!tile) {
        tile = MAKERS[kind](variant + 1).toCanvas();
        tileCanvases.set(key, tile);
      }
      ctx.drawImage(tile, tx * TILE_SIZE, ty * TILE_SIZE);
    }
  }
  return canvas;
}
