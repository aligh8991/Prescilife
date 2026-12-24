import type { BuildingKind } from '../../art/buildings/building';
import { NPCS } from '../npcs';
import type { RoadSpec } from '../../world/streetDecor';
import { layoutCityProps, type CityProp } from '../../world/cityProps';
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

// Street covers were removed to keep the roads clean.
export const MIDWAY_MANHOLES: Array<[number, number]> = [];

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

// Set pieces placed by hand: the noodle stand and the plaza fountain. Everything else
// on the street is positioned by layoutCityProps so it follows city rules.
type PropRow = [PropKind, number, number];
const SPECIAL: PropRow[] = [
  ['stand', 28, 20],
  ['fountain', 39, 21],
];

// Points that must stay clear of street furniture: the spawn and where NPCs stand.
const KEEP_CLEAR: Array<[number, number]> = [[6, 25]];
for (const npc of NPCS) {
  for (const entry of npc.schedule) {
    KEEP_CLEAR.push([entry.spot.tx, entry.spot.ty]);
    for (const p of entry.patrol ?? []) KEEP_CLEAR.push([p.tx, p.ty]);
  }
}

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

  const fixed: CityProp[] = SPECIAL.map(([kind, tx, ty]) => ({ kind, tx, ty }));
  const placed = layoutCityProps(
    { width: W, height: H, tiles },
    buildings,
    { fixed, keepClear: KEEP_CLEAR, roads: MIDWAY_ROADS, seed: [6, 25], plaza: PLAZA },
  );

  const props: PropPlacement[] = [];
  for (const p of placed) {
    const foot = PROP_FOOT[p.kind] ?? { w: 1, h: 1 };
    props.push({ kind: p.kind, tx: p.tx, ty: p.ty, solid: true });
    for (let j = 0; j < foot.h; j++) {
      for (let i = 0; i < foot.w; i++) {
        if (i > 0 || j > 0) props.push({ kind: 'block', tx: p.tx + i, ty: p.ty + j, solid: true });
      }
    }
  }

  return { map: new WorldMap(W, H, tiles, props), buildings };
}
