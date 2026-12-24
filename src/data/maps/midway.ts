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

// Only two covers, both on the central avenue.
export const MIDWAY_MANHOLES: Array<[number, number]> = [
  [14, 29],
  [66, 29],
];

// Central plaza: the middle avenue stops here so the square is one open block.
const PLAZA = { x: 27, y: 15, w: 24, h: 12 };

// Four city blocks across (x 1-17, 21-37, 42-58, 62-78), separated by the vertical roads.
// kind, left tile, bottom row, width, height, optional door offset.
type BuildingRow = [BuildingKind, number, number, number, number, number?];
const BUILDINGS: BuildingRow[] = [
  // North: corporate glass towers, residential towers and hotels.
  ['corp', 1, 9, 6, 9],
  ['tower', 8, 9, 5, 9],
  ['apartment', 14, 9, 4, 6],
  ['corp', 21, 9, 7, 9],
  ['hotel', 29, 9, 6, 7],
  ['hotel', 44, 9, 7, 8],
  ['corp', 52, 9, 6, 9],
  ['tower', 62, 9, 6, 9],
  ['corp', 69, 9, 7, 8],
  // Middle: home and shops flanking the plaza.
  ['apartment', 2, 24, 8, 6, 3],
  ['store', 11, 24, 5, 5],
  ['arcade', 63, 24, 7, 6],
  ['clinic', 71, 24, 6, 6],
  ['hotel', 21, 25, 5, 7],
  ['store', 52, 25, 6, 7],
  // South, front rank (faces the back alley).
  ['noodle', 1, 36, 6, 5],
  ['pawn', 8, 36, 5, 5],
  ['store', 14, 36, 4, 5],
  ['apartment', 21, 36, 7, 5],
  ['arcade', 29, 36, 6, 5],
  ['hotel', 42, 36, 7, 5],
  ['store', 50, 36, 5, 5],
  // South, back rank (faces the south street) and the east slum towers.
  ['arcade', 1, 43, 6, 5],
  ['clinic', 8, 43, 5, 5],
  ['pawn', 14, 43, 4, 5],
  ['noodle', 21, 43, 6, 5],
  ['store', 28, 43, 5, 5],
  ['pawn', 34, 43, 4, 5],
  ['pawn', 42, 43, 5, 5],
  ['arcade', 48, 43, 6, 5],
  ['noodle', 55, 43, 4, 5],
  ['tower', 62, 43, 5, 9],
  ['apartment', 68, 43, 5, 7],
  ['clinic', 74, 43, 4, 6],
  // Gates at the north and south ends of the central avenue.
  ['gate', 36, 3, 8, 3],
  ['gate', 36, 50, 8, 3],
];

type PropRow = [PropKind, number, number];
const PROPS: PropRow[] = [
  ['stand', 28, 20],
  ['fountain', 39, 21],
  ['bench', 35, 22],
  ['bench', 43, 22],
  ['bench', 36, 25],
  ['bench', 41, 25],
  ['bench', 33, 18],
  ['bench', 45, 18],
  ['bench', 2, 44],
  ['bench', 66, 26],
  ['bench', 74, 44],
  ['bench', 4, 17],
  ['bench', 12, 17],
  ['bench', 66, 16],
  ['bench', 74, 17],
  ['vending', 31, 23],
  ['vending', 48, 23],
  ['vending', 30, 18],
  ['vending', 48, 18],
  ['vending', 12, 26],
  ['vending', 70, 26],
  ['vending', 30, 44],
  ['lamp', 6, 11],
  ['lamp', 28, 11],
  ['lamp', 48, 11],
  ['lamp', 70, 11],
  ['lamp', 6, 16],
  ['lamp', 70, 16],
  ['lamp', 30, 16],
  ['lamp', 47, 16],
  ['lamp', 30, 24],
  ['lamp', 47, 24],
  ['lamp', 8, 26],
  ['lamp', 27, 26],
  ['lamp', 48, 26],
  ['lamp', 73, 26],
  ['lamp', 8, 44],
  ['lamp', 28, 44],
  ['lamp', 48, 44],
  ['lamp', 70, 44],
  ['lamp', 10, 38],
  ['lamp', 31, 38],
  ['lamp', 52, 38],
  ['lamp', 73, 38],
  ['car', 10, 30],
  ['car', 26, 30],
  ['car', 51, 30],
  ['car', 67, 30],
  ['car', 24, 47],
  ['car', 52, 47],
  ['car', 68, 47],
  ['car', 12, 13],
  ['car', 45, 13],
  ['trash', 15, 44],
  ['trash', 35, 26],
  ['trash', 44, 26],
  ['trash', 62, 44],
  ['trash', 9, 16],
  ['trash', 65, 33],
  ['trash', 76, 34],
  ['trash', 22, 38],
  ['crates', 14, 26],
  ['crates', 45, 44],
  ['crates', 77, 26],
  ['crates', 23, 16],
  ['crates', 64, 32],
  ['crates', 69, 34],
  ['crates', 74, 32],
  ['crates', 72, 16],
  ['crates', 55, 38],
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
  fill(PLAZA.x, PLAZA.y, PLAZA.w, PLAZA.h, 'pavement');
  fill(0, 0, W, 1, 'wall');
  fill(0, H - 1, W, 1, 'wall');
  fill(0, 0, 1, H, 'wall');
  fill(W - 1, 0, 1, H, 'wall');

  const buildings: BuildingPlacement[] = [];
  for (const [kind, x, yb, w, h, doorTx] of BUILDINGS) {
    const ty = yb - h + 1;
    fill(x, ty, w, h, 'wall');
    if (doorTx !== undefined) fill(x + doorTx, yb, 2, 1, 'door');
    buildings.push({ kind, tx: x, ty, w, h, doorTx });
  }

  const props: PropPlacement[] = [];
  for (const [kind, tx, ty] of PROPS) {
    const foot = PROP_FOOT[kind] ?? { w: 1, h: 1 };
    props.push({ kind, tx, ty, solid: true });
    for (let j = 0; j < foot.h; j++) {
      for (let i = 0; i < foot.w; i++) {
        if (i > 0 || j > 0) props.push({ kind: 'block', tx: tx + i, ty: ty + j, solid: true });
      }
    }
  }

  return { map: new WorldMap(W, H, tiles, props), buildings };
}
