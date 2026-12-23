export type ControlMode = 'joystick' | 'tap';

export interface Settings {
  controlMode: ControlMode;
}

const KEY = 'prescilife.settings.v1';
const listeners = new Set<(s: Settings) => void>();

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      if (parsed.controlMode === 'joystick' || parsed.controlMode === 'tap') {
        return { controlMode: parsed.controlMode };
      }
    }
  } catch {
    // Fall back to defaults.
  }
  return { controlMode: 'joystick' };
}

let current: Settings = load();

export const getSettings = (): Settings => current;

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage unavailable.
  }
  listeners.forEach((fn) => fn(current));
}

export function onSettingsChange(fn: (s: Settings) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
