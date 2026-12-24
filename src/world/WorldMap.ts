export const TILE_SIZE = 32;

export type TileKind = 'asphalt' | 'pavement' | 'wall' | 'door' | 'floor' | 'roomwall';
export type PropKind =
  | 'vending'
  | 'sign'
  | 'block'
  | 'stand'
  | 'bench'
  | 'lamp'
  | 'fountain'
  | 'car'
  | 'trash'
  | 'crates'
  | 'chair'
  | 'planter';

export interface TileCoord {
  tx: number;
  ty: number;
}

export interface PropPlacement {
  kind: PropKind;
  tx: number;
  ty: number;
  solid: boolean;
}

export class WorldMap {
  private solidProps = new Set<number>();

  constructor(
    readonly width: number,
    readonly height: number,
    readonly tiles: TileKind[],
    readonly props: PropPlacement[],
  ) {
    for (const p of props) if (p.solid) this.solidProps.add(p.ty * width + p.tx);
  }

  get pixelWidth(): number {
    return this.width * TILE_SIZE;
  }

  get pixelHeight(): number {
    return this.height * TILE_SIZE;
  }

  kindAt(tx: number, ty: number): TileKind | null {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return null;
    return this.tiles[ty * this.width + tx] ?? null;
  }

  isSolid(tx: number, ty: number): boolean {
    const kind = this.kindAt(tx, ty);
    if (kind === null || kind === 'wall' || kind === 'roomwall') return true;
    return this.solidProps.has(ty * this.width + tx);
  }
}
