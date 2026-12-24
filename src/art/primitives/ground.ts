import { bayer } from './shade';
import type { PixelBuffer } from './PixelBuffer';

/**
 * Colour of a contact shadow. Shadows go toward the deep background rather than
 * turning grey, so they sit in the same palette as the rest of the art.
 */
export const GROUND_SHADOW = 0x07041a;

/**
 * A flat ellipse where a sprite meets the ground, faded with a Bayer dither
 * instead of alpha so it stays pixel exact. Drawn before the object, it only
 * fills pixels the object does not cover, which keeps it inside the sprite box.
 */
export function contactShadow(
  b: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color = GROUND_SHADOW,
): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d <= 1 && b.get(x, y) === null && bayer(x, y) < (1 - d) * 0.9 + 0.15) b.set(x, y, color);
    }
  }
}
