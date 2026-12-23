import { trySave } from '../save/session';

const FALLBACK = { day: 1, minutes: 8 * 60 };
const GAME_MINUTES_PER_SECOND = 2;

function state() {
  const save = trySave();
  if (!save) return FALLBACK;
  save.clock ??= { day: 1, minutes: 8 * 60 };
  return save.clock;
}

export function tickClock(dtMs: number): void {
  const c = state();
  c.minutes += (dtMs / 1000) * GAME_MINUTES_PER_SECOND;
  while (c.minutes >= 1440) {
    c.minutes -= 1440;
    c.day += 1;
  }
}

export const clockHour = (): number => state().minutes / 60;

export const clockDay = (): number => state().day;

export function clockLabel(): string {
  const c = state();
  const m = Math.floor(c.minutes);
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `Day ${c.day}  ${hh}:${mm}`;
}
