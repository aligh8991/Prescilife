import { WorldMap, type PropPlacement, type TileKind } from '../../world/WorldMap';

export function createMidwayMap(): WorldMap {
  const W = 40;
  const H = 26;
  const tiles: TileKind[] = new Array<TileKind>(W * H).fill('pavement');
  const fill = (x: number, y: number, w: number, h: number, kind: TileKind) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tiles[(y + j) * W + x + i] = kind;
  };

  fill(0, 12, W, 4, 'asphalt');
  fill(18, 0, 4, H, 'asphalt');
  fill(0, 0, W, 1, 'wall');
  fill(0, H - 1, W, 1, 'wall');
  fill(0, 0, 1, H, 'wall');
  fill(W - 1, 0, 1, H, 'wall');
  fill(2, 1, 13, 8, 'wall');
  fill(25, 1, 13, 8, 'wall');
  fill(2, 18, 13, 7, 'wall');
  fill(25, 18, 13, 7, 'wall');
  fill(8, 8, 2, 1, 'door');

  const props: PropPlacement[] = [
    { kind: 'vending', tx: 16, ty: 10, solid: true },
    { kind: 'vending', tx: 23, ty: 10, solid: true },
    { kind: 'vending', tx: 16, ty: 17, solid: true },
    { kind: 'vending', tx: 23, ty: 17, solid: true },
    { kind: 'sign', tx: 5, ty: 7, solid: false },
    { kind: 'sign', tx: 28, ty: 7, solid: false },
    { kind: 'sign', tx: 6, ty: 18, solid: false },
    { kind: 'sign', tx: 29, ty: 18, solid: false },
  ];

  return new WorldMap(W, H, tiles, props);
}
