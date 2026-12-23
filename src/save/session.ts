import { writeSlot, type SaveData } from './saveGame';

let active: { slot: number; data: SaveData } | null = null;

export function startSession(slot: number, data: SaveData): void {
  active = { slot, data };
}

export function trySave(): SaveData | null {
  return active ? active.data : null;
}

export function getSave(): SaveData {
  if (!active) throw new Error('No active save');
  return active.data;
}

export function persist(): void {
  if (!active) return;
  active.data.updatedAt = Date.now();
  writeSlot(active.slot, active.data);
}
