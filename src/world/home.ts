import { drawCityWindow, drawDoor, drawRoomFloor, drawRoomWall, drawWallPiece } from '../art/tiles/interior';
import { FURNITURE, type FurnitureKind } from '../data/furniture';
import type { HomeItem, HomeLayout } from '../save/saveGame';
import type { TileMakers } from './groundRenderer';
import { WorldMap, type PropPlacement, type TileCoord, type TileKind } from './WorldMap';

export const ROOM_W = 12;
export const ROOM_H = 9;
export const DOOR_TX = 5;

export function buildRoomMap(home: HomeLayout): WorldMap {
  const tiles: TileKind[] = [];
  for (let ty = 0; ty < ROOM_H; ty++) {
    for (let tx = 0; tx < ROOM_W; tx++) {
      const wall = ty <= 1 || tx === 0 || tx === ROOM_W - 1 || ty === ROOM_H - 1;
      tiles.push(wall ? 'roomwall' : 'floor');
    }
  }
  tiles[(ROOM_H - 1) * ROOM_W + DOOR_TX] = 'door';
  tiles[(ROOM_H - 1) * ROOM_W + DOOR_TX + 1] = 'door';

  const props: PropPlacement[] = [];
  for (const item of home.items) {
    const def = FURNITURE[item.kind];
    if (def.placement !== 'floor') continue;
    for (let j = 0; j < def.fh; j++) {
      for (let i = 0; i < def.fw; i++) {
        props.push({ kind: 'block', tx: item.tx + i, ty: item.ty + j, solid: true });
      }
    }
  }
  return new WorldMap(ROOM_W, ROOM_H, tiles, props);
}

export function roomMakers(home: HomeLayout): TileMakers {
  return {
    floor: { variants: 2, draw: (seed) => drawRoomFloor(home.floorStyle, home.floorColor, seed) },
    roomwall: { variants: 1, draw: (seed) => drawRoomWall(home.wallColor, seed) },
    door: { variants: 1, draw: drawDoor },
  };
}

// Paints the walls as large two-tile pieces (instead of one tile repeating), then the city windows.
export function decorateRoom(ctx: CanvasRenderingContext2D, home: HomeLayout): void {
  const style = home.wallStyle ?? 0;
  let n = 0;
  const piece = (x: number, y: number, w: number, h: number) => {
    ctx.drawImage(drawWallPiece(home.wallColor, ++n, style, w, h).toCanvas(), x, y);
  };
  const bottom = (ROOM_H - 1) * 32;

  for (let x = 0; x < ROOM_W * 32; x += 64) piece(x, 0, 64, 64);
  // Side walls are one continuous run from the back wall to the floor so the
  // brick course and the neon skirting read as a single connected surface.
  piece(0, 64, 32, bottom - 64);
  piece((ROOM_W - 1) * 32, 64, 32, bottom - 64);
  piece(0, bottom, 64, 32);
  piece(64, bottom, 64, 32);
  piece(128, bottom, 32, 32);
  piece((DOOR_TX + 2) * 32, bottom, 32, 32);
  piece(256, bottom, 64, 32);
  piece(320, bottom, 64, 32);

  [40, 168, 296].forEach((x, i) => ctx.drawImage(drawCityWindow(i + 1).toCanvas(), x, 3));
}

const covers = (item: HomeItem, tx: number, ty: number): boolean => {
  const d = FURNITURE[item.kind];
  return tx >= item.tx && tx < item.tx + d.fw && ty >= item.ty && ty < item.ty + d.fh;
};

export function itemAt(home: HomeLayout, tx: number, ty: number): HomeItem | null {
  let rug: HomeItem | null = null;
  for (let i = home.items.length - 1; i >= 0; i--) {
    const item = home.items[i]!;
    if (!covers(item, tx, ty)) continue;
    if (FURNITURE[item.kind].placement === 'rug') rug ??= item;
    else return item;
  }
  return rug;
}

const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;

export function canPlace(
  home: HomeLayout,
  kind: FurnitureKind,
  tx: number,
  ty: number,
  ignoreId: string | null,
  player: TileCoord | null,
): boolean {
  const def = FURNITURE[kind];
  if (def.placement === 'wall') {
    if (ty !== 1 || tx < 1 || tx + def.fw > ROOM_W - 1) return false;
  } else if (tx < 1 || ty < 2 || tx + def.fw > ROOM_W - 1 || ty + def.fh > ROOM_H - 1) {
    return false;
  }
  for (const other of home.items) {
    if (other.id === ignoreId) continue;
    const od = FURNITURE[other.kind];
    if (od.placement !== def.placement) continue;
    if (overlap(tx, ty, def.fw, def.fh, other.tx, other.ty, od.fw, od.fh)) return false;
  }
  if (def.placement === 'floor') {
    if (overlap(tx, ty, def.fw, def.fh, DOOR_TX, ROOM_H - 2, 2, 1)) return false;
    if (player && overlap(tx, ty, def.fw, def.fh, player.tx, player.ty, 1, 1)) return false;
  }
  return true;
}
