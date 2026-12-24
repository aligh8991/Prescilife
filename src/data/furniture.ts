import { PALETTE } from '../core/config';

export type FurnitureKind = 'bed' | 'desk' | 'couch' | 'lamp' | 'plant' | 'rug' | 'poster' | 'fridge';
export type FurniturePlacement = 'floor' | 'rug' | 'wall';
export type FurnitureCategory = 'furniture' | 'decor';

export interface FurnitureDef {
  label: string;
  fw: number;
  fh: number;
  placement: FurniturePlacement;
  category: FurnitureCategory;
}

export const FURNITURE: Record<FurnitureKind, FurnitureDef> = {
  bed: { label: 'Bed', fw: 2, fh: 2, placement: 'floor', category: 'furniture' },
  desk: { label: 'Desk', fw: 2, fh: 1, placement: 'floor', category: 'furniture' },
  couch: { label: 'Couch', fw: 2, fh: 1, placement: 'floor', category: 'furniture' },
  lamp: { label: 'Lamp', fw: 1, fh: 1, placement: 'floor', category: 'furniture' },
  plant: { label: 'Plant', fw: 1, fh: 1, placement: 'floor', category: 'decor' },
  fridge: { label: 'Fridge', fw: 1, fh: 1, placement: 'floor', category: 'furniture' },
  rug: { label: 'Rug', fw: 2, fh: 2, placement: 'rug', category: 'decor' },
  poster: { label: 'Poster', fw: 1, fh: 1, placement: 'wall', category: 'decor' },
};

export const FURNITURE_KINDS = Object.keys(FURNITURE) as FurnitureKind[];

export const ITEM_COLORS: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff, 0xff6a3d, 0x3dff9a];
export const FLOOR_COLORS: number[] = [0x2b2848, 0x3a3560, 0x4a2f4a, 0x24424a, 0x3a3a3f, 0x1b1030];
export const WALL_COLORS: number[] = [0x3a2f6e, 0x5a1f4f, 0x1f4a55, 0x2a2f5a, 0x3a3a3f, 0x6a2a3a];
export const FLOOR_STYLE_COUNT = 3;
export const WALL_STYLE_COUNT = 4;
