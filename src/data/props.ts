import type { PropKind } from '../world/WorldMap';

export const PROP_FOOT: Partial<Record<PropKind, { w: number; h: number }>> = {
  stand: { w: 2, h: 1 },
  bench: { w: 2, h: 1 },
  fountain: { w: 2, h: 2 },
  car: { w: 3, h: 1 },
  planter: { w: 2, h: 1 },
};
