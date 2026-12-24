import { PROP_FOOT } from '../data/props';
import type { PropKind, TileKind } from './WorldMap';

export interface CityBuilding {
  tx: number;
  ty: number;
  w: number;
  h: number;
  kind?: string;
  /** Door column offset inside the building, when the entrance is a walkable door. */
  doorTx?: number;
}

export interface CityRoad {
  orient: 'h' | 'v';
  at: number;
  thick: number;
}

export interface CityLayout {
  width: number;
  height: number;
  tiles: TileKind[];
}

export interface CityProp {
  kind: PropKind;
  tx: number;
  ty: number;
}

export interface CityPropOptions {
  /** Props that are placed by hand first (fountain, noodle stand) and keep their ground. */
  fixed?: CityProp[];
  /** Tiles that must stay free: the player spawn and other points of interest. */
  keepClear?: Array<[number, number]>;
  roads?: CityRoad[];
  /** Tile the walkable area is measured from (the player spawn). */
  seed?: [number, number];
  /** The central square, furnished along its rim and left open in the middle. */
  plaza?: { x: number; y: number; w: number; h: number };
}

const WALKABLE = new Set<TileKind>(['pavement', 'asphalt', 'door']);

/**
 * Places street furniture the way a city does it. Lamps sit on the kerb line, evenly
 * spaced and staggered across the street; benches back onto a building wall; bins stand
 * beside lamps; vending machines and crates hug shopfronts; cars occupy the kerb lane.
 *
 * Every placement is checked against a flood fill, so no prop can ever cut a walkway.
 */
