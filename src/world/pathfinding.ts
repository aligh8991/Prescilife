import type { TileCoord, WorldMap } from './WorldMap';

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function nearestWalkable(map: WorldMap, target: TileCoord, maxRadius: number): TileCoord | null {
  let best: TileCoord | null = null;
  let bestDist = Infinity;
  for (let dy = -maxRadius; dy <= maxRadius; dy++) {
    for (let dx = -maxRadius; dx <= maxRadius; dx++) {
      const tx = target.tx + dx;
      const ty = target.ty + dy;
      if (map.isSolid(tx, ty)) continue;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = { tx, ty };
      }
    }
  }
  return best;
}

export function findPath(map: WorldMap, from: TileCoord, to: TileCoord): TileCoord[] | null {
  let goal = to;
  if (map.isSolid(goal.tx, goal.ty)) {
    const near = nearestWalkable(map, to, 3);
    if (!near) return null;
    goal = near;
  }

  const W = map.width;
  const key = (t: TileCoord) => t.ty * W + t.tx;
  const cost = new Map<number, number>([[key(from), 0]]);
  const parent = new Map<number, number>();
  const closed = new Set<number>();
  const open: TileCoord[] = [from];
  const h = (t: TileCoord) => Math.abs(t.tx - goal.tx) + Math.abs(t.ty - goal.ty);

  while (open.length > 0) {
    let bestIndex = 0;
    let bestF = Infinity;
    for (let i = 0; i < open.length; i++) {
      const t = open[i]!;
      const f = cost.get(key(t))! + h(t);
      if (f < bestF) {
        bestF = f;
        bestIndex = i;
      }
    }
    const cur = open.splice(bestIndex, 1)[0]!;
    const ck = key(cur);

    if (cur.tx === goal.tx && cur.ty === goal.ty) {
      const path: TileCoord[] = [];
      let k = ck;
      const startKey = key(from);
      while (k !== startKey) {
        path.push({ tx: k % W, ty: Math.floor(k / W) });
        k = parent.get(k)!;
      }
      return path.reverse();
    }

    closed.add(ck);
    for (const [dx, dy] of DIRS) {
      const next = { tx: cur.tx + dx, ty: cur.ty + dy };
      if (map.isSolid(next.tx, next.ty)) continue;
      const nk = key(next);
      if (closed.has(nk)) continue;
      const ng = cost.get(ck)! + 1;
      const known = cost.get(nk);
      if (known === undefined || ng < known) {
        cost.set(nk, ng);
        parent.set(nk, ck);
        if (!open.some((o) => key(o) === nk)) open.push(next);
      }
    }
  }
  return null;
}
