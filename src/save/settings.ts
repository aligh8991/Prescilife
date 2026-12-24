export type ControlMode = 'joystick' | 'tap';
export type ZoomLevel = 'close' | 'default' | 'wide';
export type Quality = 'low' | 'medium' | 'high';

export interface Settings {
  controlMode: ControlMode;
  zoom: ZoomLevel;
  quality: Quality;
}

// How many tiles of height the city camera aims to show at each zoom level.
export const ZOOM_TILES: Record<ZoomLevel, number> = { close: 5, default: 7, wide: 9 };
export const ZOOM_ORDER: ZoomLevel[] = ['close', 'default', 'wide'];
export const QUALITY_ORDER: Quality[] = ['low', 'medium', 'high'];

const KEY = 'prescilife.settings.v1';
const listeners = new Set<(s: Settings) => void>();

function load(): Settings {
  const out: Settings = { controlMode: 'joystick', zoom: 'default', quality: 'medium' };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      if (parsed.controlMode === 'joystick' || parsed.controlMode === 'tap') out.controlMode = parsed.controlMode;
      if (parsed.zoom === 'close' || parsed.zoom === 'default' || parsed.zoom === 'wide') out.zoom = parsed.zoom;
      if (parsed.quality === 'low' || parsed.quality === 'medium' || parsed.quality === 'high') {
        out.quality = parsed.quality;
      }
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
