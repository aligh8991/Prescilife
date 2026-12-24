export type ControlMode = 'joystick' | 'tap';
export type ZoomLevel = 'close' | 'default' | 'wide';

export interface Settings {
  controlMode: ControlMode;
  zoom: ZoomLevel;
}

// How many tiles of height the city camera aims to show at each zoom level.
export const ZOOM_TILES: Record<ZoomLevel, number> = { close: 5, default: 7, wide: 9 };
export const ZOOM_ORDER: ZoomLevel[] = ['close', 'default', 'wide'];

const KEY = 'prescilife.settings.v1';
const listeners = new Set<(s: Settings) => void>();

function load(): Settings {
  const out: Settings = { controlMode: 'joystick', zoom: 'default' };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      if (parsed.controlMode === 'joystick' || parsed.controlMode === 'tap') out.controlMode = parsed.controlMode;
      if (parsed.zoom === 'close' || parsed.zoom === 'default' || parsed.zoom === 'wide') out.zoom = parsed.zoom;
    }
  } catch {
    // Fall back to defaults.
  }
  return out;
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
