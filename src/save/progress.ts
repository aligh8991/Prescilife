import { trySave } from './session';

export function friendship(id: string): number {
  return trySave()?.friendship?.[id] ?? 0;
}

export function addFriendship(id: string, amount: number): void {
  const save = trySave();
  if (!save) return;
  save.friendship ??= {};
  save.friendship[id] = (save.friendship[id] ?? 0) + amount;
}

export function markTalked(id: string, day: number): boolean {
  const save = trySave();
  if (!save) return false;
  save.talked ??= {};
  if (save.talked[id] === day) return false;
  save.talked[id] = day;
  return true;
}