export function layoutCityProps(
  layout: CityLayout,
  buildings: CityBuilding[],
  opts: CityPropOptions = {},
): CityProp[] {
  const { width: W, height: H, tiles } = layout;
  const at = (tx: number, ty: number): TileKind | null =>
    tx < 0 || ty < 0 || tx >= W || ty >= H ? null : (tiles[ty * W + tx] ?? null);
  const paved = (tx: number, ty: number) => at(tx, ty) === 'pavement';
  const road = (tx: number, ty: number) => at(tx, ty) === 'asphalt';
  const walkable = (tx: number, ty: number) => {
    const k = at(tx, ty);
    return k !== null && WALKABLE.has(k);
  };

  const foot = (kind: PropKind): { w: number; h: number } => PROP_FOOT[kind] ?? { w: 1, h: 1 };
  const props: CityProp[] = [];
  const used = new Set<number>();
  const keep = new Set<number>((opts.keepClear ?? []).map(([x, y]) => y * W + x));

  // Every building has an entrance drawn at its base, so keep an apron in front of it
  // clear of street furniture even when the door itself is not a walkable tile.
  for (const b of buildings) {
    const bw = b.w * 32;
    const hasDoor = b.doorTx !== undefined;
    const doorW = hasDoor ? 64 : 24;
    const doorX = hasDoor ? b.doorTx! * 32 : Math.floor(bw / 2) - 12;
    const t0 = b.tx + Math.floor(doorX / 32);
    const t1 = b.tx + Math.floor((doorX + doorW - 1) / 32);
    const front = b.ty + b.h;
    for (let x = t0 - 1; x <= t1 + 1; x++) {
      for (let y = front; y <= front + 1; y++) {
        if (x >= 0 && y >= 0 && x < W && y < H) keep.add(y * W + x);
      }
    }
  }

  let taken = 0;
  let counted = false;
  const reserve = (kind: PropKind, tx: number, ty: number): void => {
    const f = foot(kind);
    for (let j = 0; j < f.h; j++) {
      for (let i = 0; i < f.w; i++) {
        const id = (ty + j) * W + tx + i;
        if (!used.has(id)) {
          used.add(id);
          if (counted && baseline.has(id)) taken++;
        }
      }
    }
  };

  for (const p of opts.fixed ?? []) {
    props.push(p);
    reserve(p.kind, p.tx, p.ty);
  }

  const nearDoor = (tx: number, ty: number): boolean => {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) if (at(tx + dx, ty + dy) === 'door') return true;
    }
    return false;
  };

  const solid = (tx: number, ty: number): boolean => {
    if (!walkable(tx, ty)) return false;
    return !used.has(ty * W + tx);
  };

  const freeAt = (tx: number, ty: number, block: Set<number>): boolean =>
    solid(tx, ty) && !block.has(ty * W + tx);

  /**
   * How much room you have to walk through a tile, i.e. the length of the longest
   * straight free run passing through it. A tile with a clearance of 1 is a pinch point
   * where the character sprite would visually clip the props on both sides.
   */
  const clearance = (tx: number, ty: number, block: Set<number>): number => {
    let h = 1;
    let v = 1;
    for (let i = 1; freeAt(tx + i, ty, block); i++) h++;
    for (let i = 1; freeAt(tx - i, ty, block); i++) h++;
    for (let i = 1; freeAt(tx, ty + i, block); i++) v++;
    for (let i = 1; freeAt(tx, ty - i, block); i++) v++;
    return Math.max(h, v);
  };

  // Clearance the walkways already have before any street furniture goes in, so a prop
  // is never allowed to squeeze a corridor narrower than it already was.
  const empty = new Set<number>();
  const baseClear = new Map<number, number>();
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      if (!solid(tx, ty)) continue;
      baseClear.set(ty * W + tx, clearance(tx, ty, empty));
    }
  }

  const flood = (block: Set<number>): Set<number> => {
    const [sx, sy] = opts.seed ?? [1, 1];
    let start = -1;
    outer: for (let r = 0; r < Math.max(W, H); r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = sx + dx;
          const y = sy + dy;
          if (solid(x, y) && !block.has(y * W + x)) {
            start = y * W + x;
            break outer;
          }
        }
      }
    }
    const seen = new Set<number>();
    if (start < 0) return seen;
    seen.add(start);
    const queue: number[] = [start];
    while (queue.length > 0) {
      const id = queue.pop()!;
      const x = id % W;
      const y = Math.floor(id / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (!solid(nx, ny)) continue;
        const nid = ny * W + nx;
        if (block.has(nid) || seen.has(nid)) continue;
        seen.add(nid);
        queue.push(nid);
      }
    }
    return seen;
  };

  // The walkable settlement the player can reach before any street furniture goes in.
  const baseline = flood(new Set<number>());
  counted = true;

  // Would blocking these tiles cut the reachable walkway in two?
  const keepsWalkable = (tilesToBlock: Array<[number, number]>): boolean => {
    const block = new Set<number>(tilesToBlock.map(([x, y]) => y * W + x));
    let blocked = 0;
    for (const id of block) if (baseline.has(id)) blocked++;
    const seen = flood(block);
    return seen.size >= baseline.size - taken - blocked;
  };

  // A prop may not create a pinch point: every walkway tile near it must still have at
  // least two tiles of clearance in some direction, otherwise the sprite clips the props
  // on both sides and the walk feels stuck.
  const keepsClearance = (tilesToBlock: Array<[number, number]>): boolean => {
    const block = new Set<number>(tilesToBlock.map(([x, y]) => y * W + x));
    const checked = new Set<number>();
    for (const [cx, cy] of tilesToBlock) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const id = y * W + x;
          if (checked.has(id) || !freeAt(x, y, block)) continue;
          checked.add(id);
          const want = Math.min(2, baseClear.get(id) ?? 1);
          if (clearance(x, y, block) < want) return false;
        }
      }
    }
    return true;
  };

  const canPlace = (kind: PropKind, tx: number, ty: number, onRoad = false): boolean => {
    const f = foot(kind);
    const cells: Array<[number, number]> = [];
    for (let j = 0; j < f.h; j++) {
      for (let i = 0; i < f.w; i++) {
        const x = tx + i;
        const y = ty + j;
        const k = at(x, y);
        if (k === null) return false;
        if (onRoad ? k !== 'asphalt' : k !== 'pavement') return false;
        const id = y * W + x;
        if (used.has(id) || keep.has(id)) return false;
        if (nearDoor(x, y)) return false;
        cells.push([x, y]);
      }
    }
    return keepsWalkable(cells) && keepsClearance(cells);
  };

  const put = (kind: PropKind, tx: number, ty: number, onRoad = false): boolean => {
    if (!canPlace(kind, tx, ty, onRoad)) return false;
    props.push({ kind, tx, ty });
    reserve(kind, tx, ty);
    return true;
  };

  const roads = opts.roads ?? [];
  const hs = roads.filter((r) => r.orient === 'h');
  const vs = roads.filter((r) => r.orient === 'v');

  // 1. Lamps: on the kerb, a fixed interval apart, staggered across the street.
  const lamps: Array<[number, number]> = [];
  const lampFar = (tx: number, ty: number) =>
    lamps.every(([lx, ly]) => Math.abs(lx - tx) + Math.abs(ly - ty) >= 4);
  for (const r of hs) {
    for (let x = 3; x < W - 3; x += 8) {
      for (const [y, offset] of [[r.at - 1, 0], [r.at + r.thick, 4]] as const) {
        const tx = x + offset;
        if (!paved(tx, y) || !road(tx, y + (y === r.at - 1 ? 1 : -1))) continue;
        if (!lampFar(tx, y)) continue;
        if (put('lamp', tx, y)) lamps.push([tx, y]);
      }
    }
  }
  for (const r of vs) {
    for (let y = 3; y < H - 3; y += 8) {
      for (const [x, offset] of [[r.at - 1, 0], [r.at + r.thick, 4]] as const) {
        const ty = y + offset;
        if (!paved(x, ty) || !road(x + (x === r.at - 1 ? 1 : -1), ty)) continue;
        if (!lampFar(x, ty)) continue;
        if (put('lamp', x, ty)) lamps.push([x, ty]);
      }
    }
  }

  // 2. Bins stand next to lamps, where litter is generated.
  lamps.forEach(([lx, ly], i) => {
    if (i % 3 !== 0) return;
    if (put('trash', lx + 1, ly)) return;
    if (put('trash', lx - 1, ly)) return;
    put('trash', lx, ly + 1);
  });

  // 3. Benches back onto a building wall, spaced along the block.
  const placedBenches: Array<[number, number]> = [];
  const farFromBenches = (tx: number, ty: number) =>
    placedBenches.every(([bx, by]) => Math.abs(bx - tx) + Math.abs(by - ty) >= 9);
  for (const b of buildings) {
    if (placedBenches.length >= 9) break;
    const front = b.ty + b.h;
    if (!paved(b.tx, front)) continue;
    for (let x = b.tx + 1; x + 1 < b.tx + b.w; x++) {
      if (!farFromBenches(x, front)) continue;
      const backed = at(x, front - 1) === 'wall' || at(x + 1, front - 1) === 'wall';
      if (!backed) continue;
      if (put('bench', x, front)) {
        placedBenches.push([x, front]);
        break;
      }
    }
  }

  // 4. Vending machines and crates hug shopfronts, one per building at most.
  let vending = 0;
  let crates = 0;
  for (const b of buildings) {
    const front = b.ty + b.h;
    for (const x of [b.tx + 1, b.tx + b.w - 2, b.tx, b.tx + b.w - 1]) {
      if (vending >= 8) break;
      if (at(x, front - 1) !== 'wall') continue;
      if (put('vending', x, front)) {
        vending++;
        break;
      }
    }
    if (crates >= 6) continue;
    if (b.ty < 34) continue;
    const kind = b.kind ?? '';
    if (kind !== 'pawn' && kind !== 'arcade' && kind !== 'noodle') continue;
    for (const x of [b.tx + b.w - 2, b.tx + 1, b.tx + b.w - 1, b.tx]) {
      if (at(x, front - 1) !== 'wall') continue;
      if (put('crates', x, front)) {
        crates++;
        break;
      }
    }
  }

  // 5. Parked cars in the kerb lane, clear of the junctions.
  let cars = 0;
  for (const r of hs) {
    for (let x = 5; x < W - 8; x += 12) {
      if (cars >= 8) break;
      if (vs.some((v) => x >= v.at - 4 && x <= v.at + v.thick + 4)) continue;
      for (const y of [r.at, r.at + r.thick - 1]) {
        if (put('car', x, y, true)) {
          cars++;
          break;
        }
      }
    }
  }

  // 6. Plaza seating: chairs gathered around the fountain in an even ring, the way a
  // public square is furnished around its centrepiece.
  const fountain = props.find((p) => p.kind === 'fountain');
  if (fountain) {
    const fx = fountain.tx;
    const fy = fountain.ty;
    const seats: Array<[number, number]> = [];
    for (const [dx, dy] of [[-1, -3], [1, -3], [-1, 4], [1, 4]] as const) seats.push([fx + dx, fy + dy]);
    for (const [dx, dy] of [[-3, 0], [-3, 2], [4, 0], [4, 2]] as const) seats.push([fx + dx, fy + dy]);
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 4], [2, 4]] as const) seats.push([fx + dx, fy + dy]);
    for (const [x, y] of seats) put('chair', x, y);
  }

  // 7. Plaza edges: planters and benches line the rim of the square, spaced with gaps
  // and never crossing a corner, so the middle stays open for the fountain and crowd.
  const plaza = opts.plaza;
  if (plaza) {
    const left = plaza.x;
    const right = plaza.x + plaza.w - 1;
    const top = plaza.y;
    const bottom = plaza.y + plaza.h - 1;
    for (let x = left; x <= right; x++) {
      if ((x - left) % 4 === 3) continue;
      for (const y of [top, bottom]) {
        if ((x - left) % 2 === 0) put('planter', x, y);
        else put('bench', x, y);
      }
    }
    for (let y = top + 1; y < bottom; y++) {
      if ((y - top) % 4 === 3) continue;
      for (const x of [left, right]) put('planter', x, y);
    }
  }

  return props;
}
