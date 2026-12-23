import { drawAsphaltFancy, drawPavementFancy } from '../art/tiles/street';
import { drawDoor } from '../art/tiles/interior';
import { drawWallPanel } from '../art/tiles/tiles';
import type { PixelBuffer } from '../art/primitives/PixelBuffer';
import { TILE_SIZE, type TileKind, type WorldMap } from './WorldMap';

export interface TileMaker {
  variants: number;
  draw: (seed: number) => PixelBuffer;
}

export type TileMakers = Partial<Record<TileKind, TileMaker>>;

export const STREET_MAKERS: TileMakers = {
  asphalt: { variants: 12, draw: drawAsphaltFancy },
  pavement: { variants: 10, draw: drawPavementFancy },
  wall: { variants: 1, draw: drawWallPanel },
  door: { variants: 1, draw: drawDoor },
};

export function bakeGround(
  map: WorldMap,
  makers: TileMakers = STREET_MAKERS,
  decorate?: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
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
      const maker = makers[kind];
      if (!maker) continue;
      const variant = (((tx * 73856093) ^ (ty * 19349663)) >>> 0) % maker.variants;
      const key = `${kind}:${variant}`;
      let tile = tileCanvases.get(key);
      if (!tile) {
        tile = maker.draw(variant + 1).toCanvas();
        tileCanvases.set(key, tile);
      }
      ctx.drawImage(tile, tx * TILE_SIZE, ty * TILE_SIZE);
    }
  }
  decorate?.(ctx);
  return canvas;
}
