import type { Fill } from './PixelBuffer';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const bayer = (x: number, y: number): number => (BAYER[((y & 3) << 2) | (x & 3)]! + 0.5) / 16;

export function shadeFill(ramp: number[]): Extract<Fill, (...args: never[]) => number> {
  const last = ramp.length - 1;
  return (x, y, nx, ny) => {
    const t = Math.min(1, Math.max(0, 0.5 - 0.3 * nx - 0.35 * ny));
    const p = t * last;
    const lo = Math.floor(p);
    const idx = Math.min(last, lo + (p - lo > bayer(x, y) ? 1 : 0));
    return ramp[idx]!;
  };
}
