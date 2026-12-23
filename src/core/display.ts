type Lockable = { lock?: (orientation: string) => Promise<void>; unlock?: () => void };

const orientation = (): Lockable => screen.orientation as unknown as Lockable;

export const fullscreenSupported = (): boolean => document.fullscreenEnabled === true;

export const isFullscreen = (): boolean => document.fullscreenElement !== null;

export async function lockLandscape(): Promise<void> {
  try {
    await orientation().lock?.('landscape');
  } catch {
    // Not supported outside fullscreen or on some browsers.
  }
}

export async function enterFullscreen(): Promise<void> {
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await lockLandscape();
  } catch {
    // User gesture missing or unsupported.
  }
}

export async function exitFullscreen(): Promise<void> {
  try {
    orientation().unlock?.();
    if (isFullscreen()) await document.exitFullscreen();
  } catch {
    // Ignore.
  }
}
