import { mix } from '../palette/color';
import type { PixelBuffer } from './PixelBuffer';
import { bayer } from './shade';

export function bloom(buf: PixelBuffer, lit: number[], glow: number, bg: number, radius = 2): void {
  const points: Array<[number, number]> = [];
  for (let y = 0; y < buf.height; y++) {
    for (let x = 0; x < buf.width; x++) {
      const c = buf.get(x, y);
      if (c !== null && lit.includes(c)) points.push([x, y]);
    }
  }
  for (const [px, py] of points) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d === 0 || d > radius) continue;
        const x = px + dx;
        const y = py + dy;
        if (buf.get(x, y) === bg && bayer(x, y) > d / (radius + 1)) {
          buf.set(x, y, mix(bg, glow, 0.5 - d * 0.12));
        }
      }
    }
  }
}
