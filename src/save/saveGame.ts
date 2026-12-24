import { PALETTE } from '../core/config';
import type { CharacterOpts } from '../art/characters/character';
import type { FurnitureKind } from '../data/furniture';

export const SLOT_COUNT = 2;

export interface HomeItem {
  id: string;
  kind: FurnitureKind;
  tx: number;
  ty: number;
  color: number;
}

export interface HomeLayout {
  floorStyle: number;
  floorColor: number;
  wallColor: number;
  wallStyle?: number;
  items: HomeItem[];
  nextId: number;
}

export interface ClockState {
  day: number;
  minutes: number;
}

export interface SaveData {
  version: 1;
  name: string;
  appearance: CharacterOpts;
  home: HomeLayout;
  clock?: ClockState;
  friendship?: Record<string, number>;
  talked?: Record<string, number>;
  updatedAt: number;
}

const key = (slot: number) => `prescilife.save.v1.slot${slot}`;

export function readSlot(slot: number): SaveData | null {
  try {
    const raw = localStorage.getItem(key(slot));
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    return data.version === 1 ? data : null;
  } catch {
    return null;
  }
}

export function writeSlot(slot: number, data: SaveData): void {
  try {
    localStorage.setItem(key(slot), JSON.stringify(data));
  } catch {
    // Storage unavailable.
  }
}

export function deleteSlot(slot: number): void {
  try {
    localStorage.removeItem(key(slot));
  } catch {
    // Storage unavailable.
  }
}

export function defaultHome(): HomeLayout {
  const m = PALETTE.magenta;
  const c = PALETTE.cyan;
  return {
    floorStyle: 0,
    floorColor: 0x2b2848,
    wallColor: 0x3a2f6e,
    wallStyle: 0,
    nextId: 100,
    items: [
      { id: 'i1', kind: 'bed', tx: 1, ty: 2, color: m },
      { id: 'i2', kind: 'desk', tx: 4, ty: 2, color: c },
      { id: 'i3', kind: 'lamp', tx: 7, ty: 2, color: m },
      { id: 'i4', kind: 'fridge', tx: 10, ty: 2, color: c },
      { id: 'i5', kind: 'rug', tx: 5, ty: 4, color: c },
      { id: 'i6', kind: 'couch', tx: 8, ty: 5, color: m },
      { id: 'i7', kind: 'plant', tx: 1, ty: 6, color: c },
      { id: 'i8', kind: 'poster', tx: 3, ty: 1, color: m },
      { id: 'i9', kind: 'poster', tx: 8, ty: 1, color: c },
    ],
  };
}

export function createSave(name: string, appearance: CharacterOpts): SaveData {
  return {
    version: 1,
    name,
    appearance,
    home: defaultHome(),
    clock: { day: 1, minutes: 8 * 60 },
    friendship: {},
    talked: {},
    updatedAt: Date.now(),
  };
}
