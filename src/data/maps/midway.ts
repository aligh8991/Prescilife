import type { BuildingKind } from '../../art/buildings/building';
import type { RoadSpec } from '../../world/streetDecor';
import { WorldMap, type PropKind, type PropPlacement, type TileKind } from '../../world/WorldMap';
import { PROP_FOOT } from '../props';

export interface BuildingPlacement {
  kind: BuildingKind;
  tx: number;
  ty: number;
  w: number;
  h: number;
  doorTx?: number;
}

export const MIDWAY_ROADS: RoadSpec[] = [
  { orient: 'h', at: 12, thick: 3 },
  { orient: 'h', at: 27, thick: 4 },
  { orient: 'h', at: 45, thick: 3 },
  { orient: 'v', at: 18, thick: 3 },
  { orient: 'v', at: 38, thick: 4 },
  { orient: 'v', at: 59, thick: 3 },
];

export const MIDWAY_MANHOLES: Array<[number, number]> = [
  [14, 29],
  [46, 28],
  [66, 29],
  [30, 13],
  [70, 46],
  [8, 46],
];

export function createMidway(): { map: WorldMap; buildings: BuildingPlacement[] } {
  const W = 80;
  const H = 52;
  const tiles: TileKind[] = new Array<TileKind>(W * H).fill('pavement');
  const fill = (x: number, y: number, w: number, h: number, kind: TileKind) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tiles[(y + j) * W + x + i] = kind;
  };

  for (const r of MIDWAY_ROADS) {
    if (r.orient === 'h') fill(0, r.at, W, r.thick, 'asphalt');
  }
  for (const r of MIDWAY_ROADS) {
    if (r.orient === 'v') fill(r.at, 0, r.thick, H, 'asphalt');
  }
  fill(23, 17, 34, 8, 'pavement');
  fill(0, 0, W, 1, 'wall');
  fill(0, H - 1, W, 1, 'wall');
  fill(0, 0, 1, H, 'wall');
  fill(W - 1, 0, 1, H, 'wall');

  const buildings: BuildingPlacement[] = [];
  const add = (kind: BuildingKind, x: number, yb: number, w: number, h: number, doorTx?: number) => {
    const ty = yb - h + 1;
    fill(x, ty, w, h, 'wall');
    if (doorTx !== undefined) fill(x + doorTx, yb, 2, 1, 'door');
    buildings.push({ kind, tx: x, ty, w, h, doorTx });
  };

  add('corp', 2, 9, 7, 9);
  add('hotel', 9, 9, 6, 7);
  add('tower', 24, 9, 6, 9);
  add('corp', 31, 9, 5, 8);
  add('hotel', 45, 9, 7, 8);
  add('corp', 52, 9, 5, 9);
  add('tower', 65, 9, 6, 9);
  add('apartment', 71, 9, 7, 7);

  add('apartment', 2, 24, 8, 6, 3);
  add('store', 10, 24, 5, 5);
  add('arcade', 65, 24, 7, 6);
  add('clinic', 72, 24, 6, 6);

  add('noodle', 2, 42, 6, 6);
  add('pawn', 8, 42, 6, 6);
  add('apartment', 24, 42, 6, 7);
  add('store', 30, 42, 5, 5);
  add('hotel', 45, 42, 6, 7);
  add('pawn', 51, 42, 5, 6);
  add('tower', 65, 42, 5, 9);
  add('clinic', 70, 42, 6, 6);

  add('gate', 36, 3, 8, 3);
  add('gate', 36, 50, 8, 3);

  const props: PropPlacement[] = [];
  const addProp = (kind: PropKind, tx: number, ty: number) => {
    const foot = PROP_FOOT[kind] ?? { w: 1, h: 1 };
    props.push({ kind, tx, ty, solid: true });
    for (let j = 0; j < foot.h; j++) {
      for (let i = 0; i < foot.w; i++) {
        if (i > 0 || j > 0) props.push({ kind: 'block', tx: tx + i, ty: ty + j, solid: true });
      }
    }
  };

  addProp('stand', 28, 20);
  addProp('fountain', 39, 20);
  for (const [x, y] of [[26, 22], [50, 22], [3, 44], [66, 26], [74, 44]] as const) addProp('bench', x, y);
  for (const [x, y] of [[33, 21], [46, 21], [12, 26], [70, 26], [30, 44]] as const) addProp('vending', x, y);
  for (const x of [6, 28, 48, 70]) {
    addProp('lamp', x, 11);
    addProp('lamp', x, 16);
    addProp('lamp', x, 32);
  }
  for (const x of [8, 27, 48, 73]) addProp('lamp', x, 26);
  for (const x of [8, 28, 48, 70]) addProp('lamp', x, 44);
  for (const [x, y] of [[10, 30], [26, 30], [51, 30], [67, 30], [24, 47], [52, 47], [68, 47]] as const) addProp('car', x, y);
  for (const [x, y] of [[15, 44], [35, 26], [44, 26], [62, 44], [9, 16]] as const) addProp('trash', x, y);
  for (const [x, y] of [[14, 26], [45, 44], [77, 26], [30, 16], [64, 32]] as const) addProp('crates', x, y);

  return { map: new WorldMap(W, H, tiles, props), buildings };
}
