import { mix } from '../palette/color';
import type { PixelBuffer } from './PixelBuffer';

/**
 * One light for the whole city: from directly above and a little toward the
 * viewer, which is what a raised top-down camera sees. The rule that keeps every
 * prop consistent is that a horizontal surface takes the brightest shade of its
 * ramp, a vertical face takes the middle shades, and a one pixel rim marks the
 * edge where the two meet so they never merge into a single flat blob.
 */
export function topPlane(
  b: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  ramp: number[],
): void {
  b.rect(x, y, w, 1, mix(ramp[4]!, 0xffffff, 0.3));
  if (h > 2) b.rect(x, y + 1, w, h - 2, mix(ramp[3]!, ramp[4]!, 0.45));
  if (h > 1) b.rect(x, y + h - 1, w, 1, ramp[2]!);
}

/** The round version of {@link topPlane}: the lit cap of a bin, pot or drum. */
export function topDisc(
  b: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ramp: number[],
): void {
  const plane = mix(ramp[3]!, ramp[4]!, 0.45);
  b.ellipse(cx, cy, rx, ry, ramp[2]!);
  if (ry > 2) b.ellipse(cx, cy - 1, Math.max(1, rx - 1), ry - 1, plane);
  b.ellipse(cx, cy - Math.max(1, Math.round(ry / 2)), Math.max(1, rx - 2), Math.max(1, ry - 2), mix(plane, 0xffffff, 0.25));
}
